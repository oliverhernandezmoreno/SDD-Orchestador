# SDD Orchestrator

## Jira → SDD → GitHub

| Estado                      | Valor                            |
| --------------------------- | -------------------------------- |
| Versión                     | `v0.1.0-pilot`                   |
| Estado                      | Línea base certificada archivada |
| Certificación               | **GO para piloto controlado**    |
| Preparación para producción | **NO**                           |

SDD Orchestrator recibe eventos de Jira, valida una Definition of Ready (DoR)
determinista, genera especificaciones SDD estructuradas, renderiza artefactos
Markdown y crea pull requests documentales en GitHub. Comenta y transiciona las
historias Jira mediante procesamiento asíncrono con idempotencia, outbox
transaccional y locks distribuidos. Toda especificación requiere revisión
humana; el sistema no genera código ni realiza auto-merge.

## Flujos

```text
Ready for Spec -> Webhook -> Outbox -> BullMQ -> Contexto Jira
-> Definition of Ready -> Especificación LLM estructurada
-> Artefactos Markdown -> Pull Request de GitHub -> Spec Review
```

```text
Ready for Spec -> DoR inválida -> Comentario Jira -> Spec Blocked
```

## Tecnologías

TypeScript, Node.js, NestJS, PostgreSQL, Prisma, Redis, BullMQ, Zod, Axios,
Pino, Vitest, Testcontainers y Docker. Jira, GitHub y el proveedor LLM se
integran mediante adaptadores HTTP.

## Requisitos

- Node.js 20 o posterior y npm.
- Docker Engine con Docker Compose.
- PostgreSQL 16 y Redis 7, locales o mediante Compose.

## Inicio rápido

```bash
cp .env.example .env
npm ci
docker compose up -d postgres redis
npm run prisma:generate
npm run prisma:migrate:deploy
npm run start:dev
```

Inicia el worker en otra terminal:

```bash
npm run start:worker
```

Completa primero los valores vacíos de `.env`. Consulta
[variables de entorno](docs/setup/environment-variables.md) y
[desarrollo local](docs/setup/local-development.md).

## API

- `POST /api/v1/webhooks/jira`: webhook Jira seguro; responde `202`.
- `GET /api/v1/health`, `/api/v1/health/live` y `/api/v1/health/ready`.
- `GET /api/v1/executions` y `/api/v1/executions/:id`.
- `GET /api/v1/issues/:issueKey/executions`.
- Swagger: `/api/docs`.

Los endpoints administrativos requieren `X-API-Key`. La firma HMAC es SHA-256
hexadecimal sobre `<segundos-unix>.<cuerpo-raw-exacto>` y se envía con
`X-SDD-Timestamp` y `X-SDD-Signature: sha256=<hex>`.

## Validación

```bash
npm run format:check
npm run lint
npm run typecheck
npm run prisma:validate
npm run test:unit
npm run test:integration
npm run test:e2e
npm run test:coverage
npm run build
```

| Validación             | Resultado certificado |
| ---------------------- | --------------------- |
| Pruebas unitarias      | 32/32 PASS            |
| Pruebas de integración | 28/28 PASS            |
| Pruebas E2E            | 15/15 PASS            |
| Coverage statements    | 97,59%                |
| Coverage branches      | 84,12%                |
| Docker build           | PASS                  |
| Cleanup de recursos    | PASS                  |

La evidencia completa está en el
[reporte final de certificación](docs/certification/final-certification-report.md).

> **Advertencia:** esta versión está certificada únicamente para un piloto
> controlado. No debe utilizarse en producción sin completar gestión de
> secretos, monitoreo, alertas, backups, pruebas de carga y procedimientos
> operacionales.

## Documentación

- [Índice completo](docs/README.md)
- [Arquitectura](docs/architecture/overview.md)
- [Configuración](docs/setup/local-development.md)
- [Operaciones y runbook del piloto](docs/operations/pilot-runbook.md)
- [Calidad y seguridad](docs/quality/testing-strategy.md)
- [Certificación](docs/certification/certification-summary.md)
- [Línea base archivada](docs/archive/archived-version.md)
- [ADR](docs/adr/README.md)
- [Release notes](RELEASE_NOTES.md)
- [Roadmap](ROADMAP.md)
- [Contribución](CONTRIBUTING.md)
- [Política de seguridad](SECURITY.md)

La licencia debe ser definida por el propietario antes de publicación o
distribución externa.
