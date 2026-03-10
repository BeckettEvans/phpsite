export interface Tab {
  id: string;
  url: string;
  title: string;
  favicon?: string;
  isLoading: boolean;
  groupId?: string;
  screenshot?: string;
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
  type: string;
  params: Record<string, unknown>;
  description?: string;
}

export interface Settings {
  lmStudioUrl: string;
  model: string;
  visionEnabled: boolean;
  screenshotInterval: number;
  maxTokens: number;
  temperature: number;
}

export interface Bookmark {
  id: string;
  url: string;
  title: string;
  favicon?: string;
  createdAt: number;
}

export interface HistoryEntry {
  url: string;
  title: string;
  visitedAt: number;
}
