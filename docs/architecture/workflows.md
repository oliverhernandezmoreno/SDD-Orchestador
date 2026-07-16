# Workflows

## Historia válida

```text
Ready for Spec -> webhook firmado -> transacción + outbox -> job BullMQ
-> lock de historia -> contexto Jira -> DoR válida -> LLM estructurado
-> validación -> artefactos Markdown -> PR -> comentario -> Spec Review
```

## Historia bloqueada

```text
Ready for Spec -> contexto Jira -> DoR inválida -> auditoría
-> comentario con faltantes -> Spec Blocked
```

No se llama a LLM ni GitHub cuando falla DoR.

## Duplicado concurrente

Dos solicitudes idénticas pueden llegar a la vez. La transacción PostgreSQL,
las claves únicas, el evento outbox, el job ID determinista y el lock garantizan
un único efecto funcional.

## Fallo temporal

Timeout, 429 y 500/502/503/504 se clasifican como recuperables. BullMQ reintenta
con backoff. El estado temporal previo se limpia al reiniciar y las defensas de
idempotencia evitan artefactos o PR duplicados.
