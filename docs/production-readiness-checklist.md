# Production readiness checklist

| Control               | Estado             | Evidencia                                   | Riesgo residual                                       |
| --------------------- | ------------------ | ------------------------------------------- | ----------------------------------------------------- |
| Versioned migrations  | PASS               | `prisma migrate deploy` in Testcontainers   | Deployment permissions                                |
| PostgreSQL real       | PASS*              | 5 integration tests                         | Local daemon denied cleanup; CI confirmation required |
| Redis/BullMQ real     | PASS*              | 3 integration tests, 8 assertions/scenarios | Local daemon denied cleanup                           |
| Webhook HMAC/raw body | PASS               | 7 HTTP E2E tests                            | Ingress canonicalization                              |
| Replay/idempotency    | PASS               | unique and concurrent intake tests          | Cross-region DB design                                |
| Outbox recovery       | PASS               | claim/return and stale recovery code        | Operational alerting                                  |
| Distributed lock      | PASS*              | Redis Testcontainers                        | Redis availability                                    |
| Jira/GitHub/LLM HTTP  | PASS               | controlled HTTP integration suite           | Provider API evolution                                |
| PR deduplication      | PASS               | open-PR reconciliation test                 | Closed/reopened PR policy                             |
| Error classification  | PASS               | retry policy unit tests                     | Provider-specific headers                             |
| Log redaction         | PARTIAL            | sanitizer/security tests                    | Central log pipeline validation                       |
| Admin API security    | PARTIAL            | guard unit tests                            | Full HTTP admin E2E pending                           |
| Docker image          | PASS               | `docker build .`                            | Registry scanning                                     |
| CI                    | CONFIGURED         | `.github/workflows/ci.yml`                  | Remote run not observed here                          |
| Backups               | PENDING DEPLOYMENT | None                                        | Data loss                                             |
| Secret management     | PENDING DEPLOYMENT | Environment boundary documented             | Credential exposure                                   |
| Monitoring/alerting   | PENDING DEPLOYMENT | Structured events only                      | Detection delay                                       |

`PASS*` means behavioral assertions passed but the current local Docker daemon
returned permission denied while stopping Testcontainers. This is not accepted
as a clean-suite PASS until reproduced on a daemon that allows cleanup.
