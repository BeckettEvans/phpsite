export interface Tab {
  id: string;
  url: string;
  title: string;
  favicon?: string;
  isLoading: boolean;
  groupId?: string;
}

export interface TabGroup {
  id: string;
  name: string;
  color: string;
  tabIds: string[];
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  actions?: AgentAction[];
  isStreaming?: boolean;
}

export interface AgentAction {
  type: 'navigate' | 'click' | 'type' | 'scroll' | 'go_back' | 'go_forward' | 'new_tab' | 'close_tab' | 'key' | 'done' | 'wait' | 'extract';
  params: Record<string, unknown>;
  description?: string;
}

export interface AgentThought {
  thinking: string;
  action: AgentAction;
  done: boolean;
  summary?: string;
}

export interface Settings {
  lmStudioUrl: string;
  model: string;
  visionEnabled: boolean;
  screenshotInterval: number;
  maxTokens: number;
  temperature: number;
}

export interface BrowserState {
  activeTabId: string | null;
  tabs: Tab[];
  groups: TabGroup[];
  isAgentRunning: boolean;
  agentMessages: AgentMessage[];
}

// WebSocket message types (client -> server)
export type ClientMessage =
  | { type: 'navigate'; url: string; tabId?: string }
  | { type: 'click'; x: number; y: number; tabId?: string }
  | { type: 'type'; text: string; tabId?: string }
  | { type: 'key'; key: string; tabId?: string }
  | { type: 'scroll'; deltaY: number; x?: number; y?: number; tabId?: string }
  | { type: 'go_back'; tabId?: string }
  | { type: 'go_forward'; tabId?: string }
  | { type: 'new_tab'; url?: string }
  | { type: 'close_tab'; tabId: string }
  | { type: 'switch_tab'; tabId: string }
  | { type: 'agent_task'; message: string }
  | { type: 'stop_agent' }
  | { type: 'settings'; settings: Partial<Settings> }
  | { type: 'get_screenshot'; tabId?: string }
  | { type: 'ping' };

// WebSocket message types (server -> client)
export type ServerMessage =
  | { type: 'screenshot'; data: string; tabId: string; url: string; title: string; width: number; height: number }
  | { type: 'tabs_updated'; tabs: Tab[]; activeTabId: string | null }
  | { type: 'agent_token'; content: string; messageId: string }
  | { type: 'agent_message'; message: AgentMessage }
  | { type: 'agent_action'; action: AgentAction; description: string }
  | { type: 'agent_done'; messageId: string; summary?: string }
  | { type: 'agent_error'; error: string; messageId: string }
  | { type: 'page_info'; url: string; title: string; tabId: string; isLoading: boolean }
  | { type: 'connected'; version: string }
  | { type: 'error'; message: string }
  | { type: 'pong' };
