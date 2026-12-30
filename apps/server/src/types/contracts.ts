import { z } from "zod";

export const startSessionSchema = z.object({
  headless: z.boolean().optional().default(true)
});

export const navigateSchema = z.object({
  url: z.url()
});

export const clickSchema = z.object({
  selector: z.string().min(1)
});

export const typeSchema = z.object({
  selector: z.string().min(1),
  text: z.string(),
  pressEnter: z.boolean().optional().default(false)
});

export const extractSchema = z.object({
  selector: z.string().optional()
});

export const agentActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("navigate"),
    url: z.url(),
    reasoning: z.string().optional()
  }),
  z.object({
    type: z.literal("click"),
    selector: z.string().min(1),
    reasoning: z.string().optional()
  }),
  z.object({
    type: z.literal("type"),
    selector: z.string().min(1),
    text: z.string(),
    pressEnter: z.boolean().optional().default(false),
    reasoning: z.string().optional()
  }),
  z.object({
    type: z.literal("wait"),
    ms: z.number().int().min(100).max(10000).optional().default(1000),
    reasoning: z.string().optional()
  }),
  z.object({
    type: z.literal("extract"),
    selector: z.string().optional(),
    reasoning: z.string().optional()
  }),
  z.object({
    type: z.literal("done"),
    answer: z.string().min(1),
    reasoning: z.string().optional()
  })
]);

export const runAgentSchema = z.object({
  goal: z.string().min(3),
  maxSteps: z.number().int().min(1).max(30).optional().default(10)
});

export type AgentAction = z.infer<typeof agentActionSchema>;
