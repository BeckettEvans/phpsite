import { Router } from "express";
import { ZodType } from "zod";
import { BrowseUseEngine } from "../browse/browseUseEngine.js";
import { BrowserSessionManager } from "../services/browserSessionManager.js";
import {
  clickSchema,
  extractSchema,
  navigateSchema,
  runAgentSchema,
  startSessionSchema,
  typeSchema
} from "../types/contracts.js";

function parseBody<T>(schema: ZodType<T>, data: unknown): T {
  return schema.parse(data);
}

export function createApiRouter(
  browserSessionManager: BrowserSessionManager,
  browseUseEngine: BrowseUseEngine
): Router {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.json({
      ok: true,
      timestamp: new Date().toISOString()
    });
  });

  router.get("/sessions", (_req, res) => {
    res.json({
      sessions: browserSessionManager.listSessions()
    });
  });

  router.post("/sessions/start", async (req, res, next) => {
    try {
      const input = parseBody(startSessionSchema, req.body);
      const session = await browserSessionManager.createSession(input.headless);
      const snapshot = await browserSessionManager.snapshot(session.id);
      res.status(201).json({
        sessionId: session.id,
        createdAt: session.createdAt,
        snapshot
      });
    } catch (error) {
      next(error);
    }
  });

  router.delete("/sessions/:sessionId", async (req, res, next) => {
    try {
      await browserSessionManager.closeSession(req.params.sessionId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  router.post("/sessions/:sessionId/navigate", async (req, res, next) => {
    try {
      const input = parseBody(navigateSchema, req.body);
      await browserSessionManager.navigate(req.params.sessionId, input.url);
      const snapshot = await browserSessionManager.snapshot(req.params.sessionId);
      res.json({
        ok: true,
        snapshot
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/sessions/:sessionId/click", async (req, res, next) => {
    try {
      const input = parseBody(clickSchema, req.body);
      await browserSessionManager.click(req.params.sessionId, input.selector);
      const snapshot = await browserSessionManager.snapshot(req.params.sessionId);
      res.json({
        ok: true,
        snapshot
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/sessions/:sessionId/type", async (req, res, next) => {
    try {
      const input = parseBody(typeSchema, req.body);
      await browserSessionManager.type(
        req.params.sessionId,
        input.selector,
        input.text,
        input.pressEnter
      );
      const snapshot = await browserSessionManager.snapshot(req.params.sessionId);
      res.json({
        ok: true,
        snapshot
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/sessions/:sessionId/extract", async (req, res, next) => {
    try {
      const input = parseBody(extractSchema, req.body);
      const text = await browserSessionManager.extract(req.params.sessionId, input.selector);
      res.json({
        ok: true,
        text
      });
    } catch (error) {
      next(error);
    }
  });

  router.get("/sessions/:sessionId/snapshot", async (req, res, next) => {
    try {
      const snapshot = await browserSessionManager.snapshot(req.params.sessionId);
      res.json({
        ok: true,
        snapshot
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/sessions/:sessionId/agent/run", async (req, res, next) => {
    try {
      const input = parseBody(runAgentSchema, req.body);
      const result = await browseUseEngine.runAgent(
        req.params.sessionId,
        input.goal,
        input.maxSteps
      );
      const snapshot = await browserSessionManager.snapshot(req.params.sessionId);
      res.json({
        ok: true,
        result,
        snapshot
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
