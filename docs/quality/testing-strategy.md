# Estrategia de pruebas

## Unitarias

Cubren normalización, hashes, DoR, seguridad de webhook y administración,
política de retry, semántica del esquema, renderizado, comentarios y nombres.

## Integración

Usan PostgreSQL 16 y Redis 7 Testcontainers, Prisma real, BullMQ
Queue/Worker/QueueEvents y un servidor HTTP Node local para verificar contratos
Jira, GitHub y LLM. Las migraciones se aplican mediante
`prisma migrate deploy`, nunca con `db push`.

## End-to-end

Ejercitan NestJS y HTTP reales, cuerpo raw, HMAC, replay, content type, tamaño,
correlation ID y rate limit. Los cuatro workflows integrales verifican historia
válida, historia bloqueada, webhook concurrente duplicado y fallo temporal con
retry. También comprueban persistencia, auditoría, llamadas externas, estados,
ausencia de duplicados y liberación del lock.

## Criterios operativos

Testcontainers conserva Ryuk habilitado. No se permite `--forceExit`,
`process.exit()`, sleeps arbitrarios ni omitir suites de hardening. Al terminar,
Vitest debe salir naturalmente y Docker debe quedar sin recursos atribuibles al
proyecto.

La última certificación obtuvo 32/32 unitarias, 28/28 de integración y 15/15
E2E. Consulta el
[reporte final](../certification/final-certification-report.md).
