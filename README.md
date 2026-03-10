# Comet Studio Browser

Comet Studio Browser is a rebuilt, production-ready agentic browser cockpit that replaces the old PHP repository with a modern full-stack TypeScript app.

It combines:

- A polished React + Vite UI with animated, depth-heavy visuals
- A real Playwright-driven Chromium session on the backend
- Browse-use style browser tools such as navigate, click, type, scroll, tab switching, and tab closing
- LM Studio integration through its OpenAI-compatible local API
- Tab grouping, live page snapshots, DOM element summaries, and an AI trace console

## Stack

- Frontend: React, Vite, TypeScript, Framer Motion, Zustand
- Backend: Express, TypeScript, Playwright, OpenAI SDK, Zod
- Browser runtime: Chromium via Playwright

## Features

- Live browser viewport screenshots from a real Chromium session
- Address bar, back, forward, reload, new tab, and action rail controls
- Tab group creation and assignment
- AI planning loop powered by LM Studio
- Structured agent trace for every step
- Hardened production server with Helmet and compression

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the example env file:

   ```bash
   cp .env.example .env
   ```

3. Start LM Studio's local server and load a model.

   By default the app expects LM Studio at:

   ```txt
   http://127.0.0.1:1234/v1
   ```

4. Run the app in development:

   ```bash
   npm run dev
   ```

   - Vite frontend: `http://localhost:5173`
   - Express API: `http://localhost:8787`

5. Build for production:

   ```bash
   npm run build
   npm start
   ```

## Environment variables

| Name | Default | Purpose |
| --- | --- | --- |
| `PORT` | `8787` | Express server port |
| `LM_STUDIO_BASE_URL` | `http://127.0.0.1:1234/v1` | LM Studio OpenAI-compatible base URL |
| `LM_STUDIO_API_KEY` | `lm-studio` | API key placeholder for LM Studio |
| `LM_STUDIO_MODEL` | empty | Optional fixed model ID |
| `BROWSER_HEADLESS` | `true` | Run Chromium headless or headed |
| `BROWSER_WIDTH` | `1440` | Browser viewport width |
| `BROWSER_HEIGHT` | `900` | Browser viewport height |

## API overview

- `GET /api/health`
- `GET /api/models`
- `GET /api/browser/state`
- `POST /api/browser/launch`
- `POST /api/browser/navigate`
- `POST /api/browser/tab/new`
- `POST /api/browser/tab/focus`
- `POST /api/browser/tab/close`
- `POST /api/browser/group/upsert`
- `POST /api/browser/group/assign`
- `POST /api/browser/action`
- `POST /api/agent/run`

## Agent loop

The LM Studio planner:

1. Reads the active page snapshot and interactive elements
2. Receives the open tabs and groups
3. Chooses one next action in JSON
4. Executes the tool through Playwright
5. Records the observation in the trace

This makes the browser feel like an operator cockpit rather than just a static dashboard.

## Verification completed

The rebuilt repository was verified with:

```bash
npm run build
npm run lint
```

And runtime-smoke-tested by:

- starting the production server
- hitting `GET /api/health`
- hitting `GET /api/browser/state`
- confirming static frontend serving from `/`
