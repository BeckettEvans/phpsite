import { create } from 'zustand';

import type {
  AgentRunResponse,
  AgentToolName,
  BrowserState,
  HealthResponse,
  LmStudioModelInfo,
} from '../../shared/contracts';
import { request } from './api';

interface BrowserStore {
  health: HealthResponse | null;
  models: LmStudioModelInfo[];
  state: BrowserState | null;
  trace: AgentRunResponse['trace'];
  finalAnswer: string;
  loading: boolean;
  agentRunning: boolean;
  error: string | null;
  boot: () => Promise<void>;
  refreshState: () => Promise<void>;
  launchBrowser: (startUrl?: string) => Promise<void>;
  navigate: (url: string, tabId?: string) => Promise<void>;
  newTab: (url?: string, groupId?: string | null) => Promise<void>;
  focusTab: (tabId: string) => Promise<void>;
  closeTab: (tabId: string) => Promise<void>;
  assignGroup: (tabId: string, groupId: string | null) => Promise<void>;
  createGroup: (name: string, color: string) => Promise<void>;
  runTool: (action: AgentToolName, args?: Record<string, unknown>) => Promise<void>;
  runAgent: (goal: string, maxSteps?: number) => Promise<void>;
  clearError: () => void;
}

const withErrorHandling = async (
  set: (value: Partial<BrowserStore>) => void,
  task: () => Promise<void>,
  loadingKey: 'loading' | 'agentRunning' = 'loading',
): Promise<void> => {
  set({ error: null, [loadingKey]: true } as Partial<BrowserStore>);

  try {
    await task();
  } catch (error) {
    set({
      error: error instanceof Error ? error.message : 'Unexpected request error.',
    });
  } finally {
    set({ [loadingKey]: false } as Partial<BrowserStore>);
  }
};

export const useBrowserStore = create<BrowserStore>((set) => ({
  health: null,
  models: [],
  state: null,
  trace: [],
  finalAnswer: '',
  loading: false,
  agentRunning: false,
  error: null,

  boot: async () =>
    withErrorHandling(set, async () => {
      const [health, models, state] = await Promise.all([
        request<HealthResponse>('/api/health'),
        request<LmStudioModelInfo[]>('/api/models').catch(() => []),
        request<BrowserState>('/api/browser/state'),
      ]);

      set({ health, models, state });
    }),

  refreshState: async () =>
    withErrorHandling(set, async () => {
      const state = await request<BrowserState>('/api/browser/state');
      set({ state });
    }),

  launchBrowser: async (startUrl) =>
    withErrorHandling(set, async () => {
      const state = await request<BrowserState>('/api/browser/launch', {
        method: 'POST',
        body: JSON.stringify({ startUrl }),
      });
      set({ state });
    }),

  navigate: async (url, tabId) =>
    withErrorHandling(set, async () => {
      const state = await request<BrowserState>('/api/browser/navigate', {
        method: 'POST',
        body: JSON.stringify({ url, tabId }),
      });
      set({ state });
    }),

  newTab: async (url, groupId = null) =>
    withErrorHandling(set, async () => {
      const state = await request<BrowserState>('/api/browser/tab/new', {
        method: 'POST',
        body: JSON.stringify({ url, groupId }),
      });
      set({ state });
    }),

  focusTab: async (tabId) =>
    withErrorHandling(set, async () => {
      const state = await request<BrowserState>('/api/browser/tab/focus', {
        method: 'POST',
        body: JSON.stringify({ tabId }),
      });
      set({ state });
    }),

  closeTab: async (tabId) =>
    withErrorHandling(set, async () => {
      const state = await request<BrowserState>('/api/browser/tab/close', {
        method: 'POST',
        body: JSON.stringify({ tabId }),
      });
      set({ state });
    }),

  assignGroup: async (tabId, groupId) =>
    withErrorHandling(set, async () => {
      const state = await request<BrowserState>('/api/browser/group/assign', {
        method: 'POST',
        body: JSON.stringify({ tabId, groupId }),
      });
      set({ state });
    }),

  createGroup: async (name, color) =>
    withErrorHandling(set, async () => {
      const state = await request<BrowserState>('/api/browser/group/upsert', {
        method: 'POST',
        body: JSON.stringify({ name, color }),
      });
      set({ state });
    }),

  runTool: async (action, args = {}) =>
    withErrorHandling(set, async () => {
      const result = await request<{ observation: string; state: BrowserState }>('/api/browser/action', {
        method: 'POST',
        body: JSON.stringify({ action, args }),
      });
      set({ state: result.state, finalAnswer: result.observation });
    }),

  runAgent: async (goal, maxSteps = 8) =>
    withErrorHandling(
      set,
      async () => {
        const result = await request<AgentRunResponse>('/api/agent/run', {
          method: 'POST',
          body: JSON.stringify({ goal, maxSteps }),
        });

        set({
          trace: result.trace,
          finalAnswer: result.finalAnswer,
          state: result.state,
        });
      },
      'agentRunning',
    ),

  clearError: () => set({ error: null }),
}));
