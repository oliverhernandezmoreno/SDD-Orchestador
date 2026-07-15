# Implementation plan

## Current state

The target directory was empty on 2026-07-15. It is nested inside a parent Git
worktree containing unrelated user changes; this project never modifies them.
Available tooling: Node.js 22.22.3, npm 10.9.8 and Docker Engine 28.2.2. The
Docker Compose CLI plugin is not installed.

## Gaps

All application code, dependency metadata, persistence schema, migrations,
tests, containers, CI and operational documentation must be created.

## Initial decisions

1. NestJS modules are composition roots; domain and application code do not
   import NestJS, Prisma, Jira, GitHub, Redis or the LLM provider.
2. Zod validates environment, HTTP contracts and structured LLM output.
3. PostgreSQL provides durable event idempotency and atomic specification
   version allocation. BullMQ provides delivery retries; processing remains
   idempotent because external event IDs and execution event IDs are unique.
4. Redis locks use ownership tokens and compare-and-delete/renew Lua scripts.
5. API and worker use the same image but separate entry points.
6. External HTTP calls use an encapsulated Axios client with timeouts and
   retries limited to idempotent transient failures.
7. Jira and GitHub content is untrusted. The LLM receives bounded story data in
   an explicit data envelope, returns JSON only, and is followed by structural
   and semantic validation plus deterministic rendering.

## Work order

Base/configuration -> domain/persistence -> webhook/queue -> Jira/DoR -> LLM
and validation -> renderers/GitHub -> orchestration/admin API -> documentation,
hardening and full validation.
