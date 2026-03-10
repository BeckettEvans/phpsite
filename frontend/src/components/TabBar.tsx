import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Globe, Loader2, Layout } from 'lucide-react';
import { useBrowserStore } from '../store';

interface TabBarProps {
  onNewTab: () => void;
  onCloseTab: (tabId: string) => void;
  onSwitchTab: (tabId: string) => void;
}

export function TabBar({ onNewTab, onCloseTab, onSwitchTab }: TabBarProps) {
  const { tabs, activeTabId } = useBrowserStore();

  const getFavicon = (url: string) => {
    try {
      const u = new URL(url);
      return `https://www.google.com/s2/favicons?domain=${u.hostname}&sz=16`;
    } catch {
      return null;
    }
  };

  return (
    <div className="flex items-center h-10 px-2 gap-1 overflow-x-auto overflow-y-hidden no-select"
      style={{ scrollbarWidth: 'none' }}>

      <AnimatePresence initial={false}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          const favicon = tab.favicon || getFavicon(tab.url);

          return (
            <motion.div
              key={tab.id}
              layout
              initial={{ opacity: 0, scale: 0.85, x: -10 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.85, x: -10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              onClick={() => onSwitchTab(tab.id)}
              className={`
                relative flex items-center gap-2 px-3 h-8 rounded-lg cursor-pointer
                min-w-[120px] max-w-[200px] shrink-0 group select-none
                transition-all duration-200
                ${isActive
                  ? 'glass-bright glow-border-purple text-white'
                  : 'glass-light text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }
              `}
              style={{
                transform: isActive ? 'translateZ(2px)' : 'translateZ(0)',
              }}
            >
              {isActive && (
                <motion.div
                  layoutId="active-tab-indicator"
                  className="absolute inset-0 rounded-lg"
                  style={{
                    background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(37,99,235,0.1))',
                  }}
                  transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                />
              )}

              <div className="relative flex items-center gap-2 min-w-0 flex-1">
                {tab.isLoading ? (
                  <Loader2 size={12} className="animate-spin text-purple-400 shrink-0" />
                ) : favicon ? (
                  <img
                    src={favicon}
                    className="w-3.5 h-3.5 shrink-0 rounded-sm"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    alt=""
                  />
                ) : (
                  <Globe size={12} className="shrink-0 text-slate-500" />
                )}

                <span className="text-xs font-medium truncate flex-1 leading-none">
                  {tab.title || tab.url || 'New Tab'}
                </span>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
                className={`
                  relative shrink-0 w-4 h-4 rounded flex items-center justify-center
                  transition-all duration-150
                  opacity-0 group-hover:opacity-100
                  ${isActive ? 'opacity-60 hover:opacity-100' : ''}
                  hover:bg-white/10 hover:text-white
                `}
              >
                <X size={10} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        onClick={onNewTab}
        className="shrink-0 w-8 h-8 rounded-lg glass-light flex items-center justify-center
          text-slate-400 hover:text-white transition-colors ml-1 hover:glow-border-purple"
        title="New Tab"
      >
        <Plus size={14} />
      </motion.button>

      <div className="ml-auto shrink-0 flex items-center gap-2 pr-1">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Layout size={12} />
          <span>{tabs.length}</span>
        </div>
      </div>
    </div>
  );
}
