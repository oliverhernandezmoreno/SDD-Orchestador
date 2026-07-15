# ADR 0003: Structured LLM output

Accepted. The provider returns one JSON object; Zod plus semantic validation is
mandatory before deterministic Markdown rendering. Invalid output gets one
corrective retry.
