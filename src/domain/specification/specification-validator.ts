import { SpecificationTraceabilityError } from '../../shared/errors/app.error';
import {
  GeneratedSpecification,
  GeneratedSpecificationSchema,
} from './generated-specification.schema';

export function validateSpecification(input: unknown, issueKey: string): GeneratedSpecification {
  const spec = GeneratedSpecificationSchema.parse(input);
  if (spec.metadata.issueKey !== issueKey)
    throw new SpecificationTraceabilityError('issueKey mismatch');
  const groups = [
    spec.functionalRequirements,
    spec.acceptanceCriteria,
    spec.businessRules,
    spec.nonFunctionalRequirements,
    spec.testScenarios,
    spec.implementationTasks,
    spec.risks,
    spec.openQuestions,
  ];
  const ids = groups.flatMap((group) => group.map((item) => item.id));
  if (new Set(ids).size !== ids.length) throw new SpecificationTraceabilityError('duplicate IDs');
  const fr = new Set(spec.functionalRequirements.map((item) => item.id));
  const ac = new Set(spec.acceptanceCriteria.map((item) => item.id));
  const ts = new Set(spec.testScenarios.map((item) => item.id));
  const tasks = new Set(spec.implementationTasks.map((item) => item.id));
  const invalid =
    spec.acceptanceCriteria.some((item) => item.requirementIds.some((ref) => !fr.has(ref))) ||
    spec.testScenarios.some((item) => item.acceptanceCriteriaIds.some((ref) => !ac.has(ref))) ||
    spec.traceability.some(
      (row) =>
        !fr.has(row.requirementId) ||
        row.acceptanceCriteriaIds.some((ref) => !ac.has(ref)) ||
        row.testScenarioIds.some((ref) => !ts.has(ref)) ||
        row.taskIds.some((ref) => !tasks.has(ref)),
    );
  if (invalid) throw new SpecificationTraceabilityError('broken reference');
  for (const requirement of fr) {
    if (!spec.acceptanceCriteria.some((item) => item.requirementIds.includes(requirement)))
      throw new SpecificationTraceabilityError(`${requirement} has no acceptance criterion`);
    if (!spec.traceability.some((row) => row.requirementId === requirement))
      throw new SpecificationTraceabilityError(`${requirement} missing from traceability`);
  }
  for (const criterion of ac)
    if (!spec.testScenarios.some((item) => item.acceptanceCriteriaIds.includes(criterion)))
      throw new SpecificationTraceabilityError(`${criterion} has no test scenario`);
  return spec;
}
