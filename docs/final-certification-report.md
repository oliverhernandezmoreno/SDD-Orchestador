# Final certification report

## Decision

**NO-GO**. Certification prerequisites are not satisfied.

## Environment and root cause

See [final-certification-baseline.md](final-certification-baseline.md). Docker
creation works, but the Snap-backed Engine rejects stop signals for running
Testcontainers containers. Four orphaned containers existed before this run.
The same denial occurs through Testcontainers and direct `docker stop`, so no
repository lifecycle change is justified from this environment.

## Changes in this certification phase

No application or lifecycle code was changed. This follows the certification
rule to modify only after reproducing a code failure on a daemon with complete
permissions. Baseline and certification evidence were added.

## Existing verified evidence

- 32 unit tests pass.
- 13 real mock-HTTP adapter integration tests pass.
- 7 webhook HTTP E2E tests pass.
- All 22 PostgreSQL/Redis/BullMQ behavioral scenarios pass before cleanup.
- Coverage: 99.18% statements, 84.80% branches, 100% functions, 99.18% lines.
- Format, lint, typecheck, Prisma validation, build, Compose config and Docker
  image build passed in the preceding hardening execution.

These results do not override the mandatory certification failures below.

## Mandatory controls not certified

1. PostgreSQL and Redis Testcontainers do not terminate with exit code zero.
2. Cleanup leaves project-attributable running containers.
3. `E2E-WORKFLOW-01` through `04` with full real composition do not exist.
4. No remote CI run can be observed because these files are untracked in an
   unrelated parent repository.
5. Consequently, orphan/handle comparison cannot produce a clean result.

## Validation table

| Validación                | Resultado                            | Evidencia                                                           |
| ------------------------- | ------------------------------------ | ------------------------------------------------------------------- |
| PostgreSQL Testcontainers | FAIL                                 | Assertions pass; suite fails at container stop                      |
| Redis Testcontainers      | FAIL                                 | Assertions pass; suite fails at container stop                      |
| BullMQ real               | FAIL global                          | Four tests pass; enclosing cleanup fails                            |
| Cleanup Docker            | FAIL                                 | Direct and library stop return permission denied                    |
| Integration tests         | FAIL global                          | 22/22 behaviors pass; exit code nonzero                             |
| E2E workflow válido       | FAIL                                 | Full-composition test absent                                        |
| E2E workflow bloqueado    | FAIL                                 | Full-composition test absent                                        |
| E2E duplicado concurrente | FAIL                                 | Full-composition test absent                                        |
| E2E retry recuperable     | FAIL                                 | Full-composition test absent                                        |
| HMAC raw body             | PASS                                 | Seven webhook HTTP E2E tests                                        |
| Outbox                    | PASS con riesgo operacional          | PostgreSQL behavior passes; suite cleanup fails                     |
| Distributed lock          | PASS con riesgo operacional          | Redis behavior passes; suite cleanup fails                          |
| PR deduplication          | PASS                                 | Real HTTP mock integration test                                     |
| Log sanitization          | PASS con riesgo residual operacional | Unit/config evidence; external log pipeline unverified              |
| Admin API security        | PASS con riesgo residual operacional | Key/rate/filter tests; identity replacement remains deployment work |
| Unit tests                | PASS                                 | 32 tests in last complete validation                                |
| Coverage                  | PASS                                 | 99.18 / 84.80 / 100 / 99.18                                         |
| Build                     | PASS                                 | `npm run build` in hardening validation                             |
| Docker image              | PASS                                 | Image `2928711badcf` built in hardening validation                  |
| CI observado              | FAIL                                 | Project absent from current Git HEAD/remote                         |
| Recursos huérfanos        | YES                                  | Four running PostgreSQL/Redis test containers before run            |

## Required path to reevaluation

1. Run on a standard Linux Docker Engine that permits start/stop/remove and
   verify `docker run -d ...`, `docker stop ...`, `docker rm ...` independently.
2. Remove the existing orphans through administrator-managed Docker remediation;
   do not weaken socket permissions or AppArmor globally.
3. Place SDD Orchestrator in its intended Git repository and commit the files.
4. Implement and pass the four full-composition workflow E2E scenarios.
5. Observe a successful GitHub Actions run from that commit and record URL/SHA.
6. Compare Docker containers/networks before and after with zero attributable
   residue, then repeat every mandatory validation command.

Until all six items have evidence, the result remains **NO-GO**.
