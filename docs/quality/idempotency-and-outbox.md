# Idempotencia y outbox transaccional

La aceptación del webhook ejecuta una sola transacción Prisma que crea
`WebhookEvent`, la ejecución inicial, un registro de auditoría y un
`OutboxEvent` único. Las restricciones sobre el ID externo y el agregado de
outbox resuelven duplicados secuenciales y concurrentes.

El dispatcher reclama filas pendientes con `FOR UPDATE SKIP LOCKED`, cambia su
estado a `PROCESSING`, publica un job BullMQ con ID determinista y las marca
`PROCESSED`. Si Redis falla, la fila vuelve a `PENDING` con demora exponencial
acotada. Las reclamaciones con más de cinco minutos se recuperan tras una caída.
Si la publicación funcionó pero falló su confirmación, el ID determinista de
BullMQ impide un segundo job funcional.

Las claves únicas de historia/versión y la consulta de pull requests abiertos
protegen los efectos posteriores. Antes de crear una rama, un reintento busca y
reconcilia un PR existente.

El E2E concurrente confirma que dos webhooks idénticos simultáneos producen una
sola recepción, ejecución, fila de outbox, especificación, llamada LLM y PR.
