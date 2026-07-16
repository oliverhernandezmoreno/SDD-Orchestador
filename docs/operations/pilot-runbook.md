# Runbook del piloto controlado

## Alcance

- Un proyecto Jira y un repositorio GitHub.
- Historias no críticas y volumen bajo.
- Revisión humana obligatoria por product owner y tech lead.
- Sin auto-merge, generación de código ni tráfico productivo.

## Preparación

Configura variables de entorno y credenciales de cuentas técnicas; estados,
transiciones y campos Jira; GitHub App o token temporal; repositorio y rama
base; proveedor/modelo LLM; PostgreSQL y Redis. Aplica mínimo privilegio, límites
de costo, rotación y respaldo previo del repositorio.

## Checklist de inicio

- [ ] Servicios disponibles.
- [ ] Migraciones aplicadas.
- [ ] Health checks PASS.
- [ ] Webhook firmado validado.
- [ ] Jira accesible.
- [ ] GitHub accesible.
- [ ] LLM accesible.
- [ ] Repositorio respaldado.
- [ ] Product owner asignado.
- [ ] Tech lead asignado.

## Operación

1. Completa la historia y muévela a `Ready for Spec`.
2. Confirma respuesta `202` y consulta la ejecución por API administrativa.
3. Revisa estado, auditoría y comentarios Jira.
4. Si queda `BLOCKED`, completa los campos indicados y genera un nuevo evento.
5. Si un fallo es temporal, observa el retry BullMQ; no dupliques manualmente el
   evento mientras exista una ejecución activa.
6. Revisa todos los artefactos del PR. Solo humanos autorizados pueden aprobar o
   fusionar.
7. Para errores no recuperables, registra issue key, execution/correlation ID y
   código sanitizado; consulta [troubleshooting](troubleshooting.md).

## Rollback

1. Desactiva Jira Automation.
2. Detén el worker y evita nuevo procesamiento.
3. Mantén la API en modo consulta solo si no aumenta el riesgo.
4. Revoca credenciales y cierra PR no aprobados.
5. Devuelve la historia al estado anterior mediante el procedimiento Jira
   acordado.
6. Preserva base de datos, outbox y logs sanitizados para investigación.

## Criterios de detención

Detén inmediatamente ante PR duplicados, pérdida de eventos, transiciones
incorrectas, exposición de secretos, errores repetidos, costo LLM fuera del
límite, especificaciones de baja calidad o incumplimiento de trazabilidad.
