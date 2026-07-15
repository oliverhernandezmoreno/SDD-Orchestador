# Jira setup

Create the configured statuses and explicit transitions from Ready for Spec to
Spec Processing, Spec Blocked and Spec Error, and from Spec Processing to Spec
Review/Spec Error. Grant the automation identity issue read, comment, transition
and configured-field edit permissions only. Set custom field IDs in `.env`.

Jira Automation: trigger **Work item transitioned → Ready for Spec**, condition
Issue type = Story, then send POST `/api/v1/webhooks/jira` with JSON shown in the
README. Prefer an HMAC-capable intermediary. If the Jira tenant cannot calculate
HMAC, explicitly select bearer mode and send `Authorization: Bearer <secret>`.
Rotate that secret and restrict ingress. Example body smart values:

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

Validate smart values in the actual Jira Cloud tenant. Missing transitions are
audited as `JIRA_TRANSITION_NOT_AVAILABLE`; verify destination names and actor
workflow permissions.
