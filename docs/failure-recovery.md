# Failure recovery

- Redis unavailable during intake: the committed outbox row stays pending.
- Dispatcher crash while claiming: stale PROCESSING rows return to PENDING.
- Duplicate delivery: PostgreSQL unique keys and BullMQ job IDs absorb it.
- GitHub PR created before local persistence: the retry queries the open PR by
  head/base and reconciles instead of creating another.
- Transient provider errors: typed retry policy permits timeout, 429 and
  500/502/503/504. Authentication, validation, 404 and DoR failures do not retry.
- Stale Jira status or unchanged input hash: execution is audited as skipped and
  no LLM/GitHub side effect occurs.
