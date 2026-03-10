import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Tab, TabGroup, AgentMessage, Settings, Bookmark, HistoryEntry } from '../types';

interface BrowserState {
  // Browser
  tabs: Tab[];
  activeTabId: string | null;
  currentScreenshot: string | null;
  currentUrl: string;
  currentTitle: string;
  isConnected: boolean;
  tabGroups: TabGroup[];

  // Agent
  agentMessages: AgentMessage[];
  isAgentRunning: boolean;
  streamingMessageId: string | null;
  streamingContent: string;
  agentPanelOpen: boolean;
  lastAgentAction: { action: AgentAction; description: string } | null;

  // Settings
  settings: Settings;
  settingsOpen: boolean;

  // Bookmarks & History
  bookmarks: Bookmark[];
  history: HistoryEntry[];

  // UI
  addressBarFocused: boolean;
  sidebarOpen: boolean;

  // Actions
  setTabs: (tabs: Tab[], activeTabId: string | null) => void;
  setActiveTab: (tabId: string) => void;
  setScreenshot: (data: string, url: string, title: string, tabId: string) => void;
  setConnected: (connected: boolean) => void;
  addAgentMessage: (message: AgentMessage) => void;
  appendAgentToken: (messageId: string, content: string) => void;
  finishStreamingMessage: (messageId: string) => void;
  setAgentRunning: (running: boolean) => void;
  setStreamingMessage: (messageId: string | null) => void;
  setAgentPanelOpen: (open: boolean) => void;
  setLastAgentAction: (action: AgentAction | null, description?: string) => void;
  updateSettings: (settings: Partial<Settings>) => void;
  setSettingsOpen: (open: boolean) => void;
  addBookmark: (bookmark: Omit<Bookmark, 'id' | 'createdAt'>) => void;
  removeBookmark: (id: string) => void;
  addHistory: (entry: Omit<HistoryEntry, 'visitedAt'>) => void;
  setAddressBarFocused: (focused: boolean) => void;
  setSidebarOpen: (open: boolean) => void;
}

interface AgentAction {
  type: string;
  params: Record<string, unknown>;
}

const defaultSettings: Settings = {
  lmStudioUrl: 'http://localhost:1234',
  model: 'local-model',
  visionEnabled: true,
  screenshotInterval: 150,
  maxTokens: 2048,
  temperature: 0.3,
};

export const useBrowserStore = create<BrowserState>()(
  persist(
    (set, get) => ({
      tabs: [],
      activeTabId: null,
      currentScreenshot: null,
      currentUrl: '',
      currentTitle: '',
      isConnected: false,
      tabGroups: [],

      agentMessages: [],
      isAgentRunning: false,
      streamingMessageId: null,
      streamingContent: '',
      agentPanelOpen: true,
      lastAgentAction: null,

      settings: defaultSettings,
      settingsOpen: false,

      bookmarks: [],
      history: [],

      addressBarFocused: false,
      sidebarOpen: false,

      setTabs: (tabs, activeTabId) => set({ tabs, activeTabId }),

      setActiveTab: (tabId) => set({ activeTabId: tabId }),

      setScreenshot: (data, url, title, tabId) =>
        set((state) => ({
          currentScreenshot: data,
          currentUrl: url,
          currentTitle: title,
          tabs: state.tabs.map((t) =>
            t.id === tabId ? { ...t, url, title, screenshot: data } : t
          ),
        })),

      setConnected: (connected) => set({ isConnected: connected }),

      addAgentMessage: (message) =>
        set((state) => ({
          agentMessages: [...state.agentMessages, message],
        })),

      appendAgentToken: (messageId, content) =>
        set((state) => {
          const exists = state.agentMessages.find((m) => m.id === messageId);
          if (exists) {
            return {
              agentMessages: state.agentMessages.map((m) =>
                m.id === messageId ? { ...m, content: m.content + content } : m
              ),
              streamingContent: state.streamingContent + content,
            };
          }
          return {
            agentMessages: [
              ...state.agentMessages,
              {
                id: messageId,
                role: 'assistant' as const,
                content,
                timestamp: Date.now(),
                isStreaming: true,
              },
            ],
            streamingContent: content,
          };
        }),

      finishStreamingMessage: (messageId) =>
        set((state) => ({
          agentMessages: state.agentMessages.map((m) =>
            m.id === messageId ? { ...m, isStreaming: false } : m
          ),
          streamingMessageId: null,
          streamingContent: '',
        })),

      setAgentRunning: (running) => set({ isAgentRunning: running }),

      setStreamingMessage: (messageId) => set({ streamingMessageId: messageId }),

      setAgentPanelOpen: (open) => set({ agentPanelOpen: open }),

      setLastAgentAction: (action, description) =>
        set({
          lastAgentAction: action
            ? { action: action as AgentAction, description: description || '' }
            : null,
        }),

      updateSettings: (newSettings) =>
        set((state) => ({ settings: { ...state.settings, ...newSettings } })),

      setSettingsOpen: (open) => set({ settingsOpen: open }),

      addBookmark: (bookmark) =>
        set((state) => ({
          bookmarks: [
            ...state.bookmarks,
            { ...bookmark, id: crypto.randomUUID(), createdAt: Date.now() },
          ],
        })),

      removeBookmark: (id) =>
        set((state) => ({ bookmarks: state.bookmarks.filter((b) => b.id !== id) })),

      addHistory: (entry) =>
        set((state) => {
          const newEntry: HistoryEntry = { ...entry, visitedAt: Date.now() };
          const filtered = state.history.filter((h) => h.url !== entry.url);
          return { history: [newEntry, ...filtered].slice(0, 500) };
        }),

      setAddressBarFocused: (focused) => set({ addressBarFocused: focused }),

      setSidebarOpen: (open) => set({ sidebarOpen: open }),
    }),
    {
      name: 'agentic-browser-store',
      partialize: (state) => ({
        settings: state.settings,
        bookmarks: state.bookmarks,
        history: state.history.slice(0, 100),
        agentPanelOpen: state.agentPanelOpen,
      }),
    }
  )
);
