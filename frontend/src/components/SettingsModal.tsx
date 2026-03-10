import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Server, Brain, Eye, EyeOff, Sliders, Zap, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { useBrowserStore } from '../store';

interface SettingsModalProps {
  onSave: (settings: object) => void;
}

export function SettingsModal({ onSave }: SettingsModalProps) {
  const { settings, updateSettings, setSettingsOpen } = useBrowserStore();
  const [local, setLocal] = useState({ ...settings });
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testError, setTestError] = useState('');
  const [activeTab, setActiveTab] = useState<'lmstudio' | 'browser' | 'agent'>('lmstudio');

  const handleSave = () => {
    updateSettings(local);
    onSave(local);
    setSettingsOpen(false);
  };

  const testConnection = async () => {
    setTestStatus('testing');
    setTestError('');
    try {
      const res = await fetch(`${local.lmStudioUrl}/v1/models`, {
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const data = await res.json();
        setTestStatus('success');
        const models = data.data?.map((m: { id: string }) => m.id) || [];
        if (models.length > 0 && !local.model) {
          setLocal(l => ({ ...l, model: models[0] }));
        }
      } else {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (err) {
      setTestStatus('error');
      setTestError(err instanceof Error ? err.message : 'Connection failed');
    }
  };

  const tabs = [
    { id: 'lmstudio', label: 'LM Studio', icon: <Server size={14} /> },
    { id: 'agent', label: 'Agent', icon: <Brain size={14} /> },
    { id: 'browser', label: 'Browser', icon: <Sliders size={14} /> },
  ] as const;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
        onClick={() => setSettingsOpen(false)}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          className="glass rounded-2xl w-full max-w-lg overflow-hidden gradient-border"
          style={{ boxShadow: '0 24px 64px rgba(0,0,0,0.6), 0 0 0 1px rgba(124,58,237,0.2)' }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/06">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.7), rgba(37,99,235,0.7))' }}>
                <Sliders size={15} className="text-white" />
              </div>
              <div>
                <div className="font-semibold text-white">Settings</div>
                <div className="text-xs text-slate-500">Configure your agentic browser</div>
              </div>
            </div>
            <button
              onClick={() => setSettingsOpen(false)}
              className="w-8 h-8 rounded-lg flex items-center justify-center glass-light
                text-slate-400 hover:text-white transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 px-6 pt-4 pb-2">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                  transition-all duration-150
                  ${activeTab === tab.id
                    ? 'glass-bright text-white glow-border-purple'
                    : 'glass-light text-slate-400 hover:text-slate-200'
                  }
                `}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="px-6 py-4 space-y-4 min-h-[280px]">
            {activeTab === 'lmstudio' && (
              <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">LM Studio API URL</label>
                  <input
                    value={local.lmStudioUrl}
                    onChange={(e) => setLocal(l => ({ ...l, lmStudioUrl: e.target.value }))}
                    className="w-full glass-light rounded-xl px-3 py-2.5 text-sm text-slate-100
                      outline-none focus:glow-border-purple transition-all font-mono
                      border border-white/06 focus:border-purple-500/40"
                    placeholder="http://localhost:1234"
                  />
                  <p className="text-xs text-slate-600 mt-1">Default LM Studio port is 1234</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Model Name</label>
                  <input
                    value={local.model}
                    onChange={(e) => setLocal(l => ({ ...l, model: e.target.value }))}
                    className="w-full glass-light rounded-xl px-3 py-2.5 text-sm text-slate-100
                      outline-none focus:glow-border-purple transition-all font-mono
                      border border-white/06 focus:border-purple-500/40"
                    placeholder="local-model (or specific model ID)"
                  />
                  <p className="text-xs text-slate-600 mt-1">
                    For vision: use a LLaVA or vision-capable model. For text-only: any model.
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <button
                    onClick={testConnection}
                    disabled={testStatus === 'testing'}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl glass-light text-sm
                      text-slate-300 hover:text-white border border-white/06 hover:border-white/15
                      transition-all disabled:opacity-50"
                  >
                    {testStatus === 'testing' ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : testStatus === 'success' ? (
                      <CheckCircle size={14} className="text-green-400" />
                    ) : testStatus === 'error' ? (
                      <XCircle size={14} className="text-red-400" />
                    ) : (
                      <Zap size={14} />
                    )}
                    {testStatus === 'testing' ? 'Testing...' : testStatus === 'success' ? 'Connected!' : testStatus === 'error' ? 'Failed' : 'Test Connection'}
                  </button>

                  {testError && (
                    <span className="text-xs text-red-400">{testError}</span>
                  )}
                  {testStatus === 'success' && (
                    <span className="text-xs text-green-400">LM Studio is reachable</span>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'agent' && (
              <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <div className="flex items-center justify-between p-3 glass-light rounded-xl">
                  <div className="flex items-center gap-2">
                    {local.visionEnabled ? <Eye size={16} className="text-purple-400" /> : <EyeOff size={16} className="text-slate-500" />}
                    <div>
                      <div className="text-sm font-medium text-slate-200">Vision Mode</div>
                      <div className="text-xs text-slate-500">Send screenshots to AI (requires vision model)</div>
                    </div>
                  </div>
                  <button
                    onClick={() => setLocal(l => ({ ...l, visionEnabled: !l.visionEnabled }))}
                    className={`w-11 h-6 rounded-full transition-colors relative ${local.visionEnabled ? 'bg-purple-600' : 'bg-slate-700'}`}
                  >
                    <motion.div
                      animate={{ x: local.visionEnabled ? 20 : 2 }}
                      className="absolute top-1 w-4 h-4 bg-white rounded-full shadow"
                    />
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    Max Tokens <span className="text-slate-600 ml-1">{local.maxTokens}</span>
                  </label>
                  <input
                    type="range" min={512} max={8192} step={256}
                    value={local.maxTokens}
                    onChange={(e) => setLocal(l => ({ ...l, maxTokens: parseInt(e.target.value) }))}
                    className="w-full accent-purple-500"
                  />
                  <div className="flex justify-between text-xs text-slate-600 mt-0.5">
                    <span>512</span><span>8192</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    Temperature <span className="text-slate-600 ml-1">{local.temperature}</span>
                  </label>
                  <input
                    type="range" min={0} max={1} step={0.05}
                    value={local.temperature}
                    onChange={(e) => setLocal(l => ({ ...l, temperature: parseFloat(e.target.value) }))}
                    className="w-full accent-purple-500"
                  />
                  <div className="flex justify-between text-xs text-slate-600 mt-0.5">
                    <span>Precise (0)</span><span>Creative (1)</span>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'browser' && (
              <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    Screenshot Interval <span className="text-slate-600 ml-1">{local.screenshotInterval}ms</span>
                  </label>
                  <input
                    type="range" min={50} max={1000} step={50}
                    value={local.screenshotInterval}
                    onChange={(e) => setLocal(l => ({ ...l, screenshotInterval: parseInt(e.target.value) }))}
                    className="w-full accent-purple-500"
                  />
                  <div className="flex justify-between text-xs text-slate-600 mt-0.5">
                    <span>50ms (fast)</span><span>1000ms (slow)</span>
                  </div>
                </div>

                <div className="glass-light rounded-xl p-3 border border-white/05">
                  <div className="text-xs text-slate-400 font-medium mb-2">About Agentic Browser</div>
                  <div className="text-xs text-slate-500 space-y-1 leading-relaxed">
                    <p>• Uses Playwright (Chromium) for real browser control</p>
                    <p>• LM Studio provides local AI via OpenAI-compatible API</p>
                    <p>• Vision mode sends screenshots to vision-capable models</p>
                    <p>• Text mode sends page content for text-only models</p>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 px-6 pb-4">
            <button
              onClick={() => setSettingsOpen(false)}
              className="px-4 py-2 rounded-xl glass-light text-sm text-slate-400 hover:text-slate-200 transition-colors"
            >
              Cancel
            </button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleSave}
              className="px-5 py-2 rounded-xl text-sm font-medium text-white transition-all"
              style={{
                background: 'linear-gradient(135deg, rgba(124,58,237,0.9), rgba(37,99,235,0.9))',
                boxShadow: '0 0 20px rgba(124,58,237,0.3)',
              }}
            >
              Save Settings
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
