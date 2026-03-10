import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot, User, Send, StopCircle, Sparkles, ChevronRight,
  Globe, MousePointer2, Keyboard, Scroll, ArrowLeft, ArrowRight,
  PlusCircle, Terminal, Zap, Copy, Check
} from 'lucide-react';
import { useBrowserStore } from '../store';
import { AgentMessage } from '../types';

interface AgentPanelProps {
  sendMessage: (msg: object) => void;
}

const ACTION_ICONS: Record<string, JSX.Element> = {
  navigate: <Globe size={11} />,
  click: <MousePointer2 size={11} />,
  type: <Keyboard size={11} />,
  scroll: <Scroll size={11} />,
  go_back: <ArrowLeft size={11} />,
  go_forward: <ArrowRight size={11} />,
  new_tab: <PlusCircle size={11} />,
  key: <Terminal size={11} />,
  done: <Zap size={11} />,
};

const ACTION_COLORS: Record<string, string> = {
  navigate: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  click: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  type: 'bg-green-500/20 text-green-300 border-green-500/30',
  scroll: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  go_back: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  go_forward: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  new_tab: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
  key: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  done: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
};

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={copy} className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-white/10">
      {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} className="text-slate-400" />}
    </button>
  );
}

function MessageBubble({ message }: { message: AgentMessage }) {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  if (isSystem) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="agent-message-enter"
      >
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg glass-light text-xs text-slate-400 border border-white/05 mx-2">
          <span className="shrink-0">💡</span>
          <span>{message.content}</span>
        </div>
      </motion.div>
    );
  }

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        className="flex items-start gap-2.5 justify-end agent-message-enter"
      >
        <div className="flex flex-col items-end gap-1 max-w-[85%]">
          <div className="glass-bright rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm text-white leading-relaxed"
            style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(37,99,235,0.2))' }}>
            {message.content}
          </div>
          <span className="text-xs text-slate-600 px-1">
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center shrink-0 mt-0.5">
          <User size={14} className="text-white" />
        </div>
      </motion.div>
    );
  }

  // Assistant message
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className="flex items-start gap-2.5 agent-message-enter group"
    >
      <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5"
        style={{ background: 'linear-gradient(135deg, #7c3aed, #2563eb)' }}>
        <Bot size={14} className="text-white" />
      </div>

      <div className="flex flex-col gap-1 max-w-[88%] min-w-0">
        <div className="glass rounded-2xl rounded-tl-sm px-4 py-3 relative group"
          style={{ border: '1px solid rgba(124,58,237,0.2)' }}>
          <div className="absolute top-2 right-2">
            <CopyButton text={message.content} />
          </div>

          <div className={`text-sm text-slate-200 leading-relaxed whitespace-pre-wrap break-words pr-6 ${message.isStreaming ? 'agent-typing' : ''}`}>
            {parseMessageContent(message.content)}
          </div>
        </div>

        {message.actions && message.actions.length > 0 && (
          <div className="flex flex-wrap gap-1 px-1">
            {message.actions.map((action, i) => (
              <span
                key={i}
                className={`action-badge border ${ACTION_COLORS[action.type] || 'bg-slate-500/20 text-slate-300 border-slate-500/30'}`}
              >
                {ACTION_ICONS[action.type] || <ChevronRight size={10} />}
                {action.type}
              </span>
            ))}
          </div>
        )}

        <span className="text-xs text-slate-600 px-1">
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </motion.div>
  );
}

function parseMessageContent(content: string): React.ReactNode {
  // Try to detect and format JSON thinking/action blocks
  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.thinking || parsed.action) {
        return (
          <div className="space-y-2">
            {parsed.thinking && (
              <div>
                <div className="text-xs text-slate-500 mb-1 font-medium">Reasoning</div>
                <div className="text-slate-300">{parsed.thinking}</div>
              </div>
            )}
            {parsed.action && (
              <div className="flex items-center gap-2 pt-1">
                <span className={`action-badge border ${ACTION_COLORS[parsed.action.type] || 'bg-slate-500/20 text-slate-300 border-slate-500/30'}`}>
                  {ACTION_ICONS[parsed.action.type]}
                  {parsed.action.type}
                  {parsed.action.params?.url ? `: ${String(parsed.action.params.url).slice(0, 40)}` : ''}
                  {parsed.action.params?.text ? `: "${String(parsed.action.params.text).slice(0, 30)}"` : ''}
                  {parsed.action.params?.message ? `: ${String(parsed.action.params.message).slice(0, 60)}` : ''}
                </span>
              </div>
            )}
          </div>
        );
      }
    }
  } catch { /* not JSON, show as plain text */ }

  return content;
}

const QUICK_PROMPTS = [
  'Search for the latest AI news',
  'Find the top 5 results for "best coffee shops"',
  'Navigate to github.com and search for React',
  'Go to Wikipedia and look up quantum computing',
  'Search Google for the current Bitcoin price',
];

export function AgentPanel({ sendMessage }: AgentPanelProps) {
  const { agentMessages, isAgentRunning, settings } = useBrowserStore();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [agentMessages]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || isAgentRunning) return;

    const store = useBrowserStore.getState();
    store.addAgentMessage({
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
    });

    sendMessage({ type: 'agent_task', message: text });
    store.setAgentRunning(true);
    setInput('');
    textareaRef.current?.focus();
  };

  const handleStop = () => {
    sendMessage({ type: 'stop_agent' });
    useBrowserStore.getState().setAgentRunning(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-white/05">
        <div className="flex items-center gap-2.5">
          <motion.div
            animate={isAgentRunning ? { scale: [1, 1.1, 1] } : {}}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.8), rgba(37,99,235,0.8))' }}
          >
            <Bot size={16} className="text-white" />
          </motion.div>
          <div>
            <div className="text-sm font-semibold text-white">AI Agent</div>
            <div className="text-xs text-slate-500 font-mono truncate max-w-[120px]">{settings.model}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className={`status-dot ${isAgentRunning ? 'running' : 'connected'}`} />
          <span className="text-xs text-slate-500">
            {isAgentRunning ? 'Running' : 'Ready'}
          </span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 min-h-0">
        {agentMessages.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center h-full gap-6 py-8"
          >
            <motion.div
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(37,99,235,0.2))', border: '1px solid rgba(124,58,237,0.3)' }}
            >
              <Sparkles size={28} className="text-purple-300" />
            </motion.div>

            <div className="text-center">
              <div className="gradient-text text-lg font-semibold mb-1">Agentic Browser</div>
              <div className="text-slate-500 text-sm max-w-xs leading-relaxed">
                Ask me to browse, research, or interact with any website. I can see and control the browser.
              </div>
            </div>

            <div className="w-full space-y-2">
              {QUICK_PROMPTS.map((prompt, i) => (
                <motion.button
                  key={prompt}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  onClick={() => setInput(prompt)}
                  className="w-full text-left px-3 py-2 rounded-lg glass-light hover:glass-bright
                    text-xs text-slate-400 hover:text-slate-200 transition-all duration-150
                    border border-transparent hover:border-purple-500/20 group"
                >
                  <div className="flex items-center gap-2">
                    <ChevronRight size={12} className="text-purple-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    {prompt}
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        <AnimatePresence initial={false}>
          {agentMessages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}
        </AnimatePresence>

        {isAgentRunning && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2 px-2"
          >
            <div className="flex gap-1">
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.2 }}
                  className="w-1.5 h-1.5 rounded-full bg-purple-400"
                />
              ))}
            </div>
            <span className="text-xs text-slate-500">Agent thinking...</span>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 p-3 border-t border-white/05">
        <motion.div
          animate={{
            boxShadow: isAgentRunning
              ? '0 0 0 1px rgba(124, 58, 237, 0.4), 0 0 20px rgba(124, 58, 237, 0.15)'
              : '0 0 0 1px rgba(255,255,255,0.06)',
          }}
          className="glass rounded-2xl overflow-hidden"
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isAgentRunning}
            placeholder={isAgentRunning ? 'Agent is running...' : 'Ask the AI agent to browse...'}
            rows={2}
            className="w-full bg-transparent px-4 pt-3 pb-1 text-sm text-slate-100
              placeholder-slate-500 outline-none resize-none leading-relaxed
              disabled:opacity-50 disabled:cursor-not-allowed"
          />

          <div className="flex items-center justify-between px-3 pb-2.5">
            <div className="text-xs text-slate-600">
              {isAgentRunning ? (
                <span className="text-purple-400/70 flex items-center gap-1">
                  <Sparkles size={10} />
                  Shift+Enter for new line
                </span>
              ) : (
                'Enter to send • Shift+Enter for new line'
              )}
            </div>

            <div className="flex items-center gap-2">
              {isAgentRunning ? (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleStop}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                    bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-medium
                    hover:bg-red-500/30 transition-colors"
                >
                  <StopCircle size={13} />
                  Stop
                </motion.button>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSend}
                  disabled={!input.trim()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                    text-xs font-medium transition-all duration-150
                    disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{
                    background: input.trim()
                      ? 'linear-gradient(135deg, rgba(124,58,237,0.8), rgba(37,99,235,0.8))'
                      : 'rgba(124,58,237,0.15)',
                    border: '1px solid rgba(124,58,237,0.4)',
                    color: input.trim() ? 'white' : 'rgba(167,139,250,0.5)',
                    boxShadow: input.trim() ? '0 0 15px rgba(124,58,237,0.3)' : 'none',
                  }}
                >
                  <Send size={12} />
                  Send
                </motion.button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
