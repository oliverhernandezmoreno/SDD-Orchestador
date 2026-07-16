# Desarrollo local

1. Copia `.env.example` a `.env` y completa las integraciones.
2. Inicia PostgreSQL 16 y Redis 7.
3. Instala dependencias y prepara Prisma:

```bash
npm ci
npm run prisma:generate
npm run prisma:migrate:deploy
```

4. Inicia API y worker en terminales separadas:

```bash
npm run start:dev
npm run start:worker
```

Como alternativa, `docker compose up --build` levanta toda la composición. No
uses proyectos Jira o GitHub productivos en pruebas. Los tests automatizados
utilizan servidores HTTP locales controlados y Testcontainers desechables.

Para validar antes de entregar cambios, ejecuta la secuencia de calidad indicada
en el [README](../../README.md#validación).
