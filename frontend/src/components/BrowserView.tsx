"use client";

import { useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Monitor, MousePointer2, Loader2, Maximize2 } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { clickPage, getScreenshot, typePage, scrollPage, getTabs } from "@/lib/api";

export default function BrowserView() {
  const { sessionId, screenshot, setScreenshot, isLoading, setCurrentUrl, setPageTitle, setTabs, isAgentRunning } =
    useAppStore();
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [clickRipple, setClickRipple] = useState<{ x: number; y: number; id: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const getScaledCoords = useCallback(
    (e: React.MouseEvent) => {
      if (!imgRef.current) return { x: 0, y: 0 };
      const rect = imgRef.current.getBoundingClientRect();
      const scaleX = 1280 / rect.width;
      const scaleY = 800 / rect.height;
      return {
        x: Math.round((e.clientX - rect.left) * scaleX),
        y: Math.round((e.clientY - rect.top) * scaleY),
      };
    },
    [],
  );

  const handleClick = async (e: React.MouseEvent) => {
    if (!sessionId || isAgentRunning) return;
    const { x, y } = getScaledCoords(e);
    const rect = imgRef.current?.getBoundingClientRect();
    if (rect) {
      setClickRipple({ x: e.clientX - rect.left, y: e.clientY - rect.top, id: Date.now() });
      setTimeout(() => setClickRipple(null), 600);
    }
    try {
      const res = await clickPage(sessionId, x, y);
      setCurrentUrl(res.url || "");
      setPageTitle(res.title || "");
      const ss = await getScreenshot(sessionId);
      setScreenshot(ss.image);
      const tabsData = await getTabs(sessionId);
      setTabs(tabsData);
    } catch (e) {
      console.error(e);
    }
  };

  const handleScroll = async (e: React.WheelEvent) => {
    if (!sessionId || isAgentRunning) return;
    const direction = e.deltaY > 0 ? "down" : "up";
    try {
      await scrollPage(sessionId, direction, 3);
      const ss = await getScreenshot(sessionId);
      setScreenshot(ss.image);
    } catch (err) {
      console.error(err);
    }
  };

  const handleKeyDown = async (e: React.KeyboardEvent) => {
    if (!sessionId || isAgentRunning) return;
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      await typePage(sessionId, e.key);
      const ss = await getScreenshot(sessionId);
      setScreenshot(ss.image);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!isFullscreen) {
      containerRef.current.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
    setIsFullscreen(!isFullscreen);
  };

  return (
    <div
      ref={containerRef}
      className="relative flex-1 bg-[var(--bg-primary)] overflow-hidden"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <AnimatePresence mode="wait">
        {screenshot ? (
          <motion.div
            key="browser"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3 }}
            className="relative w-full h-full"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={`data:image/jpeg;base64,${screenshot}`}
              alt="Browser view"
              className="w-full h-full object-contain cursor-pointer"
              onClick={handleClick}
              onWheel={handleScroll}
              draggable={false}
            />

            <AnimatePresence>
              {clickRipple && (
                <motion.div
                  key={clickRipple.id}
                  initial={{ scale: 0, opacity: 0.8 }}
                  animate={{ scale: 2.5, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className="absolute w-8 h-8 rounded-full border-2 border-purple-400 pointer-events-none"
                  style={{
                    left: clickRipple.x - 16,
                    top: clickRipple.y - 16,
                    boxShadow: "0 0 20px rgba(168, 85, 247, 0.5)",
                  }}
                />
              )}
            </AnimatePresence>

            {isAgentRunning && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 bg-purple-500/5 pointer-events-none border-2 border-purple-500/20 rounded-lg"
              >
                <div className="absolute top-3 right-3 flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs text-purple-300">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  >
                    <Loader2 className="w-3 h-3" />
                  </motion.div>
                  AI is controlling the browser
                </div>
              </motion.div>
            )}

            <button
              onClick={toggleFullscreen}
              className="absolute bottom-3 right-3 p-2 rounded-lg glass text-[var(--text-muted)] hover:text-white transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center h-full gap-6"
          >
            <motion.div
              className="relative"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            >
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-purple-600/20 to-cyan-600/20 flex items-center justify-center border border-purple-500/20">
                <Monitor className="w-12 h-12 text-purple-400" />
              </div>
              <motion.div
                className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center"
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <MousePointer2 className="w-4 h-4 text-white" />
              </motion.div>
            </motion.div>

            <div className="text-center space-y-2">
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">Ready to Browse</h3>
              <p className="text-sm text-[var(--text-muted)] max-w-md">
                Enter a URL in the address bar or ask the AI agent to navigate for you.
                <br />
                The AI can see and control everything in this browser.
              </p>
            </div>

            <div className="flex gap-3">
              {["google.com", "github.com", "wikipedia.org"].map((site) => (
                <QuickLink key={site} url={site} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isLoading && (
        <motion.div
          className="absolute top-0 left-0 right-0 h-0.5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="h-full bg-gradient-to-r from-purple-500 via-cyan-400 to-purple-500"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
          />
        </motion.div>
      )}
    </div>
  );
}

function QuickLink({ url }: { url: string }) {
  const { sessionId, setCurrentUrl, setPageTitle, setScreenshot, setTabs, setIsLoading } = useAppStore();
  const handleClick = async () => {
    if (!sessionId) return;
    setIsLoading(true);
    try {
      const { navigate, getScreenshot: getSS, getTabs: getT } = await import("@/lib/api");
      const res = await navigate(sessionId, `https://${url}`);
      setCurrentUrl(res.url || url);
      setPageTitle(res.title || "");
      const ss = await getSS(sessionId);
      setScreenshot(ss.image);
      const tabs = await getT(sessionId);
      setTabs(tabs);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.button
      whileHover={{ scale: 1.05, y: -2 }}
      whileTap={{ scale: 0.95 }}
      onClick={handleClick}
      className="px-4 py-2 rounded-xl glass text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors card-3d"
    >
      {url}
    </motion.button>
  );
}
