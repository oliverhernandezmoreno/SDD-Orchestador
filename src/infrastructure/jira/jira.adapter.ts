import { Injectable } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { JiraComment, JiraPort, JiraTransition } from '../../application/ports/jira.port';
import { JiraStory } from '../../domain/jira-story/jira-story';
import {
  ExternalServiceRateLimitError,
  ExternalServiceHttpError,
  ExternalServiceTimeoutError,
  JiraAuthenticationError,
  JiraIssueNotFoundError,
  JiraTransitionNotAvailableError,
} from '../../shared/errors/app.error';
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
interface JiraIssueResponse {
  id: string;
  key: string;
  fields: Record<string, Json | undefined>;
}
@Injectable()
export class JiraAdapter implements JiraPort {
  private readonly http: AxiosInstance;
  public constructor(
    baseUrl: string,
    email: string,
    token: string,
    private readonly fields: Record<string, string>,
    timeoutMs = 10_000,
  ) {
    this.http = axios.create({
      baseURL: `${baseUrl}/rest/api/3`,
      timeout: timeoutMs,
      auth: { username: email, password: token },
      headers: { Accept: 'application/json' },
    });
  }
  public async getIssue(issueKey: string): Promise<JiraStory> {
    try {
      const { data } = await this.http.get<JiraIssueResponse>(
        `/issue/${encodeURIComponent(issueKey)}`,
      );
      const f = data.fields;
      const array = (name: string): string[] => {
        const value = f[this.fields[name] ?? ''];
        return Array.isArray(value)
          ? value.filter((x): x is string => typeof x === 'string')
          : typeof value === 'string'
            ? value.split(/\r?\n/).filter(Boolean)
            : [];
      };
      const objectName = (key: string): string | null => {
        const value = f[key];
        return value &&
          typeof value === 'object' &&
          !Array.isArray(value) &&
          typeof value.name === 'string'
          ? value.name
          : null;
      };
      return new JiraStory({
        id: data.id,
        key: data.key,
        projectKey: data.key.split('-')[0] ?? '',
        summary: String(f.summary ?? ''),
        description: this.toText(f.description),
        issueType: objectName('issuetype') ?? 'Story',
        status: objectName('status') ?? '',
        priority: objectName('priority'),
        businessObjective:
          typeof f[this.fields.businessObjective ?? ''] === 'string'
            ? String(f[this.fields.businessObjective ?? ''])
            : null,
        acceptanceCriteria: array('acceptanceCriteria'),
        businessRules: array('businessRules'),
        nonFunctionalRequirements: array('nonFunctionalRequirements'),
        actors: array('actors'),
        dependencies: [],
        labels: Array.isArray(f.labels)
          ? f.labels.filter((x): x is string => typeof x === 'string')
          : [],
        components: [],
        comments: [],
        updatedAt: new Date(String(f.updated)),
      });
    } catch (error: unknown) {
      this.rethrow(error, issueKey);
    }
  }
  public async getIssueTransitions(issueKey: string): Promise<JiraTransition[]> {
    const { data } = await this.http.get<{
      transitions: Array<{ id: string; to: { name: string } }>;
    }>(`/issue/${encodeURIComponent(issueKey)}/transitions`);
    return data.transitions.map((x) => ({ id: x.id, targetStatusName: x.to.name }));
  }
  public async transitionIssue(issueKey: string, targetStatusName: string): Promise<void> {
    const transitions = await this.getIssueTransitions(issueKey);
    const match = transitions.find(
      (x) =>
        x.targetStatusName.localeCompare(targetStatusName, undefined, { sensitivity: 'accent' }) ===
        0,
    );
    if (!match) throw new JiraTransitionNotAvailableError(issueKey, targetStatusName);
    await this.http.post(`/issue/${encodeURIComponent(issueKey)}/transitions`, {
      transition: { id: match.id },
    });
  }
  public async addComment(issueKey: string, comment: JiraComment): Promise<void> {
    await this.http.post(`/issue/${encodeURIComponent(issueKey)}/comment`, {
      body: {
        type: 'doc',
        version: 1,
        content: [
          { type: 'paragraph', content: [{ type: 'text', text: comment.body.slice(0, 30000) }] },
        ],
      },
    });
  }
  private rethrow(error: unknown, issueKey: string): never {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 404) throw new JiraIssueNotFoundError(issueKey);
      if (error.response?.status === 401 || error.response?.status === 403)
        throw new JiraAuthenticationError();
      if (error.response?.status === 429) throw new ExternalServiceRateLimitError('jira');
      if (error.code === 'ECONNABORTED') throw new ExternalServiceTimeoutError('jira');
      const status = error.response?.status ?? 0;
      if ([500, 502, 503, 504].includes(status))
        throw new ExternalServiceHttpError('jira', status, true);
      if (status >= 400) throw new ExternalServiceHttpError('jira', status, false);
    }
    throw error;
  }
  private toText(value: Json | undefined): string | null {
    if (typeof value === 'string') return value;
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const collect = (node: Json): string[] => {
      if (typeof node === 'string') return [node];
      if (!node || typeof node !== 'object' || Array.isArray(node)) return [];
      const own = typeof node.text === 'string' ? [node.text] : [];
      const children = Array.isArray(node.content) ? node.content.flatMap(collect) : [];
      return [...own, ...children];
    };
    const result = collect(value).join(' ').replace(/\s+/g, ' ').trim();
    return result || null;
  }
}
