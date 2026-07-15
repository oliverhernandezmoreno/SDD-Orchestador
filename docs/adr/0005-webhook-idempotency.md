# ADR 0005: Webhook idempotency

Accepted. Unique external event IDs, deterministic BullMQ job IDs and an
ownership-token issue lock protect event, delivery and concurrent-story levels.
The normalized input hash supports future version/no-change decisions.
