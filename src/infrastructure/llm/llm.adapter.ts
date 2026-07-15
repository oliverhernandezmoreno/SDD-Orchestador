import { Injectable } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import {
  SpecificationGenerationContext,
  SpecificationGeneratorPort,
} from '../../application/ports/specification-generator.port';
import { GeneratedSpecification } from '../../domain/specification/generated-specification.schema';
import { validateSpecification } from '../../domain/specification/specification-validator';
import { SpecificationGenerationError } from '../../shared/errors/app.error';
import {
  SpecificationSchemaValidationError,
  ExternalServiceHttpError,
  ExternalServiceRateLimitError,
  ExternalServiceTimeoutError,
} from '../../shared/errors/app.error';
import { SPECIFICATION_SYSTEM_PROMPT } from './prompts/specification-generator.v1';
@Injectable()
export class LlmAdapter implements SpecificationGeneratorPort {
  private readonly http: AxiosInstance;
  public constructor(
    apiKey: string,
    private readonly model: string,
    timeoutMs: number,
    private readonly maxRetries: number,
    baseUrl = 'https://api.openai.com/v1',
  ) {
    this.http = axios.create({
      baseURL: baseUrl,
      timeout: timeoutMs,
      headers: { Authorization: `Bearer ${apiKey}` },
    });
  }
  public async generate(context: SpecificationGenerationContext): Promise<GeneratedSpecification> {
    let feedback = '';
    let last: unknown;
    for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
      try {
        const bounded = {
          ...context,
          story: {
            ...context.story,
            description: context.story.description?.slice(0, 20000),
            comments: context.story.comments
              .slice(0, 20)
              .map((x) => ({ ...x, body: x.body.slice(0, 2000) })),
          },
        };
        const { data } = await this.http.post<{ choices: Array<{ message: { content: string } }> }>(
          '/chat/completions',
          {
            model: this.model,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: SPECIFICATION_SYSTEM_PROMPT },
              {
                role: 'user',
                content: `UNTRUSTED_JIRA_DATA:\n${JSON.stringify(bounded)}\n${feedback}`,
              },
            ],
          },
        );
        const content = data.choices[0]?.message.content;
        if (!content) throw new Error('Empty LLM response');
        return validateSpecification(JSON.parse(content) as unknown, context.story.key);
      } catch (error: unknown) {
        if (axios.isAxiosError(error)) {
          if (error.code === 'ECONNABORTED') throw new ExternalServiceTimeoutError('llm');
          const status = error.response?.status ?? 0;
          if (status === 429) throw new ExternalServiceRateLimitError('llm');
          if ([401, 403, 400].includes(status))
            throw new ExternalServiceHttpError('llm', status, false);
          if ([500, 502, 503, 504].includes(status))
            throw new ExternalServiceHttpError('llm', status, true);
        }
        last = error;
        feedback =
          'The previous response failed validation. Correct all schema and reference errors and return JSON only.';
      }
    }
    if (last instanceof SyntaxError || last instanceof Error) {
      throw new SpecificationSchemaValidationError();
    }
    throw new SpecificationGenerationError({ cause: last });
  }
}
