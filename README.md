# Agentic Browser

A fully autonomous AI-powered browser that uses LM Studio to see, understand, and control web pages — like having a co-pilot that can navigate the internet for you.

## Features

- **AI Browser Control** — The AI can see screenshots, read page content, click elements, type text, scroll, navigate, and manage tabs autonomously
- **LM Studio Integration** — Connects to any LM Studio model (supports vision models for screenshot understanding)
- **Full Browser Interface** — Tabbed browsing, address bar, back/forward navigation, bookmarks
- **Real-time Streaming** — WebSocket support for live agent step updates
- **Stunning UI** — Glass morphism design, 3D effects, particle animations, smooth Framer Motion transitions
- **Production Ready** — Docker support, configurable settings, robust error handling

## Architecture

```
┌──────────────────────────────────────────────┐
│                 Next.js Frontend             │
│  ┌──────────┐ ┌───────────┐ ┌─────────────┐ │
│  │  Browser  │ │   Agent   │ │  Settings   │ │
│  │   View    │ │   Panel   │ │   Modal     │ │
│  └──────────┘ └───────────┘ └─────────────┘ │
└──────────────────┬───────────────────────────┘
                   │ REST / WebSocket
┌──────────────────┴───────────────────────────┐
│              FastAPI Backend                  │
│  ┌──────────────┐  ┌──────────────────────┐  │
│  │   Browser     │  │     AI Agent         │  │
│  │   Manager     │  │  (LM Studio Client)  │  │
│  │  (Playwright) │  │                      │  │
│  └──────────────┘  └──────────────────────┘  │
└──────────────────────────────────────────────┘
```

## Quick Start

### Prerequisites

- **Node.js** >= 18
- **Python** >= 3.10
- **LM Studio** with a loaded model (vision models recommended)

### 1. Install Backend

```bash
cd backend
pip install -r requirements.txt
playwright install chromium
playwright install-deps
```

### 2. Install Frontend

```bash
cd frontend
npm install
```

### 3. Start LM Studio

1. Download [LM Studio](https://lmstudio.ai)
2. Load a vision-capable model (e.g., LLaVA, Qwen-VL, Gemma)
3. Start the local server on port 1234

### 4. Run the App

Terminal 1 — Backend:
```bash
cd backend
python main.py
```

Terminal 2 — Frontend:
```bash
cd frontend
npm run dev
```

Open **http://localhost:3000** in your browser.

## Docker

```bash
docker compose up --build
```

The app will be available at `http://localhost:3000`.

## Configuration

Settings can be configured via environment variables or the in-app Settings panel:

| Variable | Default | Description |
|----------|---------|-------------|
| `LM_STUDIO_BASE_URL` | `http://localhost:1234/v1` | LM Studio server URL |
| `LM_STUDIO_MODEL` | (auto-detect) | Model to use |
| `BROWSER_HEADLESS` | `true` | Run browser headless |
| `BROWSER_VIEWPORT_WIDTH` | `1280` | Browser viewport width |
| `BROWSER_VIEWPORT_HEIGHT` | `800` | Browser viewport height |
| `PORT` | `8000` | Backend port |

## How It Works

1. **You type a command** — e.g., "Search for the latest AI news on Google"
2. **AI sees the browser** — Takes a screenshot and extracts interactive elements
3. **AI decides actions** — Plans and executes click, type, scroll, navigate steps
4. **Loop continues** — The AI keeps acting until the task is complete (up to 15 steps)
5. **You see results** — Watch the browser update in real-time as the AI works

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/sessions` | Create browser session |
| DELETE | `/api/sessions/:id` | Close session |
| POST | `/api/sessions/:id/navigate` | Navigate to URL |
| GET | `/api/sessions/:id/screenshot` | Get page screenshot |
| POST | `/api/sessions/:id/click` | Click at coordinates |
| POST | `/api/sessions/:id/type` | Type text |
| POST | `/api/sessions/:id/scroll` | Scroll page |
| POST | `/api/sessions/:id/agent` | Run AI agent |
| GET | `/api/models` | List LM Studio models |
| WS | `/ws/:id` | WebSocket for streaming |

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS 4, Framer Motion, Zustand, Lucide Icons
- **Backend**: Python, FastAPI, Playwright, OpenAI SDK (LM Studio compatible)
- **Infrastructure**: Docker, Docker Compose

## License

MIT
