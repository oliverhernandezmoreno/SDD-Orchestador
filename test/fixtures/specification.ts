import { GeneratedSpecification } from '../../src/domain/specification/generated-specification.schema';
export const validSpecification: GeneratedSpecification = {
  metadata: {
    issueKey: 'SFA-142',
    title: 'Registrar asistencia',
    version: 1,
    generatedAt: '2026-07-15T12:00:00.000Z',
  },
  objective: 'Registrar asistencia auditable',
  context: 'El instructor registra participantes',
  actors: [{ id: 'ACTOR-1', name: 'Instructor', description: 'Registra asistencia' }],
  assumptions: ['El instructor está autenticado'],
  outOfScope: ['Facturación'],
  functionalRequirements: [
    { id: 'FR-001', description: 'Registrar asistencia', priority: 'MUST', source: 'Jira SFA-142' },
  ],
  acceptanceCriteria: [
    {
      id: 'AC-001',
      title: 'Registro válido',
      given: 'un instructor autorizado',
      when: 'registra asistencia',
      then: 'el registro queda guardado',
      requirementIds: ['FR-001'],
    },
    {
      id: 'AC-002',
      title: 'Sin permiso',
      given: 'un usuario sin permiso',
      when: 'intenta registrar',
      then: 'se rechaza la operación',
      requirementIds: ['FR-001'],
    },
  ],
  businessRules: [{ id: 'BR-001', description: 'Solo instructores', source: 'Jira' }],
  nonFunctionalRequirements: [
    {
      id: 'NFR-001',
      category: 'AUDITABILITY',
      description: 'Auditar cambios',
      measurableTarget: '100% de cambios',
    },
  ],
  testScenarios: [
    {
      id: 'TS-001',
      type: 'E2E',
      title: 'Registro',
      description: 'Valida registro',
      acceptanceCriteriaIds: ['AC-001', 'AC-002'],
    },
  ],
  implementationTasks: [
    {
      id: 'TASK-001',
      title: 'API',
      description: 'Crear endpoint',
      type: 'BACKEND',
      dependsOn: [],
      relatedRequirementIds: ['FR-001'],
    },
  ],
  risks: [
    {
      id: 'RISK-001',
      description: 'Datos incorrectos',
      impact: 'MEDIUM',
      mitigation: 'Validar entrada',
    },
  ],
  openQuestions: [{ id: 'Q-001', question: '¿Cuál es la ventana?', blocking: false }],
  traceability: [
    {
      requirementId: 'FR-001',
      acceptanceCriteriaIds: ['AC-001', 'AC-002'],
      testScenarioIds: ['TS-001'],
      taskIds: ['TASK-001'],
    },
  ],
};
