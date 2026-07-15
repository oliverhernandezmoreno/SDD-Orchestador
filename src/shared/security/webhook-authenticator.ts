import { createHmac, timingSafeEqual } from 'node:crypto';
import { InvalidWebhookSignatureError, WebhookReplayError } from '../errors/app.error';
export interface WebhookAuthenticationInput {
  rawBody: Buffer;
  timestamp?: string;
  signature?: string;
  authorization?: string;
  now?: Date;
}
export class WebhookAuthenticator {
  public constructor(
    private readonly secret: string,
    private readonly mode: 'hmac' | 'bearer',
    private readonly toleranceSeconds: number,
  ) {}
  public verify(input: WebhookAuthenticationInput): void {
    if (this.mode === 'bearer') return this.verifyBearer(input.authorization);
    if (!input.timestamp || !/^\d+$/.test(input.timestamp))
      throw new InvalidWebhookSignatureError();
    const timestampMs = Number(input.timestamp) * 1000;
    const now = (input.now ?? new Date()).getTime();
    if (Math.abs(now - timestampMs) > this.toleranceSeconds * 1000) throw new WebhookReplayError();
    if (!input.signature) throw new InvalidWebhookSignatureError();
    const expected = createHmac('sha256', this.secret)
      .update(input.timestamp)
      .update('.')
      .update(input.rawBody)
      .digest('hex');
    const supplied = input.signature.replace(/^sha256=/, '');
    const a = Buffer.from(expected, 'hex');
    const b = Buffer.from(supplied, 'hex');
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw new InvalidWebhookSignatureError();
  }
  private verifyBearer(header?: string): void {
    const expected = Buffer.from(`Bearer ${this.secret}`);
    const supplied = Buffer.from(header ?? '');
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied))
      throw new InvalidWebhookSignatureError();
  }
}
