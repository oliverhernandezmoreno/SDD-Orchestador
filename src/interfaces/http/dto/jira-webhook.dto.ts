import { z } from 'zod';
export const JiraWebhookSchema = z
  .object({
    eventId: z.string().min(1).max(200),
    issueId: z.string().min(1).max(100),
    issueKey: z.string().regex(/^[A-Z][A-Z0-9_]+-\d+$/),
    projectKey: z.string().regex(/^[A-Z][A-Z0-9_]+$/),
    fromStatus: z.string().min(1).max(100),
    toStatus: z.string().min(1).max(100),
    updatedAt: z.string().datetime(),
  })
  .strict();
export type JiraWebhookDto = z.infer<typeof JiraWebhookSchema>;
