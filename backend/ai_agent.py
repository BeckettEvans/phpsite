"""AI Agent that connects to LM Studio and orchestrates browser actions."""

from __future__ import annotations

import json
import time
from typing import Any

from openai import AsyncOpenAI

from browser_manager import BrowserManager
from config import LM_STUDIO_API_KEY, LM_STUDIO_BASE_URL, LM_STUDIO_MODEL

SYSTEM_PROMPT = """You are an advanced AI browser agent. You can see screenshots of a web browser and control it to help the user accomplish their goals.

You have access to these tools to control the browser:

- navigate(url): Go to a URL
- click(x, y): Click at coordinates on the page
- type(text, press_enter): Type text, optionally press Enter
- scroll(direction, amount): Scroll up/down (amount 1-10)
- press_key(key): Press a keyboard key (Enter, Escape, Tab, etc.)
- go_back(): Go to previous page
- go_forward(): Go to next page
- new_tab(url): Open a new tab
- close_tab(tab_id): Close a tab
- switch_tab(tab_id): Switch to a tab
- done(summary): Task complete, provide summary

You receive:
1. A screenshot of the current browser view
2. The current URL and page title
3. A list of interactive elements with their coordinates
4. Extracted text from the visible page

IMPORTANT RULES:
- Always analyze the screenshot carefully before acting
- Use coordinates from the interactive elements list for clicks
- When searching, click the search box first, then type
- Wait for pages to load between actions
- If something doesn't work, try a different approach
- Provide clear reasoning for each action
- When done, use the done() tool with a helpful summary

Respond with a JSON object:
{
  "thinking": "Your analysis of the current state and reasoning",
  "action": {
    "tool": "tool_name",
    "params": { ... }
  }
}"""


class AIAgent:
    def __init__(self, browser_manager: BrowserManager) -> None:
        self.browser = browser_manager
        self.client = AsyncOpenAI(base_url=LM_STUDIO_BASE_URL, api_key=LM_STUDIO_API_KEY)
        self.conversations: dict[str, list[dict]] = {}

    async def get_available_models(self) -> list[str]:
        try:
            models = await self.client.models.list()
            return [m.id for m in models.data]
        except Exception as e:
            return [f"Error: {e}"]

    async def step(
        self,
        session_id: str,
        user_message: str | None = None,
        model: str | None = None,
    ) -> dict[str, Any]:
        if session_id not in self.conversations:
            self.conversations[session_id] = [{"role": "system", "content": SYSTEM_PROMPT}]

        conv = self.conversations[session_id]

        screenshot_b64 = await self.browser.screenshot(session_id)
        page_text = await self.browser.get_page_content(session_id)
        elements = await self.browser.get_interactive_elements(session_id)
        tabs = await self.browser.get_tabs(session_id)

        session = self.browser.get_session(session_id)
        active_page = session.active_page() if session else None
        current_url = active_page.url if active_page else "about:blank"
        current_title = await active_page.title() if active_page else ""

        context_parts = []
        if user_message:
            context_parts.append(f"User request: {user_message}")
        context_parts.append(f"Current URL: {current_url}")
        context_parts.append(f"Page title: {current_title}")
        context_parts.append(f"Open tabs: {json.dumps([{'id': t.id, 'title': t.title, 'url': t.url, 'active': t.active} for t in tabs])}")

        if elements:
            elem_text = "Interactive elements:\n"
            for el in elements[:30]:
                elem_text += f"  [{el['tag']}] \"{el.get('text', '')}\" at ({el['x']}, {el['y']}) size {el.get('w', 0)}x{el.get('h', 0)}"
                if el.get("href"):
                    elem_text += f" href={el['href'][:80]}"
                elem_text += "\n"
            context_parts.append(elem_text)

        if page_text:
            context_parts.append(f"Page text (excerpt):\n{page_text[:3000]}")

        context_message = "\n\n".join(context_parts)

        content: list[dict] = [{"type": "text", "text": context_message}]
        if screenshot_b64:
            content.append({
                "type": "image_url",
                "image_url": {"url": f"data:image/jpeg;base64,{screenshot_b64}", "detail": "low"},
            })

        conv.append({"role": "user", "content": content})

        use_model = model or LM_STUDIO_MODEL
        if not use_model:
            models = await self.get_available_models()
            available = [m for m in models if not m.startswith("Error")]
            use_model = available[0] if available else "default"

        try:
            response = await self.client.chat.completions.create(
                model=use_model,
                messages=conv,
                max_tokens=1024,
                temperature=0.2,
            )
            raw_text = response.choices[0].message.content or ""
        except Exception as e:
            raw_text = json.dumps({
                "thinking": f"LM Studio connection error: {e}. The model may not be running.",
                "action": {"tool": "done", "params": {"summary": f"Error communicating with LM Studio: {e}"}},
            })

        conv.append({"role": "assistant", "content": raw_text})

        if len(conv) > 40:
            conv[:] = conv[:1] + conv[-30:]

        parsed = self._parse_response(raw_text)
        result = await self._execute_action(session_id, parsed.get("action", {}))

        return {
            "thinking": parsed.get("thinking", ""),
            "action": parsed.get("action", {}),
            "result": result,
            "screenshot": await self.browser.screenshot(session_id),
            "raw_response": raw_text,
        }

    def _parse_response(self, text: str) -> dict[str, Any]:
        text = text.strip()
        if text.startswith("```"):
            lines = text.split("\n")
            lines = lines[1:]
            if lines and lines[-1].strip() == "```":
                lines = lines[:-1]
            text = "\n".join(lines)

        try:
            return json.loads(text)
        except json.JSONDecodeError:
            start = text.find("{")
            end = text.rfind("}") + 1
            if start >= 0 and end > start:
                try:
                    return json.loads(text[start:end])
                except json.JSONDecodeError:
                    pass
            return {
                "thinking": text,
                "action": {"tool": "done", "params": {"summary": "Could not parse action from AI response"}},
            }

    async def _execute_action(self, session_id: str, action: dict) -> dict[str, Any]:
        tool = action.get("tool", "done")
        params = action.get("params", {})

        try:
            if tool == "navigate":
                return await self.browser.navigate(session_id, params.get("url", "about:blank"))
            elif tool == "click":
                return await self.browser.click(session_id, int(params.get("x", 0)), int(params.get("y", 0)))
            elif tool == "type":
                return await self.browser.type_text(
                    session_id, params.get("text", ""), params.get("press_enter", False)
                )
            elif tool == "scroll":
                return await self.browser.scroll(
                    session_id, params.get("direction", "down"), int(params.get("amount", 3))
                )
            elif tool == "press_key":
                return await self.browser.press_key(session_id, params.get("key", "Enter"))
            elif tool == "go_back":
                return await self.browser.go_back(session_id)
            elif tool == "go_forward":
                return await self.browser.go_forward(session_id)
            elif tool == "new_tab":
                return await self.browser.new_tab(session_id, params.get("url", "about:blank"))
            elif tool == "close_tab":
                return await self.browser.close_tab(session_id, params.get("tab_id", ""))
            elif tool == "switch_tab":
                return await self.browser.switch_tab(session_id, params.get("tab_id", ""))
            elif tool == "done":
                return {"done": True, "summary": params.get("summary", "Task complete.")}
            else:
                return {"error": f"Unknown tool: {tool}"}
        except Exception as e:
            return {"error": str(e)}

    def clear_conversation(self, session_id: str) -> None:
        self.conversations.pop(session_id, None)
