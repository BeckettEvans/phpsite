import OpenAI from 'openai';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import { BrowserManager } from './browser';
import { AgentAction, AgentMessage, Settings } from './types';

const SYSTEM_PROMPT = `You are an AI web browser agent with full control of a web browser. You can see the browser screen via screenshots and control it using actions.

Available actions (respond ONLY with valid JSON):
- navigate: Go to a URL
- click: Click at pixel coordinates (x, y)
- type: Type text at the current cursor position
- key: Press a keyboard key (Enter, Tab, Escape, ArrowDown, ArrowUp, Backspace, etc.)
- scroll: Scroll by deltaY pixels (positive = down, negative = up) at optional (x,y)
- go_back: Navigate back in browser history
- go_forward: Navigate forward in browser history
- new_tab: Open a new tab with optional URL
- done: Signal task is complete with a summary message
- wait: Wait briefly for page to load (use sparingly)

Response format (MUST be valid JSON):
{
  "thinking": "Your step-by-step reasoning about what you see and what to do next",
  "action": {
    "type": "action_type",
    "params": { "key": "value" }
  },
  "done": false
}

When done, use:
{
  "thinking": "Task completed successfully.",
  "action": { "type": "done", "params": { "message": "Summary of what was accomplished" } },
  "done": true
}

Guidelines:
- Look at the screenshot carefully before each action
- For searches, navigate to Google or a relevant site then type in the search box and press Enter
- Click exactly on interactive elements (buttons, links, inputs)
- When typing in a form field, click it first to focus it
- Be systematic and methodical
- If a page is loading, use the wait action
- Extract and summarize information clearly
- Always provide thorough reasoning in "thinking"`;

export class AgentRunner extends EventEmitter {
  private browser: BrowserManager;
  private settings: Settings;
  private isRunning = false;
  private abortController: AbortController | null = null;
  private conversationHistory: Array<{ role: 'user' | 'assistant'; content: OpenAI.ChatCompletionContentPart[] | string }> = [];

  constructor(browser: BrowserManager, settings: Settings) {
    super();
    this.browser = browser;
    this.settings = settings;
  }

  updateSettings(settings: Settings): void {
    this.settings = settings;
  }

  async runTask(task: string, messageId: string): Promise<void> {
    if (this.isRunning) {
      this.emit('error', { messageId, error: 'Agent is already running. Stop it first.' });
      return;
    }

    this.isRunning = true;
    this.abortController = new AbortController();
    this.conversationHistory = [];

    const client = new OpenAI({
      baseURL: `${this.settings.lmStudioUrl}/v1`,
      apiKey: 'lm-studio',
      timeout: 60000,
    });

    this.emit('start', { messageId });

    try {
      let iteration = 0;
      const maxIterations = 30;

      while (iteration < maxIterations && this.isRunning) {
        if (this.abortController.signal.aborted) break;
        iteration++;

        const screenshot = this.settings.visionEnabled
          ? await this.browser.getScreenshot()
          : null;

        const currentUrl = await this.browser.getCurrentUrl();
        const pageContent = await this.browser.getPageContent();

        let userContent: OpenAI.ChatCompletionContentPart[];

        if (screenshot && this.settings.visionEnabled) {
          userContent = [
            {
              type: 'text',
              text: iteration === 1
                ? `Task: ${task}\n\nCurrent URL: ${currentUrl}\n\nThe screenshot shows the current browser state. What action will you take?`
                : `Current URL: ${currentUrl}\n\nPage text excerpt: ${pageContent.text.slice(0, 1500)}\n\nWhat action will you take next?`,
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:image/jpeg;base64,${screenshot}`,
                detail: 'high',
              },
            },
          ];
        } else {
          userContent = [
            {
              type: 'text',
              text: iteration === 1
                ? `Task: ${task}\n\nCurrent URL: ${currentUrl}\n\nPage content:\n${pageContent.text.slice(0, 3000)}\n\nTop links:\n${pageContent.links.slice(0, 10).map(l => `- ${l.text}: ${l.href}`).join('\n')}\n\nWhat action will you take?`
                : `Current URL: ${currentUrl}\n\nPage content:\n${pageContent.text.slice(0, 3000)}\n\nTop links:\n${pageContent.links.slice(0, 10).map(l => `- ${l.text}: ${l.href}`).join('\n')}\n\nWhat action will you take next?`,
            },
          ];
        }

        this.conversationHistory.push({ role: 'user', content: userContent });

        let fullResponse = '';

        try {
          const stream = await client.chat.completions.create({
            model: this.settings.model,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...this.conversationHistory.map(m => ({
                role: m.role,
                content: m.content,
              })) as OpenAI.ChatCompletionMessageParam[],
            ],
            max_tokens: this.settings.maxTokens,
            temperature: this.settings.temperature,
            stream: true,
          });

          for await (const chunk of stream) {
            if (this.abortController?.signal.aborted) break;
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) {
              fullResponse += content;
              this.emit('token', { messageId, content });
            }
          }
        } catch (apiError: unknown) {
          const errorMsg = apiError instanceof Error ? apiError.message : 'LM Studio API error';
          this.emit('error', { messageId, error: `LM Studio connection error: ${errorMsg}. Make sure LM Studio is running at ${this.settings.lmStudioUrl} with a model loaded.` });
          break;
        }

        if (!fullResponse.trim()) {
          this.emit('error', { messageId, error: 'Empty response from LM Studio model.' });
          break;
        }

        this.conversationHistory.push({ role: 'assistant', content: fullResponse });

        let thought: { thinking: string; action: AgentAction; done: boolean; summary?: string };
        try {
          const jsonMatch = fullResponse.match(/\{[\s\S]*\}/);
          if (!jsonMatch) throw new Error('No JSON found in response');
          thought = JSON.parse(jsonMatch[0]);
        } catch {
          this.emit('error', { messageId, error: `Could not parse agent response as JSON: ${fullResponse.slice(0, 200)}` });
          break;
        }

        this.emit('action', {
          messageId,
          action: thought.action,
          thinking: thought.thinking,
        });

        const isDone = thought.done || thought.action.type === 'done';
        if (isDone) {
          const summary = (thought.action.params?.message as string) || thought.thinking;
          this.emit('done', { messageId, summary });
          break;
        }

        await this.executeAction(thought.action);
        await this.sleep(500);
      }

      if (iteration >= maxIterations) {
        this.emit('done', { messageId, summary: 'Reached maximum iterations. Task may be incomplete.' });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      this.emit('error', { messageId, error: msg });
    } finally {
      this.isRunning = false;
      this.abortController = null;
    }
  }

  private async executeAction(action: AgentAction): Promise<void> {
    try {
      const p = action.params as Record<string, unknown>;
      switch (action.type) {
        case 'navigate':
          await this.browser.navigate(p.url as string);
          await this.sleep(1500);
          break;
        case 'click':
          await this.browser.click(p.x as number, p.y as number);
          await this.sleep(500);
          break;
        case 'type':
          await this.browser.type(p.text as string);
          await this.sleep(300);
          break;
        case 'key':
          await this.browser.pressKey(p.key as string);
          await this.sleep(500);
          break;
        case 'scroll':
          await this.browser.scroll(p.deltaY as number, p.x as number | undefined, p.y as number | undefined);
          await this.sleep(300);
          break;
        case 'go_back':
          await this.browser.goBack();
          await this.sleep(1000);
          break;
        case 'go_forward':
          await this.browser.goForward();
          await this.sleep(1000);
          break;
        case 'new_tab':
          await this.browser.newTab(p.url as string | undefined);
          await this.sleep(500);
          break;
        case 'wait':
          await this.sleep(p.ms as number || 2000);
          break;
        case 'done':
          break;
      }
    } catch (err) {
      console.error('Action execution error:', err);
    }
  }

  stop(): void {
    this.isRunning = false;
    this.abortController?.abort();
  }

  getIsRunning(): boolean {
    return this.isRunning;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
