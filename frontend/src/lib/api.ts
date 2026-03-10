const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

async function api<T = unknown>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json();
}

export async function createSession(): Promise<{ session_id: string }> {
  return api("/api/sessions", { method: "POST" });
}

export async function deleteSession(id: string): Promise<void> {
  await api(`/api/sessions/${id}`, { method: "DELETE" });
}

export async function navigate(sid: string, url: string): Promise<{ url: string; title: string; status?: number; error?: string }> {
  return api(`/api/sessions/${sid}/navigate`, {
    method: "POST",
    body: JSON.stringify({ url }),
  });
}

export async function getScreenshot(sid: string): Promise<{ image: string }> {
  return api(`/api/sessions/${sid}/screenshot`);
}

interface ActionResult {
  url?: string;
  title?: string;
  action?: string;
  error?: string;
  [key: string]: unknown;
}

export async function clickPage(sid: string, x: number, y: number): Promise<ActionResult> {
  return api(`/api/sessions/${sid}/click`, {
    method: "POST",
    body: JSON.stringify({ x, y }),
  });
}

export async function typePage(sid: string, text: string, pressEnter = false): Promise<ActionResult> {
  return api(`/api/sessions/${sid}/type`, {
    method: "POST",
    body: JSON.stringify({ text, press_enter: pressEnter }),
  });
}

export async function scrollPage(sid: string, direction: string, amount = 3): Promise<ActionResult> {
  return api(`/api/sessions/${sid}/scroll`, {
    method: "POST",
    body: JSON.stringify({ direction, amount }),
  });
}

export async function pressKey(sid: string, key: string): Promise<ActionResult> {
  return api(`/api/sessions/${sid}/key`, {
    method: "POST",
    body: JSON.stringify({ key }),
  });
}

export async function goBack(sid: string): Promise<ActionResult> {
  return api(`/api/sessions/${sid}/back`, { method: "POST" });
}

export async function goForward(sid: string): Promise<ActionResult> {
  return api(`/api/sessions/${sid}/forward`, { method: "POST" });
}

export async function getTabs(sid: string): Promise<{ id: string; title: string; url: string; active: boolean }[]> {
  return api(`/api/sessions/${sid}/tabs`);
}

export async function createTab(sid: string, url = "about:blank") {
  return api(`/api/sessions/${sid}/tabs`, {
    method: "POST",
    body: JSON.stringify({ url }),
  });
}

export async function closeTab(sid: string, tabId: string) {
  return api(`/api/sessions/${sid}/tabs/${tabId}`, { method: "DELETE" });
}

export async function switchTab(sid: string, tabId: string) {
  return api(`/api/sessions/${sid}/tabs/${tabId}/activate`, { method: "POST" });
}

export async function getModels(): Promise<{ models: string[] }> {
  return api("/api/models");
}

export async function runAgent(
  sid: string,
  message: string,
  model?: string,
  maxSteps = 15,
): Promise<{
  steps: AgentStep[];
  total_steps: number;
}> {
  return api(`/api/sessions/${sid}/agent`, {
    method: "POST",
    body: JSON.stringify({ message, model, auto_continue: true, max_steps: maxSteps }),
  });
}

export async function updateSettings(settings: { lm_studio_url?: string; model?: string }) {
  return api("/api/settings", {
    method: "POST",
    body: JSON.stringify(settings),
  });
}

export async function getPageContent(sid: string): Promise<{ text: string; elements: unknown[] }> {
  return api(`/api/sessions/${sid}/content`);
}

export interface AgentStep {
  thinking: string;
  action: { tool: string; params: Record<string, unknown> };
  result: Record<string, unknown>;
  screenshot?: string;
  raw_response?: string;
}
