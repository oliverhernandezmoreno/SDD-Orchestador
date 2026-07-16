# ADR 0003: Salida LLM estructurada

**Estado:** aceptada.

El proveedor devuelve un único objeto JSON. La validación Zod y semántica es
obligatoria antes del renderizado Markdown determinista. Una salida inválida
recibe como máximo un reintento correctivo.
