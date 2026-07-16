# SDD Orchestrator v0.1.0-pilot

Fecha de archivo: 16 de julio de 2026.

## Objetivo

Establecer una línea base verificable para un piloto controlado del flujo Jira →
SDD → GitHub antes de conectar proyectos y credenciales reales o incorporar
nuevas funcionalidades.

## Capacidades

La release recibe webhooks Jira autenticados, garantiza recepción idempotente,
publica trabajo mediante outbox y BullMQ, serializa cada historia con un lock
Redis, evalúa DoR, genera y valida una especificación estructurada, publica once
artefactos Markdown en un PR y actualiza Jira. Mantiene auditoría y consultas
administrativas. No genera código ni fusiona pull requests.

## Arquitectura resumida

NestJS compone casos de uso y puertos hexagonales. PostgreSQL/Prisma conserva el
estado y la outbox; Redis/BullMQ gestiona entrega, retry y exclusión distribuida.
Jira, GitHub y LLM son adaptadores HTTP. API y worker comparten imagen con entry
points independientes.

## Workflows certificados

1. Historia válida hasta `Spec Review`.
2. Historia incompleta hasta `Spec Blocked`, sin LLM/GitHub.
3. Webhook duplicado concurrente sin efectos duplicados.
4. Fallo HTTP temporal recuperado mediante retry BullMQ real.

## Evidencia de calidad

- Unitarias: 32/32.
- Integración: 28/28.
- E2E: 15/15.
- Coverage: 97,59% statements y 84,12% branches.
- Formato, lint, tipos, Prisma, build NestJS y Docker: PASS.
- Cleanup Testcontainers y salida natural de procesos: PASS.

## Imagen Docker certificada

```text
Docker image: sdd-orchestrator:pilot
Image ID: sha256:6d0ad68e067e12dba5d6bc766f3883feb5cd6362820dd0ced03baa9f723bb095
Runtime user: app
```

El image ID puede cambiar al reconstruir la imagen por metadata o capas de
dependencias, incluso usando el mismo código fuente.

## Limitaciones y riesgos residuales

No existe aprobación productiva. Faltan gestión productiva de secretos,
monitorización, alertas, backup/restore validado, pruebas de carga, alta
disponibilidad, disaster recovery y evaluación independiente de seguridad.
`npm ci` reportó tres vulnerabilidades moderadas. El piloto aún no se validó
contra Jira real ni una instalación GitHub App real.

## Instrucciones para el piloto

Usa un proyecto Jira, un repositorio y solo historias no críticas. Limita el
volumen, asigna product owner y tech lead, prohíbe auto-merge y conserva revisión
humana obligatoria. Sigue el [runbook](docs/operations/pilot-runbook.md).

## Rollback

1. Desactiva Jira Automation para detener nuevos eventos.
2. Detén el worker y conserva la API solo para consulta si es seguro.
3. Revoca credenciales Jira, GitHub y LLM.
4. Cierra PR no aprobados y devuelve las historias al estado acordado.
5. Conserva PostgreSQL y auditoría para análisis; restaura solo con un
   procedimiento validado.

## Criterios para abandonar el piloto

Detén el piloto ante pérdida de eventos, duplicación de PR, transición
incorrecta, exposición de secretos, fallos repetitivos, costos LLM fuera del
límite, baja calidad sostenida o pérdida de trazabilidad.

## Próximos pasos

Cerrar las limitaciones del piloto, corregir la trazabilidad del tag existente,
conectar integraciones controladas, añadir observabilidad y repetir la
certificación antes de ampliar alcance. Consulta el [roadmap](ROADMAP.md).
