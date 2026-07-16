# Changelog

Todos los cambios relevantes del proyecto se documentan en este archivo. El
formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el
proyecto usa versionado semántico.

## [Unreleased]

### Planificado

- Integraciones reales y controladas para piloto.
- Observabilidad y alertas operacionales.
- Gestión productiva de secretos.
- Pruebas de carga.
- Operación multi-tenant.

## [0.1.0-pilot] - 2026-07-16

### Añadido

- Webhook Jira con HMAC raw body y protección contra replay.
- Persistencia PostgreSQL y outbox transaccional.
- Procesamiento BullMQ y lock distribuido Redis.
- Definition of Ready determinista.
- Generación SDD estructurada y renderizado Markdown.
- Adaptadores Jira, GitHub y LLM.
- Pull requests documentales, comentarios y transiciones Jira.
- Retry tipado para errores recuperables, auditoría y API administrativa.
- Docker, CI, Testcontainers, mock HTTP y E2E integrales.

### Seguridad

- Rate limiting y validación de entradas.
- Redacción de secretos y usuario Docker runtime sin privilegios (`app`).
- API key administrativa como frontera temporal del MVP.

### Calidad

- 32 pruebas unitarias, 28 de integración y 15 E2E.
- 97,59% de statements y 84,12% de branches.

### Limitaciones conocidas

- No certificado para producción.
- Tres vulnerabilidades moderadas reportadas durante `npm ci`.
- Sin monitoreo productivo, backups certificados, pruebas de carga ni alta
  disponibilidad.

[Unreleased]: https://github.com/oliverhernandezmoreno/SDD-Orchestador/compare/v0.1.0-pilot...HEAD
[0.1.0-pilot]: https://github.com/oliverhernandezmoreno/SDD-Orchestador/releases/tag/v0.1.0-pilot
