import compression from 'compression';
import express from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { HealthResponse } from '../shared/contracts.js';
import { browserManager } from './browser-manager.js';
import { env } from './env.js';
import { lmStudioAgent } from './lm-studio-agent.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDist = path.resolve(__dirname, '../client');

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false,
  }),
);
app.use(compression());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', async (_req, res) => {
  const payload: HealthResponse = {
    ok: true,
    lmStudioBaseUrl: env.lmStudioBaseUrl,
    model: env.lmStudioModel,
  };

  res.json(payload);
});

app.get('/api/models', async (_req, res, next) => {
  try {
    res.json(await lmStudioAgent.listModels());
  } catch (error) {
    next(error);
  }
});

app.post('/api/browser/launch', async (req, res, next) => {
  try {
    res.json(await browserManager.launch(req.body?.startUrl));
  } catch (error) {
    next(error);
  }
});

app.get('/api/browser/state', async (_req, res, next) => {
  try {
    res.json(await browserManager.getState());
  } catch (error) {
    next(error);
  }
});

app.post('/api/browser/navigate', async (req, res, next) => {
  try {
    res.json(await browserManager.navigate(String(req.body?.url ?? ''), req.body?.tabId));
  } catch (error) {
    next(error);
  }
});

app.post('/api/browser/tab/new', async (req, res, next) => {
  try {
    res.json(await browserManager.createTab(req.body?.url, req.body?.groupId ?? null));
  } catch (error) {
    next(error);
  }
});

app.post('/api/browser/tab/focus', async (req, res, next) => {
  try {
    res.json(await browserManager.focusTab(String(req.body?.tabId ?? '')));
  } catch (error) {
    next(error);
  }
});

app.post('/api/browser/tab/close', async (req, res, next) => {
  try {
    res.json(await browserManager.closeTab(String(req.body?.tabId ?? '')));
  } catch (error) {
    next(error);
  }
});

app.post('/api/browser/group/upsert', async (req, res, next) => {
  try {
    res.json(
      await browserManager.upsertGroup({
        groupId: req.body?.groupId,
        name: String(req.body?.name ?? 'New group'),
        color: String(req.body?.color ?? '#7c3aed'),
      }),
    );
  } catch (error) {
    next(error);
  }
});

app.post('/api/browser/group/assign', async (req, res, next) => {
  try {
    res.json(await browserManager.assignGroup(String(req.body?.tabId ?? ''), req.body?.groupId ?? null));
  } catch (error) {
    next(error);
  }
});

app.post('/api/browser/action', async (req, res, next) => {
  try {
    const result = await browserManager.executeTool(req.body?.action, req.body?.args ?? {});
    res.json(result);
  } catch (error) {
    next(error);
  }
});

app.post('/api/agent/run', async (req, res, next) => {
  try {
    res.json(await lmStudioAgent.runGoal(String(req.body?.goal ?? ''), Number(req.body?.maxSteps ?? 8)));
  } catch (error) {
    next(error);
  }
});

app.use(express.static(clientDist));

app.get(/^(?!\/api).*/, (req, res) => {
  const indexPath = path.join(clientDist, 'index.html');
  res.sendFile(indexPath, (error) => {
    if (error) {
      res.status(404).json({
        error: 'Client build not found. Run `npm run build` first or start the Vite dev server with `npm run dev`.',
        path: req.path,
      });
    }
  });
});

app.use((error: unknown, _req: express.Request, res: express.Response) => {
  const message = error instanceof Error ? error.message : 'Unexpected server error.';
  res.status(500).json({ error: message });
});

app.listen(env.port, () => {
  console.log(`Comet Studio Browser API listening on http://localhost:${env.port}`);
});
