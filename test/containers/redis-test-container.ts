import { GenericContainer, StartedTestContainer, Wait } from 'testcontainers';

export interface StartedRedis {
  container: StartedTestContainer;
  host: string;
  port: number;
}

export async function startRedis(): Promise<StartedRedis> {
  const container = await new GenericContainer('redis:7-alpine')
    .withExposedPorts(6379)
    .withWaitStrategy(Wait.forLogMessage(/Ready to accept connections/))
    .start();
  return { container, host: container.getHost(), port: container.getMappedPort(6379) };
}
