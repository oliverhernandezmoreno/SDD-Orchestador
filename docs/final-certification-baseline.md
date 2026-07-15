# Final certification baseline

Captured on 2026-07-15 in `America/Santiago`. No lifecycle code was changed
during this baseline.

## Environment

| Component           | Observed value                                                    |
| ------------------- | ----------------------------------------------------------------- |
| OS                  | Ubuntu Core 24, Linux 6.8.0-90-generic, x86_64                    |
| Node.js             | 22.22.3                                                           |
| npm                 | 10.9.8                                                            |
| Testcontainers      | 11.14.0                                                           |
| Docker client       | 28.2.2, API 1.50                                                  |
| Docker Engine       | 29.3.1, API 1.54                                                  |
| Docker distribution | Snap-backed, root dir `/var/snap/docker/common/var-lib-docker`    |
| Runtime             | containerd 2.2.2, runc 1.3.4, cgroup v2, AppArmor/seccomp         |
| Docker socket       | `/var/run/docker.sock`, mode `srw-rw----`, owner `nobody:nogroup` |

## Commands and initial result

Executed:

```text
node --version
npm --version
npm ls testcontainers --depth=0
uname -a
ls -l /var/run/docker.sock
docker version
docker info
docker ps -a
docker network ls
docker run --rm hello-world
```

The client can contact the Engine. `hello-world` pulled, ran and auto-removed
successfully because it exits by itself. Before this certification run, four
project-attributable containers were still running:

```text
61b6d644e462 postgres:16-alpine
05fac137015b redis:7-alpine
cb46b5d82386 postgres:16-alpine
d53bb4cce775 redis:7-alpine
```

They correspond to the two prior Testcontainers executions. Both Testcontainers
suites had completed every behavioral assertion, closed Prisma, BullMQ and
Redis clients in the documented order, then failed specifically at
`StartedTestContainer.stop()` with Docker HTTP 500 `permission denied`. A direct
approved `docker stop` invocation produced the same daemon response. Therefore
the failure is reproduced outside the test cleanup implementation.

## Lifecycle inspection

- PostgreSQL: deletes fixtures between tests, disconnects Prisma, then stops the
  container once.
- Redis/BullMQ: closes Worker/QueueEvents/Queue resources, quits the application
  Redis connection, then stops Redis once.
- Mock HTTP: `server.close()` is awaited once.
- Nest E2E: `app.close()` is awaited once.
- Outbox interval uses `unref()` and application shutdown clears it.
- Lock renewal interval uses `unref()` and `finally` clears it.
- Vitest file parallelism is disabled; no `forceExit`, `process.exit()` or Ryuk
  disable flag exists.

No evidence of double-stop, wrong cleanup order or leaked application handles
was observed. The confirmed proximate cause is the Docker daemon refusing stop
signals for running Testcontainers containers. The Snap/AppArmor environment is
the likely platform cause, but changing global Docker/AppArmor configuration is
outside repository scope and was not attempted.

## CI baseline

The current directory is entirely untracked inside a parent Git repository whose
remote is `oliverhernandezmoreno/SkilFlow-AI.git`. The current HEAD therefore
does not contain SDD Orchestrator. Pushing a certification branch would publish
the project into an unrelated repository and is not a safe implied action. No
GitHub Actions run can be honestly associated with these files in the current
repository state.
