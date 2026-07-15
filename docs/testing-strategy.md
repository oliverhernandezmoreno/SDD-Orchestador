# Testing strategy

Unit tests cover normalization, hashes, DoR, webhook/admin security, retry
policy, schema semantics, rendering, comments and naming. Integration suites use
Testcontainers PostgreSQL 16 and Redis 7, real BullMQ Queue/Worker/QueueEvents,
and one controlled local Node HTTP server for Jira, GitHub and LLM wire tests.
Migrations are applied with `prisma migrate deploy`, never `db push`.

E2E exercises a real Nest HTTP pipeline with exact raw-body HMAC, replay,
content-type, size, correlation and rate controls. CI relies on its Docker daemon
for Testcontainers, gates formatting, lint, types, Prisma, all suites, coverage,
build, dependency audit, secret scan and image build. No `forceExit`, skipped
hardening test or global retry is permitted.
