import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  ExternalLink,
  Globe,
  Layers3,
  Plus,
  RefreshCcw,
  Rocket,
  ScanSearch,
  Sparkles,
} from 'lucide-react';
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';

import { AgentConsole } from './components/AgentConsole';
import { BrowserStage } from './components/BrowserStage';
import { GlassPanel } from './components/GlassPanel';
import { useBrowserStore } from './lib/store';

const BackgroundScene = lazy(async () => ({
  default: (await import('./components/BackgroundScene')).BackgroundScene,
}));

const orbitFacts = [
  'Real Chromium automation with Playwright tools.',
  'LM Studio local model planning over OpenAI-compatible APIs.',
  'Live tab groups, direct DOM actions, and AI trace playback.',
];

export default function App() {
  const {
    health,
    models,
    state,
    trace,
    finalAnswer,
    loading,
    agentRunning,
    error,
    boot,
    refreshState,
    launchBrowser,
    navigate,
    newTab,
    focusTab,
    closeTab,
    assignGroup,
    createGroup,
    runTool,
    runAgent,
    clearError,
  } = useBrowserStore();

  const [address, setAddress] = useState('https://news.ycombinator.com');
  const [newTabUrl, setNewTabUrl] = useState('https://example.com');
  const [groupName, setGroupName] = useState('Deep Work');
  const [groupColor, setGroupColor] = useState('#f97316');

  useEffect(() => {
    void boot();
  }, [boot]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void refreshState();
    }, 10_000);

    return () => window.clearInterval(timer);
  }, [refreshState]);

  useEffect(() => {
    if (state?.snapshot?.url) {
      setAddress(state.snapshot.url);
    }
  }, [state?.snapshot?.url]);

  const activeTab = useMemo(
    () => state?.tabs.find((tab) => tab.active) ?? null,
    [state?.tabs],
  );

  const elementCount = state?.snapshot?.elements.length ?? 0;

  return (
    <div className="app-shell">
      <Suspense fallback={null}>
        <BackgroundScene />
      </Suspense>

      <main className="app-content">
        <motion.section
          className="hero-banner"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        >
          <div>
            <span className="eyebrow">Production-ready agentic browsing</span>
            <h1>Comet Studio Browser</h1>
            <p>
              A cinematic AI browser cockpit with LM Studio planning, live Chromium control,
              tab grouping, and browse-use style actions.
            </p>
          </div>

          <div className="hero-metrics">
            <div className="metric-card">
              <span>Session</span>
              <strong>{state?.sessionLabel ?? 'Booting...'}</strong>
            </div>
            <div className="metric-card">
              <span>Tabs</span>
              <strong>{state?.tabs.length ?? 0}</strong>
            </div>
            <div className="metric-card">
              <span>Elements</span>
              <strong>{elementCount}</strong>
            </div>
          </div>
        </motion.section>

        {error ? (
          <motion.div
            className="error-banner"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <span>{error}</span>
            <button type="button" onClick={clearError}>
              Dismiss
            </button>
          </motion.div>
        ) : null}

        <section className="dashboard-grid">
          <div className="dashboard-column dashboard-left">
            <GlassPanel
              title="Connection matrix"
              subtitle="LM Studio + browser runtime telemetry"
              actions={
                <button className="secondary-button" type="button" onClick={() => void refreshState()}>
                  <RefreshCcw size={16} />
                  Refresh
                </button>
              }
            >
              <div className="status-grid">
                <div className="status-card">
                  <Globe size={16} />
                  <div>
                    <span>Browser status</span>
                    <strong>{state?.status ?? 'idle'}</strong>
                  </div>
                </div>
                <div className="status-card">
                  <Cpu size={16} />
                  <div>
                    <span>LM Studio</span>
                    <strong>{health?.lmStudioBaseUrl ?? 'Unavailable'}</strong>
                  </div>
                </div>
                <div className="status-card">
                  <Sparkles size={16} />
                  <div>
                    <span>Model</span>
                    <strong>{models[0]?.id ?? health?.model ?? 'Load a model in LM Studio'}</strong>
                  </div>
                </div>
              </div>

              <ul className="orbit-facts">
                {orbitFacts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>

              <button className="primary-button wide-button" type="button" onClick={() => void launchBrowser(address)}>
                <Rocket size={16} />
                Launch browser session
              </button>
            </GlassPanel>

            <GlassPanel title="Navigation" subtitle="Steer the active tab or open a fresh route">
              <form
                className="stack-form"
                onSubmit={async (event) => {
                  event.preventDefault();
                  await navigate(address, activeTab?.id);
                }}
              >
                <label>
                  Address
                  <input value={address} onChange={(event) => setAddress(event.target.value)} />
                </label>

                <div className="button-row">
                  <button className="secondary-button" type="button" onClick={() => void runTool('back')}>
                    <ChevronLeft size={16} />
                    Back
                  </button>
                  <button className="secondary-button" type="button" onClick={() => void runTool('forward')}>
                    <ChevronRight size={16} />
                    Forward
                  </button>
                  <button className="secondary-button" type="button" onClick={() => void runTool('reload')}>
                    <RefreshCcw size={16} />
                    Reload
                  </button>
                </div>

                <button className="primary-button wide-button" type="submit">
                  <ScanSearch size={16} />
                  Navigate active tab
                </button>
              </form>

              <form
                className="stack-form compact-top"
                onSubmit={async (event) => {
                  event.preventDefault();
                  await newTab(newTabUrl, activeTab?.groupId ?? null);
                }}
              >
                <label>
                  New tab URL
                  <input value={newTabUrl} onChange={(event) => setNewTabUrl(event.target.value)} />
                </label>
                <button className="secondary-button wide-button" type="submit">
                  <Plus size={16} />
                  Open new tab
                </button>
              </form>
            </GlassPanel>

            <GlassPanel title="Groups" subtitle="Organize tabs into AI-workable clusters">
              <div className="group-list">
                {state?.groups.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    className="group-chip"
                    style={{ borderColor: group.color, boxShadow: `0 0 0 1px ${group.color}33` }}
                    onClick={() => activeTab && void assignGroup(activeTab.id, group.id)}
                  >
                    <span style={{ backgroundColor: group.color }} />
                    {group.name}
                  </button>
                ))}
              </div>

              <form
                className="stack-form compact-top"
                onSubmit={async (event) => {
                  event.preventDefault();
                  await createGroup(groupName, groupColor);
                }}
              >
                <label>
                  New group name
                  <input value={groupName} onChange={(event) => setGroupName(event.target.value)} />
                </label>

                <label>
                  Accent color
                  <input type="color" value={groupColor} onChange={(event) => setGroupColor(event.target.value)} />
                </label>

                <button className="secondary-button wide-button" type="submit">
                  <Layers3 size={16} />
                  Create group
                </button>
              </form>
            </GlassPanel>
          </div>

          <div className="dashboard-column dashboard-center">
            <GlassPanel
              title="Tab deck"
              subtitle={state?.message ?? 'A real Playwright browser session powers this deck.'}
            >
              <div className="tab-strip">
                {state?.tabs.map((tab) => (
                  <div key={tab.id} className={`tab-pill ${tab.active ? 'active' : ''}`}>
                    <button type="button" onClick={() => void focusTab(tab.id)}>
                      <span>{tab.groupId ? tab.groupId.replace('grp-', '') : 'free'}</span>
                      <strong>{tab.url || 'Untitled tab'}</strong>
                    </button>
                    <button
                      type="button"
                      className="tab-close"
                      aria-label={`Close ${tab.id}`}
                      onClick={() => void closeTab(tab.id)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </GlassPanel>

            <BrowserStage state={state} onClickElement={(elementId) => void runTool('click', { elementId })} />

            <GlassPanel
              title="Page intelligence"
              subtitle="Text and markup glimpses used by the LM Studio planner"
              actions={
                state?.snapshot?.url ? (
                  <a className="ghost-link" href={state.snapshot.url} target="_blank" rel="noreferrer">
                    Open page
                    <ExternalLink size={14} />
                  </a>
                ) : null
              }
            >
              <div className="preview-grid">
                <article>
                  <span>Visible text</span>
                  <p>{state?.snapshot?.textPreview || 'Visible page text will appear here.'}</p>
                </article>
                <article>
                  <span>HTML preview</span>
                  <p>{state?.snapshot?.htmlPreview || 'Rendered markup preview will appear here.'}</p>
                </article>
              </div>
            </GlassPanel>
          </div>

          <div className="dashboard-column dashboard-right">
            <AgentConsole trace={trace} finalAnswer={finalAnswer} running={agentRunning} onRun={runAgent} />

            <GlassPanel title="Action rail" subtitle="Direct browse-use style controls for fast intervention">
              <div className="button-grid">
                <button className="secondary-button" type="button" onClick={() => void runTool('scroll', { direction: 'down', amount: 800 })}>
                  Scroll down
                </button>
                <button className="secondary-button" type="button" onClick={() => void runTool('scroll', { direction: 'up', amount: 800 })}>
                  Scroll up
                </button>
                <button className="secondary-button" type="button" onClick={() => void runTool('wait', { seconds: 1 })}>
                  Wait 1s
                </button>
                <button className="secondary-button" type="button" onClick={() => activeTab && void assignGroup(activeTab.id, null)}>
                  Ungroup tab
                </button>
              </div>
            </GlassPanel>
          </div>
        </section>

        {loading ? <div className="loading-ribbon">Synchronizing live browser state...</div> : null}
      </main>
    </div>
  );
}
