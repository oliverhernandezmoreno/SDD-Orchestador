import axios from 'axios';
import { createSign } from 'node:crypto';

const encode = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');

export class GitHubAppTokenProvider {
  public constructor(
    private readonly appId: string,
    private readonly privateKey: string,
    private readonly installationId: string,
    private readonly baseUrl = 'https://api.github.com',
  ) {}

  public createJwt(now = new Date()): string {
    const issuedAt = Math.floor(now.getTime() / 1_000) - 60;
    const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iat: issuedAt, exp: issuedAt + 540, iss: this.appId })}`;
    const signer = createSign('RSA-SHA256');
    signer.update(unsigned);
    signer.end();
    return `${unsigned}.${signer.sign(this.privateKey, 'base64url')}`;
  }

  public async getInstallationToken(): Promise<{ token: string; expiresAt: Date }> {
    const { data } = await axios.post<{ token: string; expires_at: string }>(
      `${this.baseUrl}/app/installations/${this.installationId}/access_tokens`,
      {},
      {
        timeout: 10_000,
        headers: {
          Authorization: `Bearer ${this.createJwt()}`,
          Accept: 'application/vnd.github+json',
        },
      },
    );
    return { token: data.token, expiresAt: new Date(data.expires_at) };
  }
}
