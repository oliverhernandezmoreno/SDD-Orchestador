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

Outside the workspace sandbox, the client can contact the Engine. `hello-world`
ran and auto-removed successfully because it exits by itself. The four
project-attributable containers from the earlier execution were observed in
`Exited (255)` state before the repeated integration run:

```text
61b6d644e462 postgres:16-alpine
05fac137015b redis:7-alpine
cb46b5d82386 postgres:16-alpine
d53bb4cce775 redis:7-alpine
```

They correspond to two prior Testcontainers executions. On the repeated run at
17:04 local time, all 22 integration assertions passed and the suites again
failed specifically at `StartedTestContainer.stop()` with Docker HTTP 500
`permission denied`. Direct `docker stop` of the newly created Redis container
`d9a3b610555e` and PostgreSQL container `9fce6e0b05d3` produced the same daemon
response and left both running. Therefore the failure is reproduced outside
the test cleanup implementation even with the command approved outside the
workspace sandbox.

`npm run test:integration -- --runInBand` was also attempted exactly as
suggested, but Vitest 3.2 rejects the Jest-only `--runInBand` option. The valid
equivalent is `npm run test:integration` because `vitest.config.ts` already sets
`fileParallelism: false`.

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

The repository is `oliverhernandezmoreno/SDD-Orchestador` at commit
`192268019570e81434a8b8d0f9d77903f6876237`. GitHub Actions run
[`29449939657`](https://github.com/oliverhernandezmoreno/SDD-Orchestador/actions/runs/29449939657)
completed successfully on 2026-07-15 from 20:52:44Z to 20:54:45Z. Its `quality`
job passed checkout, Node setup, `npm ci`, format, lint, typecheck, Prisma
generate/validate, unit, integration, current E2E, coverage, build, critical
dependency audit, secret scan and Docker build. This is valid observed CI
evidence, but its E2E step contains only the existing partial suite rather than
the four mandatory full-workflow scenarios.
