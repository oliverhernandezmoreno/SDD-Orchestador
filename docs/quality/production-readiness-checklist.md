# Checklist de preparación para producción

La certificación vigente autoriza un **piloto controlado**, no producción.

| Control                  | Estado      | Evidencia                                  | Riesgo residual                        |
| ------------------------ | ----------- | ------------------------------------------ | -------------------------------------- |
| Migraciones versionadas  | PASS        | `prisma migrate deploy` en PostgreSQL real | Permisos y tarea única de release      |
| PostgreSQL real          | PASS        | Integración y E2E Testcontainers           | Backups, HA y capacidad                |
| Redis/BullMQ real        | PASS        | Queue, worker, retry y cleanup reales      | HA y persistencia administrada         |
| Webhook HMAC/raw body    | PASS        | E2E HTTP real                              | Canonicalización en ingress            |
| Replay/idempotencia      | PASS        | Duplicado secuencial y concurrente         | Diseño multi-región                    |
| Outbox y recuperación    | PASS        | Reclamo, retorno y stale recovery          | Alertas operativas                     |
| Lock distribuido         | PASS        | Adquisición, renovación y liberación       | Disponibilidad Redis                   |
| Jira/GitHub/LLM HTTP     | PASS        | Adaptadores reales contra mock HTTP        | Evolución de APIs                      |
| Deduplicación de PR      | PASS        | Reconciliación de PR abierto               | Política para PR cerrado/reabierto     |
| Clasificación de errores | PASS        | Unitarias y E2E con HTTP 503               | Headers específicos del proveedor      |
| Redacción de logs        | PARCIAL     | Tests de sanitización                      | Validar pipeline central               |
| Seguridad API admin      | PARCIAL     | Guard, validación y rate limit             | Sustituir API key por identidad fuerte |
| Imagen Docker            | PASS        | Build certificado como usuario `app`       | Escaneo continuo de registro           |
| CI                       | CONFIGURADO | Workflow versionado                        | Aplicar protección de rama             |
| Backups y restauración   | PENDIENTE   | Responsabilidad de despliegue              | Pérdida de datos                       |
| Gestión de secretos      | PENDIENTE   | Frontera por variables documentada         | Exposición/rotación                    |
| Monitorización y alertas | PENDIENTE   | Logs estructurados                         | Demora en detección                    |
| Capacidad y resiliencia  | PENDIENTE   | No certificada para producción             | Saturación y caída zonal               |
| Revisión de seguridad    | PENDIENTE   | Sin pentest del despliegue                 | Riesgo no identificado                 |

Antes del GO de producción deben cerrarse todos los controles pendientes,
aceptarse formalmente los riesgos parciales y repetir la certificación en el
entorno objetivo.
