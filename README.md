# SDD Orchestrator

Productive MVP that receives a secured Jira transition webhook, validates a
deterministic Definition of Ready, generates a structured SDD, publishes only
documentation to a GitHub pull request, comments on Jira and moves the story to
human review. It never generates or executes product code.

## Architecture and flow

NestJS REST API → PostgreSQL idempotency → BullMQ → issue-level Redis lock →
Jira adapter → deterministic DoR → structured LLM JSON → Zod and semantic
validation → deterministic Markdown → GitHub PR → Jira Spec Review. Incomplete
stories skip LLM/GitHub and transition to Spec Blocked. See
[architecture](docs/architecture.md).

## Quick start

Requirements: Node.js 20+, PostgreSQL 16, Redis 7 and Docker where desired.

```bash
cp .env.example .env
npm ci
npm run prisma:generate
npm run prisma:migrate:deploy
npm run start:dev
```

Run API and worker separately in production, or use `docker compose up --build`.
Configure every blank integration value in `.env`; startup fails fast on
required invalid values. Database migrations run automatically for the Compose
API service.

## API

- `POST /api/v1/webhooks/jira` — HMAC/bearer secured, returns 202.
- `GET /api/v1/health`, `/live`, `/ready`.
- `GET /api/v1/executions`, `/executions/:id`,
  `/issues/:issueKey/executions` — require `X-API-Key`.
- Swagger: `/api/docs`.

HMAC is hex SHA-256 over `<unix-seconds>.<exact raw body>` and is supplied as
`X-SDD-Signature: sha256=<hex>`, with `X-SDD-Timestamp`. Bearer mode is an
explicit MVP fallback and is disabled unless `WEBHOOK_AUTH_MODE=bearer`.

```bash
body='{"eventId":"demo-1","issueId":"142","issueKey":"SFA-142","projectKey":"SFA","fromStatus":"Backlog","toStatus":"Ready for Spec","updatedAt":"2026-07-15T12:00:00.000Z"}'
timestamp=$(date +%s)
signature=$(printf '%s.%s' "$timestamp" "$body" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -hex | awk '{print $2}')
curl -i http://localhost:3000/api/v1/webhooks/jira -H 'Content-Type: application/json' -H "X-SDD-Timestamp: $timestamp" -H "X-SDD-Signature: sha256=$signature" --data "$body"
```

## Development and quality

Use `npm run format:check`, `lint`, `typecheck`, `prisma:validate`, `test:unit`,
`test:integration`, `test:e2e`, `test:coverage`, and `build`. Integration tests
are designed for disposable PostgreSQL/Redis and external HTTP mocks. The API
key is intentionally MVP-only and should become workload/user identity before
multi-tenant use.

Known limitation: GitHub App credential exchange is represented by an auth
boundary but the MVP runtime adapter currently requires `GITHUB_TOKEN`; use a
short-lived installation token with least privilege. Jira custom field rich
ADF mapping may require instance-specific extensions.
