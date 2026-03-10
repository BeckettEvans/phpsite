import { Browser, BrowserContext, Page, chromium } from 'playwright';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import { Tab } from './types';

const VIEWPORT_WIDTH = 1280;
const VIEWPORT_HEIGHT = 800;
const SCREENSHOT_QUALITY = 65;
const SCREENSHOT_INTERVAL = 150;

interface ManagedPage {
  page: Page;
  tab: Tab;
  screenshotTimer?: NodeJS.Timeout;
  lastHash?: string;
}

export class BrowserManager extends EventEmitter {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private pages: Map<string, ManagedPage> = new Map();
  private activeTabId: string | null = null;
  private screenshotActive = false;

  async launch(): Promise<void> {
    this.browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--window-size=1280,800',
      ],
    });

    this.context = await this.browser.newContext({
      viewport: { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT },
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      ignoreHTTPSErrors: true,
    });

    this.context.on('page', async (page) => {
      const tabId = uuidv4();
      await this.registerPage(tabId, page);
    });

    await this.newTab('https://www.google.com');
  }

  async newTab(url?: string): Promise<string> {
    if (!this.context) throw new Error('Browser not launched');
    const tabId = uuidv4();
    const page = await this.context.newPage();
    await this.registerPage(tabId, page, url);
    this.switchTab(tabId);
    return tabId;
  }

  private async registerPage(tabId: string, page: Page, initialUrl?: string): Promise<void> {
    const tab: Tab = {
      id: tabId,
      url: initialUrl || 'about:blank',
      title: 'New Tab',
      isLoading: false,
    };

    const managed: ManagedPage = { page, tab };
    this.pages.set(tabId, managed);

    page.on('load', async () => {
      const mp = this.pages.get(tabId);
      if (!mp) return;
      try {
        mp.tab.url = page.url();
        mp.tab.title = await page.title();
        mp.tab.isLoading = false;
        this.emitTabsUpdated();
        this.emitPageInfo(tabId);
        await this.captureScreenshot(tabId, true);
      } catch { /* page may have been closed */ }
    });

    page.on('domcontentloaded', async () => {
      const mp = this.pages.get(tabId);
      if (!mp) return;
      try {
        mp.tab.url = page.url();
        mp.tab.title = await page.title();
        mp.tab.isLoading = true;
        this.emitTabsUpdated();
      } catch { /* page may have been closed */ }
    });

    page.on('close', () => {
      this.pages.delete(tabId);
      if (this.activeTabId === tabId) {
        const remaining = Array.from(this.pages.keys());
        this.activeTabId = remaining[remaining.length - 1] || null;
      }
      this.emitTabsUpdated();
    });

    if (initialUrl && initialUrl !== 'about:blank') {
      tab.isLoading = true;
      this.emitTabsUpdated();
      try {
        await page.goto(initialUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
      } catch (err) {
        tab.isLoading = false;
        tab.title = 'Error';
        this.emitTabsUpdated();
      }
    }

    this.startScreenshotLoop(tabId);
  }

  private startScreenshotLoop(tabId: string): void {
    const loop = async () => {
      const mp = this.pages.get(tabId);
      if (!mp) return;
      if (this.activeTabId === tabId) {
        await this.captureScreenshot(tabId, false);
      }
      mp.screenshotTimer = setTimeout(loop, SCREENSHOT_INTERVAL);
    };
    const mp = this.pages.get(tabId);
    if (mp) {
      mp.screenshotTimer = setTimeout(loop, SCREENSHOT_INTERVAL);
    }
  }

  private async captureScreenshot(tabId: string, force = false): Promise<void> {
    const mp = this.pages.get(tabId);
    if (!mp) return;
    try {
      const data = await mp.page.screenshot({
        type: 'jpeg',
        quality: SCREENSHOT_QUALITY,
        fullPage: false,
      });
      const base64 = data.toString('base64');
      const hash = base64.slice(0, 64);

      if (!force && hash === mp.lastHash) return;
      mp.lastHash = hash;

      const url = mp.page.url();
      const title = mp.tab.title;

      this.emit('screenshot', {
        tabId,
        data: base64,
        url,
        title,
        width: VIEWPORT_WIDTH,
        height: VIEWPORT_HEIGHT,
      });
    } catch { /* page closed or navigating */ }
  }

  switchTab(tabId: string): void {
    if (this.pages.has(tabId)) {
      this.activeTabId = tabId;
      this.emitTabsUpdated();
      this.captureScreenshot(tabId, true);
    }
  }

  async closeTab(tabId: string): Promise<void> {
    const mp = this.pages.get(tabId);
    if (!mp) return;
    if (mp.screenshotTimer) clearTimeout(mp.screenshotTimer);
    await mp.page.close();
    this.pages.delete(tabId);
    if (this.activeTabId === tabId) {
      const remaining = Array.from(this.pages.keys());
      this.activeTabId = remaining[remaining.length - 1] || null;
    }
    this.emitTabsUpdated();
  }

  async navigate(url: string, tabId?: string): Promise<void> {
    const id = tabId || this.activeTabId;
    if (!id) return;
    const mp = this.pages.get(id);
    if (!mp) return;

    let fullUrl = url;
    if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('about:')) {
      if (url.includes('.') && !url.includes(' ')) {
        fullUrl = `https://${url}`;
      } else {
        fullUrl = `https://www.google.com/search?q=${encodeURIComponent(url)}`;
      }
    }

    mp.tab.isLoading = true;
    mp.tab.url = fullUrl;
    this.emitTabsUpdated();

    try {
      await mp.page.goto(fullUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    } catch (err) {
      mp.tab.isLoading = false;
      this.emitTabsUpdated();
    }
  }

  async click(x: number, y: number, tabId?: string): Promise<void> {
    const mp = this.getActivePage(tabId);
    if (!mp) return;
    await mp.page.mouse.click(x, y);
    await this.captureScreenshot(mp.tab.id, true);
  }

  async type(text: string, tabId?: string): Promise<void> {
    const mp = this.getActivePage(tabId);
    if (!mp) return;
    await mp.page.keyboard.type(text, { delay: 30 });
    await this.captureScreenshot(mp.tab.id, true);
  }

  async pressKey(key: string, tabId?: string): Promise<void> {
    const mp = this.getActivePage(tabId);
    if (!mp) return;
    await mp.page.keyboard.press(key);
    await this.captureScreenshot(mp.tab.id, true);
  }

  async scroll(deltaY: number, x?: number, y?: number, tabId?: string): Promise<void> {
    const mp = this.getActivePage(tabId);
    if (!mp) return;
    const cx = x || VIEWPORT_WIDTH / 2;
    const cy = y || VIEWPORT_HEIGHT / 2;
    await mp.page.mouse.wheel(0, deltaY);
    await this.captureScreenshot(mp.tab.id, true);
  }

  async goBack(tabId?: string): Promise<void> {
    const mp = this.getActivePage(tabId);
    if (!mp) return;
    try {
      await mp.page.goBack({ waitUntil: 'domcontentloaded', timeout: 10000 });
    } catch { /* may fail if no history */ }
    await this.captureScreenshot(mp.tab.id, true);
  }

  async goForward(tabId?: string): Promise<void> {
    const mp = this.getActivePage(tabId);
    if (!mp) return;
    try {
      await mp.page.goForward({ waitUntil: 'domcontentloaded', timeout: 10000 });
    } catch { /* may fail if at end of history */ }
    await this.captureScreenshot(mp.tab.id, true);
  }

  async getScreenshot(tabId?: string): Promise<string | null> {
    const id = tabId || this.activeTabId;
    if (!id) return null;
    const mp = this.pages.get(id);
    if (!mp) return null;
    try {
      const data = await mp.page.screenshot({ type: 'jpeg', quality: SCREENSHOT_QUALITY });
      return data.toString('base64');
    } catch {
      return null;
    }
  }

  async getPageContent(tabId?: string): Promise<{ text: string; links: Array<{text: string, href: string}> }> {
    const mp = this.getActivePage(tabId);
    if (!mp) return { text: '', links: [] };
    try {
      const result = await mp.page.evaluate(() => {
        /* eslint-disable @typescript-eslint/no-explicit-any */
        const doc = (globalThis as any).document;
        const bodyText = doc.body?.innerText?.slice(0, 8000) || '';
        const anchors: any[] = Array.from(doc.querySelectorAll('a[href]')).slice(0, 20);
        const links = anchors.map((a: any) => ({
          text: (a.innerText || '').trim().slice(0, 100),
          href: a.href || '',
        })).filter((l: any) => l.text && l.href.startsWith('http'));
        return { text: bodyText, links };
        /* eslint-enable */
      });
      return result;
    } catch {
      return { text: '', links: [] };
    }
  }

  async getCurrentUrl(tabId?: string): Promise<string> {
    const mp = this.getActivePage(tabId);
    return mp?.page.url() || 'about:blank';
  }

  getActivePage(tabId?: string): ManagedPage | null {
    const id = tabId || this.activeTabId;
    if (!id) return null;
    return this.pages.get(id) || null;
  }

  getTabs(): Tab[] {
    return Array.from(this.pages.values()).map(mp => mp.tab);
  }

  getActiveTabId(): string | null {
    return this.activeTabId;
  }

  private emitTabsUpdated(): void {
    this.emit('tabs_updated', {
      tabs: this.getTabs(),
      activeTabId: this.activeTabId,
    });
  }

  private emitPageInfo(tabId: string): void {
    const mp = this.pages.get(tabId);
    if (!mp) return;
    this.emit('page_info', {
      tabId,
      url: mp.tab.url,
      title: mp.tab.title,
      isLoading: mp.tab.isLoading,
    });
  }

  async close(): Promise<void> {
    for (const mp of this.pages.values()) {
      if (mp.screenshotTimer) clearTimeout(mp.screenshotTimer);
    }
    await this.context?.close();
    await this.browser?.close();
  }
}
