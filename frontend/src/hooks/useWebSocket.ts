import { useEffect, useRef, useCallback } from 'react';
import { useBrowserStore } from '../store';

const WS_URL = typeof window !== 'undefined'
  ? `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`
  : 'ws://localhost:3001/ws';

type SendMessage = (msg: object) => void;

export function useWebSocket(): SendMessage {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttempts = useRef(0);
  const store = useBrowserStore();

  const connect = useCallback(() => {
    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        store.setConnected(true);
        reconnectAttempts.current = 0;
        ws.send(JSON.stringify({ type: 'ping' }));
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        switch (msg.type) {
          case 'connected':
            store.setConnected(true);
            break;

          case 'pong':
            break;

          case 'screenshot': {
            const { data, url, title, tabId } = msg as {
              data: string; url: string; title: string; tabId: string;
            };
            store.setScreenshot(data, url, title, tabId);
            if (url && url !== 'about:blank' && title && title !== 'New Tab') {
              store.addHistory({ url, title });
            }
            break;
          }

          case 'tabs_updated': {
            const { tabs, activeTabId } = msg as { tabs: unknown[]; activeTabId: string | null };
            store.setTabs(tabs as Parameters<typeof store.setTabs>[0], activeTabId);
            break;
          }

          case 'page_info': {
            const { url, title, tabId } = msg as { url: string; title: string; tabId: string; isLoading: boolean };
            if (url && title) store.addHistory({ url, title });
            break;
          }

          case 'agent_token': {
            const { messageId, content } = msg as { messageId: string; content: string };
            if (!store.isAgentRunning) store.setAgentRunning(true);
            store.appendAgentToken(messageId, content);
            store.setStreamingMessage(messageId);
            break;
          }

          case 'agent_action': {
            const { action, description } = msg as { action: unknown; description: string };
            store.setLastAgentAction(action as Parameters<typeof store.setLastAgentAction>[0], description);
            break;
          }

          case 'agent_done': {
            const { messageId, summary } = msg as { messageId: string; summary?: string };
            store.finishStreamingMessage(messageId);
            store.setAgentRunning(false);
            store.setLastAgentAction(null);
            if (summary) {
              store.addAgentMessage({
                id: `done-${messageId}`,
                role: 'system',
                content: `✅ Task completed: ${summary}`,
                timestamp: Date.now(),
              });
            }
            break;
          }

          case 'agent_error': {
            const { messageId, error } = msg as { messageId: string; error: string };
            store.finishStreamingMessage(messageId);
            store.setAgentRunning(false);
            store.setLastAgentAction(null);
            store.addAgentMessage({
              id: `error-${messageId}`,
              role: 'system',
              content: `❌ Error: ${error}`,
              timestamp: Date.now(),
            });
            break;
          }

          case 'error': {
            const { message } = msg as { message: string };
            store.addAgentMessage({
              id: `err-${Date.now()}`,
              role: 'system',
              content: `⚠️ ${message}`,
              timestamp: Date.now(),
            });
            break;
          }
        }
      };

      ws.onclose = () => {
        store.setConnected(false);
        wsRef.current = null;
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
        reconnectAttempts.current++;
        console.log(`WebSocket closed. Reconnecting in ${delay}ms...`);
        reconnectTimeoutRef.current = setTimeout(connect, delay);
      };

      ws.onerror = (err) => {
        console.error('WebSocket error:', err);
      };
    } catch (err) {
      console.error('Failed to connect WebSocket:', err);
      reconnectTimeoutRef.current = setTimeout(connect, 3000);
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const send = useCallback((msg: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  return send;
}
