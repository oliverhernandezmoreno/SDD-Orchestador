# Recomendaciones de monitorización

Estas recomendaciones son requisitos de evolución; la línea base no incluye una
plataforma central de observabilidad.

## Métricas mínimas

- Webhooks aceptados, rechazados, duplicados y limitados.
- Profundidad/edad de outbox y jobs BullMQ por estado.
- Retries, jobs fallidos y duración del workflow.
- Locks no adquiridos, renovaciones fallidas y TTL agotado.
- Latencia/errores de Jira, GitHub y LLM.
- Ejecuciones por estado final y costo/uso LLM.
- Disponibilidad, conexiones y capacidad de PostgreSQL/Redis.

## Alertas mínimas

- Outbox pendiente o `PROCESSING` por encima del umbral.
- Jobs fallidos o retry sostenido.
- Health readiness fallido.
- Error de autenticación o rate limit anómalo.
- Transiciones Jira faltantes y PR duplicado detectado.
- Saturación de base/Redis, disco o conexiones.

Los logs deben conservar correlation ID, issue key, execution ID y acción, sin
secretos ni contenido sensible. Define retención, acceso y runbook para cada
alerta antes de ampliar el piloto.
