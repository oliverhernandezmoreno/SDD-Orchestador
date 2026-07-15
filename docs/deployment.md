# Deployment

Build the multi-stage image, inject secrets at runtime, run migrations as a
single release task, then run one or more API and worker processes. PostgreSQL
and Redis require backups, TLS, authentication and private networking. Probe
`/live` for process health and `/ready` for dependencies.
