# Reporte final de certificación

Fecha: 16 de julio de 2026.

## Decisión

**GO para piloto controlado.**

No es un GO de producción. Integración, E2E completo, gates de calidad, build de
aplicación y build Docker terminaron con exit code 0. El inventario Docker final
quedó limpio y no se observó ningún fallo crítico de seguridad, idempotencia o
workflow.

## Composición certificada

Los cuatro workflows usan NestJS y HTTP reales, HMAC sobre raw body, PostgreSQL
y Redis Testcontainers, Prisma, outbox, BullMQ y worker, lock Redis y adaptadores
productivos Jira/GitHub/LLM contra un servidor HTTP controlado. Los casos de uso
principales no están mockeados.

- `E2E-WORKFLOW-01`: historia válida, persistencia, auditoría, artefactos, PR,
  estado final y lock liberado.
- `E2E-WORKFLOW-02`: historia bloqueada sin llamadas LLM/GitHub, con auditoría y
  lock liberado.
- `E2E-WORKFLOW-03`: duplicado concurrente con una sola recepción, ejecución,
  outbox, especificación, llamada LLM y PR.
- `E2E-WORKFLOW-04`: HTTP 503 temporal recuperado por retry BullMQ real sin
  duplicados.

## Evidencia de la ejecución limpia

| Validación                                 | Resultado | Evidencia                                                                        |
| ------------------------------------------ | --------- | -------------------------------------------------------------------------------- |
| `npm ci`                                   | PASS      | exit code 0; 711 paquetes                                                        |
| `npm run format:check`                     | PASS      | exit code 0                                                                      |
| `npm run lint`                             | PASS      | exit code 0                                                                      |
| `npm run typecheck`                        | PASS      | exit code 0                                                                      |
| `npm run prisma:validate`                  | PASS      | exit code 0                                                                      |
| `npm run test:unit`                        | PASS      | 32/32                                                                            |
| `npm run test:integration`                 | PASS      | 28/28                                                                            |
| `npm run test:e2e`                         | PASS      | 15/15; workflows 4/4                                                             |
| `npm run test:coverage`                    | PASS      | 97,59% statements; 84,12% branches; 96,15% functions; 97,59% lines               |
| `npm run build`                            | PASS      | exit code 0                                                                      |
| `docker build -t sdd-orchestrator:pilot .` | PASS      | imagen `sha256:6d0ad68e067e12dba5d6bc766f3883feb5cd6362820dd0ced03baa9f723bb095` |
| `git diff --check`                         | PASS      | exit code 0                                                                      |

En la certificación E2E, PostgreSQL se publicó en `localhost:32843`. Tras la
condición de log, `SELECT 1` funcionó al tercer intento en 392 ms y las
migraciones se aplicaron con el binario Prisma local.

## Ciclo de vida y residuos

Antes de integración/E2E no había contenedores y solo estaban `bridge`, `host` y
`none`. Los procesos terminaron naturalmente. Ryuk desapareció por sí mismo en
la observación 30 a intervalos de 250 ms, aproximadamente 7,25 segundos. El
inventario final volvió a cero contenedores y las tres redes estándar.

No se usó cleanup manual, desactivación de Ryuk, workaround de permisos,
`--forceExit` ni `process.exit()`. El teardown cerró worker, BullMQ, Redis y
Prisma.

## Hallazgo del bootstrap

El `P1001` histórico no se reprodujo en el baseline. No se declara una causa
exacta no demostrada. Sí se observó que el log de PostgreSQL precedía a la
disponibilidad SQL. Se añadió readiness SQL acotado, `DATABASE_URL` explícita,
migración Prisma local, diagnóstico sanitizado, cleanup inverso y restauración
del entorno. Consulta la [auditoría E2E](e2e-bootstrap-audit.md).

## Riesgo residual

`npm ci` informó tres vulnerabilidades moderadas del árbol de dependencias y
ninguna crítica. Tras podar dependencias de desarrollo, la etapa runtime del
build informó cero vulnerabilidades. Los avisos deprecados de `glob` y `uuid`
son mantenimiento pendiente.

El alcance certificado es exclusivamente un piloto controlado. Producción
requiere controles propios de operación, seguridad, capacidad y despliegue.
