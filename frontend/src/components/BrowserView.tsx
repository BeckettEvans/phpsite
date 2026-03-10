import { useRef, useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, Wifi, WifiOff, Loader2, MousePointer2, Keyboard, Scroll } from 'lucide-react';
import { useBrowserStore } from '../store';

const BROWSER_WIDTH = 1280;
const BROWSER_HEIGHT = 800;

interface BrowserViewProps {
  sendMessage: (msg: object) => void;
}

export function BrowserView({ sendMessage }: BrowserViewProps) {
  const { currentScreenshot, currentUrl, currentTitle, isConnected, isAgentRunning, lastAgentAction } = useBrowserStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const [showClickIndicator, setShowClickIndicator] = useState<{ x: number; y: number } | null>(null);

  const getScaledCoords = useCallback((clientX: number, clientY: number) => {
    const container = containerRef.current;
    if (!container) return null;
    const rect = container.getBoundingClientRect();
    const scaleX = BROWSER_WIDTH / rect.width;
    const scaleY = BROWSER_HEIGHT / rect.height;
    return {
      x: Math.round((clientX - rect.left) * scaleX),
      y: Math.round((clientY - rect.top) * scaleY),
      displayX: clientX - rect.left,
      displayY: clientY - rect.top,
    };
  }, []);

  const handleClick = useCallback((e: React.MouseEvent) => {
    if (isAgentRunning) return;
    const coords = getScaledCoords(e.clientX, e.clientY);
    if (!coords) return;

    setShowClickIndicator({ x: coords.displayX, y: coords.displayY });
    setTimeout(() => setShowClickIndicator(null), 600);

    sendMessage({ type: 'click', x: coords.x, y: coords.y });
  }, [isAgentRunning, getScaledCoords, sendMessage]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (isAgentRunning) return;
    e.preventDefault();
    sendMessage({ type: 'scroll', deltaY: e.deltaY });
  }, [isAgentRunning, sendMessage]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (isAgentRunning) return;
    const specialKeys = ['Enter', 'Tab', 'Escape', 'Backspace', 'Delete', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', 'F5'];
    if (specialKeys.includes(e.key)) {
      e.preventDefault();
      sendMessage({ type: 'key', key: e.key });
    } else if (e.ctrlKey || e.metaKey) {
      if (e.key === 'a') { e.preventDefault(); sendMessage({ type: 'key', key: 'Control+a' }); }
      if (e.key === 'c') { e.preventDefault(); sendMessage({ type: 'key', key: 'Control+c' }); }
      if (e.key === 'v') { e.preventDefault(); sendMessage({ type: 'key', key: 'Control+v' }); }
    } else if (e.key.length === 1) {
      sendMessage({ type: 'type', text: e.key });
    }
  }, [isAgentRunning, sendMessage]);

  const getActionIcon = () => {
    if (!lastAgentAction) return null;
    switch (lastAgentAction.action.type) {
      case 'click': return <MousePointer2 size={12} />;
      case 'type': return <Keyboard size={12} />;
      case 'scroll': return <Scroll size={12} />;
      default: return <Globe size={12} />;
    }
  };

  return (
    <div className="relative flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* Browser viewport */}
      <div
        className="relative flex-1 overflow-hidden bg-black"
        style={{ perspective: '1200px' }}
      >
        <motion.div
          ref={containerRef}
          className="w-full h-full relative browser-viewport focus:outline-none"
          tabIndex={0}
          onClick={handleClick}
          onWheel={handleWheel}
          onKeyDown={handleKeyDown}
          animate={{
            rotateX: isAgentRunning ? 0.5 : 0,
            rotateY: isAgentRunning ? 0 : 0,
          }}
          transition={{ type: 'spring', stiffness: 100, damping: 20 }}
          style={{ transformStyle: 'preserve-3d' }}
        >
          {currentScreenshot ? (
            <motion.img
              src={`data:image/jpeg;base64,${currentScreenshot}`}
              className="w-full h-full object-cover"
              style={{ imageRendering: 'crisp-edges' }}
              draggable={false}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.15 }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center"
              style={{ background: 'radial-gradient(ellipse at center, rgba(124,58,237,0.08) 0%, #050508 70%)' }}>
              {isConnected ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center gap-4 text-center"
                >
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    className="w-12 h-12 rounded-full border-2 border-purple-500/30 border-t-purple-400"
                  />
                  <div className="text-slate-400 text-sm">Loading browser...</div>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center gap-4"
                >
                  <WifiOff size={48} className="text-slate-600" />
                  <div className="text-slate-400 text-lg font-medium">Connecting to backend...</div>
                  <div className="text-slate-600 text-sm font-mono">ws://localhost:3001/ws</div>
                  <div className="text-slate-500 text-xs max-w-xs text-center">
                    Make sure the backend server is running with <span className="font-mono text-purple-400">npm run dev</span>
                  </div>
                </motion.div>
              )}
            </div>
          )}

          {/* Click indicator */}
          <AnimatePresence>
            {showClickIndicator && (
              <motion.div
                key={`click-${showClickIndicator.x}-${showClickIndicator.y}`}
                initial={{ scale: 0, opacity: 1 }}
                animate={{ scale: 2.5, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="absolute pointer-events-none"
                style={{
                  left: showClickIndicator.x - 10,
                  top: showClickIndicator.y - 10,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  border: '2px solid rgba(124, 58, 237, 0.8)',
                  boxShadow: '0 0 10px rgba(124, 58, 237, 0.5)',
                }}
              />
            )}
          </AnimatePresence>

          {/* Agent running overlay */}
          <AnimatePresence>
            {isAgentRunning && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'linear-gradient(180deg, rgba(124,58,237,0.05) 0%, transparent 30%, transparent 70%, rgba(124,58,237,0.05) 100%)',
                  boxShadow: 'inset 0 0 60px rgba(124, 58, 237, 0.1)',
                }}
              />
            )}
          </AnimatePresence>

          {/* Agent action indicator */}
          <AnimatePresence>
            {lastAgentAction && isAgentRunning && (
              <motion.div
                key={lastAgentAction.action.type}
                initial={{ opacity: 0, y: 8, x: '-50%' }}
                animate={{ opacity: 1, y: 0, x: '-50%' }}
                exit={{ opacity: 0, y: -8, x: '-50%' }}
                className="absolute bottom-4 left-1/2 glass-bright rounded-full px-4 py-2
                  flex items-center gap-2 pointer-events-none"
                style={{ boxShadow: '0 0 20px rgba(124, 58, 237, 0.3)' }}
              >
                <span className="text-purple-400">{getActionIcon()}</span>
                <span className="text-xs font-mono text-purple-200 font-medium">
                  {lastAgentAction.action.type}
                  {lastAgentAction.action.params?.url
                    ? `: ${String(lastAgentAction.action.params.url).slice(0, 40)}...`
                    : lastAgentAction.action.params?.text
                    ? `: "${String(lastAgentAction.action.params.text).slice(0, 30)}"`
                    : ''}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-3 px-3 h-6 glass border-t border-white/5 text-xs text-slate-500 shrink-0">
        <div className="flex items-center gap-1.5">
          <div className={`status-dot ${isConnected ? 'connected' : 'disconnected'}`} />
          <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
        </div>
        {currentUrl && (
          <>
            <span className="text-slate-700">•</span>
            <span className="font-mono truncate max-w-xs">{currentUrl}</span>
          </>
        )}
        {isAgentRunning && (
          <>
            <span className="text-slate-700">•</span>
            <div className="flex items-center gap-1 text-purple-400">
              <Loader2 size={9} className="animate-spin" />
              <span>Agent running</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
