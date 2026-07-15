import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { GenericContainer, StartedTestContainer, Wait } from 'testcontainers';

const execFileAsync = promisify(execFile);

export interface StartedPostgres {
  container: StartedTestContainer;
  databaseUrl: string;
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
  const databaseUrl = `postgresql://test:test@${container.getHost()}:${container.getMappedPort(5432)}/sdd_test`;
  await execFileAsync('npx', ['prisma', 'migrate', 'deploy'], {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
  return { container, databaseUrl };
}
