import { execFile } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { GenericContainer, StartedTestContainer, Wait } from 'testcontainers';

const execFileAsync = promisify(execFile);

export interface StartedPostgres {
  container: StartedTestContainer;
  databaseUrl: string;
  host: string;
  port: number;
  database: string;
  containerId: string;
}

export interface PreparedPostgres {
  readinessAttempts: number;
  readinessDurationMs: number;
  migrationStdout: string;
}

export async function startPostgres(): Promise<StartedPostgres> {
  const container = await new GenericContainer('postgres:16-alpine')
    .withEnvironment({
      POSTGRES_USER: 'test',
      POSTGRES_PASSWORD: 'test',
      POSTGRES_DB: 'sdd_test',
    })
    .withExposedPorts(5432)
    .withWaitStrategy(Wait.forLogMessage(/database system is ready to accept connections/))
    .start();
  const host = container.getHost();
  const port = container.getMappedPort(5432);
  const database = 'sdd_test';
  const databaseUrl = `postgresql://test:test@${host}:${port}/${database}`;
  return { container, databaseUrl, host, port, database, containerId: container.getId() };
}

export async function preparePostgres(postgres: StartedPostgres): Promise<PreparedPostgres> {
  const readiness = await waitForPostgres(postgres.databaseUrl);
  const prismaBinary = resolve(process.cwd(), 'node_modules', '.bin', 'prisma');
  const migration = await execFileAsync(prismaBinary, ['migrate', 'deploy'], {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: postgres.databaseUrl },
    encoding: 'utf8',
  });
  return {
    readinessAttempts: readiness.attempts,
    readinessDurationMs: readiness.durationMs,
    migrationStdout: migration.stdout,
  };
}

async function waitForPostgres(
  databaseUrl: string,
  timeoutMs = 15_000,
): Promise<{ attempts: number; durationMs: number }> {
  const startedAt = Date.now();
  let attempts = 0;
  let lastError: unknown;
  while (Date.now() - startedAt < timeoutMs) {
    attempts += 1;
    const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { attempts, durationMs: Date.now() - startedAt };
    } catch (error: unknown) {
      lastError = error;
    } finally {
      await prisma.$disconnect();
    }
    const backoffMs = Math.min(500, 50 * 2 ** Math.min(attempts - 1, 4));
    await new Promise((resolveDelay) => setTimeout(resolveDelay, backoffMs));
  }
  throw new Error(`PostgreSQL readiness failed after ${attempts} attempts`, {
    cause: lastError,
  });
}
