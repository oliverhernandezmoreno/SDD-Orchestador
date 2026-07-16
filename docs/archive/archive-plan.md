# Plan de archivo de la línea base certificada

Fecha de inspección: 16 de julio de 2026.

## Estado actual

- Proyecto: SDD Orchestrator.
- Versión objetivo: `v0.1.0-pilot`.
- Decisión técnica vigente: **GO para piloto controlado**.
- Estado productivo: no aprobado.
- Rama: `main`.
- HEAD inspeccionado: `32907c20f7edd0edeec86df476dab07d831e70ed`.
- El working tree contiene únicamente cambios documentales realizados para
  traducir y actualizar la documentación; no hay cambios funcionales pendientes
  en esta fase de archivo.
- `git diff --check` inicial: PASS.

## Hallazgos

- Existe documentación de arquitectura, setup, operación, calidad,
  certificación y cinco ADR, actualmente en una estructura plana.
- Existen reportes vigentes de certificación y auditoría E2E, además de dos
  documentos históricos debidamente identificados.
- No existen `CHANGELOG.md`, `RELEASE_NOTES.md`, `ROADMAP.md`,
  `CONTRIBUTING.md`, `SECURITY.md` ni un índice general de `docs/`.
- No existe licencia. No se seleccionará una automáticamente.
- `controlado.sh` está versionado y contiene la secuencia de certificación; se
  conservará como helper técnico, no como archivo temporal.
- `node_modules/`, `dist/` y `coverage/` existen localmente y están ignorados.
  Son artefactos regenerables y no se versionarán.
- No se encontraron enlaces Markdown locales absolutos.
- No se encontraron marcadores TODO/FIXME funcionales.
- El secret scan encontró nombres de variables, placeholders, credenciales
  locales de Compose y valores ficticios de tests; no se observó un secreto real
  versionado.
- El tag `v0.1.0-pilot` ya existe, pero apunta a
  `192268019570e81434a8b8d0f9d77903f6876237`, mientras el HEAD certificado es
  `32907c20f7edd0edeec86df476dab07d831e70ed`. No se moverá ni eliminará el tag
  automáticamente.

## Cambios propuestos

1. Crear una navegación documental mediante `docs/README.md`.
2. Reubicar documentos, sin duplicarlos, bajo `architecture/`, `setup/`,
   `operations/`, `quality/`, `certification/` y `archive/`.
3. Mantener los cinco ADR y añadir su índice, conservando sus decisiones.
4. Actualizar todos los enlaces relativos afectados por los movimientos.
5. Crear los documentos de release, contribución, seguridad, roadmap y decisión
   pendiente de licencia.
6. Crear runbook del piloto, resumen de certificación, versión archivada,
   limitaciones conocidas y reporte final del archivo.
7. Ampliar `.gitignore` solo con patrones operativos solicitados, sin ignorar
   migraciones ni fixtures.
8. Ejecutar la certificación completa y verificar cleanup Docker.

## Archivos que se conservarán

- Todo `src/`, `prisma/`, `test/`, `.github/`, configuración y contratos.
- `README.md`, actualizado como entrada principal.
- Toda evidencia de certificación y baseline histórico.
- Los cinco ADR existentes.
- `controlado.sh`, Dockerfile, Compose, lockfile y `.env.example`.

## Archivos que se reorganizarán

- Arquitectura y esquema hacia `docs/architecture/`.
- Desarrollo/configuración hacia `docs/setup/`.
- Despliegue, recuperación y troubleshooting hacia `docs/operations/`.
- Seguridad técnica, pruebas, outbox, lock y mocks hacia `docs/quality/`.
- Reportes y análisis hacia `docs/certification/`.
- Plan inicial y baseline histórico hacia `docs/archive/`.

Los nombres ADR se conservarán para no reescribir decisiones válidas; cualquier
renombrado será mecánico y quedará registrado.

## Riesgos

- Enlaces relativos rotos durante la reorganización.
- Confusión entre la evidencia histórica y el estado vigente.
- Tag existente asociado al commit incorrecto para la línea base que se desea
  archivar.
- Reconstruir la imagen puede producir un ID distinto aunque el contenido fuente
  no cambie.
- Tres vulnerabilidades moderadas reportadas por la instalación de dependencias.

## Validaciones finales

- Revisión automática de enlaces locales.
- Secret scan sanitizado.
- `npm ci`, formato, lint, typecheck, Prisma, unitarias, integración, E2E,
  coverage y build.
- `docker build -t sdd-orchestrator:pilot .` e inspección de imagen.
- Inventario de contenedores y redes antes/después.
- `git diff --check` y confirmación de que no se modificó código funcional.
- Reporte de archivo con decisión `ARCHIVO COMPLETADO` o `ARCHIVO INCOMPLETO`.
