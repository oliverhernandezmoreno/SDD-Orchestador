import { createHash } from 'node:crypto';

export interface JiraDependency {
  readonly key: string;
  readonly type: string;
}
export interface JiraStoryComment {
  readonly author: string;
  readonly body: string;
  readonly createdAt: Date;
}
export interface JiraParent {
  readonly key: string;
  readonly summary: string;
}
export interface JiraStoryProps {
  id: string;
  key: string;
  projectKey: string;
  summary: string;
  description: string | null;
  issueType: string;
  status: string;
  priority: string | null;
  businessObjective: string | null;
  acceptanceCriteria: string[];
  businessRules: string[];
  nonFunctionalRequirements: string[];
  actors: string[];
  dependencies: JiraDependency[];
  labels: string[];
  components: string[];
  comments: JiraStoryComment[];
  parent?: JiraParent;
  updatedAt: Date;
}

const text = (value: string | null): string | null => {
  if (value === null) return null;
  const normalized = value.replace(/\s+/g, ' ').trim();
  return normalized.length === 0 ? null : normalized;
};
const list = (values: string[]): string[] =>
  values.map((item) => text(item)).filter((item): item is string => item !== null);
const canonicalize = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, item]) => [key, canonicalize(item)]),
    );
  }
  return value;
};
const stable = (value: unknown): string => JSON.stringify(canonicalize(value));

export class JiraStory {
  public readonly props: Readonly<JiraStoryProps>;
  public constructor(input: JiraStoryProps) {
    const summary = text(input.summary);
    if (!summary) throw new Error('Jira story summary is required');
    this.props = Object.freeze({
      ...input,
      summary,
      description: text(input.description),
      businessObjective: text(input.businessObjective),
      acceptanceCriteria: list(input.acceptanceCriteria),
      businessRules: list(input.businessRules),
      nonFunctionalRequirements: list(input.nonFunctionalRequirements),
      actors: list(input.actors),
      labels: list(input.labels),
      components: list(input.components),
    });
  }
  public inputHash(): string {
    const p = this.props;
    return createHash('sha256')
      .update(
        stable({
          key: p.key,
          summary: p.summary,
          description: p.description,
          businessObjective: p.businessObjective,
          acceptanceCriteria: p.acceptanceCriteria,
          businessRules: p.businessRules,
          nonFunctionalRequirements: p.nonFunctionalRequirements,
          actors: p.actors,
          dependencies: p.dependencies,
          updatedAt: p.updatedAt.toISOString(),
        }),
      )
      .digest('hex');
  }
}
