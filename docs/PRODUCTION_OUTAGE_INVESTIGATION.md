# Production outage investigation (Nov 2026)

Status: **in progress — waiting on client decisions.** Started 2026-11-02, last updated 2026-11-03.
Branch with the code fixes: `fix/hotfix-anik` (not committed, not deployed).

## 1. The problem

- holygift.com.bd goes fully down 2–3 times a day, for ~10–15 minutes, then recovers by itself.
- During an outage: admin login shows the toast *"System configuration error. Please contact
  administrator."*; every other page shows *"Something went wrong"*.
- At the same time DigitalOcean emails the client:
  1. "Metric is currently 93.33, above setting of 90 for last 5 min"
  2. "We have detected a failure on db-mongodb and we are working to get cluster back online"

## 2. Diagnosis

**The app errors are a symptom; the managed MongoDB node is going down.**

- The login toast is thrown when the first DB read in login fails
  (`src/app/api/admin/auth/login/route.ts`, `SystemSettingsModel.getCurrentSettings()`).
- The DO cluster is the smallest plan: **1 GB RAM / 1 vCPU / 25 GiB, MongoDB 8, SGP1,
  "Primary only"** — a single node, no standby. When it is overloaded nothing takes over, so the
  site is down until DO restarts it (the 10–15 minutes). MongoDB gets ~256 MB of cache on 1 GB.
- Still unknown: which metric the "93.33" alert is about (CPU / memory / disk). Check the alert
  email subject, or DO panel → cluster → **Insights**, or **Monitoring → Alerts**.

### What loads the database (found in code)

1. **Order Management table** (`src/app/api/admin/order-management/route.ts`) — runs on every
   load, tab click, and after most actions (`router.refresh()` is called from ~35 places):
   - count + sort + page ran inside one `$facet`; stages inside `$facet` cannot use indexes, so
     every request read and sorted *every matching order* to return one page.
   - search `$lookup`-ed `customers` for every matching order, then ran case-insensitive regex.
   - the page aborts its fetch after 30 s but MongoDB kept running the query (socket timeout
     2 min); a Retry stacked a second one on top.
   - pages up to 5000 rows (loaded as 10 × 500-row chunks).
2. **Integration webhooks (WooCommerce/Shopify)** — see the data sizes below. A burst of
   webhooks (e.g. bulk product/stock updates on the WC store) means many ~7 KB upserts + job
   records + worker processing on the same 1 vCPU node. **Suspected trigger — not yet confirmed.**
   **2026-11-03: the site went down again (CPU ~100%) with the WordPress connection already off**,
   so webhooks are not the only trigger. Confirm no events still arrive (check A below, or count
   `integrationevents` from the last hour). Next suspect: the order table queries (#1), which are
   still the old code in production.
   **Later on 2026-11-03: during a spike the DB refused connections (server selection timeout),
   and DB CPU stayed at ~100% even after `pm2 stop all` on the app droplet.** So the load is not
   (only) this app on this droplet: check other clients (other droplets, the worker, the sibling
   repo, staging, Compass), TTL deletes, index builds, and crash recovery.
   **Then the DO panel showed "Cluster has failed to recover from an error"** (resize blocked).
   The 100% CPU with the app stopped was most likely the node failing to recover itself.
3. **57 indexes on `orders`** (local count; check production). Every order write updates all of
   them and they compete for the 1 GB of RAM. Mongoose also warns about duplicate index
   definitions. Not yet audited.

### Production data sizes (2026-11-03)

App data lives in the **`admin` database** (the app's `MONGODB_URI` ends in `/admin`) — unusual,
not the outage cause; move to a dedicated DB later.

| Collection | Docs | Data MB | Index MB | Note |
|---|---|---|---|---|
| integrationevents | 46,263 | 343.8 | 9.9 | webhook payloads, stored raw + parsed; 90-day TTL |
| activitylogs | 143,290 | 118.6 | 3.9 | no expiry at all |
| orders | 49,255 | 94.5 | 26.4 | **entire history** |
| trackinghistories | 151,229 | 89.8 | 16.5 | courier tracking |
| orderitems | 58,572 | 35.1 | 2.9 | |
| integrationjobs | 46,265 | 24.8 | 10.0 | |
| customers | 34,876 | 16.7 | 6.9 | |
| adminloginlogs | 19,958 | 4.9 | 0.4 | |

Disk use: `admin` 252.8 MiB, `local` (oplog) 391.9 MiB.

## 3. Client's proposal: "keep only the last 3 months of data"

**Recommendation: no.** All orders together are only ~95 MB; deleting older ones saves ~50–60 MB
(~7%). It does not fix the single node (any failure = 10–15 min down) or the 1 vCPU limit, and it
loses customer history (customer levels, fraud/cancel history), breaks late returns/courier
updates and reports, and may conflict with record-keeping requirements. If a smaller DB is
wanted, **archive** (move to an archive collection / DB / Spaces export) instead of deleting, and
trim **logs and webhook payloads** first — that is where the space is.

## 4. Code changes made (branch `fix/hotfix-anik`, uncommitted)

| Change | Files |
|---|---|
| Count and page run as two queries instead of one `$facet` (`splitFacetPipeline`), so sort/limit use indexes | `orders/server/summaryOrders.ts`, `api/admin/order-management/route.ts` |
| `maxTimeMS: 25000` on the order table and status-count aggregations, so abandoned queries die | `api/admin/order-management/route.ts`, `(admin)/admin/order-management/page.tsx` |
| Search resolves matching customers first (`resolveSearchCustomerIds`, max 5000, 10 s limit), then matches orders by `customer: {$in}` / invoice / address — no per-order join. Used by the table, the tab counts, and the Order Items dialog | `orders/server/orderFilterPipeline.ts`, the two routes above, `api/admin/order-management/order-items/route.ts` |
| Bug fix: `+880…` searches never stripped the prefix (it was escaped first) | `orderFilterPipeline.ts` |
| `MAX_ORDER_PAGE_SIZE` 5000 → 2000; larger options removed; `limit>2000` in the URL redirects to 2000 | `orders/utils/chunkedOrders.ts`, `OrderDetailsTable.tsx`, `order-management/page.tsx` |
| 3 new indexes added to the manual script only (NOT the schema — Mongoose `autoIndex` would build them on app start, under traffic) | `scripts/create-order-indexes.js` |
| Tests: `splitFacetPipeline`, search builders | `orders/utils/progressiveOrders.test.ts`, `orders/server/orderSearch.test.ts` |
| Read-only old-vs-new comparison script | `scripts/verify-order-query-plan.ts` |

### Verification done

- 37 unit tests pass across 6 order-management test files; `tsc` shows no errors in changed files.
- `scripts/verify-order-query-plan.ts` on the **local** DB (6,880 orders): all 8 cases return the
  same totals and rows as the old query. With the new indexes the "All orders" page reads only
  the rows it returns (before: all orders). Search ~750–800 ms → ~20–30 ms.
- The 3 indexes were created on the **local** DB only.
- Dev server: the changed APIs compile and return 403 when not logged in. **The logged-in UI has
  not been checked in a browser** (no admin account was available).

### Still to test in the browser before deploying

1. Order Management: "All" tab, a few status tabs, and that the tab counts look right.
2. Search by phone (with and without +880), by customer name, and by invoice number.
3. Page sizes 500 and 2000, scrolling to the bottom so all chunks load.
4. A URL with `limit=5000` redirects to 2000.
5. The Order Items dialog with a search active.

## 5. Decisions needed from the client

1. **Standby node** (strongly recommended — the only thing that stops 10–15 min outages).
2. **Upsize** to 2 GB/1 vCPU (minimum) or 4 GB/2 vCPU — or try standby + code fixes first and
   decide from the DO graphs. Note: DO resizes cannot be scaled back down.
   **2026-11-03: client approved 4 GB / 2 vCPU.** Cache goes from ~256 MB to ~1.5 GB, so all app
   data + indexes (~400 MB) fit in RAM. Still single-node without a standby.
   **Plan agreed 2026-11-03: upsize first, watch for 3–5 days, add a standby only if outages
   continue.** **Done 2026-11-03:** cluster recovered on its own and was resized to
   4 GB / 2 vCPU. Still no standby. Watch until ~2026-11-08.
   First readings after resize: CPU avg ~33%, peak 38%; memory ~70% (normal — WiredTiger cache).
   Watcher (`/root/watch.js` → `/root/mongo-watch.log`) running on the app droplet.
3. **Webhook retention**: set `WOO_WEBHOOK_RAW_RETENTION_DAYS=7` and
   `SHOPIFY_WEBHOOK_RAW_RETENTION_DAYS=7` (env only; applies to new events), plus a one-time
   cleanup of succeeded events older than 7 days (command to be written after approval — it
   deletes data).
4. **Activity log retention** (e.g. 6 months) → add TTL expiry.
5. Is a 2000-row maximum page size OK for staff (bulk printing)?
6. Archive old orders instead of the "delete older than 3 months" proposal.

## 6. Open diagnostics (run on the droplet)

**How to connect:** SSH into the app droplet (MobaXterm). `mongosh` is not installed; Node 22 is,
so use `npx -y mongosh`. Get the connection string from DO panel → Databases → cluster →
Connection details. **Always wrap it in double quotes** (an unquoted `&` sends the process to the
background). The `db-mongodb [primary] admin>` prompt is mongosh; `root@server1:~#` is bash.
Prefer one-shot `--eval '...'` commands. Clear history afterwards: `history -c && history -w`.

**A. Busiest hours, last 7 days (Asia/Dhaka)** — compare with the times of the DO alert emails.
If webhook bursts line up with the outages, the integration is the trigger.

```bash
npx -y mongosh --quiet "<CONNECTION_STRING>" --eval 'const since = ObjectId.createFromTime(Math.floor(Date.now()/1000) - 7*86400); for (const c of ["integrationevents","activitylogs","orders"]) { print("== " + c); printjson(db.getCollection(c).aggregate([{ $match: { _id: { $gte: since } } }, { $project: { _id: 1 } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d %H:00", date: { $toDate: "$_id" }, timezone: "Asia/Dhaka" } }, n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 10 }]).toArray()); }'
```

**B. During a spike — what is running right now:**

```js
db.currentOp({ active: true, secs_running: { $gte: 5 } }).inprog
  .map(o => ({ opid: o.opid, secs: o.secs_running, ns: o.ns,
               cmd: JSON.stringify(o.command).slice(0, 300) }))
// emergency only: db.killOp(<opid>)
```

**C. Collection sizes** (used for the table above):

```bash
npx -y mongosh --quiet "<CONNECTION_STRING>" --eval 'db.getCollectionNames().filter(n => !n.startsWith("system.")).map(n => { const s = db.getCollection(n).stats(); return { n, docs: s.count, dataMB: +(s.size/1e6).toFixed(1), indexMB: +(s.totalIndexSize/1e6).toFixed(1) }; }).sort((a, b) => (b.dataMB + b.indexMB) - (a.dataMB + a.indexMB)).slice(0, 15)'
```

## 7. Rollout plan (once decisions are in)

1. DO panel: add a standby node, and resize if approved.
2. At a quiet hour, create the 3 indexes on production (run only these lines, not the whole
   script — older lines can fail with "index already exists with a different name"):
   ```js
   db.orders.createIndex({ createdAt: -1, _id: -1 }, { name: "idx_created_id_desc" })
   db.orders.createIndex({ order_status: 1, createdAt: -1, _id: -1 }, { name: "idx_status_created_id" })
   db.orders.createIndex({ assigned_to: 1, createdAt: -1, _id: -1 }, { name: "idx_assigned_created_id" })
   ```
3. Finish the browser checks (section 4), commit, open a PR, and deploy.
4. Optional: `pnpm exec tsx scripts/verify-order-query-plan.ts` against production (read-only).
5. Apply the retention settings and cleanups that were approved.
6. Watch DO Insights (CPU / memory / connections) for a few days.

## 8. Security follow-up (do soon)

The `doadmin` password was pasted into a chat and into the droplet's shell history — **treat it
as leaked.** At a quiet time: DO panel → Users & Databases → reset the `doadmin` password →
update `MONGODB_URI` in the app's env file on the droplet → restart the app and the integration
worker → check the site. Better: create a dedicated DB user for the app.

## 9. Backlog (not started)

- Audit the 57 order indexes and remove duplicates/unused ones (`$indexStats`).
- Cut down `router.refresh()` calls after table actions.
- Search still scans `orders` once for the invoice/address regex — consider prefix (anchored)
  invoice search.
- Remove per-request `console.log` noise in the order route.
- Move app data out of the `admin` database into a dedicated database.
- Check whether the WooCommerce store fires more webhooks than needed (e.g. every stock change).
