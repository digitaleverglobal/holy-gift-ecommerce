# Order-management performance

Stage 1 was implemented and measured on 2026-09-05. Stage 2 was completed on
2026-09-06. Large pages now request summary rows and load visible details
progressively, without a new caching system. This does not make loading 2,000
complete orders equivalent to loading 10.

## Stage 1: batched item joins

For limits above 100, the existing pagination query selects each order's first
five item references. A sequential enrichment pass handles at most 500 distinct
item IDs per batch, groups them by variant, and performs the existing product,
variant and attribute lookups once per variant in that batch. It then restores
each item to its original order and position. All maps are request-local; there
is no new cache, TTL, persisted data or index.

The original MongoDB snapshot fallback and field projections are shared by both
paths. Prices, quantities, imported-product snapshots and attributes continue to
come from the existing expressions. Pages of 100 orders or fewer retain the
original query. Empty results do not trigger enrichment queries.

Unexpected reference types, missing items or duplicate enrichment results cause
the complete legacy query to run again. Enrichment errors also trigger that
fallback. Partially enriched results are never committed. As with other fresh
multi-query reads, this does not introduce transactional snapshot isolation;
concurrent updates can occur between the selection and enrichment reads.

Permissions, filter construction, counts, sorting, order mutations, printing,
exporting, table rendering and the existing five-item preview cap were not
changed. Existing unrelated application caches remain unchanged.

## Verification

Commands:

```sh
node --import tsx --test src/features/admin/order-management/orders/server/batchOrderItems.test.ts
node --import tsx scripts/verify-order-item-batching.ts
```

The second command reads the configured database using `.env.local`/`.env`.
It runs sequential read-only comparisons and inspects indexes; it does not
initialize Mongoose schemas or create documents/indexes. It logs only timing,
index definitions and comparison results, never customer/order records.

- Five regression tests pass: ordering and repeated references, empty pages,
  unsupported references, missing/duplicate results, bounded batching and
  atomic failure when a later batch fails.
- Item comparisons at limits 10, 100, 500 and 2,000 reported zero differences.
- Four synthetic snapshot/missing-variant cases reported zero differences.
  Synthetic documents were supplied with `$documents`, not inserted.
- Three alternating full pagination/enrichment comparisons at limit 2,000
  produced identical complete order documents, ordering and total counts.
  The date filter was 2024-12-31T18:00:00.000Z through
  2026-12-31T17:59:59.999Z. The HTTP API reported 5,731 matching orders.
- The relevant deployed join indexes already exist; no indexes were added.
- `tsc --noEmit --incremental false` still reports the same 221 pre-existing
  diagnostic lines, with no additional diagnostics after normalizing shifted
  source line numbers. The repository-wide type check is not clean.

The full-query comparison covers the current date-filtered data, not every role,
filter combination or mutation workflow. Those remain staging release checks;
no production order mutations were performed for this validation.

## Measurements

These are paired database-query timings including result retrieval and the
enrichment pass. Execution order alternated to reduce warm-up/order bias.

| Run    | Legacy full query | Batched full query | Complete output identical |
| ------ | ----------------: | -----------------: | ------------------------- |
| 1      |           6.509 s |            4.725 s | Yes                       |
| 2      |           7.575 s |            4.887 s | Yes                       |
| 3      |           7.975 s |            6.081 s | Yes                       |
| Median |           7.575 s |            4.887 s | Yes                       |

The measured median reduction is about 35%. The isolated item-query comparison
in the same verification run improved from 3.664 s to 1.698 s at limit 2,000.
At limit 10, batching took 107 ms versus the original 68 ms, supporting the
decision to keep small pages on the legacy path.

The original ngrok API baseline was 10.192 s median at limit 2,000. Subsequent
HTTP samples with the batch path active took 11.176 s and 11.841 s, so those
unpaired network measurements do **not** demonstrate an end-to-end speedup.
The response still carries approximately 3.2 MB of JSON. Three paired query
samples are evidence of query-work reduction, not a p95 or load-test guarantee.

Authenticated API responses now expose `Server-Timing` entries:

- `order_query`: primary aggregation time, including legacy retry time if used.
- `order_items`: enrichment-pass time; its description is `batch`, `legacy` or
  `fallback` to identify which path produced the response.

These do not include all authentication/filter preprocessing, serialization,
network time, browser rendering or subsequent notes/courier requests.

## Stage 2: progressive large-page loading

For URL limits above 100, the server page requests `view=summary`. The default
API response remains the complete existing response, preserving other consumers.
The summary retains every field used by table cells and ID-based actions, but
omits product data, staff notes and joins used only by complete responses.
Filtering, permission restrictions, count and pagination stages still execute
before the summary projection. Courier-success filtering is not deferred.

Summary rows explicitly contain `details_pending: true` and `items: []`. The
product area shows a loading indicator, and product-dependent copying is
unavailable until detail loading succeeds. A bounded endpoint mode, `detailIds`,
accepts 1–20 valid order IDs and adds an ID restriction alongside the existing
role/assignment restrictions. It returns the existing full order shape, including
its unchanged five-item preview cap. No new mutation route was introduced.

The client loads visible rows plus a small buffer in batches of at most 20.
Detail requests have two available queue slots; visible notes and courier reads
share a separate four-slot queue so slow courier requests cannot occupy all
product-detail slots. Results are current-page UI state, discarded on a new
server result. Queued/active work is cancelled when its rows or page become
obsolete. Detail batches have a 30-second timeout and an explicit retry path.
There is no TTL or result cache; visible notes/courier reads bypass their existing
client caches. Other pre-existing application caches remain unchanged.

Print and export take a snapshot of selected IDs and freshly fetch the full
response for every selected order, including offscreen selections, before
continuing. Missing, unauthorized, failed, partial or cancelled detail responses
prevent the action. Print-status writes happen only after successful detail
loading. Barcode, SMS, transfer and status actions retain their existing data
requirements and validation. The existing five-item preview behavior has not
been reinterpreted as an unlimited product export.

The virtualized table now uses valid table markup, one shared header/body table,
stable order IDs and component definitions, current TanStack row models and
separate entries for expanded rows. Column renderers are memoized so updating
one order's details does not remount every visible note/courier component.
Selection continues to operate on all requested rows, not just mounted rows.
The structure follows the [TableVirtuoso component contract](https://virtuoso.dev/react-virtuoso/api-reference/table-virtuoso/).

Pagination navigation now originates from the limit control instead of a mount
effect that could reset a direct large-page/page-2 URL. The server's query string
is request-local instead of a module variable shared between requests.

### Stage 2 verification

```sh
node --import tsx --test src/features/admin/order-management/orders/utils/progressiveOrders.test.ts src/features/admin/order-management/orders/server/batchOrderItems.test.ts
```

All 11 focused tests pass. They cover the stage-1 safeguards plus detail-ID
validation, summary stage preservation, queue limits and cancellation, bounded
bulk loading with selection-order preservation, missing/partial responses, and
cancellation before an action can consume a completed response.

Authenticated Chrome checks on the supplied ngrok page passed:

- 2,000 requested orders rendered five table rows at the observed viewport.
- Visible product details loaded; there were no page errors or nested table rows.
- Selection survived scrolling away and back, and select-all included offscreen rows.
- Expanded rows displayed their content correctly.
- Export preparation requested fresh complete order data before opening its dialog.
- An injected failed detail response prevented any print-status request.
- Refresh requested fresh visible details.
- A direct page-2 URL at limit 10 stayed on page 2 and displayed ten rows.

External courier responses were mocked during browser checks to avoid provider
traffic. Notes and order reads were live. No order mutations or actual print/
export output were performed. These checks do not claim coverage of every role,
filter combination, courier-provider failure or production workflow. Browser
sessions were signed out and no credentials or customer records were saved in
measurement artifacts.

### Stage 2 measurements

Three alternating full/summary API pairs for the same 5,731-order filter, with
limit 2,000. Every pair returned the same ordered IDs and total, and every
retained summary field matched the full response exactly.

| Run    | Full API response | Summary API response |
| ------ | ----------------: | -------------------: |
| 1      |           9.127 s |              4.726 s |
| 2      |           8.928 s |              4.156 s |
| 3      |          18.268 s |              4.095 s |
| Median |           9.127 s |              4.156 s |

The measured median API reduction is about 54%. Decoded JSON decreased from
3,198,569 bytes to 1,301,352 bytes, about 59%. The full-response outlier illustrates
why these three samples are not a latency guarantee or p95/load test.

In the final Chrome run, first visible rows appeared after 7.681 seconds. That
includes the server page's other data loads and browser initialization, and is
not equivalent to the API time. The initial viewport generated three detail
requests (including viewport adjustments) and 21 note requests, rather than
fetching supplementary data for all 2,000 rows. Later scrolling and refresh
naturally request more visible data. Courier timing is excluded because its
responses were mocked. No claim is made that first-row latency now matches a
ten-order page.

`Server-Timing` now also reports `order_items;desc="summary"` for summary requests.
The repository-wide TypeScript baseline still needs unrelated repairs; no new
diagnostics were introduced by these changes.

## Stage 3: chunked large pages and stable row data (2026-10-31)

Problems fixed:

- **"No data found" at 5,000 rows, intermittently.** The server page fetched
  the whole page in one request with a 10-second abort and rendered any
  failure as an empty list. Requests near the limit sometimes finished and
  sometimes did not.
- **Re-fetching on scroll.** The virtual table unmounts off-screen rows, and
  notes/courier history lived in row state with caches bypassed, so scrolling
  back re-read them. Detail batches were also cancelled and restarted on every
  visible-range change.
- **Unstable sort.** `createdAt` alone has ties, so rows could repeat or be
  skipped between pages.

Behaviour now:

- Pages above `ORDER_CHUNK_SIZE` (500) render the first 500 rows on the
  server; `useChunkedOrders` loads the rest in 500-row chunks via the API's
  new `offset` parameter, with progress and Retry. Rows are de-duplicated by
  `_id`. Header "select all" is disabled until the page is complete. A
  `router.refresh()` of the same query keeps the old rows past the reloaded
  part so the table does not shrink. The courier-success-rate filter is
  applied per page and is not chunked.
- A failed or timed-out list request (timeout now 30 s, first chunk only)
  shows an error with Retry instead of an empty table.
- The API caps `limit` at `MAX_ORDER_PAGE_SIZE` (5,000) and sorts by
  `{ createdAt: -1, _id: -1 }`.
- `useProgressiveOrders` requests only visible rows that are not loaded, not
  in flight and not failed; scrolling never cancels a running request. Failed
  rows wait for Retry.
- Notes are cached per server result (`generationCache.ts`); a refresh reads
  them again. Courier history uses the shared 5-minute per-phone cache, now
  also filled by the order table's validated reads.

Tests: `utils/chunkedOrders.test.ts`, `utils/generationCache.test.ts`, and the
`idsToLoad` case in `utils/progressiveOrders.test.ts`.

## Rollback and remaining work

Set `ORDER_MANAGEMENT_PROGRESSIVE=false` in the server environment and restart
or redeploy to stop requesting summaries for large pages. This restores full
initial order data; the virtual-table and action-safety fixes remain active.

Set `ORDER_MANAGEMENT_BATCH_ITEMS=false` to disable stage-1 batching as well.
Both switches are server configuration, not query parameters.

The remaining first-row latency includes page-level status counts, lookup-list
loading, server rendering, transport and browser initialization. Those require
separate profiling. Complex courier-success filters still perform their existing
server-side work. Large print/export operations intentionally wait for all
selected details rather than silently using incomplete rows.
