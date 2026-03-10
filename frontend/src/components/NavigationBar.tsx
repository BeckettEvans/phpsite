import { useState, useRef, KeyboardEvent, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, RotateCw, X, Search, Globe, Star, StarOff,
  Shield, Lock, Clock, Bookmark
} from 'lucide-react';
import { useBrowserStore } from '../store';

interface NavigationBarProps {
  onNavigate: (url: string) => void;
  onBack: () => void;
  onForward: () => void;
  onRefresh: () => void;
}

export function NavigationBar({ onNavigate, onBack, onForward, onRefresh }: NavigationBarProps) {
  const { currentUrl, currentTitle, tabs, activeTabId, bookmarks, addBookmark, removeBookmark,
    history, setAddressBarFocused } = useBrowserStore();

  const [inputValue, setInputValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<Array<{ url: string; title: string; type: 'history' | 'bookmark' }>>([]);
  const [selectedSuggestion, setSelectedSuggestion] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const activeTab = tabs.find(t => t.id === activeTabId);
  const isLoading = activeTab?.isLoading || false;

  const isBookmarked = bookmarks.some(b => b.url === currentUrl);
  const isSecure = currentUrl.startsWith('https://');

  useEffect(() => {
    if (!isFocused) {
      setInputValue(currentUrl);
    }
  }, [currentUrl, isFocused]);

  const handleFocus = () => {
    setIsFocused(true);
    setAddressBarFocused(true);
    setInputValue(currentUrl);
    setTimeout(() => inputRef.current?.select(), 50);
    updateSuggestions(currentUrl);
  };

  const handleBlur = () => {
    setTimeout(() => {
      setIsFocused(false);
      setAddressBarFocused(false);
      setSuggestions([]);
      setSelectedSuggestion(-1);
      setInputValue(currentUrl);
    }, 150);
  };

  const updateSuggestions = (value: string) => {
    if (!value) {
      setSuggestions([]);
      return;
    }
    const lower = value.toLowerCase();
    const historySuggestions = history
      .filter(h => h.url.toLowerCase().includes(lower) || h.title.toLowerCase().includes(lower))
      .slice(0, 5)
      .map(h => ({ url: h.url, title: h.title, type: 'history' as const }));

    const bookmarkSuggestions = bookmarks
      .filter(b => b.url.toLowerCase().includes(lower) || b.title.toLowerCase().includes(lower))
      .slice(0, 3)
      .map(b => ({ url: b.url, title: b.title, type: 'bookmark' as const }));

    setSuggestions([...bookmarkSuggestions, ...historySuggestions]);
    setSelectedSuggestion(-1);
  };

  const handleInput = (value: string) => {
    setInputValue(value);
    updateSuggestions(value);
  };

  const handleSubmit = (value?: string) => {
    const url = value || inputValue;
    if (!url.trim()) return;
    setIsFocused(false);
    setAddressBarFocused(false);
    setSuggestions([]);
    inputRef.current?.blur();
    onNavigate(url.trim());
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (selectedSuggestion >= 0 && suggestions[selectedSuggestion]) {
        handleSubmit(suggestions[selectedSuggestion].url);
      } else {
        handleSubmit();
      }
    } else if (e.key === 'Escape') {
      setInputValue(currentUrl);
      setSuggestions([]);
      inputRef.current?.blur();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedSuggestion(prev => Math.min(prev + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedSuggestion(prev => Math.max(prev - 1, -1));
    }
  };

  const toggleBookmark = () => {
    if (isBookmarked) {
      const b = bookmarks.find(b => b.url === currentUrl);
      if (b) removeBookmark(b.id);
    } else {
      addBookmark({ url: currentUrl, title: currentTitle || currentUrl });
    }
  };

  const displayValue = isFocused ? inputValue : (currentUrl || '');

  return (
    <div className="flex items-center gap-2 px-3 h-12 glass border-b border-white/5">
      {/* Nav buttons */}
      <div className="flex items-center gap-1 shrink-0">
        {[
          { icon: ArrowLeft, action: onBack, title: 'Back' },
          { icon: ArrowRight, action: onForward, title: 'Forward' },
        ].map(({ icon: Icon, action, title }) => (
          <motion.button
            key={title}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={action}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400
              hover:text-white hover:bg-white/8 transition-all duration-150"
            title={title}
          >
            <Icon size={15} />
          </motion.button>
        ))}

        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9, rotate: 180 }}
          onClick={isLoading ? () => {} : onRefresh}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400
            hover:text-white hover:bg-white/8 transition-all duration-150"
          title={isLoading ? 'Stop' : 'Refresh'}
        >
          {isLoading ? (
            <X size={15} className="text-red-400" />
          ) : (
            <RotateCw size={14} />
          )}
        </motion.button>
      </div>

      {/* Address bar */}
      <div className="relative flex-1">
        <motion.div
          animate={{
            boxShadow: isFocused
              ? '0 0 0 1px rgba(124, 58, 237, 0.5), 0 0 20px rgba(124, 58, 237, 0.15)'
              : '0 0 0 1px rgba(255,255,255,0.06)',
          }}
          className="flex items-center gap-2 px-3 h-8 rounded-xl glass-light overflow-hidden"
        >
          {/* Security indicator */}
          <div className="shrink-0">
            {currentUrl.startsWith('https://') ? (
              <Lock size={12} className="text-green-400" />
            ) : currentUrl.startsWith('http://') ? (
              <Globe size={12} className="text-slate-500" />
            ) : (
              <Search size={12} className="text-slate-500" />
            )}
          </div>

          <input
            ref={inputRef}
            value={displayValue}
            onChange={(e) => handleInput(e.target.value)}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-sm text-slate-100 outline-none placeholder-slate-500
              font-mono leading-none min-w-0"
            placeholder="Search or enter URL..."
            spellCheck={false}
            autoComplete="off"
          />

          {isLoading && (
            <div className="shrink-0 w-3 h-3 rounded-full border-2 border-purple-400/30 border-t-purple-400 animate-spin" />
          )}
        </motion.div>

        {/* Suggestions dropdown */}
        <AnimatePresence>
          {isFocused && suggestions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -4, scaleY: 0.9 }}
              animate={{ opacity: 1, y: 0, scaleY: 1 }}
              exit={{ opacity: 0, y: -4, scaleY: 0.9 }}
              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
              className="absolute top-full left-0 right-0 mt-1 glass rounded-xl overflow-hidden z-50
                shadow-glass-lg border border-white/08"
              style={{ transformOrigin: 'top' }}
            >
              {suggestions.map((s, i) => (
                <motion.button
                  key={s.url}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  onMouseDown={() => handleSubmit(s.url)}
                  className={`
                    w-full flex items-center gap-3 px-3 py-2 text-left transition-colors
                    ${selectedSuggestion === i ? 'bg-purple-500/15' : 'hover:bg-white/5'}
                  `}
                >
                  {s.type === 'bookmark' ? (
                    <Bookmark size={12} className="text-yellow-400 shrink-0" />
                  ) : (
                    <Clock size={12} className="text-slate-500 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-slate-200 truncate">{s.title}</div>
                    <div className="text-xs text-slate-500 truncate font-mono">{s.url}</div>
                  </div>
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1 shrink-0">
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={toggleBookmark}
          className="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150
            hover:bg-white/8"
          title={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
        >
          {isBookmarked ? (
            <Star size={14} className="text-yellow-400 fill-yellow-400" />
          ) : (
            <StarOff size={14} className="text-slate-400 hover:text-yellow-400" />
          )}
        </motion.button>
      </div>
    </div>
  );
}
