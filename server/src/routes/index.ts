// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import { Router, type NextFunction, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import { loadSessionMiddleware } from "../lib/auth";
import { authRouter } from "./auth";
import { coreRouter } from "./core";
import { logger } from "../lib/logger";

export const apiV1Router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === "GET" && req.path === "/me",
  message: { error: { code: "RATE_LIMITED", message: "Too many requests. Please wait a moment." } },
});

const syncLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
});

// Load adult session cookie on every API call
apiV1Router.use(loadSessionMiddleware);

// Mount routers
apiV1Router.use("/auth", authLimiter, authRouter);
apiV1Router.use("/sync", syncLimiter);
apiV1Router.use("/", coreRouter);

// Uniform JSON error handler
apiV1Router.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const message = err instanceof Error ? err.message : "Unexpected server error";
  logger.error({ err: message }, "API v1 error");
  if (!res.headersSent) {
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong. Please try again.",
      },
    });
  }
});
