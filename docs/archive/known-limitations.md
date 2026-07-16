# Limitaciones conocidas

## Limitaciones del MVP

- No existe certificación productiva.
- La administración usa una API key compartida, no identidad granular.
- Sin frontend administrativo ni multi-tenancy.
- Sin generación automática de código por diseño.
- Mapeos ADF Jira pueden requerir adaptación por tenant.

## Riesgos operacionales

- Tres vulnerabilidades moderadas observadas durante instalación.
- Sin monitorización centralizada ni alertas operacionales.
- Sin gestión productiva de secretos.
- Sin backup/restore validado, alta disponibilidad o disaster recovery.
- Sin pruebas de carga ni evaluación independiente de seguridad.

## Pendientes del piloto

- Validación con un proyecto Jira real y no crítico.
- Validación con GitHub App real o token efímero controlado.
- Métricas, límites de costo LLM y runbook ejercitado.
- Definir canal privado de seguridad y responsables operativos.
- Corregir la trazabilidad del tag `v0.1.0-pilot` existente.

## Pendientes de producción

- Identidad/autorización fuerte y secret manager.
- Observabilidad completa, SLO/SLA y on-call.
- Backups, restauración, HA y disaster recovery probados.
- Pruebas de carga, SAST, DAST, pentest y revisión independiente.
- Capacidad, aislamiento multi-tenant y procedimientos de release/rollback.
