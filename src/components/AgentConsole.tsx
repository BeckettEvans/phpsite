import { motion } from 'framer-motion';
import { Bot, Sparkles } from 'lucide-react';
import { useState } from 'react';

import type { AgentTraceStep } from '../../shared/contracts';
import { GlassPanel } from './GlassPanel';

interface AgentConsoleProps {
  trace: AgentTraceStep[];
  finalAnswer: string;
  running: boolean;
  onRun: (goal: string, maxSteps: number) => Promise<void>;
}

export const AgentConsole = ({ trace, finalAnswer, running, onRun }: AgentConsoleProps) => {
  const [goal, setGoal] = useState(
    'Research the current top stories on Hacker News, open the most interesting item in a new tab, and summarize what happened.',
  );
  const [maxSteps, setMaxSteps] = useState(7);

  return (
    <GlassPanel
      title="Agent console"
      subtitle="LM Studio plans each next browser action using browse-use style tools."
      actions={
        <div className="agent-badge">
          <Bot size={14} />
          Agent ready
        </div>
      }
    >
      <form
        className="agent-form"
        onSubmit={async (event) => {
          event.preventDefault();
          await onRun(goal, maxSteps);
        }}
      >
        <label>
          Goal
          <textarea value={goal} onChange={(event) => setGoal(event.target.value)} rows={5} />
        </label>

        <div className="agent-form-row">
          <label>
            Max steps
            <input
              type="number"
              min={1}
              max={12}
              value={maxSteps}
              onChange={(event) => setMaxSteps(Number(event.target.value))}
            />
          </label>

          <button className="primary-button" type="submit" disabled={running}>
            <Sparkles size={16} />
            {running ? 'Running...' : 'Run agent'}
          </button>
        </div>
      </form>

      <div className="agent-final-answer">
        <span>Latest result</span>
        <strong>{finalAnswer || 'No agent run yet.'}</strong>
      </div>

      <div className="trace-list">
        {trace.length ? (
          trace.map((step) => (
            <motion.article
              key={`${step.step}-${step.action}`}
              className="trace-item"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.28 }}
            >
              <div className="trace-item-header">
                <span>Step {step.step}</span>
                <strong>{step.action}</strong>
              </div>
              <p>{step.thought}</p>
              <code>{JSON.stringify(step.args)}</code>
              <small>{step.observation}</small>
            </motion.article>
          ))
        ) : (
          <div className="empty-inline-card">
            Agent reasoning steps will stream into this panel after the first run.
          </div>
        )}
      </div>
    </GlassPanel>
  );
};
