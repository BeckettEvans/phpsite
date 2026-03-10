import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings, Wifi, WifiOff, Bot, ChevronLeft, ChevronRight,
  BookMarked, History, PanelRightClose, PanelRightOpen, Globe2, Cpu
} from 'lucide-react';
import { Background } from './components/Background';
import { TabBar } from './components/TabBar';
import { NavigationBar } from './components/NavigationBar';
import { BrowserView } from './components/BrowserView';
import { AgentPanel } from './components/AgentPanel';
import { SettingsModal } from './components/SettingsModal';
import { useWebSocket } from './hooks/useWebSocket';
import { useBrowserStore } from './store';

export function App() {
  const {
    isConnected, agentPanelOpen, setAgentPanelOpen,
    settingsOpen, setSettingsOpen, bookmarks, history
  } = useBrowserStore();

  const sendMessage = useWebSocket();

  const handleNavigate = (url: string) => sendMessage({ type: 'navigate', url });
  const handleBack = () => sendMessage({ type: 'go_back' });
  const handleForward = () => sendMessage({ type: 'go_forward' });
  const handleRefresh = () => {
    const { currentUrl } = useBrowserStore.getState();
    if (currentUrl) sendMessage({ type: 'navigate', url: currentUrl });
  };
  const handleNewTab = () => sendMessage({ type: 'new_tab' });
  const handleCloseTab = (tabId: string) => sendMessage({ type: 'close_tab', tabId });
  const handleSwitchTab = (tabId: string) => {
    useBrowserStore.getState().setActiveTab(tabId);
    sendMessage({ type: 'switch_tab', tabId });
  };
  const handleSaveSettings = (settings: object) => sendMessage({ type: 'settings', settings });

  return (
    <div className="w-screen h-screen overflow-hidden flex flex-col" style={{ background: '#050508' }}>
      <Background />

      {/* Main window */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 25, delay: 0.1 }}
        className="relative flex flex-col w-full h-full"
        style={{ zIndex: 1 }}
      >
        {/* Title bar */}
        <div className="shrink-0 h-10 glass border-b border-white/05 flex items-center px-4 gap-3 no-select">
          {/* Traffic lights */}
          <div className="flex items-center gap-1.5 mr-2">
            <div className="w-3 h-3 rounded-full bg-red-500/80 hover:bg-red-500 transition-colors cursor-pointer" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/80 hover:bg-yellow-500 transition-colors cursor-pointer" />
            <div className="w-3 h-3 rounded-full bg-green-500/80 hover:bg-green-500 transition-colors cursor-pointer" />
          </div>

          {/* Logo */}
          <div className="flex items-center gap-2">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
              className="w-5 h-5 rounded-md flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #2563eb)' }}
            >
              <Globe2 size={11} className="text-white" />
            </motion.div>
            <span className="text-xs font-semibold gradient-text">Agentic Browser</span>
          </div>

          {/* Tab bar */}
          <div className="flex-1 min-w-0">
            <TabBar
              onNewTab={handleNewTab}
              onCloseTab={handleCloseTab}
              onSwitchTab={handleSwitchTab}
            />
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5 mr-1">
              {isConnected ? (
                <Wifi size={12} className="text-green-400" />
              ) : (
                <WifiOff size={12} className="text-red-400" />
              )}
              <span className="text-xs text-slate-500">{isConnected ? 'Live' : 'Offline'}</span>
            </div>

            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setAgentPanelOpen(!agentPanelOpen)}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all
                ${agentPanelOpen ? 'glass-bright text-purple-300' : 'glass-light text-slate-400 hover:text-white'}`}
              title={agentPanelOpen ? 'Hide AI Panel' : 'Show AI Panel'}
            >
              {agentPanelOpen ? <PanelRightClose size={13} /> : <PanelRightOpen size={13} />}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setSettingsOpen(true)}
              className="w-7 h-7 rounded-lg flex items-center justify-center glass-light
                text-slate-400 hover:text-white transition-all"
              title="Settings"
            >
              <Settings size={13} />
            </motion.button>
          </div>
        </div>

        {/* Navigation bar */}
        <NavigationBar
          onNavigate={handleNavigate}
          onBack={handleBack}
          onForward={handleForward}
          onRefresh={handleRefresh}
        />

        {/* Main content area */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Browser viewport */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
            <BrowserView sendMessage={sendMessage} />
          </div>

          {/* AI Agent panel */}
          <AnimatePresence initial={false}>
            {agentPanelOpen && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 380, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                className="flex-shrink-0 h-full border-l border-white/05 overflow-hidden"
                style={{ minWidth: 0 }}
              >
                <motion.div
                  initial={{ x: 40, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 40, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 35, delay: 0.05 }}
                  className="w-[380px] h-full glass flex flex-col"
                >
                  <AgentPanel sendMessage={sendMessage} />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Connection overlay */}
        <AnimatePresence>
          {!isConnected && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none"
              style={{ backdropFilter: 'blur(2px)', background: 'rgba(5,5,8,0.5)' }}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="glass rounded-2xl p-8 flex flex-col items-center gap-4 max-w-sm text-center
                  pointer-events-auto"
                style={{ border: '1px solid rgba(124,58,237,0.2)', boxShadow: '0 24px 64px rgba(0,0,0,0.6)' }}
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                  className="w-14 h-14 rounded-2xl flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.4), rgba(37,99,235,0.3))' }}
                >
                  <Cpu size={28} className="text-purple-300" />
                </motion.div>
                <div>
                  <div className="text-lg font-semibold gradient-text mb-1">Connecting to Browser</div>
                  <div className="text-sm text-slate-500">Starting up the browser backend...</div>
                </div>
                <div className="flex gap-1">
                  {[0, 1, 2].map(i => (
                    <motion.div
                      key={i}
                      animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 1, repeat: Infinity, delay: i * 0.25 }}
                      className="w-2 h-2 rounded-full bg-purple-400"
                    />
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Settings modal */}
      {settingsOpen && <SettingsModal onSave={handleSaveSettings} />}
    </div>
  );
}
