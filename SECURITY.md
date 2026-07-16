# Política de seguridad

## Versiones soportadas

| Versión       | Soporte                                        |
| ------------- | ---------------------------------------------- |
| `0.1.0-pilot` | Solo piloto controlado; sin soporte productivo |
| Otras         | No soportadas                                  |

## Reporte de vulnerabilidades

No publiques vulnerabilidades, secretos ni datos sensibles en issues públicos.
El canal privado todavía debe definirse:

```text
SECURITY_CONTACT_TO_BE_DEFINED
```

Hasta definirlo, detén el uso afectado, conserva evidencia sanitizada y coordina
privadamente con el propietario del repositorio.

## Credenciales

- Rota inmediatamente toda credencial expuesta.
- Usa cuentas técnicas Jira con mínimo privilegio y tokens revocables.
- Guarda claves privadas GitHub App en un secret manager; no en archivos o logs.
- Usa installation tokens efímeros cuando sea posible.
- Protege las API keys LLM con control de acceso, límites de costo y rotación.
- No versionar `.env`; `.env.example` contiene solo placeholders.

## Logs y dependencias

Los logs deben permanecer estructurados y sanitizados; no registres headers de
autorización, cookies, firmas, prompts con secretos ni cuerpos sensibles. La
línea base reportó tres vulnerabilidades moderadas durante `npm ci` y ninguna
crítica. Deben revisarse sin aplicar actualizaciones forzadas o rompientes sin
pruebas.

## Alcance

La certificación cubre controles técnicos del piloto: HMAC raw body, replay,
rate limit, redacción, API key administrativa, idempotencia y runtime Docker no
root. No cubre pentest, threat model del entorno, DAST, operación multi-tenant,
HA, disaster recovery ni aprobación productiva.
