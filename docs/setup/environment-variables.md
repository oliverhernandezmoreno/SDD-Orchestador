# Variables de entorno

Usa `.env.example` como fuente de nombres y defaults no sensibles. No confirmes
`.env` ni valores reales.

| Grupo          | Variables principales                                                  | Propósito                       |
| -------------- | ---------------------------------------------------------------------- | ------------------------------- |
| Aplicación     | `NODE_ENV`, `PORT`, `LOG_LEVEL`                                        | Runtime y logs                  |
| PostgreSQL     | `DATABASE_URL`                                                         | Persistencia Prisma             |
| Redis          | `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `REDIS_TLS`              | BullMQ, locks y rate limit      |
| Webhook        | `WEBHOOK_SECRET`, `WEBHOOK_AUTH_MODE`, tolerancia, tamaño y rate limit | Autenticación y protección HTTP |
| Administración | `ADMIN_API_KEY`                                                        | Consultas administrativas MVP   |
| Jira           | `JIRA_BASE_URL`, identidad, token, estados y campos                    | Contexto y transiciones         |
| GitHub         | modo, owner, repositorio, rama, App/token y revisores                  | Publicación de PR               |
| LLM            | proveedor, API key, modelo, timeout y retries                          | Generación estructurada         |
| Workflow       | DoR, intentos, backoff, TTL y versiones                                | Política operativa              |

En desarrollo con Compose, ajusta `DATABASE_URL` y host Redis a los nombres de
servicio. Fuera de Compose usa endpoints accesibles desde el proceso. La
aplicación valida el entorno al arrancar y falla ante campos obligatorios
ausentes o inválidos.
