# Análisis histórico de brechas de hardening del MVP

> Baseline histórico capturado el 15 de julio de 2026. Las brechas técnicas de
> este documento impulsaron el hardening posterior; no representa el estado
> certificado actual.

## Brechas detectadas originalmente

| Brecha inicial                        | Riesgo                                | Cierre aplicado                       |
| ------------------------------------- | ------------------------------------- | ------------------------------------- |
| Sin pruebas PostgreSQL Testcontainers | Esquema y concurrencia no verificados | Integración real con migraciones      |
| Sin pruebas Redis/BullMQ              | Retry y limpieza no verificados       | Queue, worker, events y lock reales   |
| Sin pruebas HTTP de adaptadores       | Regresión de contratos                | Servidor HTTP local controlado        |
| Ventana persistir-encolar             | Webhook aceptado podía quedar varado  | Outbox transaccional recuperable      |
| Asignación `max+1`                    | Colisión concurrente                  | Protección transaccional y unicidad   |
| Lock sin renovación                   | Procesamiento concurrente largo       | Renovación por token y cleanup        |
| Sin reconciliación de PR              | Duplicado tras éxito remoto           | Búsqueda de PR abierto                |
| Límites HTTP sin aplicar              | Abuso y agotamiento                   | Tamaño, validación y rate limit Redis |
| Correlation ID débil                  | Inyección en logs                     | Caracteres y longitud acotados        |
| Retry distribuido                     | Tormentas o pérdida de trabajo        | Política tipada centralizada          |
| Redacción incompleta                  | Exposición de credenciales            | Sanitización ampliada                 |
| Sin E2E realista                      | Garantías no demostradas              | Cuatro workflows integrales           |

## Estado posterior

La certificación del 16 de julio de 2026 confirmó 32/32 pruebas unitarias,
28/28 de integración y 15/15 E2E, sin recursos Docker huérfanos. Persisten
responsabilidades operativas de despliegue: backups, gestión de secretos,
observabilidad, identidad fuerte para administración y validación específica de
campos ADF de Jira.
