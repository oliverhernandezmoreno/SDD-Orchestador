# Recuperación ante fallos

- Si Redis no está disponible al recibir el webhook, la fila de outbox ya
  confirmada permanece pendiente.
- Si el dispatcher cae después de reclamar un evento, las filas `PROCESSING`
  antiguas vuelven a `PENDING`.
- Una entrega duplicada es absorbida por claves únicas PostgreSQL e IDs
  deterministas de BullMQ.
- Si el pull request se creó antes de persistir el resultado local, el reintento
  consulta el PR abierto por head/base y reconcilia en lugar de duplicarlo.
- Timeout, HTTP 429 y HTTP 500/502/503/504 son errores temporales reintentables.
  Autenticación, validación, 404 y fallo de DoR no se reintentan.
- Un estado Jira obsoleto o un hash de entrada sin cambios se audita como
  omitido y no produce efectos en LLM o GitHub.
- El worker solo marca el webhook como procesado después de completar el caso de
  uso. Al reintentar, limpia el error temporal previo.

El E2E recuperable demuestra un HTTP 503 del LLM seguido de retry BullMQ real y
estado final exitoso sin persistencia duplicada.
