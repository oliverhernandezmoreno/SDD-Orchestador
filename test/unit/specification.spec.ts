import { describe, expect, it } from 'vitest';
import { validateSpecification } from '../../src/domain/specification/specification-validator';
import { SpecificationTraceabilityError } from '../../src/shared/errors/app.error';
import { renderSpecification } from '../../src/application/renderers/specification.renderer';
import { blockedComment, successComment } from '../../src/application/comments';
import { slugify, specificationBranch } from '../../src/shared/utils/naming';
import { validSpecification } from '../fixtures/specification';
describe('specifications', () => {
  it('validates complete traceability', () =>
    expect(validateSpecification(validSpecification, 'SFA-142')).toEqual(validSpecification));
  it('rejects duplicate IDs', () => {
    const broken = structuredClone(validSpecification);
    broken.acceptanceCriteria[1]!.id = 'AC-001';
    expect(() => validateSpecification(broken, 'SFA-142')).toThrow(SpecificationTraceabilityError);
  });
  it('rejects broken references', () => {
    const broken = structuredClone(validSpecification);
    broken.traceability[0]!.testScenarioIds = ['TS-999'];
    expect(() => validateSpecification(broken, 'SFA-142')).toThrow(SpecificationTraceabilityError);
  });
  it('renders all eleven controlled artifacts', () => {
    const files = renderSpecification(validSpecification, {
      executionId: 'exec-1',
      inputHash: 'hash',
      promptVersion: '1',
      schemaVersion: '1',
    });
    expect(files).toHaveLength(11);
    expect(files.map((x) => x.path)).toContain(
      'specs/SFA-142-registrar-asistencia/traceability.md',
    );
    expect(files.every((x) => /^[a-f0-9]{64}$/.test(x.contentHash))).toBe(true);
  });
  it('renders deterministic comments', () => {
    expect(
      blockedComment(
        { valid: false, score: 50, checks: [], missingFields: ['Description'], warnings: [] },
        'exec',
      ),
    ).toContain('Description');
    expect(
      successComment({
        score: 100,
        version: 1,
        acceptanceCriteriaCount: 2,
        testScenarioCount: 1,
        openQuestionsCount: 1,
        blockingQuestionsCount: 0,
        pullRequestUrl: 'https://github.test/pr/1',
        executionId: 'exec',
        transitioned: false,
      }),
    ).toContain('No fue posible');
  });
  it('builds safe slugs and branches', () => {
    expect(slugify('Registrar asistencia ágil')).toBe('registrar-asistencia-agil');
    expect(specificationBranch('SFA-142', 'Registrar asistencia')).toBe(
      'spec/SFA-142-registrar-asistencia',
    );
  });
});
