# Follow-up automation

No DigitalOcean cron job or `CRON_API_KEY` is required for follow-up creation.

- Delivered/completed transitions create an order follow-up immediately, scheduled for three days after the recorded delivery/completion time.
- Editing a customer's date of birth from order details immediately creates the next annual birthday follow-up, scheduled three days before the birthday.
- Opening the authenticated Follow-ups page runs a throttled, idempotent reconciliation. It repairs legacy/missed delivered orders in batches and ensures every eligible customer has their next birthday occurrence.
- Stable document IDs and atomic upserts make status retries and multiple application replicas safe from duplicate creation.

The existing birthday cron endpoint remains an optional authenticated manual/diagnostic fallback. Production correctness does not depend on calling it.
