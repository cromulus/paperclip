import { z } from "zod";

export const googlePushSetupSchema = z.object({
  enabled: z.boolean().default(true), triggerId: z.string().uuid(),
  calendarId: z.string().min(1).max(512).optional(),
  topicName: z.string().regex(/^projects\/[a-z][a-z0-9-]{4,62}\/topics\/[A-Za-z][A-Za-z0-9._~+%-]{2,254}$/).optional(),
  subscription: z.string().regex(/^projects\/[a-z][a-z0-9-]{4,62}\/subscriptions\/[A-Za-z][A-Za-z0-9._~+%-]{2,254}$/).optional(),
  serviceAccountEmail: z.string().email().endsWith(".iam.gserviceaccount.com").optional(),
  mailboxEmail: z.string().email().optional(),
}).strict();
