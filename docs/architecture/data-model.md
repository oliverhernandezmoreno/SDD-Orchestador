# Modelo de datos y especificación

## Persistencia operacional

- `WebhookEvent`: evento externo único y estado de procesamiento.
- `OutboxEvent`: publicación durable y recuperable hacia BullMQ.
- `SddExecution`: ciclo de vida, hash de entrada, error y estado final.
- `Specification`: versión única por historia.
- `GeneratedArtifact`: ruta, contenido y hash de cada documento.
- `AuditLog`: acción trazable asociada a ejecución/correlación.

Las restricciones únicas protegen recepción, outbox y versionado. La asignación
y persistencia se realizan con PostgreSQL/Prisma real.

## Contrato de especificación

El esquema versionado está en
`src/domain/specification/generated-specification.schema.ts`. El LLM devuelve un
único objeto JSON. Los IDs usan `FR`, `AC`, `BR`, `NFR`, `TS`, `TASK`, `RISK` y
`Q`. La validación rechaza duplicados, referencias rotas, requisitos sin
criterios/trazabilidad, criterios sin pruebas e inconsistencia con la historia.

Solo después de validar estructura y semántica se renderizan once artefactos
Markdown deterministas.
