import { JiraStoryProps } from '../../domain/jira-story/jira-story';
import { GeneratedSpecification } from '../../domain/specification/generated-specification.schema';
export interface SpecificationGenerationContext {
  story: Readonly<JiraStoryProps>;
  version: number;
  promptVersion: string;
  untrustedContentWarning: string;
}
export interface SpecificationGeneratorPort {
  generate(context: SpecificationGenerationContext): Promise<GeneratedSpecification>;
}
export const SPECIFICATION_GENERATOR_PORT = Symbol('SPECIFICATION_GENERATOR_PORT');
