# Solución de problemas

- **Error Zod al iniciar:** completa la variable de entorno indicada; el
  arranque falla deliberadamente ante configuración inválida.
- **Webhook 401:** verifica bytes raw exactos, timestamp en segundos Unix,
  tolerancia temporal y secreto compartido.
- **Respuesta de duplicado:** es comportamiento idempotente esperado; consulta
  la ejecución original.
- **Transición Jira no disponible:** crea o autoriza una transición cuyo destino
  coincida exactamente con el estado configurado.
- **Job detenido:** revisa Redis, el estado de BullMQ y el TTL del lock. El
  worker solo renueva y libera su propio token.
- **Conflicto de rama:** conserva los cambios humanos y usa una nueva versión
  administrada; no sobrescribas trabajo manual.
- **Prisma `P1001` en tests:** confirma Docker activo y revisa la fase
  `e2e.postgres.ready`. El bootstrap publica el puerto dinámico, prueba
  `SELECT 1` y luego ejecuta migraciones.
- **Contenedores visibles justo al terminar:** Ryuk puede tardar unos segundos
  en cerrar. Observa su eliminación autónoma; no ocultes fugas con limpieza
  manual.
- **Rate limit inesperado:** verifica host/origen del cliente, TTL, máximo y
  conectividad Redis.
