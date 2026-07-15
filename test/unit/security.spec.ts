import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { WebhookAuthenticator } from '../../src/shared/security/webhook-authenticator';
import {
  InvalidWebhookSignatureError,
  WebhookReplayError,
} from '../../src/shared/errors/app.error';
import { sanitize } from '../../src/shared/security/sanitize';
describe('webhook security', () => {
  const body = Buffer.from('{"eventId":"1"}');
  const secret = 'a-secure-secret-value';
  const now = new Date('2026-07-15T12:00:00Z');
  const timestamp = String(now.getTime() / 1000);
  const signature = createHmac('sha256', secret).update(`${timestamp}.`).update(body).digest('hex');
  it('accepts a valid HMAC', () =>
    expect(() =>
      new WebhookAuthenticator(secret, 'hmac', 300).verify({
        rawBody: body,
        timestamp,
        signature: `sha256=${signature}`,
        now,
      }),
    ).not.toThrow());
  it('rejects an invalid signature', () =>
    expect(() =>
      new WebhookAuthenticator(secret, 'hmac', 300).verify({
        rawBody: body,
        timestamp,
        signature: 'bad',
        now,
      }),
    ).toThrow(InvalidWebhookSignatureError));
  it('rejects an expired timestamp', () =>
    expect(() =>
      new WebhookAuthenticator(secret, 'hmac', 300).verify({
        rawBody: body,
        timestamp: '1',
        signature,
        now,
      }),
    ).toThrow(WebhookReplayError));
  it('supports an explicitly configured bearer secret', () =>
    expect(() =>
      new WebhookAuthenticator(secret, 'bearer', 300).verify({
        rawBody: body,
        authorization: `Bearer ${secret}`,
      }),
    ).not.toThrow());
  it('redacts secrets recursively', () =>
    expect(sanitize({ authorization: 'Bearer abc', nested: { apiToken: 'secret' } })).toEqual({
      authorization: '[REDACTED]',
      nested: { apiToken: '[REDACTED]' },
    }));
});
