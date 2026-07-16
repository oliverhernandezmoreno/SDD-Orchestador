import { Injectable } from '@nestjs/common';
import { JiraStory } from './jira-story';

export interface DefinitionOfReadyCheck {
  code: string;
  name: string;
  passed: boolean;
  required: boolean;
  weight: number;
  message: string;
}
export interface DefinitionOfReadyResult {
  valid: boolean;
  score: number;
  checks: DefinitionOfReadyCheck[];
  missingFields: string[];
  warnings: string[];
}

@Injectable()
export class DefinitionOfReadyEvaluator {
  public constructor(private readonly minimumScore = 80) {}
  public evaluate(story: JiraStory, readyStatus: string): DefinitionOfReadyResult {
    const p = story.props;
    const outcome = Boolean(
      p.description && /result|outcome|resultado|permit|podr|debe|para\s+/i.test(p.description),
    );
    const definitions: Array<[string, string, boolean, boolean, number]> = [
      ['summary', 'Summary', p.summary.length > 0, true, 10],
      ['description', 'Description', Boolean(p.description), true, 15],
      ['businessObjective', 'Business objective', Boolean(p.businessObjective), true, 15],
      [
        'acceptanceCriteria',
        'At least two acceptance criteria',
        p.acceptanceCriteria.length >= 2,
        true,
        25,
      ],
      [
        'actorOrUser',
        'Actor or user',
        p.actors.length > 0 || /como\s+|user|usuario|actor/i.test(p.description ?? ''),
        true,
        10,
      ],
      ['expectedOutcome', 'Expected outcome', outcome, true, 10],
      ['businessRules', 'Business rules', p.businessRules.length > 0, false, 5],
      [
        'nonFunctionalRequirements',
        'Non-functional requirements',
        p.nonFunctionalRequirements.length > 0,
        false,
        5,
      ],
      ['dependenciesReviewed', 'Dependencies reviewed', p.dependencies.length > 0, false, 5],
    ];
    const checks = definitions.map(([code, name, passed, required, weight]) => ({
      code,
      name,
      passed,
      required,
      weight,
      message: passed ? `${name}: complete` : `${name}: missing or incomplete`,
    }));
    const score = checks.reduce((sum, check) => sum + (check.passed ? check.weight : 0), 0);
    const missingFields = checks
      .filter((check) => check.required && !check.passed)
      .map((check) => check.name);
    const warnings = checks
      .filter((check) => !check.required && !check.passed)
      .map((check) => check.message);
    if (p.status.toLocaleLowerCase() !== readyStatus.toLocaleLowerCase())
      missingFields.push(`Status must be ${readyStatus}`);
    return {
      valid: missingFields.length === 0 && score >= this.minimumScore,
      score,
      checks,
      missingFields,
      warnings,
    };
  }
}
