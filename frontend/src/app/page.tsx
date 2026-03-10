"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Zap, Globe, Brain, MousePointer2, Eye } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { createSession, getScreenshot, getTabs } from "@/lib/api";
import Background3D from "@/components/Background3D";
import Sidebar from "@/components/Sidebar";
import TabBar from "@/components/TabBar";
import AddressBar from "@/components/AddressBar";
import BrowserView from "@/components/BrowserView";
import AgentPanel from "@/components/AgentPanel";
import SettingsModal from "@/components/SettingsModal";

export default function Home() {
  const { sessionId, setSessionId, setTabs, setScreenshot, agentPanelOpen } = useAppStore();
  const [booting, setBooting] = useState(true);
  const [bootStage, setBootStage] = useState(0);

  useEffect(() => {
    const stages = [
      "Initializing quantum render engine...",
      "Loading AI neural pathways...",
      "Establishing browser connection...",
      "Ready.",
    ];

    let i = 0;
    const interval = setInterval(() => {
      i++;
      setBootStage(i);
      if (i >= stages.length) {
        clearInterval(interval);
        setTimeout(() => initSession(), 300);
      }
    }, 500);

    return () => clearInterval(interval);
  }, []);

  const initSession = async () => {
    try {
      const { session_id } = await createSession();
      setSessionId(session_id);
      const tabs = await getTabs(session_id);
      setTabs(tabs);
      try {
        const ss = await getScreenshot(session_id);
        setScreenshot(ss.image);
      } catch {
        // blank tab has no screenshot
      }
    } catch (e) {
      console.error("Failed to create session:", e);
    } finally {
      setBooting(false);
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden relative">
      <Background3D />

      <AnimatePresence mode="wait">
        {booting ? (
          <BootScreen key="boot" stage={bootStage} />
        ) : (
          <motion.div
            key="app"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="relative z-10 h-full flex"
          >
            <Sidebar />

            <div className="flex-1 flex flex-col min-w-0">
              <TabBar />
              <AddressBar />
              <div className="flex-1 flex overflow-hidden">
                <BrowserView />
                <AnimatePresence>
                  {agentPanelOpen && <AgentPanel />}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SettingsModal />
    </div>
  );
}

function BootScreen({ stage }: { stage: number }) {
  const stages = [
    { icon: <Globe className="w-5 h-5" />, text: "Initializing quantum render engine..." },
    { icon: <Brain className="w-5 h-5" />, text: "Loading AI neural pathways..." },
    { icon: <MousePointer2 className="w-5 h-5" />, text: "Establishing browser connection..." },
    { icon: <Eye className="w-5 h-5" />, text: "Ready." },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.4 }}
      className="relative z-10 h-full flex flex-col items-center justify-center gap-8"
    >
      <motion.div
        className="relative"
        initial={{ scale: 0 }}
        animate={{ scale: 1, rotate: [0, 5, -5, 0] }}
        transition={{ type: "spring", stiffness: 200, damping: 15 }}
      >
        <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-purple-600 via-violet-600 to-cyan-600 flex items-center justify-center shadow-2xl shadow-purple-500/30">
          <Zap className="w-12 h-12 text-white" />
        </div>
        <motion.div
          className="absolute inset-0 rounded-3xl bg-gradient-to-br from-purple-600 to-cyan-600"
          animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0, 0.3] }}
          transition={{ duration: 2, repeat: Infinity }}
        />

        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute w-3 h-3 rounded-full bg-purple-400"
            style={{ top: "50%", left: "50%" }}
            animate={{
              x: [0, Math.cos((i * 2 * Math.PI) / 3) * 50],
              y: [0, Math.sin((i * 2 * Math.PI) / 3) * 50],
              opacity: [0, 1, 0],
              scale: [0, 1, 0],
            }}
            transition={{ duration: 2, repeat: Infinity, delay: i * 0.3 }}
          />
        ))}
      </motion.div>

      <div className="text-center space-y-2">
        <motion.h1
          className="text-3xl font-bold text-gradient"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          Agentic Browser
        </motion.h1>
        <motion.p
          className="text-sm text-[var(--text-muted)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          AI-Powered Web Navigation
        </motion.p>
      </div>

      <div className="w-64 space-y-3">
        {stages.map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -20 }}
            animate={i <= stage ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: 0.1 }}
            className={`flex items-center gap-3 text-xs ${
              i < stage
                ? "text-green-400"
                : i === stage
                  ? "text-purple-400"
                  : "text-[var(--text-muted)]"
            }`}
          >
            {i < stage ? (
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                <div className="w-5 h-5 rounded-full bg-green-500/20 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-green-400" />
                </div>
              </motion.div>
            ) : i === stage ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <div className="w-5 h-5 rounded-full border border-[var(--border-secondary)]" />
            )}
            <span>{s.text}</span>
          </motion.div>
        ))}
      </div>

      <motion.div
        className="w-48 h-1 rounded-full bg-[var(--bg-tertiary)] overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <motion.div
          className="h-full bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full"
          initial={{ width: "0%" }}
          animate={{ width: `${(stage / 3) * 100}%` }}
          transition={{ duration: 0.5 }}
        />
      </motion.div>
    </motion.div>
  );
}
