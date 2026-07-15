import { createHash } from 'node:crypto';
import { GeneratedSpecification } from '../../domain/specification/generated-specification.schema';
export interface RenderContext {
  executionId: string;
  inputHash: string;
  promptVersion: string;
  schemaVersion: string;
}
export interface RenderedArtifact {
  path: string;
  content: string;
  type: string;
  contentHash: string;
}
const table = (header: string, separator: string, rows: string[]) =>
  `${header}\n${separator}\n${rows.join('\n')}\n`;
const artifact = (path: string, content: string, type: string): RenderedArtifact => ({
  path,
  content,
  type,
  contentHash: createHash('sha256').update(content).digest('hex'),
});
export function renderSpecification(
  spec: GeneratedSpecification,
  context: RenderContext,
): RenderedArtifact[] {
  const root = `specs/${spec.metadata.issueKey}-${spec.metadata.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}`;
  const docs: Array<[string, string, string]> = [
    [
      'README.md',
      `# ${spec.metadata.issueKey} — ${spec.metadata.title}\n\n- Version: ${spec.metadata.version}\n- Status: Human review required\n- Generated: ${spec.metadata.generatedAt}\n- Input hash: \`${context.inputHash}\`\n- Prompt version: ${context.promptVersion}\n- Execution ID: ${context.executionId}\n\n## Documents\n\nSpecification, requirements, acceptance criteria, rules, NFRs, tests, tasks, risks and traceability.\n\n> Automatically generated; human review is mandatory.\n`,
      'README',
    ],
    [
      'specification.md',
      `# Specification\n\n## Objective\n\n${spec.objective}\n\n## Context\n\n${spec.context}\n\n## Actors\n\n${spec.actors.map((x) => `- **${x.name}:** ${x.description}`).join('\n')}\n\n## Assumptions\n\n${spec.assumptions.map((x) => `- ${x}`).join('\n')}\n\n## Out of scope\n\n${spec.outOfScope.map((x) => `- ${x}`).join('\n')}\n`,
      'SPECIFICATION',
    ],
    [
      'requirements.md',
      `# Functional requirements\n\n${table(
        '| ID | Priority | Description | Source |',
        '|---|---|---|---|',
        spec.functionalRequirements.map(
          (x) => `| ${x.id} | ${x.priority} | ${x.description} | ${x.source} |`,
        ),
      )}`,
      'REQUIREMENTS',
    ],
    [
      'acceptance-criteria.md',
      `# Acceptance criteria\n\n${spec.acceptanceCriteria.map((x) => `## ${x.id} — ${x.title}\n\n**Given:** ${x.given}\n\n**When:** ${x.when}\n\n**Then:** ${x.then}\n\nRelated requirements: ${x.requirementIds.join(', ')}`).join('\n\n')}`,
      'ACCEPTANCE_CRITERIA',
    ],
    [
      'business-rules.md',
      `# Business rules\n\n${spec.businessRules.map((x) => `- **${x.id}:** ${x.description} _(source: ${x.source})_`).join('\n')}\n`,
      'BUSINESS_RULES',
    ],
    [
      'non-functional-requirements.md',
      `# Non-functional requirements\n\n${spec.nonFunctionalRequirements.map((x) => `- **${x.id} [${x.category}]:** ${x.description} — Target: ${x.measurableTarget}`).join('\n')}\n`,
      'NFR',
    ],
    [
      'test-plan.md',
      `# Test plan\n\n${(['UNIT', 'INTEGRATION', 'CONTRACT', 'E2E', 'SECURITY'] as const)
        .map(
          (kind) =>
            `## ${kind}\n\n${
              spec.testScenarios
                .filter((x) => x.type === kind)
                .map(
                  (x) =>
                    `- **${x.id} — ${x.title}:** ${x.description} (${x.acceptanceCriteriaIds.join(', ')})`,
                )
                .join('\n') || '_None_'
            }`,
        )
        .join('\n\n')}\n`,
      'TEST_PLAN',
    ],
    [
      'tasks.md',
      `# Implementation tasks\n\n${spec.implementationTasks.map((x) => `- **${x.id} [${x.type}] — ${x.title}:** ${x.description}`).join('\n')}\n`,
      'TASKS',
    ],
    [
      'risks-and-open-questions.md',
      `# Risks and open questions\n\n## Risks\n\n${spec.risks.map((x) => `- **${x.id} [${x.impact}]:** ${x.description} — ${x.mitigation}`).join('\n')}\n\n## Open questions\n\n${spec.openQuestions.map((x) => `- **${x.id}${x.blocking ? ' [BLOCKING]' : ''}:** ${x.question}`).join('\n')}\n`,
      'RISKS',
    ],
    [
      'traceability.md',
      `# Traceability\n\n${table(
        '| Requirement | Acceptance Criteria | Test Scenarios | Tasks |',
        '|---|---|---|---|',
        spec.traceability.map(
          (x) =>
            `| ${x.requirementId} | ${x.acceptanceCriteriaIds.join(', ')} | ${x.testScenarioIds.join(', ')} | ${x.taskIds.join(', ')} |`,
        ),
      )}`,
      'TRACEABILITY',
    ],
    [
      'metadata.json',
      `${JSON.stringify({ ...spec, orchestration: { ...context, generatedAt: spec.metadata.generatedAt } }, null, 2)}\n`,
      'METADATA',
    ],
  ];
  return docs.map(([name, content, type]) => artifact(`${root}/${name}`, content, type));
}
