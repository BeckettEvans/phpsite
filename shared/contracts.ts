export type AgentToolName =
  | 'navigate'
  | 'click'
  | 'type'
  | 'scroll'
  | 'back'
  | 'forward'
  | 'reload'
  | 'wait'
  | 'newTab'
  | 'switchTab'
  | 'closeTab';

export interface BrowserElementSummary {
  id: string;
  tag: string;
  role?: string;
  text: string;
  placeholder?: string;
  href?: string;
  type?: string;
}

export interface BrowserTabSummary {
  id: string;
  title: string;
  url: string;
  groupId: string | null;
  active: boolean;
}

export interface BrowserGroupSummary {
  id: string;
  name: string;
  color: string;
}

export interface BrowserSnapshot {
  title: string;
  url: string;
  screenshot: string | null;
  textPreview: string;
  htmlPreview: string;
  elements: BrowserElementSummary[];
  canGoBack: boolean;
  canGoForward: boolean;
}

export interface BrowserState {
  status: 'idle' | 'ready' | 'working' | 'error';
  sessionLabel: string;
  activeTabId: string | null;
  tabs: BrowserTabSummary[];
  groups: BrowserGroupSummary[];
  snapshot: BrowserSnapshot | null;
  lastUpdatedAt: string;
  message?: string;
}

export interface LmStudioModelInfo {
  id: string;
  object?: string;
  owned_by?: string;
}

export interface AgentTraceStep {
  step: number;
  thought: string;
  action: AgentToolName | 'complete';
  args: Record<string, unknown>;
  observation: string;
}

export interface AgentRunResponse {
  goal: string;
  finalAnswer: string;
  completed: boolean;
  state: BrowserState;
  trace: AgentTraceStep[];
}

export interface HealthResponse {
  ok: boolean;
  lmStudioBaseUrl: string;
  model?: string;
}
