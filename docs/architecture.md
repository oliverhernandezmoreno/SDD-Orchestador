# Architecture

```mermaid
flowchart LR
  Jira --> API[Webhook API]
  API --> DB[(PostgreSQL)]
  API --> Q[(BullMQ/Redis)]
  Q --> W[Worker]
  W --> Jira
  W --> LLM
  W --> GH[GitHub PR]
```

```mermaid
sequenceDiagram
  Jira->>API: signed webhook
  API->>DB: insert event uniquely
  API->>Q: deterministic job ID
  API-->>Jira: 202 Accepted
  Q->>W: generate-specification
  W->>Jira: issue + available transitions
  W->>W: DoR + hash
  W->>LLM: bounded untrusted data
  LLM-->>W: structured JSON
  W->>W: schema + semantic validation + render
  W->>GH: branch, docs, PR
  W->>Jira: comment + Spec Review
```

```mermaid
sequenceDiagram
  W->>Jira: load incomplete issue
  W->>W: deterministic DoR fails
  W->>DB: execution BLOCKED
  W->>Jira: missing information comment
  W->>Jira: resolve transition to Spec Blocked
```

```mermaid
erDiagram
  WebhookEvent { string externalEventId UK }
  SddExecution { string eventId UK string inputHash }
  Specification { string issueKey int version }
  GeneratedArtifact { string path string contentHash }
  AuditLog { string correlationId string action }
  SddExecution ||--o| Specification : produces
  Specification ||--o{ GeneratedArtifact : contains
  SddExecution ||--o{ AuditLog : records
```

Ports isolate Jira, GitHub, LLM, persistence, auditing and locking. Application
orchestration contains workflow policy; adapters contain protocols. Failures
are safe: external success is never claimed when a required transition fails.
