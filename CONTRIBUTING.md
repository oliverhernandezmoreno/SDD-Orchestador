# Contribución

## Requisitos e instalación

Usa Node.js 20+, npm y Docker Engine. Copia `.env.example`, instala con
`npm ci`, genera Prisma y aplica migraciones sobre una base local desechable.

## Flujo de trabajo

- Crea ramas `feature/`, `fix/`, `chore/`, `docs/`, `test/` o `release/`.
- Usa Conventional Commits: `feat:`, `fix:`, `test:`, `docs:`, `chore:` y
  `refactor:`.
- Aplica TDD para comportamiento nuevo o corregido: prueba roja, cambio mínimo y
  refactor con suite verde.
- No desarrolles nuevas funcionalidades sobre el tag archivado. Para la próxima
  fase se recomienda `git checkout -b develop/v0.2.0` desde una referencia
  certificada y corregida.

## Quality gates obligatorios

```bash
npm run format:check
npm run lint
npm run typecheck
npm run prisma:validate
npm run test:unit
npm run test:integration
npm run test:e2e
npm run test:coverage
npm run build
```

No reduzcas cobertura ni omitas pruebas sin justificación técnica documentada.
No uses `--forceExit`, `process.exit()` ni desactives Ryuk para ocultar fugas.

## Migraciones y secretos

Las migraciones son inmutables después de certificar: crea una nueva migración,
revisa SQL y valida `migrate deploy`; no uses `db push` como despliegue. Nunca
confirmes `.env`, tokens o claves. Usa placeholders en ejemplos y rota cualquier
credencial expuesta.

## Pull requests y ADR

Cada PR debe explicar propósito, riesgo, pruebas, migraciones y documentación.
Requiere revisión humana y gates verdes. Cambios de arquitectura, contratos,
persistencia o política de workflow exigen revisar o crear un ADR antes de
implementarse. Actualiza README, índices, changelog y runbooks cuando cambie el
comportamiento operativo.
