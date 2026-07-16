# ADR 0002: BullMQ para procesamiento asíncrono

**Estado:** aceptada.

BullMQ proporciona entrega asíncrona respaldada por Redis, IDs de job
deterministas y retry exponencial. Así, la latencia del webhook no depende del
tiempo de Jira, GitHub o el proveedor LLM.
