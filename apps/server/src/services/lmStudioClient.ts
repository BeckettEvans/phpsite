import { env } from "../config/env.js";
import { AgentAction, agentActionSchema } from "../types/contracts.js";

type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

const SYSTEM_PROMPT = `You are a web automation policy for an agentic browser.
You must always return exactly one JSON object and no extra text.
Action schema:
1) {"type":"navigate","url":"https://...","reasoning":"optional"}
2) {"type":"click","selector":"css selector","reasoning":"optional"}
3) {"type":"type","selector":"css selector","text":"text to input","pressEnter":true|false,"reasoning":"optional"}
4) {"type":"wait","ms":1000,"reasoning":"optional"}
5) {"type":"extract","selector":"optional css selector","reasoning":"optional"}
6) {"type":"done","answer":"final answer for user","reasoning":"optional"}

Rules:
- Prefer safe and deterministic actions.
- Use stable selectors (id, aria labels, input names, data-testid) over brittle selectors.
- If goal is complete, return done.
- Never output markdown.
- Return valid JSON only.`;

function extractJson(rawContent: string): unknown {
  const fenced = rawContent.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : rawContent;
  const trimmed = candidate.trim();
  return JSON.parse(trimmed);
}

export async function decideNextAction(input: {
  goal: string;
  observation: string;
  history: AgentAction[];
}): Promise<AgentAction> {
  const messages: ChatMessage[] = [
    {
      role: "system",
      content: SYSTEM_PROMPT
    },
    {
      role: "user",
      content: JSON.stringify(
        {
          goal: input.goal,
          history: input.history,
          observation: input.observation
        },
        null,
        2
      )
    }
  ];

  const response = await fetch(`${env.LM_STUDIO_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: env.LM_STUDIO_MODEL,
      temperature: 0.1,
      messages
    })
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`LM Studio request failed (${response.status}): ${message}`);
  }

  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = json.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("LM Studio response missing message content");
  }

  const parsed = extractJson(content);
  return agentActionSchema.parse(parsed);
}
