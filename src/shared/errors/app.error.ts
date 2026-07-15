export type ErrorMetadata = Readonly<Record<string, string | number | boolean | null>>;

export class AppError extends Error {
  public constructor(
    public readonly code: string,
    message: string,
    public readonly retriable: boolean,
    public readonly metadata: ErrorMetadata = {},
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = new.target.name;
  }
}

export class InvalidWebhookSignatureError extends AppError {
  public constructor() {
    super('INVALID_WEBHOOK_SIGNATURE', 'Webhook authentication failed', false);
  }
}
export class WebhookReplayError extends AppError {
  public constructor() {
    super('WEBHOOK_REPLAY', 'Webhook timestamp is outside the allowed window', false);
  }
}
export class DuplicateWebhookEventError extends AppError {
  public constructor(eventId: string) {
    super('DUPLICATE_WEBHOOK_EVENT', 'Webhook event already exists', false, { eventId });
  }
}
export class JiraIssueNotFoundError extends AppError {
  public constructor(issueKey: string) {
    super('JIRA_ISSUE_NOT_FOUND', 'Jira issue was not found', false, { issueKey });
  }
}
export class JiraTransitionNotAvailableError extends AppError {
  public constructor(issueKey: string, target: string) {
    super('JIRA_TRANSITION_NOT_AVAILABLE', 'Required Jira transition is unavailable', false, {
      issueKey,
      target,
    });
  }
}
export class JiraAuthenticationError extends AppError {
  public constructor() {
    super('JIRA_AUTHENTICATION', 'Jira authentication failed', false);
  }
}
export class DefinitionOfReadyFailedError extends AppError {
  public constructor(issueKey: string) {
    super('DEFINITION_OF_READY_FAILED', 'Definition of Ready failed', false, { issueKey });
  }
}
export class SpecificationGenerationError extends AppError {
  public constructor(options?: ErrorOptions) {
    super('SPECIFICATION_GENERATION', 'Specification generation failed', true, {}, options);
  }
}
export class SpecificationSchemaValidationError extends AppError {
  public constructor() {
    super(
      'SPECIFICATION_SCHEMA_VALIDATION',
      'Generated specification has an invalid structure',
      false,
    );
  }
}
export class SpecificationTraceabilityError extends AppError {
  public constructor(details: string) {
    super('SPECIFICATION_TRACEABILITY', 'Generated specification has invalid traceability', false, {
      details,
    });
  }
}
export class GitHubBranchConflictError extends AppError {
  public constructor(branch: string) {
    super('GITHUB_BRANCH_CONFLICT', 'The specification branch contains existing changes', false, {
      branch,
    });
  }
}
export class GitHubPullRequestCreationError extends AppError {
  public constructor(options?: ErrorOptions) {
    super('GITHUB_PULL_REQUEST_CREATION', 'Pull request creation failed', true, {}, options);
  }
}
export class DistributedLockUnavailableError extends AppError {
  public constructor(issueKey: string) {
    super('DISTRIBUTED_LOCK_UNAVAILABLE', 'Issue is already being processed', true, { issueKey });
  }
}
export class ExternalServiceRateLimitError extends AppError {
  public constructor(service: string) {
    super('EXTERNAL_SERVICE_RATE_LIMIT', 'External service rate limit reached', true, { service });
  }
}
export class ExternalServiceTimeoutError extends AppError {
  public constructor(service: string) {
    super('EXTERNAL_SERVICE_TIMEOUT', 'External service timed out', true, { service });
  }
}
export class ExternalServiceHttpError extends AppError {
  public constructor(service: string, status: number, retriable: boolean) {
    super('EXTERNAL_SERVICE_HTTP', 'External service request failed', retriable, {
      service,
      status,
    });
  }
}
