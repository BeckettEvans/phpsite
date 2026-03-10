"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Shield,
  Search,
  Sparkles,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import {
  navigate as apiNavigate,
  goBack,
  goForward,
  getScreenshot,
  getTabs,
} from "@/lib/api";

export default function AddressBar() {
  const {
    sessionId,
    currentUrl,
    setCurrentUrl,
    setPageTitle,
    setScreenshot,
    setTabs,
    isLoading,
    setIsLoading,
    setAgentPanelOpen,
    agentPanelOpen,
  } = useAppStore();

  const [inputValue, setInputValue] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isFocused) setInputValue(currentUrl);
  }, [currentUrl, isFocused]);

  const handleNavigate = async (url?: string) => {
    if (!sessionId) return;
    const target = url || inputValue;
    if (!target.trim()) return;
    setIsLoading(true);
    try {
      const res = await apiNavigate(sessionId, target);
      setCurrentUrl(res.url || target);
      setPageTitle(res.title || "");
      const ss = await getScreenshot(sessionId);
      setScreenshot(ss.image);
      const tabsData = await getTabs(sessionId);
      setTabs(tabsData);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = async () => {
    if (!sessionId) return;
    setIsLoading(true);
    try {
      const res = await goBack(sessionId);
      setCurrentUrl(res.url || "");
      setPageTitle(res.title || "");
      const ss = await getScreenshot(sessionId);
      setScreenshot(ss.image);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForward = async () => {
    if (!sessionId) return;
    setIsLoading(true);
    try {
      const res = await goForward(sessionId);
      setCurrentUrl(res.url || "");
      setPageTitle(res.title || "");
      const ss = await getScreenshot(sessionId);
      setScreenshot(ss.image);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = () => handleNavigate(currentUrl);

  const isSecure = currentUrl.startsWith("https://");

  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-[var(--bg-secondary)] border-b border-[var(--border-secondary)]">
      <div className="flex items-center gap-1">
        <NavButton onClick={handleBack} title="Back">
          <ArrowLeft className="w-4 h-4" />
        </NavButton>
        <NavButton onClick={handleForward} title="Forward">
          <ArrowRight className="w-4 h-4" />
        </NavButton>
        <NavButton onClick={handleRefresh} title="Refresh">
          <RotateCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
        </NavButton>
      </div>

      <motion.div
        className={`
          flex-1 flex items-center gap-2 px-3 py-1.5 rounded-xl
          bg-[var(--bg-primary)] border transition-all duration-300
          ${isFocused ? "border-purple-500/40 shadow-lg shadow-purple-500/10" : "border-[var(--border-secondary)]"}
        `}
        animate={isFocused ? { scale: 1.005 } : { scale: 1 }}
      >
        {currentUrl && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="shrink-0">
            {isSecure ? (
              <Shield className="w-3.5 h-3.5 text-green-400" />
            ) : (
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            )}
          </motion.div>
        )}
        <input
          ref={inputRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onFocus={() => {
            setIsFocused(true);
            inputRef.current?.select();
          }}
          onBlur={() => setIsFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleNavigate();
            if (e.key === "Escape") inputRef.current?.blur();
          }}
          placeholder="Search or enter URL..."
          className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] border-none"
        />
        {isLoading && (
          <motion.div
            className="absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-purple-500 via-cyan-400 to-purple-500"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 2, ease: "easeInOut" }}
          />
        )}
      </motion.div>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setAgentPanelOpen(!agentPanelOpen)}
        className={`
          p-2 rounded-xl transition-all duration-300
          ${agentPanelOpen
            ? "bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-lg shadow-purple-500/25"
            : "bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }
        `}
        title="AI Agent Panel"
      >
        <Sparkles className="w-4 h-4" />
      </motion.button>
    </div>
  );
}

function NavButton({
  children,
  onClick,
  title,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      title={title}
      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-colors"
    >
      {children}
    </motion.button>
  );
}
