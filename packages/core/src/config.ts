import { z } from 'zod';

export const CustomRuleSchema = z.object({
  id: z.string().regex(/^[A-Z0-9-]+$/),
  name: z.string(),
  description: z.string(),
  severity: z.enum(['error', 'warning', 'info']),
  appliesTo: z.array(z.string()),
  check: z.object({
    field: z.string(),      // Dot-notation JSONPath: "metadata.labels.team"
    operator: z.enum([
      'exists', 'notExists',
      'equals', 'notEquals',
      'contains',
      'greaterThan', 'lessThan',
    ]),
    value: z.union([z.string(), z.number(), z.boolean()]).optional(),
    message: z.string(),
    suggestion: z.string().optional(),
  }),
});

export const KubeTuneConfigSchema = z.object({
  version: z.literal(1),
  rules: z.array(CustomRuleSchema).optional().default([]),
  ignoredRules: z.array(z.string()).optional().default([]),
  costMultipliers: z.record(z.number()).optional(),
  namespaces: z.array(z.string()).optional(),
});

export type KubeTuneConfig = z.infer<typeof KubeTuneConfigSchema>;
