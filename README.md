# Agentic Browser

A production-ready AI-powered browser that lets an LLM agent see and fully control a web browser — similar to Perplexity Comet. Built with Playwright, React, and LM Studio.

## Features

- **Full AI Browser Control** — The AI agent can navigate, click, type, scroll, and interact with any website
- **LM Studio Integration** — Uses local LLMs via LM Studio's OpenAI-compatible API
- **Vision Mode** — Sends screenshots to vision-capable models so the AI can literally see the browser
- **Text Mode** — Falls back to DOM content extraction for text-only models
- **Real-time Streaming** — Watch the AI's reasoning stream in real-time
- **Multi-Tab Management** — Full tab management with groups
- **Bookmarks & History** — Persistent bookmarks and browsing history
- **Stunning 3D UI** — Glassmorphism, particle effects, smooth animations
- **Manual Control** — Click, scroll, and interact with the browser yourself alongside the AI

## Quick Start

### Prerequisites

1. **Node.js 18+** — [nodejs.org](https://nodejs.org)
2. **LM Studio** — [lmstudio.ai](https://lmstudio.ai) with a model loaded and local server started
   - For vision: Load a vision model (LLaVA, Phi-3 Vision, etc.)
   - For text-only: Any instruction-following model works

### Installation

```bash
# Install all dependencies
npm run install:all

# Install Playwright browsers
cd backend && npx playwright install chromium && cd ..
```

### Development

```bash
# Start both backend and frontend
npm run dev
```

- Frontend: http://localhost:3000
- Backend: http://localhost:3001

### Production

```bash
# Build
npm run build

# Start production server
npm start
```

## Configuration

Open Settings (gear icon) in the app to configure:

- **LM Studio URL** — Default: `http://localhost:1234`
- **Model** — The model ID loaded in LM Studio (e.g., `llava-v1.5-7b`, `phi-3-vision`)
- **Vision Mode** — Enable/disable screenshot-based vision
- **Temperature** — Agent creativity (0 = deterministic, 1 = creative)
- **Max Tokens** — Maximum response length

## Architecture

```
┌─────────────────────────────────────┐
│  Frontend (React + Vite + Tailwind) │
│  - Browser screenshot viewport      │
│  - AI agent chat panel             │
│  - Tab management                  │
│  - WebSocket client                │
└─────────────┬───────────────────────┘
              │ WebSocket ws://localhost:3001/ws
┌─────────────▼───────────────────────┐
│  Backend (Node.js + Express)        │
│  - WebSocket server                 │
│  - Playwright browser automation    │
│  - LM Studio API client            │
│  - Screenshot streaming             │
└─────────────────────────────────────┘
```

## Usage

1. Type a URL in the address bar to browse manually
2. Click on the browser viewport to interact with pages
3. Type in the AI panel to give the agent tasks
4. The agent will browse autonomously, showing its reasoning

### Example Agent Tasks

- "Search Google for the best AI models in 2025"
- "Go to github.com and find popular React repositories"
- "Navigate to Wikipedia and summarize quantum computing"
- "Find the current weather in New York"
- "Search for flights from NYC to London next month"
