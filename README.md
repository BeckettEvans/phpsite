# LM Studio Agentic Browser

Production-oriented full-stack agentic browser platform built in this repository from scratch.

It combines:

- **Playwright browser control** (navigate, click, type, extract, screenshot)
- **LM Studio local model orchestration** (OpenAI-compatible `/v1/chat/completions`)
- **Browse Use-style autonomous loop** (observe -> decide -> act)
- **Cinematic frontend** with modern glass UI, 3D background, and animated interactions

## Architecture

```text
apps/
  server/    Express + TypeScript + Playwright + LM Studio action policy
  web/       React + Vite + Framer Motion + React Three Fiber UI
```

### Server highlights

- Session lifecycle management with isolated Playwright contexts
- Snapshot API returns URL/title/screenshot for live UI rendering
- Autonomous goal execution via `BrowseUseEngine`:
  - Reads current browser state
  - Queries LM Studio for the next action JSON
  - Executes action and records step logs
  - Stops on `done` or max step count

### Web highlights

- Full control panel for manual and autonomous browsing
- Live screenshot viewport from server snapshots
- Action timeline and extracted/final answer pane
- 3D animated visual layer and polished motion transitions

## Quick Start

1. Install dependencies

```bash
npm install
```

2. Install Playwright Chromium runtime

```bash
npx playwright install chromium
```

3. Configure environment

```bash
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env
```

Edit `apps/server/.env`:

- `LM_STUDIO_BASE_URL` (default: `http://127.0.0.1:1234/v1`)
- `LM_STUDIO_MODEL` (your loaded local model id)

4. Start the stack

```bash
npm run dev
```

Services:

- Server: `http://localhost:8787`
- Web app: `http://localhost:5173`

## Build for Production

```bash
npm run build
npm run start
```

## API Surface

Base URL: `/api`

- `GET /health`
- `GET /sessions`
- `POST /sessions/start`
- `DELETE /sessions/:sessionId`
- `POST /sessions/:sessionId/navigate`
- `POST /sessions/:sessionId/click`
- `POST /sessions/:sessionId/type`
- `POST /sessions/:sessionId/extract`
- `GET /sessions/:sessionId/snapshot`
- `POST /sessions/:sessionId/agent/run`

## Notes

- LM Studio must be running with an OpenAI-compatible server enabled.
- Browser automation behavior depends on local model quality and instruction-following.
- For hardened production deployment, add auth, tenant isolation, and persistent job/telemetry storage.
