# Versión archivada

| Campo                      | Valor                                                                                        |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| Proyecto                   | SDD Orchestrator                                                                             |
| Versión archivada          | `v0.1.0-pilot`                                                                               |
| Fecha de archivo           | 16 de julio de 2026                                                                          |
| Decisión                   | **GO para piloto controlado**                                                                |
| Estado productivo          | No aprobado                                                                                  |
| Motivo                     | Establecer una línea base certificada antes de integraciones reales y nuevas funcionalidades |
| Rama inspeccionada         | `main`                                                                                       |
| Commit certificado en HEAD | `32907c20f7edd0edeec86df476dab07d831e70ed`                                                   |
| Imagen                     | `sdd-orchestrator:pilot`                                                                     |
| Image ID certificado       | `sha256:6d0ad68e067e12dba5d6bc766f3883feb5cd6362820dd0ced03baa9f723bb095`                    |
| Usuario runtime            | `app`                                                                                        |

## Estado del tag

El tag `v0.1.0-pilot` ya existía al iniciar el archivo, pero apunta a
`192268019570e81434a8b8d0f9d77903f6876237`, no al HEAD certificado indicado
arriba. No se movió, borró ni recreó automáticamente. Hasta corregir esta
trazabilidad mediante una decisión explícita del propietario, el commit SHA y
los reportes son la referencia técnica de la línea base.

## Evidencia

- Unitarias 32/32, integración 28/28 y E2E 15/15.
- Coverage: 97,59% statements y 84,12% branches.
- Formato, lint, tipos, Prisma, build, Docker y cleanup: PASS.
- [Resumen](../certification/certification-summary.md)
- [Reporte final](../certification/final-certification-report.md)
- [Auditoría E2E](../certification/e2e-bootstrap-audit.md)

## Riesgos conocidos

Consulta [limitaciones conocidas](known-limitations.md). Esta versión no tiene
aprobación productiva y el image ID puede cambiar al reconstruir.

## Condiciones para reabrir desarrollo

1. Resolver formalmente la referencia/tag de la línea base.
2. Crear una rama posterior, recomendada `develop/v0.2.0`.
3. Aprobar alcance, riesgos y ADR necesarios.
4. Mantener TDD, quality gates y documentación.
5. No modificar migraciones o evidencia de la versión archivada.
