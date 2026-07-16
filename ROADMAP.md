# Roadmap

Este documento expresa dirección y no compromete fechas, alcance ni recursos.

## v0.1.0-pilot — Cerrada

- MVP certificado del flujo Jira → SDD → GitHub.
- Revisión humana obligatoria, sin generación de código ni auto-merge.

## v0.2.0 — Piloto real

- Integración con un proyecto Jira y repositorio GitHub controlados.
- GitHub App real y credenciales gestionadas de forma segura.
- Métricas, alertas básicas y dashboard técnico mínimo.
- Runbook de soporte validado con historias no críticas.

## v0.3.0 — Multi-project

- Configuración por proyecto y mapeos de workflow.
- Múltiples repositorios y plantillas SDD configurables.
- Gestión explícita de versiones de prompts.

## v0.4.0 — Producto SaaS

- Multi-tenancy, organizaciones, usuarios y límites.
- OAuth Jira e instalación GitHub App.
- Panel administrativo y auditoría por tenant.

## v1.0.0 — Candidato productivo

- Secret manager y observabilidad completa.
- Backups/restauración probados y alta disponibilidad.
- Pruebas de carga, SAST, DAST y revisión independiente.
- Runbooks, disaster recovery, SLO y SLA.

Kubernetes o microservicios solo se evaluarán si existe una necesidad
operacional demostrada.
