import { randomUUID } from "node:crypto";
import { Browser, BrowserContext, Page, chromium } from "playwright";

export type BrowserSession = {
  id: string;
  browser: Browser;
  context: BrowserContext;
  page: Page;
  createdAt: string;
};

export type Snapshot = {
  title: string;
  url: string;
  screenshotBase64: string;
  htmlPreview: string;
};

export class BrowserSessionManager {
  private sessions = new Map<string, BrowserSession>();

  async createSession(headless = true): Promise<BrowserSession> {
    const browser = await chromium.launch({
      headless
    });
    const context = await browser.newContext({
      viewport: {
        width: 1440,
        height: 900
      }
    });
    const page = await context.newPage();
    await page.goto("https://example.com", {
      waitUntil: "domcontentloaded"
    });

    const session: BrowserSession = {
      id: randomUUID(),
      browser,
      context,
      page,
      createdAt: new Date().toISOString()
    };

    this.sessions.set(session.id, session);
    return session;
  }

  getSession(sessionId: string): BrowserSession {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }
    return session;
  }

  listSessions(): Pick<BrowserSession, "id" | "createdAt">[] {
    return [...this.sessions.values()].map((session) => ({
      id: session.id,
      createdAt: session.createdAt
    }));
  }

  async navigate(sessionId: string, url: string): Promise<void> {
    const session = this.getSession(sessionId);
    await session.page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
  }

  async click(sessionId: string, selector: string): Promise<void> {
    const session = this.getSession(sessionId);
    await session.page.locator(selector).first().click({
      timeout: 10000
    });
  }

  async type(
    sessionId: string,
    selector: string,
    text: string,
    pressEnter: boolean
  ): Promise<void> {
    const session = this.getSession(sessionId);
    const locator = session.page.locator(selector).first();
    await locator.fill(text, {
      timeout: 10000
    });
    if (pressEnter) {
      await locator.press("Enter");
    }
  }

  async extract(sessionId: string, selector?: string): Promise<string> {
    const session = this.getSession(sessionId);
    if (selector) {
      return session.page.locator(selector).first().innerText({
        timeout: 10000
      });
    }
    return session.page.evaluate(() => {
      const text = document.body?.innerText ?? "";
      return text.replace(/\s+/g, " ").trim().slice(0, 4000);
    });
  }

  async snapshot(sessionId: string): Promise<Snapshot> {
    const session = this.getSession(sessionId);
    const [title, url, htmlPreview, screenshotBuffer] = await Promise.all([
      session.page.title(),
      session.page.url(),
      session.page.content(),
      session.page.screenshot({
        fullPage: true,
        type: "png"
      })
    ]);

    return {
      title,
      url,
      htmlPreview: htmlPreview.slice(0, 12000),
      screenshotBase64: screenshotBuffer.toString("base64")
    };
  }

  async closeSession(sessionId: string): Promise<void> {
    const session = this.getSession(sessionId);
    this.sessions.delete(sessionId);
    await session.context.close();
    await session.browser.close();
  }

  async shutdown(): Promise<void> {
    const sessions = [...this.sessions.keys()];
    await Promise.allSettled(sessions.map((sessionId) => this.closeSession(sessionId)));
  }
}
