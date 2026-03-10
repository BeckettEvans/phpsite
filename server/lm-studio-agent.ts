import OpenAI from 'openai';
import { z } from 'zod';

import type { AgentRunResponse, AgentToolName, AgentTraceStep, LmStudioModelInfo } from '../shared/contracts.js';
import { browserManager } from './browser-manager.js';
import { env } from './env.js';

const actionNames: AgentToolName[] = [
  'navigate',
  'click',
  'type',
  'scroll',
  'back',
  'forward',
  'reload',
  'wait',
  'newTab',
  'switchTab',
  'closeTab',
];

const plannerSchema = z.object({
  thought: z.string().min(1),
  action: z.enum([...actionNames, 'complete']),
  args: z.record(z.string(), z.unknown()).default({}),
  done: z.boolean().optional(),
  final: z.string().optional(),
});

type PlannerDecision = z.infer<typeof plannerSchema>;

const client = new OpenAI({
  baseURL: env.lmStudioBaseUrl,
  apiKey: env.lmStudioApiKey,
});

const extractJsonObject = (value: string): string => {
  const fenced = value.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }

  const firstBrace = value.indexOf('{');
  const lastBrace = value.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return value.slice(firstBrace, lastBrace + 1);
  }

  return value.trim();
};

const stringifyTrace = (trace: AgentTraceStep[]): string =>
  trace
    .slice(-4)
    .map(
      (item) =>
        `Step ${item.step}: action=${item.action}; args=${JSON.stringify(item.args)}; observation=${item.observation}`,
    )
    .join('\n');

const describeTools = (): string => `
Available tools:
- navigate { url, tabId? }
- click { elementId, tabId? }
- type { elementId, text, submit?, tabId? }
- scroll { direction: "up" | "down", amount?, tabId? }
- back { tabId? }
- forward { tabId? }
- reload { tabId? }
- wait { seconds }
- newTab { url, groupId? }
- switchTab { tabId }
- closeTab { tabId }
- complete { final }
`;

export class LmStudioAgent {
  async listModels(): Promise<LmStudioModelInfo[]> {
    const models = await client.models.list();
    return models.data.map((model) => ({
      id: model.id,
      object: model.object,
      owned_by: model.owned_by,
    }));
  }

  async runGoal(goal: string, maxSteps = 8): Promise<AgentRunResponse> {
    await browserManager.ensureSession();

    const trace: AgentTraceStep[] = [];
    let finalAnswer = '';
    let completed = false;

    for (let step = 1; step <= maxSteps; step += 1) {
      const state = await browserManager.getState(`Planning step ${step} for: ${goal}`);
      const snapshot = state.snapshot;

      if (!snapshot) {
        throw new Error('Unable to inspect the active page.');
      }

      const decision = await this.planNextAction({
        goal,
        step,
        trace,
        snapshot,
        tabs: state.tabs,
        groups: state.groups,
      });

      if (decision.action === 'complete' || decision.done) {
        completed = true;
        finalAnswer = decision.final?.trim() || 'Goal completed.';
        trace.push({
          step,
          thought: decision.thought,
          action: 'complete',
          args: decision.args,
          observation: finalAnswer,
        });
        break;
      }

      try {
        const result = await browserManager.executeTool(decision.action, decision.args);
        trace.push({
          step,
          thought: decision.thought,
          action: decision.action,
          args: decision.args,
          observation: result.observation,
        });
      } catch (error) {
        const observation = error instanceof Error ? error.message : 'Unknown tool execution error.';
        trace.push({
          step,
          thought: decision.thought,
          action: decision.action,
          args: decision.args,
          observation,
        });
      }
    }

    const finalState = await browserManager.getState(
      completed ? 'Agent finished the requested flow.' : 'Agent stopped before completing the goal.',
    );

    if (!finalAnswer) {
      finalAnswer = completed
        ? 'Goal completed.'
        : 'The agent stopped before reaching a confident completion. Review the trace and continue manually.';
    }

    return {
      goal,
      finalAnswer,
      completed,
      state: finalState,
      trace,
    };
  }

  private async planNextAction(input: {
    goal: string;
    step: number;
    trace: AgentTraceStep[];
    snapshot: NonNullable<Awaited<ReturnType<typeof browserManager.getState>>['snapshot']>;
    tabs: Awaited<ReturnType<typeof browserManager.getState>>['tabs'];
    groups: Awaited<ReturnType<typeof browserManager.getState>>['groups'];
  }): Promise<PlannerDecision> {
    const model = await this.resolveModel();
    const pageSummary = {
      title: input.snapshot.title,
      url: input.snapshot.url,
      canGoBack: input.snapshot.canGoBack,
      canGoForward: input.snapshot.canGoForward,
      textPreview: input.snapshot.textPreview.slice(0, 2_000),
      elements: input.snapshot.elements.slice(0, 14),
    };

    const completion = await client.chat.completions.create({
      model,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content: [
            'You are the planning core for an agentic browser.',
            'Choose one small next action at a time.',
            'Only use the provided tool names.',
            'When the goal is complete or blocked, use "complete".',
            'Return raw JSON only, without prose or markdown.',
            describeTools(),
            'JSON schema:',
            '{"thought":"string","action":"navigate|click|type|scroll|back|forward|reload|wait|newTab|switchTab|closeTab|complete","args":{},"done":false,"final":"optional"}',
          ].join('\n'),
        },
        {
          role: 'user',
          content: [
            `Goal: ${input.goal}`,
            `Current step: ${input.step}`,
            `Open tabs: ${JSON.stringify(input.tabs)}`,
            `Tab groups: ${JSON.stringify(input.groups)}`,
            `Page summary: ${JSON.stringify(pageSummary)}`,
            input.trace.length > 0 ? `Recent trace:\n${stringifyTrace(input.trace)}` : 'Recent trace: none',
            'Pick the single best next action.',
          ].join('\n\n'),
        },
      ],
    });

    const content = completion.choices[0]?.message?.content ?? '';
    const payload = typeof content === 'string' ? content : JSON.stringify(content);
    const parsed = JSON.parse(extractJsonObject(payload));
    return plannerSchema.parse(parsed);
  }

  private async resolveModel(): Promise<string> {
    if (env.lmStudioModel) {
      return env.lmStudioModel;
    }

    const models = await this.listModels();
    const firstModel = models[0]?.id;

    if (!firstModel) {
      throw new Error(
        `No LM Studio model is available at ${env.lmStudioBaseUrl}. Start LM Studio's local server and load a model.`,
      );
    }

    return firstModel;
  }
}

export const lmStudioAgent = new LmStudioAgent();
