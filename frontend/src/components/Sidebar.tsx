"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Settings,
  Globe,
  History,
  Bookmark,
  PanelLeftClose,
  PanelLeftOpen,
  Brain,
  Sparkles,
  Layers,
  Zap,
} from "lucide-react";
import { useAppStore } from "@/lib/store";

export default function Sidebar() {
  const { sidebarOpen, setSidebarOpen, setSettingsOpen } = useAppStore();

  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarOpen ? 220 : 56 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="h-full bg-[var(--bg-secondary)] border-r border-[var(--border-secondary)] flex flex-col overflow-hidden shrink-0"
    >
      <div className="p-3 flex items-center gap-3 border-b border-[var(--border-secondary)]">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-white transition-colors shrink-0"
        >
          {sidebarOpen ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeftOpen className="w-5 h-5" />}
        </motion.button>
        <AnimatePresence>
          {sidebarOpen && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex items-center gap-2"
            >
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center">
                <Zap className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-sm font-bold text-gradient whitespace-nowrap">Agentic Browser</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <nav className="flex-1 p-2 space-y-1">
        <SidebarItem icon={<Globe className="w-4 h-4" />} label="Browser" active open={sidebarOpen} />
        <SidebarItem icon={<Brain className="w-4 h-4" />} label="AI Agent" open={sidebarOpen} />
        <SidebarItem icon={<Layers className="w-4 h-4" />} label="Sessions" open={sidebarOpen} />
        <SidebarItem icon={<Bookmark className="w-4 h-4" />} label="Bookmarks" open={sidebarOpen} />
        <SidebarItem icon={<History className="w-4 h-4" />} label="History" open={sidebarOpen} />
      </nav>

      <div className="p-2 border-t border-[var(--border-secondary)] space-y-1">
        <SidebarItem
          icon={<Settings className="w-4 h-4" />}
          label="Settings"
          open={sidebarOpen}
          onClick={() => setSettingsOpen(true)}
        />
      </div>

      {sidebarOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-3 border-t border-[var(--border-secondary)]"
        >
          <div className="px-3 py-2.5 rounded-xl bg-gradient-to-r from-purple-600/10 to-cyan-600/10 border border-purple-500/10">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span className="text-[11px] font-semibold text-purple-300">AI Powered</span>
            </div>
            <p className="text-[10px] text-[var(--text-muted)] leading-relaxed">
              Connected to LM Studio for intelligent browser control
            </p>
          </div>
        </motion.div>
      )}
    </motion.aside>
  );
}

function SidebarItem({
  icon,
  label,
  active,
  open,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  open: boolean;
  onClick?: () => void;
}) {
  return (
    <motion.button
      whileHover={{ x: 2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`
        w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-all duration-200
        ${
          active
            ? "bg-gradient-to-r from-purple-600/15 to-cyan-600/10 text-[var(--text-primary)] border border-purple-500/15"
            : "text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]/50"
        }
      `}
      title={label}
    >
      <span className="shrink-0">{icon}</span>
      <AnimatePresence>
        {open && (
          <motion.span
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: "auto" }}
            exit={{ opacity: 0, width: 0 }}
            className="whitespace-nowrap overflow-hidden font-medium"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
