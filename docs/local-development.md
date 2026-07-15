# Local development

Copy `.env.example`, start PostgreSQL and Redis, run `npm ci`, Prisma generation
and migration deploy, then start API and worker in separate terminals. External
adapters should be exercised against local mock HTTP servers in automated tests.
Do not use production Jira/GitHub projects for tests.
