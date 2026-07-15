import { DefinitionOfReadyResult } from '../domain/jira-story/definition-of-ready';
export function blockedComment(result: DefinitionOfReadyResult, executionId: string): string {
  return [
    '⛔ La historia no cumple la Definition of Ready.',
    '',
    `Puntuación: ${result.score}/100`,
    '',
    'Información faltante:',
    ...result.missingFields.map((x) => `- ${x}`),
    '',
    'Advertencias:',
    ...(result.warnings.length ? result.warnings.map((x) => `- ${x}`) : ['- Ninguna']),
    '',
    'Complete los antecedentes y vuelva a mover la historia a Ready for Spec.',
    '',
    `Execution ID: ${executionId}`,
  ].join('\n');
}
export function successComment(input: {
  score: number;
  version: number;
  acceptanceCriteriaCount: number;
  testScenarioCount: number;
  openQuestionsCount: number;
  blockingQuestionsCount: number;
  pullRequestUrl: string;
  executionId: string;
  transitioned: boolean;
}): string {
  return [
    '✅ Especificación SDD generada correctamente.',
    '',
    `Definition of Ready: ${input.score}/100`,
    `Versión: ${input.version}`,
    `Criterios de aceptación: ${input.acceptanceCriteriaCount}`,
    `Escenarios de prueba: ${input.testScenarioCount}`,
    `Preguntas abiertas: ${input.openQuestionsCount}`,
    `Preguntas bloqueantes: ${input.blockingQuestionsCount}`,
    '',
    'Pull Request:',
    input.pullRequestUrl,
    '',
    'Execution ID:',
    input.executionId,
    '',
    input.transitioned
      ? 'La historia fue movida a Spec Review.'
      : '⚠️ No fue posible mover la historia a Spec Review; revise las transiciones configuradas.',
  ].join('\n');
}
