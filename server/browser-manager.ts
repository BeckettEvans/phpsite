import { randomUUID } from 'node:crypto';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';

import type {
  AgentToolName,
  BrowserGroupSummary,
  BrowserSnapshot,
  BrowserState,
  BrowserTabSummary,
} from '../shared/contracts.js';
import { env } from './env.js';

type BrowserStatus = BrowserState['status'];

interface TabRecord {
  id: string;
  page: Page;
  groupId: string | null;
}

type GroupRecord = BrowserGroupSummary;

const INTERACTIVE_SELECTOR = [
  'a[href]',
  'button',
  'input',
  'textarea',
  'select',
  '[role="button"]',
  '[contenteditable="true"]',
  '[tabindex]',
].join(',');

const DEFAULT_GROUPS: Array<[string, string, string]> = [
  ['grp-briefing', 'Briefing', '#7c3aed'],
  ['grp-build', 'Build', '#0ea5e9'],
  ['grp-compare', 'Compare', '#22c55e'],
];

const normalizeUrl = (value: string): string => {
  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return `https://${value}`;
};

const cleanText = (value: string | null | undefined): string =>
  (value ?? '').replace(/\s+/g, ' ').trim();

export class BrowserManager {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private readonly tabs = new Map<string, TabRecord>();
  private readonly groups = new Map<string, GroupRecord>();
  private activeTabId: string | null = null;
  private status: BrowserStatus = 'idle';
  private message = 'Browser session not started yet.';

  constructor() {
    DEFAULT_GROUPS.forEach(([id, name, color]) => {
      this.groups.set(id, { id, name, color });
    });
  }

  async launch(startUrl = 'https://news.ycombinator.com'): Promise<BrowserState> {
    if (this.context && this.tabs.size > 0) {
      return this.getState('Browser session already active.');
    }

    await this.runTask(
      'Launching browser session...',
      async () => {
      this.browser = await chromium.launch({
        headless: env.browserHeadless,
        args: ['--disable-dev-shm-usage', '--disable-features=site-per-process'],
      });

      this.context = await this.browser.newContext({
        viewport: { width: env.browserWidth, height: env.browserHeight },
        userAgent: 'Comet Studio Browser/1.0',
      });

      await this.createTabInternal(startUrl, 'grp-briefing');
      },
      'Browser session ready.',
    );

    return this.getState('Browser session ready.');
  }

  async ensureSession(): Promise<void> {
    if (!this.context || this.tabs.size === 0) {
      await this.launch();
    }
  }

  async getState(message?: string): Promise<BrowserState> {
    await this.ensureSession();
    const resolvedMessage = message ?? this.message;
    this.message = resolvedMessage;

    const activeTab = this.getActiveTab();
    const snapshot = activeTab ? await this.captureSnapshot(activeTab.page) : null;

    return {
      status: this.status,
      sessionLabel: 'Orbit-1',
      activeTabId: this.activeTabId,
      tabs: this.buildTabs(),
      groups: [...this.groups.values()],
      snapshot,
      lastUpdatedAt: new Date().toISOString(),
      message: resolvedMessage,
    };
  }

  async createTab(url = 'https://example.com', groupId: string | null = null): Promise<BrowserState> {
    await this.ensureSession();

    await this.runTask(
      `Opening ${url} in a new tab...`,
      async () => {
        await this.createTabInternal(url, groupId);
      },
      `Opened ${url} in a new tab.`,
    );

    return this.getState(`Opened ${url} in a new tab.`);
  }

  async focusTab(tabId: string): Promise<BrowserState> {
    await this.ensureSession();

    await this.runTask(
      'Focusing tab...',
      async () => {
        const tab = this.requireTab(tabId);
        this.activeTabId = tab.id;
        await tab.page.bringToFront();
        await this.settlePage(tab.page);
      },
      `Focused tab ${tabId}.`,
    );

    return this.getState(`Focused tab ${tabId}.`);
  }

  async closeTab(tabId: string): Promise<BrowserState> {
    await this.ensureSession();

    await this.runTask(
      'Closing tab...',
      async () => {
        const tab = this.requireTab(tabId);
        await tab.page.close();
        if (this.tabs.size === 0) {
          await this.createTabInternal('https://example.com', 'grp-briefing');
        }
      },
      `Closed tab ${tabId}.`,
    );

    return this.getState(`Closed tab ${tabId}.`);
  }

  async navigate(url: string, tabId?: string): Promise<BrowserState> {
    await this.ensureSession();

    await this.runTask(
      `Navigating to ${url}...`,
      async () => {
        const tab = this.getTab(tabId) ?? this.getRequiredActiveTab();
        this.activeTabId = tab.id;
        await this.safeGoto(tab.page, url);
      },
      `Loaded ${normalizeUrl(url)}.`,
    );

    return this.getState(`Loaded ${normalizeUrl(url)}.`);
  }

  async upsertGroup(input: { groupId?: string; name: string; color: string }): Promise<BrowserState> {
    await this.ensureSession();

    const groupId = input.groupId ?? `grp-${randomUUID().slice(0, 8)}`;
    this.groups.set(groupId, {
      id: groupId,
      name: input.name,
      color: input.color,
    });

    return this.getState(`Saved group ${input.name}.`);
  }

  async assignGroup(tabId: string, groupId: string | null): Promise<BrowserState> {
    await this.ensureSession();

    if (groupId && !this.groups.has(groupId)) {
      throw new Error(`Unknown group: ${groupId}`);
    }

    const tab = this.requireTab(tabId);
    tab.groupId = groupId;

    return this.getState(`Assigned tab ${tabId} to ${groupId ?? 'no group'}.`);
  }

  async executeTool(
    action: AgentToolName,
    args: Record<string, unknown>,
  ): Promise<{ observation: string; state: BrowserState }> {
    await this.ensureSession();

    let observation = '';

    await this.runTask(`Running ${action}...`, async () => {
      const tabId = typeof args.tabId === 'string' ? args.tabId : undefined;
      const tab = action === 'newTab' ? null : this.getTab(tabId) ?? this.getRequiredActiveTab();
      const page = tab?.page;

      switch (action) {
        case 'navigate': {
          const url = String(args.url ?? '');
          if (!url) {
            throw new Error('navigate requires a url.');
          }

          await this.safeGoto((page ?? this.getRequiredActiveTab().page), url);
          observation = `Navigated to ${normalizeUrl(url)}.`;
          break;
        }

        case 'click': {
          const elementId = String(args.elementId ?? '');
          if (!elementId || !page) {
            throw new Error('click requires an elementId and an active page.');
          }

          const locator = page.locator(`[data-agentic-id="${elementId}"]`).first();
          await locator.scrollIntoViewIfNeeded();
          await locator.click({ timeout: 5_000 });
          await this.settlePage(page);
          observation = `Clicked ${elementId}.`;
          break;
        }

        case 'type': {
          const elementId = String(args.elementId ?? '');
          const text = String(args.text ?? '');
          if (!elementId || !page) {
            throw new Error('type requires an elementId and an active page.');
          }

          const locator = page.locator(`[data-agentic-id="${elementId}"]`).first();
          await locator.scrollIntoViewIfNeeded();
          await locator.fill(text);

          if (args.submit === true) {
            await locator.press('Enter');
          }

          await this.settlePage(page);
          observation = `Typed into ${elementId}.`;
          break;
        }

        case 'scroll': {
          if (!page) {
            throw new Error('scroll requires an active page.');
          }

          const direction = args.direction === 'up' ? -1 : 1;
          const amount = typeof args.amount === 'number' ? args.amount : 700;
          await page.mouse.wheel(0, direction * amount);
          await page.waitForTimeout(300);
          observation = `Scrolled ${direction < 0 ? 'up' : 'down'} ${amount}px.`;
          break;
        }

        case 'back': {
          if (!page) {
            throw new Error('back requires an active page.');
          }

          await page.goBack({ waitUntil: 'domcontentloaded', timeout: 10_000 }).catch(() => null);
          await this.settlePage(page);
          observation = 'Went back to the previous page.';
          break;
        }

        case 'forward': {
          if (!page) {
            throw new Error('forward requires an active page.');
          }

          await page.goForward({ waitUntil: 'domcontentloaded', timeout: 10_000 }).catch(() => null);
          await this.settlePage(page);
          observation = 'Went forward.';
          break;
        }

        case 'reload': {
          if (!page) {
            throw new Error('reload requires an active page.');
          }

          await page.reload({ waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => null);
          await this.settlePage(page);
          observation = 'Reloaded the active page.';
          break;
        }

        case 'wait': {
          const seconds = typeof args.seconds === 'number' ? args.seconds : 1;
          await new Promise((resolve) => setTimeout(resolve, seconds * 1_000));
          observation = `Waited ${seconds} seconds.`;
          break;
        }

        case 'newTab': {
          const url = String(args.url ?? 'https://example.com');
          const groupId = typeof args.groupId === 'string' ? args.groupId : null;
          await this.createTabInternal(url, groupId);
          observation = `Opened a new tab for ${normalizeUrl(url)}.`;
          break;
        }

        case 'switchTab': {
          const nextTabId = String(args.tabId ?? '');
          if (!nextTabId) {
            throw new Error('switchTab requires a tabId.');
          }

          const nextTab = this.requireTab(nextTabId);
          this.activeTabId = nextTab.id;
          await nextTab.page.bringToFront();
          await this.settlePage(nextTab.page);
          observation = `Switched to tab ${nextTab.id}.`;
          break;
        }

        case 'closeTab': {
          const nextTabId = String(args.tabId ?? this.activeTabId ?? '');
          if (!nextTabId) {
            throw new Error('closeTab requires a tabId.');
          }

          const target = this.requireTab(nextTabId);
          await target.page.close();
          observation = `Closed tab ${nextTabId}.`;
          if (this.tabs.size === 0) {
            await this.createTabInternal('https://example.com', 'grp-briefing');
            observation += ' Opened a fresh replacement tab.';
          }
          break;
        }
      }
    });

    this.message = observation || `Completed ${action}.`;

    return {
      observation,
      state: await this.getState(observation),
    };
  }

  private async runTask(
    workingMessage: string,
    task: () => Promise<void>,
    readyMessage = workingMessage,
  ): Promise<void> {
    this.status = 'working';
    this.message = workingMessage;

    try {
      await task();
      this.status = 'ready';
      this.message = readyMessage;
    } catch (error) {
      this.status = 'error';
      this.message = error instanceof Error ? error.message : 'Unexpected browser error.';
      throw error;
    }
  }

  private buildTabs(): BrowserTabSummary[] {
    return [...this.tabs.values()].map((tab) => ({
      id: tab.id,
      title: tab.page.url() ? tab.page.url() : 'New tab',
      url: tab.page.url(),
      groupId: tab.groupId,
      active: tab.id === this.activeTabId,
    }));
  }

  private async createTabInternal(url: string, groupId: string | null): Promise<TabRecord> {
    if (!this.context) {
      throw new Error('Browser context is not ready.');
    }

    const page = await this.context.newPage();
    const tab = this.trackPage(page, groupId);
    this.activeTabId = tab.id;
    await page.bringToFront();
    await this.safeGoto(page, url);
    return tab;
  }

  private trackPage(page: Page, groupId: string | null): TabRecord {
    const existing = [...this.tabs.values()].find((tab) => tab.page === page);
    if (existing) {
      if (groupId !== null) {
        existing.groupId = groupId;
      }

      return existing;
    }

    const id = `tab-${randomUUID().slice(0, 8)}`;
    const tab: TabRecord = {
      id,
      page,
      groupId,
    };

    page.on('popup', (popup) => {
      const popupTab = this.trackPage(popup, groupId);
      this.activeTabId = popupTab.id;
      void this.settlePage(popup);
    });

    page.on('close', () => {
      this.tabs.delete(id);
      if (this.activeTabId === id) {
        this.activeTabId = this.tabs.size > 0 ? [...this.tabs.keys()][0] : null;
      }
    });

    this.tabs.set(id, tab);
    return tab;
  }

  private getTab(tabId?: string): TabRecord | null {
    if (!tabId) {
      return null;
    }

    return this.tabs.get(tabId) ?? null;
  }

  private requireTab(tabId: string): TabRecord {
    const tab = this.tabs.get(tabId);
    if (!tab) {
      throw new Error(`Unknown tab: ${tabId}`);
    }

    return tab;
  }

  private getActiveTab(): TabRecord | null {
    return this.activeTabId ? this.tabs.get(this.activeTabId) ?? null : null;
  }

  private getRequiredActiveTab(): TabRecord {
    const tab = this.getActiveTab();
    if (!tab) {
      throw new Error('No active tab is available.');
    }

    return tab;
  }

  private async safeGoto(page: Page, url: string): Promise<void> {
    await page.goto(normalizeUrl(url), {
      waitUntil: 'domcontentloaded',
      timeout: 20_000,
    });
    await this.settlePage(page);
  }

  private async settlePage(page: Page): Promise<void> {
    await page.waitForLoadState('domcontentloaded', { timeout: 10_000 }).catch(() => null);
    await page.waitForTimeout(450);
  }

  private async captureSnapshot(page: Page): Promise<BrowserSnapshot> {
    await this.settlePage(page);

    const domSummary = await page.evaluate(
      ({ selector }) => {
        const isVisible = (node: Element): node is HTMLElement => {
          if (!(node instanceof HTMLElement)) {
            return false;
          }

          const style = window.getComputedStyle(node);
          const rect = node.getBoundingClientRect();
          return (
            rect.width > 0 &&
            rect.height > 0 &&
            style.display !== 'none' &&
            style.visibility !== 'hidden'
          );
        };

        const elements = Array.from(document.querySelectorAll(selector))
          .filter(isVisible)
          .slice(0, 18)
          .map((node, index) => {
            const id = `ag-${index + 1}`;
            node.setAttribute('data-agentic-id', id);

            const text =
              node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement
                ? node.value
                : node.textContent ?? '';

            return {
              id,
              tag: node.tagName.toLowerCase(),
              role: node.getAttribute('role') ?? undefined,
              text: text.replace(/\s+/g, ' ').trim().slice(0, 120),
              placeholder:
                node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement
                  ? node.placeholder
                  : undefined,
              href: node instanceof HTMLAnchorElement ? node.href : undefined,
              type: node instanceof HTMLInputElement ? node.type : undefined,
            };
          });

        return {
          textPreview: (document.body?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 4_000),
          htmlPreview: (document.body?.innerHTML ?? '').replace(/\s+/g, ' ').trim().slice(0, 2_500),
          elements,
        };
      },
      { selector: INTERACTIVE_SELECTOR },
    );

    const screenshotBuffer = await page
      .screenshot({
        type: 'jpeg',
        quality: 70,
        fullPage: false,
      })
      .catch(() => null);

    const navState = await this.captureNavigationState(page);

    return {
      title: (await page.title().catch(() => 'Untitled page')) || 'Untitled page',
      url: page.url(),
      screenshot: screenshotBuffer
        ? `data:image/jpeg;base64,${screenshotBuffer.toString('base64')}`
        : null,
      textPreview: cleanText(domSummary.textPreview),
      htmlPreview: cleanText(domSummary.htmlPreview),
      elements: domSummary.elements.filter((element) => Boolean(element.id)),
      canGoBack: navState.canGoBack,
      canGoForward: navState.canGoForward,
    };
  }

  private async captureNavigationState(page: Page): Promise<{
    canGoBack: boolean;
    canGoForward: boolean;
  }> {
    if (!this.context) {
      return { canGoBack: false, canGoForward: false };
    }

    try {
      const session = await this.context.newCDPSession(page);
      const history = await session.send('Page.getNavigationHistory');
      await session.detach().catch(() => null);

      return {
        canGoBack: history.currentIndex > 0,
        canGoForward: history.currentIndex < history.entries.length - 1,
      };
    } catch {
      return { canGoBack: false, canGoForward: false };
    }
  }
}

export const browserManager = new BrowserManager();
