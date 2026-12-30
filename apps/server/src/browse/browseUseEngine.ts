import { BrowserSessionManager } from "../services/browserSessionManager.js";
import { decideNextAction } from "../services/lmStudioClient.js";
import { AgentAction } from "../types/contracts.js";

export type AgentRunStep = {
  step: number;
  action: AgentAction;
  status: "ok" | "error";
  output?: string;
  error?: string;
};

export type AgentRunResult = {
  completed: boolean;
  finalAnswer?: string;
  steps: AgentRunStep[];
};

export class BrowseUseEngine {
  constructor(private readonly browserSessionManager: BrowserSessionManager) {}

  private async executeAction(
    sessionId: string,
    action: AgentAction
  ): Promise<string | undefined> {
    switch (action.type) {
      case "navigate":
        await this.browserSessionManager.navigate(sessionId, action.url);
        return `Navigated to ${action.url}`;
      case "click":
        await this.browserSessionManager.click(sessionId, action.selector);
        return `Clicked ${action.selector}`;
      case "type":
        await this.browserSessionManager.type(
          sessionId,
          action.selector,
          action.text,
          action.pressEnter ?? false
        );
        return `Typed into ${action.selector}`;
      case "wait":
        await new Promise((resolve) => setTimeout(resolve, action.ms ?? 1000));
        return `Waited ${action.ms ?? 1000}ms`;
      case "extract":
        return this.browserSessionManager.extract(sessionId, action.selector);
      case "done":
        return action.answer;
      default:
        return undefined;
    }
  }

  async runAgent(sessionId: string, goal: string, maxSteps: number): Promise<AgentRunResult> {
    const steps: AgentRunStep[] = [];
    const history: AgentAction[] = [];

    for (let step = 1; step <= maxSteps; step += 1) {
      try {
        const [snapshot, pageText] = await Promise.all([
          this.browserSessionManager.snapshot(sessionId),
          this.browserSessionManager.extract(sessionId)
        ]);

        const observation = JSON.stringify(
          {
            title: snapshot.title,
            url: snapshot.url,
            pageText,
            htmlPreview: snapshot.htmlPreview.slice(0, 4000)
          },
          null,
          2
        );

        const nextAction = await decideNextAction({
          goal,
          observation,
          history
        });
        history.push(nextAction);

        if (nextAction.type === "done") {
          steps.push({
            step,
            action: nextAction,
            status: "ok",
            output: nextAction.answer
          });
          return {
            completed: true,
            finalAnswer: nextAction.answer,
            steps
          };
        }

        const output = await this.executeAction(sessionId, nextAction);
        steps.push({
          step,
          action: nextAction,
          status: "ok",
          output
        });
      } catch (error) {
        steps.push({
          step,
          action: {
            type: "wait",
            ms: 1000,
            reasoning: "Error fallback"
          },
          status: "error",
          error: error instanceof Error ? error.message : "Unknown error"
        });
      }
    }

    return {
      completed: false,
      finalAnswer: "Stopped because maxSteps was reached.",
      steps
    };
  }
}
