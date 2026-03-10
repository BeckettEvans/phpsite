import { createServer } from "node:http";
import { BrowseUseEngine } from "./browse/browseUseEngine.js";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { BrowserSessionManager } from "./services/browserSessionManager.js";

const browserSessionManager = new BrowserSessionManager();
const browseUseEngine = new BrowseUseEngine(browserSessionManager);
const app = createApp(browserSessionManager, browseUseEngine);
const server = createServer(app);

server.listen(env.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Agentic browser server listening on http://localhost:${env.PORT}`);
});

async function shutdown() {
  await browserSessionManager.shutdown();
  server.close(() => process.exit(0));
}

process.on("SIGINT", () => {
  void shutdown();
});
process.on("SIGTERM", () => {
  void shutdown();
});
