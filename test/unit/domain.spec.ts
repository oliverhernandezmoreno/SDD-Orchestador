import { describe, expect, it } from 'vitest';
import { JiraStory, JiraStoryProps } from '../../src/domain/jira-story/jira-story';
import { DefinitionOfReadyEvaluator } from '../../src/domain/jira-story/definition-of-ready';
const story = (overrides: Partial<JiraStoryProps> = {}): JiraStory =>
  new JiraStory({
    id: '1',
    key: 'SFA-142',
    projectKey: 'SFA',
    summary: '  Registrar   asistencia ',
    description: 'Como instructor debo registrar asistencia para obtener un resultado auditable',
    issueType: 'Story',
    status: 'Ready for Spec',
    priority: 'High',
    businessObjective: 'Reducir trabajo manual',
    acceptanceCriteria: ['Guarda asistencia', 'Rechaza sin permiso'],
    businessRules: ['Solo instructores'],
    nonFunctionalRequirements: ['Auditar'],
    actors: ['Instructor'],
    dependencies: [{ key: 'SFA-1', type: 'blocks' }],
    labels: [],
    components: [],
    comments: [],
    updatedAt: new Date('2026-07-15T12:00:00Z'),
    ...overrides,
  });
describe('JiraStory and Definition of Ready', () => {
  it('normalizes text and calculates a deterministic input hash', () => {
    const one = story();
    const two = story();
    expect(one.props.summary).toBe('Registrar asistencia');
    expect(one.inputHash()).toMatch(/^[a-f0-9]{64}$/);
    expect(one.inputHash()).toBe(two.inputHash());
  });
  it('accepts a complete ready story with score 100', () => {
    expect(new DefinitionOfReadyEvaluator().evaluate(story(), 'Ready for Spec')).toMatchObject({
      valid: true,
      score: 100,
      missingFields: [],
    });
  });
  it.each([
    { description: null },
    { businessObjective: null },
    { acceptanceCriteria: ['only one'] },
  ])('blocks missing required data: %o', (change) => {
    expect(new DefinitionOfReadyEvaluator().evaluate(story(change), 'Ready for Spec').valid).toBe(
      false,
    );
  });
  it('blocks a story in the wrong state', () => {
    expect(
      new DefinitionOfReadyEvaluator().evaluate(story({ status: 'Backlog' }), 'Ready for Spec')
        .missingFields,
    ).toContain('Status must be Ready for Spec');
  });
});
