# Idempotency and transactional outbox

Webhook acceptance is a single Prisma transaction creating `WebhookEvent`, the
initial `SddExecution`, an audit record and unique `OutboxEvent`. Unique external
event and outbox aggregate keys resolve sequential and concurrent duplicates.

The dispatcher claims pending rows with `FOR UPDATE SKIP LOCKED`, changes them to
PROCESSING, publishes a deterministic BullMQ job ID and marks them PROCESSED. A
Redis failure returns the row to PENDING with bounded exponential delay. Claims
older than five minutes are recovered after a crash. If publication succeeded
but marking failed, deterministic BullMQ IDs prevent a second functional job.

Issue/version uniqueness and GitHub open-PR lookup provide downstream guards.
An existing open PR is reconciled before branch creation, preventing a retry
after remote success from creating another PR.
