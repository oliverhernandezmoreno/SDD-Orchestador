# Seguridad

## Webhook

HMAC usa el cuerpo raw exacto, comparación en tiempo constante y tolerancia
simétrica para timestamps pasados y futuros. La unicidad PostgreSQL previene
replay funcional. El controlador exige JSON, limita el tamaño y aplica rate
limit de ventana fija respaldado por Redis. Los correlation IDs aceptan solo un
conjunto de caracteres seguro y longitud acotada.

## Administración

Los endpoints administrativos requieren exactamente el header `X-API-Key`,
comparación constante, rate limit Redis y filtros validados/paginados. Es una
frontera de MVP; antes de multi-tenancy debe sustituirse por identidad de
workload o usuario, autorización granular y trazabilidad por actor.

## Datos y proveedores

Pino redacta authorization, API key, firma, cookie y set-cookie. La sanitización
recursiva cubre tokens, secretos, passwords y claves privadas. El contenido de
Jira se trata como dato no confiable, se acota y se separa de las instrucciones
del LLM. La salida LLM debe superar validación estructural y semántica.

Usa gestor de secretos, rotación, TLS, mínimo privilegio, allowlists de salida,
protección de ramas, backups cifrados y auditoría centralizada. No registres
cuerpos o credenciales sin sanitización.

La certificación del piloto no sustituye pentesting, threat modeling específico
del despliegue, escaneo de imagen en registro ni revisión de seguridad de
producción.
