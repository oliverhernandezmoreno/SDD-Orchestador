# Lock distribuido

Cada historia usa un lock Redis mediante `SET key token NX PX ttl`. El token de
propiedad es aleatorio y evita que una ejecución libere o renueve el lock de
otra.

La liberación y renovación se implementan con scripts Lua de comparación y
eliminación/expiración. La orquestación renueva aproximadamente cada tercio del
TTL, limpia el temporizador y libera el lock en `finally`, tanto en éxito como
en error o historia bloqueada.

Las pruebas con Redis Testcontainers verifican adquisición, exclusión,
propiedad, expiración, renovación y liberación real.
