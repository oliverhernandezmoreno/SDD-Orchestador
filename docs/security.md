# Security

HMAC uses the exact raw body, constant-time comparison and symmetric past/future
timestamp tolerance. PostgreSQL uniqueness prevents replay. The controller
enforces JSON content type, configured payload size and Redis-backed fixed-window
rate limiting; ingress limits remain defense in depth. Correlation IDs accept
only a bounded safe character set.

Admin endpoints require the single `X-API-Key` header, constant-time comparison,
Redis rate limiting and validated/paginated filters. This remains an MVP boundary
and must become workload/user identity for multi-tenant operation.

Pino redacts authorization, API key, signature, cookie and set-cookie headers.
Recursive metadata sanitization covers tokens, secrets, passwords and private
keys. Jira text is bounded and marked untrusted. Use managed secret storage,
rotation, TLS, least privilege, egress allowlists and branch protection.
