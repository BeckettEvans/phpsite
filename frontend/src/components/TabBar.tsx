"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Globe } from "lucide-react";
import { useAppStore, type Tab } from "@/lib/store";
import { createTab, closeTab, switchTab, getTabs, getScreenshot } from "@/lib/api";

export default function TabBar() {
  const { sessionId, tabs, setTabs, setScreenshot, setCurrentUrl, setPageTitle } = useAppStore();

  const handleSwitch = async (tabId: string) => {
    if (!sessionId) return;
    await switchTab(sessionId, tabId);
    const updated = await getTabs(sessionId);
    setTabs(updated);
    const active = updated.find((t) => t.active);
    if (active) {
      setCurrentUrl(active.url);
      setPageTitle(active.title);
    }
    const ss = await getScreenshot(sessionId);
    setScreenshot(ss.image);
  };

  const handleNew = async () => {
    if (!sessionId) return;
    await createTab(sessionId);
    const updated = await getTabs(sessionId);
    setTabs(updated);
  };

  const handleClose = async (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    if (!sessionId || tabs.length <= 1) return;
    await closeTab(sessionId, tabId);
    const updated = await getTabs(sessionId);
    setTabs(updated);
    const active = updated.find((t) => t.active);
    if (active) {
      setCurrentUrl(active.url);
      setPageTitle(active.title);
      const ss = await getScreenshot(sessionId);
      setScreenshot(ss.image);
    }
  };

  return (
    <div className="flex items-center gap-1 px-2 py-1.5 bg-[var(--bg-secondary)] border-b border-[var(--border-secondary)] overflow-x-auto">
      <AnimatePresence mode="popLayout">
        {tabs.map((tab) => (
          <motion.button
            key={tab.id}
            layout
            initial={{ opacity: 0, scale: 0.8, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: -10 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            onClick={() => handleSwitch(tab.id)}
            className={`
              relative flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium
              transition-all duration-200 min-w-[120px] max-w-[200px] group
              ${
                tab.active
                  ? "bg-[var(--bg-tertiary)] text-[var(--text-primary)] shadow-lg shadow-purple-500/10"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]/50 hover:text-[var(--text-primary)]"
              }
            `}
          >
            {tab.active && (
              <motion.div
                layoutId="activeTab"
                className="absolute inset-0 rounded-lg bg-gradient-to-r from-purple-500/10 to-cyan-500/5 border border-purple-500/20"
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              />
            )}
            <Globe className="w-3 h-3 shrink-0 relative z-10" />
            <span className="truncate relative z-10">{tab.title || "New Tab"}</span>
            {tabs.length > 1 && (
              <X
                className="w-3 h-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity relative z-10 hover:text-red-400"
                onClick={(e) => handleClose(e, tab.id)}
              />
            )}
          </motion.button>
        ))}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleNew}
        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]/50 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
      </motion.button>
    </div>
  );
}
