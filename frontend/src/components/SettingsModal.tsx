"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Server, Cpu, CheckCircle2, AlertCircle, RefreshCw, Wifi } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { getModels, updateSettings } from "@/lib/api";

export default function SettingsModal() {
  const {
    settingsOpen,
    setSettingsOpen,
    lmStudioUrl,
    setLmStudioUrl,
    models,
    setModels,
    selectedModel,
    setSelectedModel,
  } = useAppStore();

  const [urlInput, setUrlInput] = useState(lmStudioUrl);
  const [status, setStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setUrlInput(lmStudioUrl);
  }, [lmStudioUrl]);

  const testConnection = async () => {
    setStatus("connecting");
    setErrorMsg("");
    try {
      await updateSettings({ lm_studio_url: urlInput });
      setLmStudioUrl(urlInput);
      const res = await getModels();
      const validModels = res.models.filter((m: string) => !m.startsWith("Error"));
      if (validModels.length > 0) {
        setModels(validModels);
        if (!selectedModel) setSelectedModel(validModels[0]);
        setStatus("connected");
      } else {
        setStatus("error");
        setErrorMsg(res.models[0] || "No models found. Make sure LM Studio is running with a model loaded.");
      }
    } catch (e) {
      setStatus("error");
      setErrorMsg(e instanceof Error ? e.message : "Connection failed");
    }
  };

  const handleSave = async () => {
    await updateSettings({ lm_studio_url: urlInput, model: selectedModel });
    setLmStudioUrl(urlInput);
    setSettingsOpen(false);
  };

  return (
    <AnimatePresence>
      {settingsOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={() => setSettingsOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full max-w-lg glass-strong rounded-2xl shadow-2xl shadow-purple-500/10 overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-secondary)]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center">
                    <Server className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">Settings</h2>
                    <p className="text-xs text-[var(--text-muted)]">Configure LM Studio connection</p>
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setSettingsOpen(false)}
                  className="p-2 rounded-lg text-[var(--text-muted)] hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </motion.button>
              </div>

              <div className="p-6 space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-[var(--text-secondary)] flex items-center gap-2">
                    <Wifi className="w-4 h-4 text-purple-400" />
                    LM Studio Server URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="http://localhost:1234/v1"
                      className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-secondary)] text-sm focus:border-purple-500/40 transition-colors"
                    />
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={testConnection}
                      disabled={status === "connecting"}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50"
                    >
                      {status === "connecting" ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Wifi className="w-4 h-4" />
                      )}
                      Test
                    </motion.button>
                  </div>

                  <AnimatePresence>
                    {status === "connected" && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2 text-xs text-green-400"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Connected successfully
                      </motion.div>
                    )}
                    {status === "error" && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2 text-xs text-red-400"
                      >
                        <AlertCircle className="w-3.5 h-3.5" /> {errorMsg}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-[var(--text-secondary)] flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-cyan-400" />
                    Model
                  </label>
                  {models.length > 0 ? (
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-secondary)] text-sm focus:border-purple-500/40 transition-colors appearance-none cursor-pointer"
                    >
                      {models.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)] px-4 py-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-secondary)]">
                      Test the connection first to load available models
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/10">
                  <h4 className="text-xs font-medium text-purple-300 mb-2">Quick Setup</h4>
                  <ol className="text-xs text-[var(--text-muted)] space-y-1.5">
                    <li>1. Download and install <a href="https://lmstudio.ai" target="_blank" rel="noreferrer" className="text-purple-400 hover:underline">LM Studio</a></li>
                    <li>2. Load a vision-capable model (e.g. llava, qwen-vl)</li>
                    <li>3. Start the local server (default port 1234)</li>
                    <li>4. Click &quot;Test&quot; above to verify connection</li>
                  </ol>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-[var(--border-secondary)] flex justify-end gap-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSettingsOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm text-[var(--text-secondary)] hover:text-white transition-colors"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSave}
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 text-white text-sm font-medium"
                >
                  Save Settings
                </motion.button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
