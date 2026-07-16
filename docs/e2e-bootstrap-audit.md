# E2E bootstrap audit

Date: 2026-07-16

## Scope and environment

This audit was limited to the PostgreSQL Testcontainer bootstrap, Prisma
migration, environment propagation, and deterministic teardown used by the E2E
workflow suite. No business behavior or production architecture was changed.

- Node.js: 22.22.3
- npm: 10.9.8
- Docker Engine: 29.6.1, API 1.55
- Prisma and Prisma Client: 6.19.3
- Testcontainers: 11.14.0
- PostgreSQL image: `postgres:16-alpine`

Before the baseline run Docker contained no containers. Its only networks were
`bridge`, `host`, and `none`.

## Baseline

The mandatory baseline did not reproduce the historical Prisma `P1001`:

- `npm run test:integration`: 28/28 passed, exit code 0.
- `npm run test:e2e`: 15/15 passed, exit code 0.

Therefore the exact historical failure cannot honestly be attributed to a
single reproduced cause. The audit did identify two bootstrap weaknesses:

1. PostgreSQL readiness depended only on the container log message. That proves
   process startup, but not that Prisma can already establish a SQL connection.
2. Migrations were launched through `npx`, leaving executable resolution less
   deterministic than invoking the repository-local Prisma binary.

The readiness gap is observable in the hardened runs: after Testcontainers had
returned the started container, the real `SELECT 1` required three attempts and
392-414 ms before succeeding. This supports a startup-race hypothesis, but is
not presented as proof of the unreproduced historical `P1001`.

## Implemented hardening

`startPostgres()` now performs only container startup and returns the actual
mapped host, port, database name, URL, and container identifier. The caller
publishes that exact `DATABASE_URL` before any Prisma operation.

`preparePostgres()` then:

1. Creates a temporary real Prisma client against the mapped URL.
2. Executes `SELECT 1` with bounded retry (15 seconds maximum, backoff capped at
   500 ms).
3. Disconnects the readiness client.
4. Executes `node_modules/.bin/prisma migrate deploy` with an explicit
   `DATABASE_URL`, repository working directory, and inherited environment.

This is an active SQL readiness check, not an arbitrary sleep. Prisma migration
failure or readiness timeout aborts bootstrap and preserves the original error.
Diagnostic output is sanitized to host, dynamic port, database, truncated
container identifier, attempt count, duration, and local migration command.

The E2E bootstrap records only the environment variables it mutates and
restores each original value during teardown. Cleanup is attempted in reverse
order for NestJS, mock HTTP, Redis, and PostgreSQL; all cleanup actions run even
if an earlier one fails, after which failures are aggregated.

## Observed evidence

Three independent workflow executions produced these PostgreSQL observations:

| Execution           | Mapped port | SQL attempts | SQL-ready time | Result       |
| ------------------- | ----------: | -----------: | -------------: | ------------ |
| Focused workflow    |       32835 |            3 |         414 ms | 4/4 passed   |
| Full E2E validation |       32838 |            3 |         412 ms | 15/15 passed |
| Clean certification |       32843 |            3 |         392 ms | 15/15 passed |

All migrations used the repository-local Prisma executable. The Testcontainers
resource reaper was not disabled. Immediately after suite completion it could
briefly remain visible while finishing its own lifecycle; bounded observation
showed autonomous removal after approximately 7.25 seconds. No container was
manually removed.

Final Docker inventory contained zero containers and only the standard
`bridge`, `host`, and `none` networks. Vitest exited naturally, without
`--forceExit` or `process.exit()`. NestJS shutdown closed the BullMQ worker and
queue, the application Redis connection, and Prisma connections.

## Audit conclusion

The E2E bootstrap now has an explicit and reproducible chain:

`container started -> mapped URL published -> real SQL ready -> migrations
deployed -> NestJS bootstrap -> tests -> reverse-order teardown`.

The current environment does not reproduce `P1001`, and all focused and full
workflow executions completed successfully without Docker residue or open
process handles.
