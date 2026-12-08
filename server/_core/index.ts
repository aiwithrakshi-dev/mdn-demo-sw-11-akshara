import "dotenv/config";
import cookieParser from "cookie-parser";
import express from "express";
import { createServer } from "http";
import { publicPlatformScript } from "./publicConfig";
import { serveStatic, setupVite } from "./vite";
import { apiV1Router } from "../src/routes";
import { startScheduledJobs } from "../src/jobs";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  // Security headers (never send X-Frame-Options DENY/SAMEORIGIN so Preview iframe works)
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), geolocation=(), microphone=(self)");
    next();
  });

  app.use(cookieParser());
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ limit: "10mb", extended: true }));

  app.get("/api/health", (_req, res) =>
    res.json({ status: "ok", app: "Akshara", timestamp: new Date().toISOString() })
  );

  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });

  // REST JSON API v1
  app.use("/api/v1", apiV1Router);

  return app;
}

async function startServer() {
  const app = createApp();
  const server = createServer(app);

  startScheduledJobs();

  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", (error) => {
    console.error("Server failed:", error.message);
    process.exit(1);
  });
  server.listen(port, "0.0.0.0", () => console.log(`Akshara server listening on port ${port}`));
}

if (process.env.NODE_ENV !== "test") {
  startServer().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
