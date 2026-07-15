import { Injectable } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { GitPullRequest, GitRepositoryPort } from '../../application/ports/git-repository.port';
import {
  ExternalServiceHttpError,
  ExternalServiceRateLimitError,
  ExternalServiceTimeoutError,
  GitHubBranchConflictError,
  GitHubPullRequestCreationError,
} from '../../shared/errors/app.error';
@Injectable()
export class GitHubAdapter implements GitRepositoryPort {
  private readonly http: AxiosInstance;
  private readonly repo: string;
  public constructor(
    owner: string,
    repository: string,
    token: string,
    baseUrl = 'https://api.github.com',
  ) {
    this.repo = `/repos/${owner}/${repository}`;
    this.http = axios.create({
      baseURL: baseUrl,
      timeout: 10000,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
  }
  public async findOpenPullRequest(head: string, base: string): Promise<GitPullRequest | null> {
    const { data } = await this.http.get<Array<{ number: number; html_url: string }>>(
      `${this.repo}/pulls`,
      { params: { state: 'open', head, base } },
    );
    const pull = data[0];
    return pull ? { number: pull.number, url: pull.html_url } : null;
  }
  public async branchExists(branchName: string): Promise<boolean> {
    try {
      await this.http.get(`${this.repo}/git/ref/heads/${encodeURIComponent(branchName)}`);
      return true;
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 404) return false;
      throw error;
    }
  }
  public async createBranch(branchName: string, baseBranch: string): Promise<void> {
    if (await this.branchExists(branchName)) throw new GitHubBranchConflictError(branchName);
    const { data } = await this.http.get<{ object: { sha: string } }>(
      `${this.repo}/git/ref/heads/${encodeURIComponent(baseBranch)}`,
    );
    await this.http.post(`${this.repo}/git/refs`, {
      ref: `refs/heads/${branchName}`,
      sha: data.object.sha,
    });
  }
  public async commitFiles(input: Parameters<GitRepositoryPort['commitFiles']>[0]): Promise<void> {
    for (const file of input.files)
      await this.http.put(`${this.repo}/contents/${file.path}`, {
        message: input.message,
        content: Buffer.from(file.content).toString('base64'),
        branch: input.branchName,
      });
  }
  public async createPullRequest(
    input: Parameters<GitRepositoryPort['createPullRequest']>[0],
  ): Promise<GitPullRequest> {
    try {
      const existing = await this.findOpenPullRequest(input.head, input.base);
      if (existing) return existing;
      const { data } = await this.http.post<{ number: number; html_url: string }>(
        `${this.repo}/pulls`,
        { title: input.title, body: input.body, head: input.head, base: input.base },
      );
      if (input.reviewers?.length)
        await this.http.post(`${this.repo}/pulls/${data.number}/requested_reviewers`, {
          reviewers: input.reviewers,
        });
      return { number: data.number, url: data.html_url };
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNABORTED') throw new ExternalServiceTimeoutError('github');
        const status = error.response?.status ?? 0;
        if (
          status === 429 ||
          (status === 403 && error.response?.headers['x-ratelimit-remaining'] === '0')
        )
          throw new ExternalServiceRateLimitError('github');
        if ([401, 403, 400, 422].includes(status))
          throw new ExternalServiceHttpError('github', status, false);
        if ([500, 502, 503, 504].includes(status))
          throw new ExternalServiceHttpError('github', status, true);
      }
      throw new GitHubPullRequestCreationError({ cause: error });
    }
  }
}
