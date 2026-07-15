import { createServer, IncomingMessage, Server, ServerResponse } from 'node:http';

export interface RecordedRequest {
  method: string;
  url: string;
  headers: IncomingMessage['headers'];
  body: string;
}
export interface MockResponse {
  status?: number;
  headers?: Record<string, string>;
  body?: unknown;
  delayMs?: number;
}
export type MockHandler = (request: RecordedRequest) => MockResponse | Promise<MockResponse>;

export class MockHttpServer {
  public readonly requests: RecordedRequest[] = [];
  private server?: Server;
  private handler: MockHandler = () => ({ status: 404 });
  public baseUrl = '';

  public respondWith(handler: MockHandler): void {
    this.handler = handler;
  }
  public async start(): Promise<void> {
    this.server = createServer((request, response) => void this.handle(request, response));
    await new Promise<void>((resolve) => this.server?.listen(0, '127.0.0.1', resolve));
    const address = this.server.address();
    if (!address || typeof address === 'string') throw new Error('Mock server did not bind');
    this.baseUrl = `http://127.0.0.1:${address.port}`;
  }
  public async stop(): Promise<void> {
    if (!this.server) return;
    await new Promise<void>((resolve, reject) =>
      this.server?.close((error) => (error ? reject(error) : resolve())),
    );
  }
  private async handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk as Uint8Array));
    const recorded = {
      method: request.method ?? 'GET',
      url: request.url ?? '/',
      headers: request.headers,
      body: Buffer.concat(chunks).toString('utf8'),
    };
    this.requests.push(recorded);
    const result = await this.handler(recorded);
    if (result.delayMs) await new Promise((resolve) => setTimeout(resolve, result.delayMs));
    response.writeHead(result.status ?? 200, {
      'content-type': 'application/json',
      ...result.headers,
    });
    response.end(result.body === undefined ? '' : JSON.stringify(result.body));
  }
}
