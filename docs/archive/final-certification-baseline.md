# Baseline histórico de certificación final

> Evidencia histórica capturada el 15 de julio de 2026. El daemon Docker fue
> sustituido posteriormente y el bloqueo quedó resuelto. Consulta el
> [reporte final vigente](../certification/final-certification-report.md).

Zona horaria: `America/Santiago`. No se cambió código de ciclo de vida durante
este baseline.

## Entorno observado

| Componente          | Valor                                                     |
| ------------------- | --------------------------------------------------------- |
| SO                  | Ubuntu Core 24, Linux 6.8.0-90-generic, x86_64            |
| Node.js             | 22.22.3                                                   |
| npm                 | 10.9.8                                                    |
| Testcontainers      | 11.14.0                                                   |
| Docker client       | 28.2.2, API 1.50                                          |
| Docker Engine       | 29.3.1, API 1.54                                          |
| Distribución Docker | Snap; root `/var/snap/docker/common/var-lib-docker`       |
| Runtime             | containerd 2.2.2, runc 1.3.4, cgroup v2, AppArmor/seccomp |
| Socket              | `/var/run/docker.sock`, `srw-rw----`, `nobody:nogroup`    |

## Resultado histórico

El cliente contactaba al Engine y `hello-world` funcionaba. Sin embargo, cuatro
contenedores atribuibles a ejecuciones previas permanecían en `Exited (255)`:

```text
61b6d644e462 postgres:16-alpine
05fac137015b redis:7-alpine
cb46b5d82386 postgres:16-alpine
d53bb4cce775 redis:7-alpine
```

En una repetición, las 22 aserciones de integración pasaron, pero el teardown
falló en `StartedTestContainer.stop()` con Docker HTTP 500 `permission denied`.
Un `docker stop` directo produjo el mismo error, por lo que el problema se
reprodujo fuera del cleanup de tests.

`--runInBand` también fue probado, pero Vitest 3.2 rechaza esa opción exclusiva
de Jest. `vitest.config.ts` ya desactiva el paralelismo entre archivos.

## Inspección del ciclo de vida

- PostgreSQL borraba fixtures, desconectaba Prisma y detenía el contenedor una
  sola vez.
- Redis/BullMQ cerraba Worker, QueueEvents, Queue, conexión Redis y contenedor.
- Mock HTTP y Nest E2E esperaban `server.close()` y `app.close()`.
- Los intervalos de outbox y renovación usaban `unref()` y se limpiaban.
- No existían `forceExit`, `process.exit()` ni desactivación de Ryuk.

No se encontró doble stop, orden incorrecto ni fuga de handles. La causa próxima
confirmada era que el daemon rechazaba señales de stop. Snap/AppArmor era una
hipótesis de plataforma, no una causa definitiva.

## Evidencia CI de ese momento

El workflow GitHub Actions `29449939657` del commit
`192268019570e81434a8b8d0f9d77903f6876237` terminó correctamente el 15 de julio
de 2026. Validó instalación, formato, lint, tipos, Prisma, unitarias,
integración, E2E parcial, coverage, build, auditoría crítica, secretos e imagen.

Esa evidencia era válida para aquel commit, pero aún no contenía los cuatro E2E
integrales. El Engine oficial posterior permitió certificar cleanup y workflows
completos el 16 de julio.
