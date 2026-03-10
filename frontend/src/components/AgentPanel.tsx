"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Bot,
  User,
  Loader2,
  Brain,
  MousePointer2,
  Navigation,
  Keyboard,
  ScrollText,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Trash2,
  Zap,
} from "lucide-react";
import { useAppStore, type AgentMessage } from "@/lib/store";
import { runAgent, getScreenshot, getTabs } from "@/lib/api";

const ACTION_ICONS: Record<string, React.ReactNode> = {
  navigate: <Navigation className="w-3 h-3" />,
  click: <MousePointer2 className="w-3 h-3" />,
  type: <Keyboard className="w-3 h-3" />,
  scroll: <ScrollText className="w-3 h-3" />,
  done: <CheckCircle2 className="w-3 h-3" />,
  press_key: <Keyboard className="w-3 h-3" />,
  go_back: <Navigation className="w-3 h-3" />,
  go_forward: <Navigation className="w-3 h-3" />,
};

export default function AgentPanel() {
  const {
    sessionId,
    agentPanelOpen,
    isAgentRunning,
    setIsAgentRunning,
    agentMessages,
    addAgentMessage,
    clearAgentMessages,
    setScreenshot,
    setCurrentUrl,
    setPageTitle,
    setTabs,
    selectedModel,
  } = useAppStore();

  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [agentMessages]);

  const handleSubmit = async () => {
    if (!input.trim() || !sessionId || isAgentRunning) return;

    const userMsg: AgentMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: input.trim(),
      timestamp: Date.now(),
    };
    addAgentMessage(userMsg);
    setInput("");
    setIsAgentRunning(true);

    try {
      const result = await runAgent(
        sessionId,
        userMsg.content,
        selectedModel || undefined,
        15,
      );

      for (const step of result.steps) {
        const agentMsg: AgentMessage = {
          id: `agent-${Date.now()}-${Math.random()}`,
          role: "agent",
          content: step.action?.tool === "done"
            ? (step.result as { summary?: string })?.summary || "Task complete."
            : `${step.action?.tool || "thinking"}`,
          thinking: step.thinking,
          action: step.action,
          screenshot: step.screenshot,
          timestamp: Date.now(),
        };
        addAgentMessage(agentMsg);
      }

      const ss = await getScreenshot(sessionId);
      setScreenshot(ss.image);
      const tabsData = await getTabs(sessionId);
      setTabs(tabsData);
      const activeTab = tabsData.find((t) => t.active);
      if (activeTab) {
        setCurrentUrl(activeTab.url);
        setPageTitle(activeTab.title);
      }
    } catch (e) {
      addAgentMessage({
        id: `error-${Date.now()}`,
        role: "system",
        content: `Error: ${e instanceof Error ? e.message : "Unknown error"}`,
        timestamp: Date.now(),
      });
    } finally {
      setIsAgentRunning(false);
    }
  };

  if (!agentPanelOpen) return null;

  return (
    <motion.div
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: 400, opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="h-full border-l border-[var(--border-secondary)] bg-[var(--bg-secondary)] flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-secondary)]">
        <div className="flex items-center gap-2">
          <motion.div
            className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center"
            animate={isAgentRunning ? { scale: [1, 1.1, 1] } : {}}
            transition={{ duration: 1, repeat: Infinity }}
          >
            <Bot className="w-4 h-4 text-white" />
          </motion.div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">AI Agent</h3>
            <p className="text-[10px] text-[var(--text-muted)]">
              {isAgentRunning ? "Working..." : "Ready"}
            </p>
          </div>
        </div>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={clearAgentMessages}
          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-400 transition-colors"
          title="Clear chat"
        >
          <Trash2 className="w-4 h-4" />
        </motion.button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {agentMessages.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center h-full gap-4 text-center px-4"
          >
            <motion.div
              className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600/20 to-cyan-600/20 flex items-center justify-center border border-purple-500/20"
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <Zap className="w-8 h-8 text-purple-400" />
            </motion.div>
            <div>
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                Your AI Browser Agent
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Tell me what to do and I&apos;ll navigate, click, search, and interact with any website for you.
              </p>
            </div>
            <div className="space-y-2 w-full">
              {[
                "Search for the latest AI news on Google",
                "Go to GitHub and find trending repos",
                "Navigate to Wikipedia and search for quantum computing",
              ].map((suggestion) => (
                <motion.button
                  key={suggestion}
                  whileHover={{ scale: 1.02, x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setInput(suggestion)}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs text-[var(--text-muted)] hover:text-[var(--text-secondary)] bg-[var(--bg-tertiary)]/50 hover:bg-[var(--bg-tertiary)] transition-all border border-transparent hover:border-purple-500/10"
                >
                  {suggestion}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        <AnimatePresence initial={false}>
          {agentMessages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
        </AnimatePresence>

        {isAgentRunning && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 px-3 py-2 rounded-lg glass text-xs text-purple-300"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            >
              <Loader2 className="w-3.5 h-3.5" />
            </motion.div>
            Agent is thinking and acting...
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 border-t border-[var(--border-secondary)]">
        <div className="relative">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="Tell the AI what to do..."
            rows={2}
            disabled={isAgentRunning}
            className="w-full px-4 py-3 pr-12 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-secondary)] text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] resize-none focus:border-purple-500/40 transition-colors disabled:opacity-50"
          />
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleSubmit}
            disabled={!input.trim() || isAgentRunning}
            className="absolute right-2 bottom-2 p-2 rounded-lg bg-gradient-to-r from-purple-600 to-cyan-600 text-white disabled:opacity-30 transition-opacity"
          >
            <Send className="w-4 h-4" />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

function MessageBubble({ message }: { message: AgentMessage }) {
  const [expanded, setExpanded] = useState(false);

  if (message.role === "user") {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className="flex justify-end"
      >
        <div className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-br-sm bg-gradient-to-r from-purple-600 to-purple-700 text-white text-sm shadow-lg shadow-purple-500/20">
          {message.content}
        </div>
      </motion.div>
    );
  }

  if (message.role === "system") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-center"
      >
        <div className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-300 flex items-center gap-1.5">
          <AlertCircle className="w-3 h-3" />
          {message.content}
        </div>
      </motion.div>
    );
  }

  const actionTool = message.action?.tool || "thinking";
  const isDone = actionTool === "done";

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      className="flex justify-start"
    >
      <div className="max-w-[90%] space-y-1">
        <div
          className={`
            px-3 py-2 rounded-2xl rounded-bl-sm text-sm
            ${isDone
              ? "bg-gradient-to-r from-green-600/20 to-cyan-600/20 border border-green-500/20"
              : "bg-[var(--bg-tertiary)] border border-[var(--border-secondary)]"
            }
          `}
        >
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-purple-400">
              {ACTION_ICONS[actionTool] || <Brain className="w-3 h-3" />}
            </span>
            <span className="text-[10px] font-medium text-[var(--text-muted)] uppercase tracking-wider">
              {actionTool}
            </span>
            {message.action?.params && Object.keys(message.action.params).length > 0 && (
              <span className="text-[10px] text-[var(--text-muted)]">
                {Object.entries(message.action.params)
                  .map(([k, v]) => `${k}: ${String(v).slice(0, 30)}`)
                  .join(", ")}
              </span>
            )}
          </div>

          {isDone && (
            <p className="text-sm text-green-300">{message.content}</p>
          )}

          {message.thinking && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-[10px] text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors mt-1"
            >
              {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              {expanded ? "Hide thinking" : "Show thinking"}
            </button>
          )}
        </div>

        <AnimatePresence>
          {expanded && message.thinking && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="px-3 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-secondary)] text-[11px] text-[var(--text-muted)] leading-relaxed">
                {message.thinking}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
