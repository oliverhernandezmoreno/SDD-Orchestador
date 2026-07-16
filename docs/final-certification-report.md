# Final certification report

Date: 2026-07-16

## Decision

**GO para piloto controlado.**

This is not a production GO. The mandatory integration and full E2E suites,
all quality gates, application build, and Docker image build completed with
exit code 0. The final Docker inventory is clean, and no critical security,
idempotency, or workflow failure was observed.

## Certified composition and behavior

The four integral workflows run through the real NestJS application and real
loopback HTTP, including raw-body HMAC verification, PostgreSQL and Redis
Testcontainers, Prisma, transactional outbox, BullMQ queue and worker,
distributed Redis lock, and production Jira, GitHub, and LLM HTTP adapters
against a controlled mock HTTP server. The primary use cases are not mocked.

- `E2E-WORKFLOW-01`: valid story reaches its successful final state and verifies
  persistence, audit, external calls, generated artifacts, pull request, and
  lock release.
- `E2E-WORKFLOW-02`: blocked story persists and audits the blocked state without
  calling LLM or GitHub, and releases its lock.
- `E2E-WORKFLOW-03`: concurrent duplicate webhooks produce one intake,
  execution, outbox event, specification, LLM call, and pull request.
- `E2E-WORKFLOW-04`: a temporary LLM 503 is recovered by a real BullMQ retry and
  reaches success without duplicate persistence.

## Clean certification evidence

| Validation                                 | Result | Evidence                                                                                     |
| ------------------------------------------ | ------ | -------------------------------------------------------------------------------------------- |
| `npm ci`                                   | PASS   | exit code 0; 711 packages installed                                                          |
| `npm run format:check`                     | PASS   | exit code 0                                                                                  |
| `npm run lint`                             | PASS   | exit code 0                                                                                  |
| `npm run typecheck`                        | PASS   | exit code 0                                                                                  |
| `npm run prisma:validate`                  | PASS   | exit code 0 with reproducible validation URL                                                 |
| `npm run test:unit`                        | PASS   | 32/32, exit code 0                                                                           |
| `npm run test:integration`                 | PASS   | 28/28, exit code 0                                                                           |
| `npm run test:e2e`                         | PASS   | 15/15, including workflow 4/4, exit code 0                                                   |
| `npm run test:coverage`                    | PASS   | 97.59% statements, 84.12% branches, 96.15% functions, 97.59% lines                           |
| `npm run build`                            | PASS   | exit code 0                                                                                  |
| `docker build -t sdd-orchestrator:pilot .` | PASS   | exit code 0; image `sha256:6d0ad68e067e12dba5d6bc766f3883feb5cd6362820dd0ced03baa9f723bb095` |

The clean E2E certification used PostgreSQL at the dynamic mapped endpoint
`localhost:32843`. After Testcontainers log readiness, the real Prisma
`SELECT 1` succeeded on attempt 3 after 392 ms, and migrations were applied
with `node_modules/.bin/prisma migrate deploy` against that exact URL.

## Lifecycle and residue evidence

Before integration and E2E there were no Docker containers and the only
networks were `bridge`, `host`, and `none`. Both test processes exited
naturally. After E2E, bounded observation at 250 ms intervals saw the resource
reaper disappear autonomously at observation 30 (approximately 7.25 seconds).
The final inventory again contained zero containers and only the three standard
networks.

No manual Docker cleanup, Ryuk disabling, permission workaround, `--forceExit`,
or `process.exit()` was used. NestJS teardown closed the real worker and BullMQ
queue, Redis service shutdown quit the application connection, and Prisma
disconnected; the natural Vitest exit and empty Docker inventory provide the
end-to-end handle and resource evidence.

## Bootstrap audit finding

The historical Prisma `P1001` was not reproduced in the mandatory baseline:
integration passed 28/28 and E2E passed 15/15 before bootstrap changes. Its
exact historical root cause is therefore not claimed as proven.

The audit nevertheless demonstrated a startup readiness gap: Testcontainers
had returned after the PostgreSQL log condition, but SQL required three active
connection attempts in each measured run. Bootstrap was hardened with a
bounded real SQL readiness query, explicit propagation of the mapped
`DATABASE_URL`, repository-local Prisma migration execution, sanitized phase
diagnostics, complete reverse-order cleanup, and restoration of mutated
environment variables. Full detail is recorded in `docs/e2e-bootstrap-audit.md`.

## Residual risk

`npm ci` reported three moderate development/dependency-tree vulnerabilities;
no critical vulnerability was reported. After production dependency pruning,
the Docker build audit reported zero vulnerabilities. Deprecated-package
warnings for `glob` and `uuid` remain dependency-maintenance items and did not
produce a critical security or functional certification failure.

The certified outcome is limited to a controlled pilot and the tested
environment. Production approval requires its own operational, security,
capacity, and deployment controls.
