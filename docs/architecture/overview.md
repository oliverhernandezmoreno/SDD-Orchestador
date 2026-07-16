# Visión general de arquitectura

SDD Orchestrator es una aplicación modular NestJS con arquitectura hexagonal.
La API recibe y persiste webhooks rápidamente; un worker separado ejecuta el
workflow asíncrono. PostgreSQL aporta durabilidad e idempotencia, Redis/BullMQ
aporta entrega y exclusión distribuida, y adaptadores HTTP conectan Jira,
GitHub y el proveedor LLM.

```text
Jira -> API NestJS -> PostgreSQL/outbox -> BullMQ -> Worker
     -> Jira/DoR -> LLM -> validación -> GitHub PR -> Jira
```

El dominio y los casos de uso no dependen de frameworks ni proveedores. NestJS
es la raíz de composición y enlaza puertos con adaptadores. API y worker usan la
misma imagen, pero entry points independientes.

- [Componentes y responsabilidades](components.md)
- [Workflows certificados](workflows.md)
- [Modelo de datos](data-model.md)
- [Diagramas](diagrams.md)
- [ADR](../adr/README.md)
