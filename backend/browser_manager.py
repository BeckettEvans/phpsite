"""Browser session manager using Playwright for full browser control."""

from __future__ import annotations

import asyncio
import base64
import io
import json
import time
import uuid
from dataclasses import dataclass, field
from typing import Any

from playwright.async_api import Browser, BrowserContext, Page, async_playwright

from config import (
    BROWSER_HEADLESS,
    BROWSER_VIEWPORT_HEIGHT,
    BROWSER_VIEWPORT_WIDTH,
    SCREENSHOT_QUALITY,
)


@dataclass
class TabInfo:
    id: str
    title: str
    url: str
    active: bool = False


@dataclass
class BrowserSession:
    id: str
    context: BrowserContext
    pages: dict[str, Page] = field(default_factory=dict)
    active_page_id: str | None = None
    created_at: float = field(default_factory=time.time)

    def active_page(self) -> Page | None:
        if self.active_page_id and self.active_page_id in self.pages:
            return self.pages[self.active_page_id]
        return None


class BrowserManager:
    def __init__(self) -> None:
        self._pw = None
        self._browser: Browser | None = None
        self._sessions: dict[str, BrowserSession] = {}
        self._lock = asyncio.Lock()

    async def start(self) -> None:
        self._pw = await async_playwright().start()
        self._browser = await self._pw.chromium.launch(
            headless=BROWSER_HEADLESS,
            args=[
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--disable-dev-shm-usage",
                "--disable-gpu",
            ],
        )

    async def stop(self) -> None:
        for session in list(self._sessions.values()):
            await self.close_session(session.id)
        if self._browser:
            await self._browser.close()
        if self._pw:
            await self._pw.stop()

    async def create_session(self) -> str:
        async with self._lock:
            if not self._browser:
                await self.start()
            ctx = await self._browser.new_context(
                viewport={"width": BROWSER_VIEWPORT_WIDTH, "height": BROWSER_VIEWPORT_HEIGHT},
                user_agent=(
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/131.0.0.0 Safari/537.36"
                ),
            )
            session_id = uuid.uuid4().hex[:12]
            session = BrowserSession(id=session_id, context=ctx)
            page = await ctx.new_page()
            page_id = uuid.uuid4().hex[:8]
            session.pages[page_id] = page
            session.active_page_id = page_id
            self._sessions[session_id] = session
            return session_id

    async def close_session(self, session_id: str) -> None:
        async with self._lock:
            session = self._sessions.pop(session_id, None)
            if session:
                await session.context.close()

    def get_session(self, session_id: str) -> BrowserSession | None:
        return self._sessions.get(session_id)

    async def navigate(self, session_id: str, url: str) -> dict[str, Any]:
        session = self._sessions.get(session_id)
        if not session:
            return {"error": "Session not found"}
        page = session.active_page()
        if not page:
            return {"error": "No active page"}
        if not url.startswith(("http://", "https://", "about:")):
            url = "https://" + url
        try:
            resp = await page.goto(url, wait_until="domcontentloaded", timeout=30000)
            await page.wait_for_timeout(500)
            return {
                "url": page.url,
                "title": await page.title(),
                "status": resp.status if resp else None,
            }
        except Exception as e:
            return {"url": page.url, "title": await page.title(), "error": str(e)}

    async def screenshot(self, session_id: str) -> str | None:
        session = self._sessions.get(session_id)
        if not session:
            return None
        page = session.active_page()
        if not page:
            return None
        try:
            raw = await page.screenshot(type="jpeg", quality=SCREENSHOT_QUALITY, full_page=False)
            return base64.b64encode(raw).decode()
        except Exception:
            return None

    async def click(self, session_id: str, x: int, y: int) -> dict[str, Any]:
        session = self._sessions.get(session_id)
        if not session:
            return {"error": "Session not found"}
        page = session.active_page()
        if not page:
            return {"error": "No active page"}
        await page.mouse.click(x, y)
        await page.wait_for_timeout(400)
        return {"action": "click", "x": x, "y": y, "url": page.url, "title": await page.title()}

    async def type_text(self, session_id: str, text: str, press_enter: bool = False) -> dict[str, Any]:
        session = self._sessions.get(session_id)
        if not session:
            return {"error": "Session not found"}
        page = session.active_page()
        if not page:
            return {"error": "No active page"}
        await page.keyboard.type(text, delay=30)
        if press_enter:
            await page.keyboard.press("Enter")
            await page.wait_for_timeout(800)
        return {"action": "type", "text": text, "url": page.url, "title": await page.title()}

    async def press_key(self, session_id: str, key: str) -> dict[str, Any]:
        session = self._sessions.get(session_id)
        if not session:
            return {"error": "Session not found"}
        page = session.active_page()
        if not page:
            return {"error": "No active page"}
        await page.keyboard.press(key)
        await page.wait_for_timeout(300)
        return {"action": "press", "key": key, "url": page.url, "title": await page.title()}

    async def scroll(self, session_id: str, direction: str = "down", amount: int = 3) -> dict[str, Any]:
        session = self._sessions.get(session_id)
        if not session:
            return {"error": "Session not found"}
        page = session.active_page()
        if not page:
            return {"error": "No active page"}
        delta = amount * 100 * (1 if direction == "down" else -1)
        await page.mouse.wheel(0, delta)
        await page.wait_for_timeout(300)
        return {"action": "scroll", "direction": direction, "amount": amount}

    async def go_back(self, session_id: str) -> dict[str, Any]:
        session = self._sessions.get(session_id)
        if not session:
            return {"error": "Session not found"}
        page = session.active_page()
        if not page:
            return {"error": "No active page"}
        await page.go_back(wait_until="domcontentloaded", timeout=15000)
        await page.wait_for_timeout(300)
        return {"url": page.url, "title": await page.title()}

    async def go_forward(self, session_id: str) -> dict[str, Any]:
        session = self._sessions.get(session_id)
        if not session:
            return {"error": "Session not found"}
        page = session.active_page()
        if not page:
            return {"error": "No active page"}
        await page.go_forward(wait_until="domcontentloaded", timeout=15000)
        await page.wait_for_timeout(300)
        return {"url": page.url, "title": await page.title()}

    async def new_tab(self, session_id: str, url: str = "about:blank") -> dict[str, Any]:
        session = self._sessions.get(session_id)
        if not session:
            return {"error": "Session not found"}
        page = await session.context.new_page()
        page_id = uuid.uuid4().hex[:8]
        session.pages[page_id] = page
        session.active_page_id = page_id
        if url != "about:blank":
            await self.navigate(session_id, url)
        return {"tab_id": page_id, "url": page.url, "title": await page.title()}

    async def close_tab(self, session_id: str, tab_id: str) -> dict[str, Any]:
        session = self._sessions.get(session_id)
        if not session:
            return {"error": "Session not found"}
        page = session.pages.pop(tab_id, None)
        if page:
            await page.close()
        if session.active_page_id == tab_id:
            if session.pages:
                session.active_page_id = next(iter(session.pages))
            else:
                session.active_page_id = None
        return {"closed": tab_id, "remaining": list(session.pages.keys())}

    async def switch_tab(self, session_id: str, tab_id: str) -> dict[str, Any]:
        session = self._sessions.get(session_id)
        if not session:
            return {"error": "Session not found"}
        if tab_id not in session.pages:
            return {"error": "Tab not found"}
        session.active_page_id = tab_id
        page = session.pages[tab_id]
        await page.bring_to_front()
        return {"active_tab": tab_id, "url": page.url, "title": await page.title()}

    async def get_tabs(self, session_id: str) -> list[TabInfo]:
        session = self._sessions.get(session_id)
        if not session:
            return []
        tabs = []
        for pid, page in session.pages.items():
            try:
                title = await page.title()
                tabs.append(TabInfo(id=pid, title=title, url=page.url, active=(pid == session.active_page_id)))
            except Exception:
                tabs.append(TabInfo(id=pid, title="(closed)", url="", active=False))
        return tabs

    async def get_page_content(self, session_id: str) -> str:
        session = self._sessions.get(session_id)
        if not session:
            return ""
        page = session.active_page()
        if not page:
            return ""
        try:
            return await page.evaluate("""() => {
                function getVisibleText(el) {
                    if (!el) return '';
                    const style = window.getComputedStyle(el);
                    if (style.display === 'none' || style.visibility === 'hidden') return '';
                    let text = '';
                    for (const child of el.childNodes) {
                        if (child.nodeType === Node.TEXT_NODE) {
                            text += child.textContent.trim() + ' ';
                        } else if (child.nodeType === Node.ELEMENT_NODE) {
                            const tag = child.tagName.toLowerCase();
                            if (['script','style','noscript','svg'].includes(tag)) continue;
                            text += getVisibleText(child);
                            if (['p','div','li','h1','h2','h3','h4','h5','h6','br','tr'].includes(tag))
                                text += '\\n';
                        }
                    }
                    return text;
                }
                return getVisibleText(document.body).replace(/\\n{3,}/g, '\\n\\n').trim().slice(0, 8000);
            }""")
        except Exception:
            return ""

    async def get_interactive_elements(self, session_id: str) -> list[dict]:
        session = self._sessions.get(session_id)
        if not session:
            return []
        page = session.active_page()
        if not page:
            return []
        try:
            return await page.evaluate("""() => {
                const elements = [];
                const selectors = 'a, button, input, textarea, select, [role="button"], [onclick], [tabindex]';
                document.querySelectorAll(selectors).forEach((el, i) => {
                    if (i > 50) return;
                    const rect = el.getBoundingClientRect();
                    if (rect.width === 0 || rect.height === 0) return;
                    const style = window.getComputedStyle(el);
                    if (style.display === 'none' || style.visibility === 'hidden') return;
                    elements.push({
                        tag: el.tagName.toLowerCase(),
                        text: (el.innerText || el.value || el.placeholder || el.ariaLabel || '').slice(0, 80),
                        type: el.type || null,
                        href: el.href || null,
                        x: Math.round(rect.x + rect.width / 2),
                        y: Math.round(rect.y + rect.height / 2),
                        w: Math.round(rect.width),
                        h: Math.round(rect.height),
                    });
                });
                return elements;
            }""")
        except Exception:
            return []
