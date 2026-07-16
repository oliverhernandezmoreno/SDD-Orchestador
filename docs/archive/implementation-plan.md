# Plan de implementación

> Documento histórico. Describe el plan inicial del 15 de julio de 2026; no es
> el estado actual. Para el resultado vigente consulta el
> [reporte final de certificación](../certification/final-certification-report.md).

## Decisiones iniciales

1. Los módulos NestJS serían raíces de composición; dominio y aplicación no
   importarían NestJS, Prisma, Jira, GitHub, Redis ni el proveedor LLM.
2. Zod validaría entorno, contratos HTTP y salida estructurada del LLM.
3. PostgreSQL proporcionaría idempotencia durable y asignación atómica de
   versiones; BullMQ proporcionaría entrega y reintentos.
4. Los locks Redis usarían tokens de propiedad y scripts Lua para liberar y
   renovar de forma segura.
5. API y worker usarían la misma imagen con entry points separados.
6. Axios quedaría encapsulado con timeouts y retry limitado a fallos temporales.
7. Jira y GitHub se tratarían como fuentes no confiables. El LLM recibiría datos
   acotados, devolvería JSON y su salida pasaría validación estructural,
   semántica y renderizado determinista.

## Orden de trabajo original

```text
base/configuración -> dominio/persistencia -> webhook/cola -> Jira/DoR
-> LLM/validación -> renderizado/GitHub -> API de administración
-> documentación -> hardening -> certificación completa
```

El plan fue ejecutado y posteriormente complementado con outbox transaccional,
locks renovables, pruebas Testcontainers y cuatro E2E de workflow integral.
