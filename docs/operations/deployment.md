# Despliegue

Construye la imagen multi-stage e inyecta secretos únicamente en runtime:

```bash
docker build -t sdd-orchestrator:pilot .
```

Ejecuta `prisma migrate deploy` una sola vez como tarea de release. Después
inicia uno o más procesos API con `node dist/main.js` y uno o más workers con
`node dist/worker.js`. No ejecutes migraciones concurrentes desde cada réplica.

PostgreSQL y Redis deben usar autenticación, TLS, red privada, backups y
monitorización. Publica solo el puerto de la API y restringe el ingreso del
webhook. Usa `/api/v1/health/live` para vida del proceso y
`/api/v1/health/ready` para disponibilidad de dependencias.

Antes de producción completa, atiende los controles pendientes del
[checklist de preparación](../quality/production-readiness-checklist.md).
