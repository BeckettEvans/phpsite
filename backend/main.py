"""FastAPI backend for the Agentic Browser."""

from __future__ import annotations

import asyncio
import json
import time
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from ai_agent import AIAgent
from browser_manager import BrowserManager
from config import CORS_ORIGINS, HOST, PORT


browser_manager = BrowserManager()
ai_agent = AIAgent(browser_manager)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await browser_manager.start()
    yield
    await browser_manager.stop()


app = FastAPI(title="Agentic Browser API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class CreateSessionResponse(BaseModel):
    session_id: str


class NavigateRequest(BaseModel):
    url: str


class ClickRequest(BaseModel):
    x: int
    y: int


class TypeRequest(BaseModel):
    text: str
    press_enter: bool = False


class ScrollRequest(BaseModel):
    direction: str = "down"
    amount: int = 3


class KeyRequest(BaseModel):
    key: str


class AgentRequest(BaseModel):
    message: str
    model: str | None = None
    auto_continue: bool = True
    max_steps: int = 15


class NewTabRequest(BaseModel):
    url: str = "about:blank"


class TabActionRequest(BaseModel):
    tab_id: str


class SettingsUpdate(BaseModel):
    lm_studio_url: str | None = None
    model: str | None = None


# ── Session endpoints ─────────────────────────────────────────────
@app.post("/api/sessions", response_model=CreateSessionResponse)
async def create_session():
    sid = await browser_manager.create_session()
    return CreateSessionResponse(session_id=sid)


@app.delete("/api/sessions/{session_id}")
async def delete_session(session_id: str):
    await browser_manager.close_session(session_id)
    ai_agent.clear_conversation(session_id)
    return {"ok": True}


# ── Browser control endpoints ─────────────────────────────────────
@app.post("/api/sessions/{session_id}/navigate")
async def navigate(session_id: str, req: NavigateRequest):
    return await browser_manager.navigate(session_id, req.url)


@app.get("/api/sessions/{session_id}/screenshot")
async def screenshot(session_id: str):
    img = await browser_manager.screenshot(session_id)
    if not img:
        raise HTTPException(404, "No screenshot available")
    return {"image": img}


@app.post("/api/sessions/{session_id}/click")
async def click(session_id: str, req: ClickRequest):
    return await browser_manager.click(session_id, req.x, req.y)


@app.post("/api/sessions/{session_id}/type")
async def type_text(session_id: str, req: TypeRequest):
    return await browser_manager.type_text(session_id, req.text, req.press_enter)


@app.post("/api/sessions/{session_id}/scroll")
async def scroll(session_id: str, req: ScrollRequest):
    return await browser_manager.scroll(session_id, req.direction, req.amount)


@app.post("/api/sessions/{session_id}/key")
async def press_key(session_id: str, req: KeyRequest):
    return await browser_manager.press_key(session_id, req.key)


@app.post("/api/sessions/{session_id}/back")
async def go_back(session_id: str):
    return await browser_manager.go_back(session_id)


@app.post("/api/sessions/{session_id}/forward")
async def go_forward(session_id: str):
    return await browser_manager.go_forward(session_id)


# ── Tab endpoints ─────────────────────────────────────────────────
@app.get("/api/sessions/{session_id}/tabs")
async def get_tabs(session_id: str):
    tabs = await browser_manager.get_tabs(session_id)
    return [{"id": t.id, "title": t.title, "url": t.url, "active": t.active} for t in tabs]


@app.post("/api/sessions/{session_id}/tabs")
async def new_tab(session_id: str, req: NewTabRequest):
    return await browser_manager.new_tab(session_id, req.url)


@app.delete("/api/sessions/{session_id}/tabs/{tab_id}")
async def close_tab(session_id: str, tab_id: str):
    return await browser_manager.close_tab(session_id, tab_id)


@app.post("/api/sessions/{session_id}/tabs/{tab_id}/activate")
async def switch_tab(session_id: str, tab_id: str):
    return await browser_manager.switch_tab(session_id, tab_id)


# ── Page content ──────────────────────────────────────────────────
@app.get("/api/sessions/{session_id}/content")
async def get_content(session_id: str):
    text = await browser_manager.get_page_content(session_id)
    elements = await browser_manager.get_interactive_elements(session_id)
    return {"text": text, "elements": elements}


# ── AI Agent endpoints ────────────────────────────────────────────
@app.get("/api/models")
async def list_models():
    models = await ai_agent.get_available_models()
    return {"models": models}


@app.post("/api/sessions/{session_id}/agent")
async def agent_step(session_id: str, req: AgentRequest):
    steps: list[dict] = []
    result = await ai_agent.step(session_id, req.message, req.model)
    steps.append(result)

    if req.auto_continue:
        for _ in range(req.max_steps - 1):
            action = result.get("action", {})
            if action.get("tool") == "done":
                break
            result_info = result.get("result", {})
            if result_info.get("error"):
                break
            result = await ai_agent.step(session_id, model=req.model)
            steps.append(result)

    return {"steps": steps, "total_steps": len(steps)}


@app.post("/api/settings")
async def update_settings(req: SettingsUpdate):
    import config
    if req.lm_studio_url:
        config.LM_STUDIO_BASE_URL = req.lm_studio_url
        from openai import AsyncOpenAI
        ai_agent.client = AsyncOpenAI(base_url=req.lm_studio_url, api_key=config.LM_STUDIO_API_KEY)
    if req.model:
        config.LM_STUDIO_MODEL = req.model
    return {"ok": True}


# ── WebSocket for real-time streaming ─────────────────────────────
@app.websocket("/ws/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str):
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type", "")

            if msg_type == "agent_run":
                message = data.get("message", "")
                model = data.get("model")
                max_steps = data.get("max_steps", 15)

                result = await ai_agent.step(session_id, message, model)
                await websocket.send_json({"type": "agent_step", "step": 1, "data": _sanitize(result)})

                step = 1
                while step < max_steps:
                    action = result.get("action", {})
                    if action.get("tool") == "done":
                        break
                    if result.get("result", {}).get("error"):
                        break
                    step += 1
                    result = await ai_agent.step(session_id, model=model)
                    await websocket.send_json({"type": "agent_step", "step": step, "data": _sanitize(result)})

                await websocket.send_json({"type": "agent_done", "total_steps": step})

            elif msg_type == "navigate":
                res = await browser_manager.navigate(session_id, data.get("url", ""))
                ss = await browser_manager.screenshot(session_id)
                await websocket.send_json({"type": "navigate_result", "data": res, "screenshot": ss})

            elif msg_type == "screenshot":
                ss = await browser_manager.screenshot(session_id)
                await websocket.send_json({"type": "screenshot", "image": ss})

            elif msg_type == "click":
                res = await browser_manager.click(session_id, data.get("x", 0), data.get("y", 0))
                ss = await browser_manager.screenshot(session_id)
                await websocket.send_json({"type": "action_result", "data": res, "screenshot": ss})

            elif msg_type == "type":
                res = await browser_manager.type_text(session_id, data.get("text", ""), data.get("press_enter", False))
                ss = await browser_manager.screenshot(session_id)
                await websocket.send_json({"type": "action_result", "data": res, "screenshot": ss})

            elif msg_type == "scroll":
                res = await browser_manager.scroll(session_id, data.get("direction", "down"), data.get("amount", 3))
                ss = await browser_manager.screenshot(session_id)
                await websocket.send_json({"type": "action_result", "data": res, "screenshot": ss})

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_json({"type": "error", "message": str(e)})
        except Exception:
            pass


def _sanitize(result: dict) -> dict:
    out = dict(result)
    if "screenshot" in out and out["screenshot"]:
        out["screenshot"] = out["screenshot"][:100] + "..."
    return out


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=HOST, port=PORT, reload=True)
