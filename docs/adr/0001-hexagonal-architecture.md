# ADR 0001: Hexagonal architecture

Accepted. Domain/application policy depends on ports; NestJS, Prisma and remote
protocols remain adapters. This enables deterministic tests and provider swaps.
