import { z } from 'zod';

const id = (prefix: string) => z.string().regex(new RegExp(`^${prefix}-\\d{3}$`));
export const GeneratedSpecificationSchema = z.object({
  metadata: z.object({
    issueKey: z.string().min(1),
    title: z.string().min(1),
    version: z.number().int().positive(),
    generatedAt: z.string().datetime(),
  }),
  objective: z.string().min(1),
  context: z.string().min(1),
  actors: z
    .array(
      z.object({ id: z.string().min(1), name: z.string().min(1), description: z.string().min(1) }),
    )
    .min(1),
  assumptions: z.array(z.string().min(1)),
  outOfScope: z.array(z.string().min(1)),
  functionalRequirements: z
    .array(
      z.object({
        id: id('FR'),
        description: z.string().min(1),
        priority: z.enum(['MUST', 'SHOULD', 'COULD']),
        source: z.string().min(1),
      }),
    )
    .min(1),
  acceptanceCriteria: z
    .array(
      z.object({
        id: id('AC'),
        title: z.string().min(1),
        given: z.string().min(1),
        when: z.string().min(1),
        then: z.string().min(1),
        requirementIds: z.array(id('FR')).min(1),
      }),
    )
    .min(2),
  businessRules: z.array(
    z.object({ id: id('BR'), description: z.string().min(1), source: z.string().min(1) }),
  ),
  nonFunctionalRequirements: z.array(
    z.object({
      id: id('NFR'),
      category: z.enum([
        'SECURITY',
        'PERFORMANCE',
        'AVAILABILITY',
        'ACCESSIBILITY',
        'AUDITABILITY',
        'PRIVACY',
        'MAINTAINABILITY',
        'OTHER',
      ]),
      description: z.string().min(1),
      measurableTarget: z.string().min(1),
    }),
  ),
  testScenarios: z
    .array(
      z.object({
        id: id('TS'),
        type: z.enum(['UNIT', 'INTEGRATION', 'CONTRACT', 'E2E', 'SECURITY']),
        title: z.string().min(1),
        description: z.string().min(1),
        acceptanceCriteriaIds: z.array(id('AC')).min(1),
      }),
    )
    .min(1),
  implementationTasks: z.array(
    z.object({
      id: id('TASK'),
      title: z.string().min(1),
      description: z.string().min(1),
      type: z.enum([
        'BACKEND',
        'FRONTEND',
        'DATABASE',
        'TESTING',
        'DEVOPS',
        'DOCUMENTATION',
        'SECURITY',
      ]),
      dependsOn: z.array(z.string()),
      relatedRequirementIds: z.array(z.string()),
    }),
  ),
  risks: z.array(
    z.object({
      id: id('RISK'),
      description: z.string().min(1),
      impact: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
      mitigation: z.string().min(1),
    }),
  ),
  openQuestions: z.array(
    z.object({ id: id('Q'), question: z.string().min(1), blocking: z.boolean() }),
  ),
  traceability: z.array(
    z.object({
      requirementId: z.string(),
      acceptanceCriteriaIds: z.array(z.string()),
      testScenarioIds: z.array(z.string()),
      taskIds: z.array(z.string()),
    }),
  ),
});
export type GeneratedSpecification = z.infer<typeof GeneratedSpecificationSchema>;
