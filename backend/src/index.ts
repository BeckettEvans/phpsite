import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import cors from 'cors';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { BrowserManager } from './browser';
import { AgentRunner } from './agent';
import { ClientMessage, ServerMessage, Settings } from './types';

const PORT = parseInt(process.env.PORT || '3001', 10);
const FRONTEND_DIST = path.join(__dirname, '../../frontend/dist');

const defaultSettings: Settings = {
  lmStudioUrl: process.env.LM_STUDIO_URL || 'http://localhost:1234',
  model: process.env.LM_MODEL || 'local-model',
  visionEnabled: true,
  screenshotInterval: 150,
  maxTokens: 2048,
  temperature: 0.3,
};

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(FRONTEND_DIST));

app.get('/api/health', (_, res) => {
  res.json({ status: 'ok', version: '1.0.0' });
});

app.get('*', (_, res) => {
  const indexPath = path.join(FRONTEND_DIST, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) res.status(200).send('Agentic Browser is starting...');
  });
});

const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

const browserManager = new BrowserManager();
let currentSettings: Settings = { ...defaultSettings };
let agentRunner: AgentRunner | null = null;
const clients = new Set<WebSocket>();

function broadcast(msg: ServerMessage): void {
  const data = JSON.stringify(msg);
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

function sendTo(ws: WebSocket, msg: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

browserManager.on('screenshot', (payload) => {
  broadcast({
    type: 'screenshot',
    data: payload.data,
    tabId: payload.tabId,
    url: payload.url,
    title: payload.title,
    width: payload.width,
    height: payload.height,
  });
});

browserManager.on('tabs_updated', (payload) => {
  broadcast({
    type: 'tabs_updated',
    tabs: payload.tabs,
    activeTabId: payload.activeTabId,
  });
});

browserManager.on('page_info', (payload) => {
  broadcast({
    type: 'page_info',
    url: payload.url,
    title: payload.title,
    tabId: payload.tabId,
    isLoading: payload.isLoading,
  });
});

function createAgent(): AgentRunner {
  const runner = new AgentRunner(browserManager, currentSettings);

  runner.on('token', ({ messageId, content }) => {
    broadcast({ type: 'agent_token', content, messageId });
  });

  runner.on('action', ({ messageId, action, thinking }) => {
    broadcast({
      type: 'agent_action',
      action,
      description: thinking,
    });
  });

  runner.on('done', ({ messageId, summary }) => {
    broadcast({ type: 'agent_done', messageId, summary });
  });

  runner.on('error', ({ messageId, error }) => {
    broadcast({ type: 'agent_error', messageId, error });
  });

  return runner;
}

wss.on('connection', async (ws: WebSocket) => {
  clients.add(ws);
  console.log(`Client connected. Total: ${clients.size}`);

  sendTo(ws, { type: 'connected', version: '1.0.0' });

  const tabs = browserManager.getTabs();
  const activeTabId = browserManager.getActiveTabId();
  sendTo(ws, { type: 'tabs_updated', tabs, activeTabId });

  const screenshot = await browserManager.getScreenshot();
  if (screenshot && activeTabId) {
    const mp = browserManager.getActivePage();
    sendTo(ws, {
      type: 'screenshot',
      data: screenshot,
      tabId: activeTabId,
      url: mp?.tab.url || '',
      title: mp?.tab.title || '',
      width: 1280,
      height: 800,
    });
  }

  ws.on('message', async (raw) => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw.toString()) as ClientMessage;
    } catch {
      return;
    }

    try {
      switch (msg.type) {
        case 'ping':
          sendTo(ws, { type: 'pong' });
          break;

        case 'navigate':
          await browserManager.navigate(msg.url, msg.tabId);
          break;

        case 'click':
          await browserManager.click(msg.x, msg.y, msg.tabId);
          break;

        case 'type':
          await browserManager.type(msg.text, msg.tabId);
          break;

        case 'key':
          await browserManager.pressKey(msg.key, msg.tabId);
          break;

        case 'scroll':
          await browserManager.scroll(msg.deltaY, msg.x, msg.y, msg.tabId);
          break;

        case 'go_back':
          await browserManager.goBack(msg.tabId);
          break;

        case 'go_forward':
          await browserManager.goForward(msg.tabId);
          break;

        case 'new_tab':
          await browserManager.newTab(msg.url);
          break;

        case 'close_tab':
          await browserManager.closeTab(msg.tabId);
          break;

        case 'switch_tab':
          browserManager.switchTab(msg.tabId);
          break;

        case 'get_screenshot': {
          const data = await browserManager.getScreenshot(msg.tabId);
          const activeId = browserManager.getActiveTabId();
          const activeMp = browserManager.getActivePage(msg.tabId);
          if (data && activeId) {
            sendTo(ws, {
              type: 'screenshot',
              data,
              tabId: activeId,
              url: activeMp?.tab.url || '',
              title: activeMp?.tab.title || '',
              width: 1280,
              height: 800,
            });
          }
          break;
        }

        case 'agent_task': {
          if (agentRunner?.getIsRunning()) {
            sendTo(ws, { type: 'error', message: 'Agent is already running. Stop it first.' });
            break;
          }
          agentRunner = createAgent();
          const messageId = uuidv4();
          agentRunner.runTask(msg.message, messageId).catch(console.error);
          break;
        }

        case 'stop_agent':
          agentRunner?.stop();
          break;

        case 'settings':
          currentSettings = { ...currentSettings, ...msg.settings };
          agentRunner?.updateSettings(currentSettings);
          break;
      }
    } catch (err) {
      console.error('Error handling message:', err);
      sendTo(ws, { type: 'error', message: err instanceof Error ? err.message : 'Unknown error' });
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
    console.log(`Client disconnected. Total: ${clients.size}`);
  });

  ws.on('error', (err) => {
    console.error('WebSocket error:', err);
    clients.delete(ws);
  });
});

async function main(): Promise<void> {
  console.log('Launching browser...');
  await browserManager.launch();
  console.log('Browser launched successfully');

  httpServer.listen(PORT, () => {
    console.log(`\n🚀 Agentic Browser backend running on http://localhost:${PORT}`);
    console.log(`📡 WebSocket available at ws://localhost:${PORT}/ws`);
    console.log(`\nConfigure LM Studio URL in the settings (default: ${currentSettings.lmStudioUrl})\n`);
  });

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

async function shutdown(): Promise<void> {
  console.log('\nShutting down...');
  agentRunner?.stop();
  await browserManager.close();
  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
