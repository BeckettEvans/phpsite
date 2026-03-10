import cors from "cors";
import express from "express";
import { ZodError } from "zod";
import { BrowseUseEngine } from "./browse/browseUseEngine.js";
import { env } from "./config/env.js";
import { createApiRouter } from "./routes/api.js";
import { BrowserSessionManager } from "./services/browserSessionManager.js";

export function createApp(
  browserSessionManager: BrowserSessionManager,
  browseUseEngine: BrowseUseEngine
) {
  const app = express();

  app.use(
    cors({
      origin: env.CORS_ORIGIN
    })
  );
  app.use(express.json({ limit: "2mb" }));
  app.use("/api", createApiRouter(browserSessionManager, browseUseEngine));

  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (error instanceof ZodError) {
      res.status(400).json({
        ok: false,
        error: "Validation error",
        details: error.issues
      });
      return;
    }

    const message = error instanceof Error ? error.message : "Unexpected server error";
    res.status(500).json({
      ok: false,
      error: message
    });
  });

  return app;
}
