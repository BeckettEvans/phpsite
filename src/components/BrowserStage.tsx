import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, MousePointerClick } from 'lucide-react';

import type { BrowserState } from '../../shared/contracts';
import { GlassPanel } from './GlassPanel';

interface BrowserStageProps {
  state: BrowserState | null;
  onClickElement: (elementId: string) => void;
}

export const BrowserStage = ({ state, onClickElement }: BrowserStageProps) => {
  const snapshot = state?.snapshot;

  return (
    <GlassPanel
      className="browser-stage-panel"
      title={snapshot?.title ?? 'Live browser viewport'}
      subtitle={snapshot?.url ?? 'Launch the session to begin browsing'}
      actions={
        snapshot?.url ? (
          <a className="ghost-link" href={snapshot.url} target="_blank" rel="noreferrer">
            Open source page
            <ExternalLink size={14} />
          </a>
        ) : null
      }
    >
      <div className="browser-stage">
        <div className="browser-stage-toolbar">
          <span className="traffic-dot traffic-red" />
          <span className="traffic-dot traffic-amber" />
          <span className="traffic-dot traffic-green" />
          <div className="browser-stage-address">{snapshot?.url ?? 'about:blank'}</div>
        </div>

        <div className="browser-stage-screen">
          {snapshot?.screenshot ? (
            <AnimatePresence mode="wait">
              <motion.img
                key={snapshot.screenshot}
                className="browser-stage-image"
                src={snapshot.screenshot}
                alt={`Live browser view of ${snapshot.title}`}
                initial={{ opacity: 0.4, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.25 }}
                transition={{ duration: 0.35 }}
              />
            </AnimatePresence>
          ) : (
            <div className="browser-stage-placeholder">
              <h3>No active page preview yet</h3>
              <p>Once the browser launches, the latest Chromium screenshot will appear here.</p>
            </div>
          )}
        </div>
      </div>

      <div className="element-grid">
        {snapshot?.elements?.length ? (
          snapshot.elements.map((element) => (
            <button
              key={element.id}
              className="element-card"
              type="button"
              onClick={() => onClickElement(element.id)}
            >
              <div>
                <strong>{element.id}</strong>
                <span>{element.tag}</span>
              </div>
              <p>{element.text || element.placeholder || element.href || 'Interactive element'}</p>
              <MousePointerClick size={16} />
            </button>
          ))
        ) : (
          <div className="empty-inline-card">Interactive elements will appear here after a page loads.</div>
        )}
      </div>
    </GlassPanel>
  );
};
