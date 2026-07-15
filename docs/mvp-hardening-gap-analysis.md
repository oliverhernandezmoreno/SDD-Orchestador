# MVP hardening gap analysis

Baseline captured on 2026-07-15 after inspecting the complete project.

## Current state

The project compiles, formats and lints. Prisma schema validation and 17 unit
tests pass. Core deterministic coverage is 99.15% statements/lines, 84.16%
branches and 100% functions. Integration and E2E commands return zero only
because `--passWithNoTests` is configured; both report that no test files exist.

Implemented foundations include raw-body HMAC verification, a PostgreSQL unique
webhook ID, deterministic BullMQ job IDs, token-owned Redis locks, structured
LLM validation, controlled Markdown rendering, API-key admin guard and Docker.

## Gaps and risks

| Gap                                                           | Risk                                                         | Affected files                  | Required evidence                                |
| ------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------- | ------------------------------------------------ |
| No PostgreSQL Testcontainers tests                            | Schema, migrations and race behavior are unverified          | `prisma/`, persistence adapters | DB-01 through DB-08 passing against PostgreSQL   |
| No Redis/BullMQ integration tests                             | Duplicate, retry and resource cleanup behavior is unverified | queue and lock adapters         | Redis, queue and lock suites passing             |
| No HTTP adapter tests                                         | Wire contracts and error mapping may regress                 | Jira, GitHub and LLM adapters   | Requests against one real local mock HTTP server |
| Persist-then-enqueue window                                   | Accepted webhook may be permanently stranded                 | webhook repository/controller   | Transactional outbox plus recovery tests         |
| Version allocation uses max+1                                 | Concurrent executions may collide                            | execution repository            | Atomic allocation or safe unique-conflict retry  |
| Lock is not renewed by orchestration                          | Long processing can overlap                                  | process use case                | Renewal lifecycle and Redis tests                |
| No PR lookup/reconciliation                                   | Retry after remote success can duplicate PRs                 | GitHub port/adapter/use case    | Open-PR lookup and reconciliation tests          |
| Payload/rate settings not enforced                            | Resource exhaustion and abuse                                | HTTP bootstrap/controllers      | Unit, integration and E2E rejection tests        |
| Correlation ID merely truncated                               | Log injection/invalid identifiers                            | webhook controller              | Character/length validation tests                |
| Admin queries weakly validated                                | Expensive or malformed queries                               | admin controller/repository     | ADMIN-01 through ADMIN-07                        |
| Retry mapping is distributed/incomplete                       | Retry storms or lost transient work                          | adapters, worker                | Central policy tests                             |
| Sanitizer misses cookie variants and configured secret values | Credential disclosure                                        | sanitizer/logger config         | LOG-01 through LOG-05                            |
| Jira ADF is not mapped                                        | Real descriptions may become empty                           | Jira adapter                    | Realistic ADF mapping test                       |
| GitHub App flow absent                                        | Long-lived token operational risk                            | GitHub auth                     | Isolated installation-token logic test           |
| No realistic E2E                                              | End-to-end guarantees are unproven                           | full composition                | E2E-HARD suite passing                           |

## Closure plan

1. Introduce reusable PostgreSQL and Redis Testcontainers infrastructure and a
   single controlled Node HTTP mock server.
2. Add a transactional webhook intake/outbox repository and dispatcher.
3. Make version/PR idempotency database-backed and processing state-aware.
4. Centralize HTTP retry classification and harden adapters.
5. Enforce webhook/admin size, rate and input validation.
6. Add integration and E2E suites, remove `--passWithNoTests`, then wire them
   into CI and update operational documentation.

No control is considered closed until its named test or executable validation
passes. Operational controls such as managed backups and secret rotation remain
deployment responsibilities even after code-level closure.
