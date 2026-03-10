import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls } from "@react-three/drei";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Globe, MousePointerClick, Sparkles } from "lucide-react";
import "./App.css";

type Snapshot = {
  title: string;
  url: string;
  screenshotBase64: string;
  htmlPreview: string;
};

type AgentStep = {
  step: number;
  status: "ok" | "error";
  output?: string;
  error?: string;
  action: {
    type: string;
    reasoning?: string;
  };
};

function AnimatedCore() {
  useFrame(({ clock, camera }) => {
    camera.position.x = Math.sin(clock.elapsedTime * 0.2) * 0.2;
    camera.position.y = Math.cos(clock.elapsedTime * 0.2) * 0.2;
    camera.lookAt(0, 0, 0);
  });

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 4, 4]} intensity={1.2} />
      <Float speed={2} rotationIntensity={1.5} floatIntensity={2}>
        <mesh>
          <torusKnotGeometry args={[1, 0.3, 256, 32]} />
          <meshStandardMaterial color="#63d4ff" metalness={0.55} roughness={0.15} />
        </mesh>
      </Float>
      <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={1.6} />
    </>
  );
}

async function request<T>(
  apiBase: string,
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    }
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed: ${response.status}`);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return (await response.json()) as T;
}

function App() {
  const defaultApiBase = useMemo(
    () => import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8787/api",
    []
  );

  const [apiBase] = useState(defaultApiBase);
  const [sessionId, setSessionId] = useState("");
  const [goal, setGoal] = useState("Find the headline on example.com and summarize it.");
  const [url, setUrl] = useState("https://example.com");
  const [selector, setSelector] = useState("a");
  const [typedText, setTypedText] = useState("Agentic browser input");
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [logs, setLogs] = useState<AgentStep[]>([]);
  const [extractOutput, setExtractOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function startSession() {
    setBusy(true);
    setError("");
    try {
      const response = await request<{
        sessionId: string;
        snapshot: Snapshot;
      }>(apiBase, "/sessions/start", {
        method: "POST",
        body: JSON.stringify({ headless: true })
      });

      setSessionId(response.sessionId);
      setSnapshot(response.snapshot);
      setLogs([]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to start session");
    } finally {
      setBusy(false);
    }
  }

  async function navigate(nextUrl: string) {
    if (!sessionId) return;
    setBusy(true);
    setError("");
    try {
      const response = await request<{ snapshot: Snapshot }>(
        apiBase,
        `/sessions/${sessionId}/navigate`,
        {
          method: "POST",
          body: JSON.stringify({ url: nextUrl })
        }
      );
      setSnapshot(response.snapshot);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Navigation failed");
    } finally {
      setBusy(false);
    }
  }

  async function executeManualAction(action: "click" | "type" | "extract") {
    if (!sessionId) return;
    setBusy(true);
    setError("");
    try {
      if (action === "extract") {
        const response = await request<{ text: string }>(
          apiBase,
          `/sessions/${sessionId}/extract`,
          {
            method: "POST",
            body: JSON.stringify({ selector })
          }
        );
        setExtractOutput(response.text);
      } else if (action === "click") {
        const response = await request<{ snapshot: Snapshot }>(
          apiBase,
          `/sessions/${sessionId}/click`,
          {
            method: "POST",
            body: JSON.stringify({ selector })
          }
        );
        setSnapshot(response.snapshot);
      } else {
        const response = await request<{ snapshot: Snapshot }>(
          apiBase,
          `/sessions/${sessionId}/type`,
          {
            method: "POST",
            body: JSON.stringify({
              selector,
              text: typedText,
              pressEnter: true
            })
          }
        );
        setSnapshot(response.snapshot);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Manual action failed");
    } finally {
      setBusy(false);
    }
  }

  async function runAgent(event: FormEvent) {
    event.preventDefault();
    if (!sessionId) return;
    setBusy(true);
    setError("");
    try {
      const response = await request<{
        result: {
          steps: AgentStep[];
          finalAnswer?: string;
        };
        snapshot: Snapshot;
      }>(apiBase, `/sessions/${sessionId}/agent/run`, {
        method: "POST",
        body: JSON.stringify({
          goal,
          maxSteps: 10
        })
      });

      setLogs(response.result.steps);
      setSnapshot(response.snapshot);
      if (response.result.finalAnswer) {
        setExtractOutput(response.result.finalAnswer);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Agent run failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shell">
      <div className="bg-3d">
        <Canvas>
          <AnimatedCore />
        </Canvas>
      </div>

      <main className="layout">
        <motion.section
          className="panel controls"
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7 }}
        >
          <h1>
            <Sparkles size={22} /> LM Studio Agentic Browser
          </h1>
          <p className="subtle">
            Fully scriptable browser control with automated navigation and AI-driven steps.
          </p>

          <div className="stack">
            <button disabled={busy} onClick={() => void startSession()} className="primary">
              <Globe size={16} /> Start Browser Session
            </button>
            <small>API: {apiBase}</small>
            <small>Session: {sessionId || "none"}</small>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void navigate(url);
            }}
            className="stack"
          >
            <label htmlFor="url">Navigate URL</label>
            <input id="url" value={url} onChange={(event) => setUrl(event.target.value)} />
            <button disabled={!sessionId || busy} type="submit">
              Navigate
            </button>
          </form>

          <div className="stack">
            <label htmlFor="selector">Selector</label>
            <input
              id="selector"
              value={selector}
              onChange={(event) => setSelector(event.target.value)}
            />
            <label htmlFor="typedText">Type text</label>
            <textarea
              id="typedText"
              value={typedText}
              onChange={(event) => setTypedText(event.target.value)}
            />
            <div className="row">
              <button disabled={!sessionId || busy} onClick={() => void executeManualAction("click")}>
                <MousePointerClick size={16} /> Click
              </button>
              <button disabled={!sessionId || busy} onClick={() => void executeManualAction("type")}>
                Type
              </button>
              <button disabled={!sessionId || busy} onClick={() => void executeManualAction("extract")}>
                Extract
              </button>
            </div>
          </div>

          <form onSubmit={runAgent} className="stack">
            <label htmlFor="goal">Autonomous goal</label>
            <textarea id="goal" value={goal} onChange={(event) => setGoal(event.target.value)} />
            <button disabled={!sessionId || busy} className="primary" type="submit">
              <Bot size={16} /> Run Agent Goal
            </button>
          </form>

          <AnimatePresence>
            {error ? (
              <motion.div
                className="error"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                {error}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.section>

        <motion.section
          className="panel viewport"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          <header>
            <h2>Live Browser Feed</h2>
            <span>{snapshot?.url ?? "No active page"}</span>
          </header>
          <div className="screen-frame">
            {snapshot ? (
              <img
                src={`data:image/png;base64,${snapshot.screenshotBase64}`}
                alt={snapshot.title}
                className="browser-image"
              />
            ) : (
              <div className="placeholder">Start a session to stream browser snapshots.</div>
            )}
          </div>

          <div className="logs-grid">
            <article>
              <h3>Agent Steps</h3>
              <ul className="logs-list">
                {logs.length === 0 ? <li>No agent run yet.</li> : null}
                {logs.map((log) => (
                  <li key={`${log.step}-${log.action.type}`}>
                    <strong>
                      {log.step}. {log.action.type}
                    </strong>
                    <span>{log.output ?? log.error ?? "done"}</span>
                  </li>
                ))}
              </ul>
            </article>
            <article>
              <h3>Extract / Answer</h3>
              <p>{extractOutput || "No extracted text yet."}</p>
            </article>
          </div>
        </motion.section>
      </main>
    </div>
  );
}

export default App;
