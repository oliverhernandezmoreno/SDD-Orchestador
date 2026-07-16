# Configuración de Jira

Crea los estados configurados y transiciones explícitas desde `Ready for Spec`
hacia `Spec Processing`, `Spec Blocked` y `Spec Error`, y desde
`Spec Processing` hacia `Spec Review` y `Spec Error`.

Concede a la identidad de automatización únicamente permisos para leer
historias, comentar, ejecutar transiciones y editar los campos configurados.
Declara los IDs de campos personalizados en `.env`.

En Jira Automation configura:

1. Trigger **Work item transitioned → Ready for Spec**.
2. Condición **Issue type = Story**.
3. Acción HTTP `POST /api/v1/webhooks/jira`.

Usa preferentemente un intermediario capaz de calcular HMAC. Si el tenant no
puede hacerlo, selecciona explícitamente bearer con
`WEBHOOK_AUTH_MODE=bearer`, envía `Authorization: Bearer <secret>`, rota el
secreto y restringe el ingreso.

```json
{
  "eventId": "{{issue.id}}-{{issue.updated.millis}}",
  "issueId": "{{issue.id}}",
  "issueKey": "{{issue.key}}",
  "projectKey": "{{issue.project.key}}",
  "fromStatus": "{{changelog.status.fromString}}",
  "toStatus": "{{changelog.status.toString}}",
  "updatedAt": "{{issue.updated}}"
}
```

Valida los smart values en el tenant Jira Cloud real. Las transiciones ausentes
se auditan como `JIRA_TRANSITION_NOT_AVAILABLE`; comprueba nombres de destino y
permisos del actor sobre el workflow.
