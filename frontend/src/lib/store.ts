import { create } from "zustand";
import type { AgentStep } from "./api";

export interface Tab {
  id: string;
  title: string;
  url: string;
  active: boolean;
}

export interface AgentMessage {
  id: string;
  role: "user" | "agent" | "system";
  content: string;
  thinking?: string;
  action?: { tool: string; params: Record<string, unknown> };
  screenshot?: string;
  timestamp: number;
}

interface AppState {
  sessionId: string | null;
  setSessionId: (id: string | null) => void;

  currentUrl: string;
  setCurrentUrl: (url: string) => void;

  pageTitle: string;
  setPageTitle: (title: string) => void;

  screenshot: string | null;
  setScreenshot: (img: string | null) => void;

  tabs: Tab[];
  setTabs: (tabs: Tab[]) => void;

  isLoading: boolean;
  setIsLoading: (v: boolean) => void;

  isAgentRunning: boolean;
  setIsAgentRunning: (v: boolean) => void;

  agentMessages: AgentMessage[];
  addAgentMessage: (msg: AgentMessage) => void;
  clearAgentMessages: () => void;

  models: string[];
  setModels: (m: string[]) => void;

  selectedModel: string;
  setSelectedModel: (m: string) => void;

  lmStudioUrl: string;
  setLmStudioUrl: (url: string) => void;

  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;

  settingsOpen: boolean;
  setSettingsOpen: (v: boolean) => void;

  agentPanelOpen: boolean;
  setAgentPanelOpen: (v: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  sessionId: null,
  setSessionId: (id) => set({ sessionId: id }),

  currentUrl: "",
  setCurrentUrl: (url) => set({ currentUrl: url }),

  pageTitle: "",
  setPageTitle: (title) => set({ pageTitle: title }),

  screenshot: null,
  setScreenshot: (img) => set({ screenshot: img }),

  tabs: [],
  setTabs: (tabs) => set({ tabs }),

  isLoading: false,
  setIsLoading: (v) => set({ isLoading: v }),

  isAgentRunning: false,
  setIsAgentRunning: (v) => set({ isAgentRunning: v }),

  agentMessages: [],
  addAgentMessage: (msg) =>
    set((state) => ({ agentMessages: [...state.agentMessages, msg] })),
  clearAgentMessages: () => set({ agentMessages: [] }),

  models: [],
  setModels: (m) => set({ models: m }),

  selectedModel: "",
  setSelectedModel: (m) => set({ selectedModel: m }),

  lmStudioUrl: "http://localhost:1234/v1",
  setLmStudioUrl: (url) => set({ lmStudioUrl: url }),

  sidebarOpen: true,
  setSidebarOpen: (v) => set({ sidebarOpen: v }),

  settingsOpen: false,
  setSettingsOpen: (v) => set({ settingsOpen: v }),

  agentPanelOpen: true,
  setAgentPanelOpen: (v) => set({ agentPanelOpen: v }),
}));
