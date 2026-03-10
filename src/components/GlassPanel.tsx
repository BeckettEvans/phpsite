import { motion } from 'framer-motion';
import type { PropsWithChildren, ReactNode } from 'react';

interface GlassPanelProps extends PropsWithChildren {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
}

export const GlassPanel = ({ title, subtitle, actions, className, children }: GlassPanelProps) => (
  <motion.section
    className={`glass-panel ${className ?? ''}`.trim()}
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, ease: 'easeOut' }}
  >
    {(title || subtitle || actions) && (
      <header className="panel-header">
        <div>
          {title ? <h2>{title}</h2> : null}
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {actions ? <div className="panel-actions">{actions}</div> : null}
      </header>
    )}
    {children}
  </motion.section>
);
