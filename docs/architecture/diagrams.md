# Diagramas

## Componentes

```mermaid
flowchart LR
  Jira --> API[API NestJS]
  API --> DB[(PostgreSQL)]
  DB --> O[Dispatcher outbox]
  O --> Q[(BullMQ / Redis)]
  Q --> W[Worker]
  W --> Jira
  W --> LLM
  W --> GH[GitHub PR]
```

## Secuencia válida

```mermaid
sequenceDiagram
  Jira->>API: webhook HMAC
  API->>DB: evento + ejecución + auditoría + outbox
  API-->>Jira: 202 Accepted
  DB->>W: outbox / BullMQ
  W->>Jira: contexto y transiciones
  W->>LLM: historia acotada
  LLM-->>W: JSON estructurado
  W->>GH: artefactos y PR
  W->>Jira: comentario y Spec Review
```

## Relaciones principales

```mermaid
erDiagram
  WebhookEvent ||--o| OutboxEvent : publica
  WebhookEvent ||--o| SddExecution : inicia
  SddExecution ||--o| Specification : produce
  Specification ||--o{ GeneratedArtifact : contiene
  SddExecution ||--o{ AuditLog : registra
```
