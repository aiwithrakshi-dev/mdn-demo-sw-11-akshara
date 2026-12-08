// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { and, eq, gt } from "drizzle-orm";
import { getDb, schema } from "../../db";
import type { MemberRole, PlatformRole } from "../../../shared/learning/constants";

export const SESSION_COOKIE_NAME = "ak_session";
export const SESSION_TTL_DAYS = 30;

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  platformRole: PlatformRole;
  locale: "en" | "kn" | "hi";
  theme: "light" | "dark";
  orgId: string | null;
  orgName: string | null;
  orgKind: "family" | "school" | null;
  memberRole: MemberRole | null;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
      sessionId?: string;
    }
  }
}

export function sha256(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function isHttpsRequest(req: Request): boolean {
  const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0]?.trim();
  if (proto === "https") return true;
  if (req.secure) return true;
  const origin = String(req.headers.origin || "");
  if (origin.startsWith("https://")) return true;
  const host = String(req.headers.host || "");
  if (host.includes(".manus") || host.includes(".computer")) return true;
  return false;
}

export function setSessionCookie(req: Request, res: Response, rawToken: string) {
  const https = isHttpsRequest(req);
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: https,
    sameSite: https ? "none" : "lax",
    path: "/",
    maxAge: SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(req: Request, res: Response) {
  const https = isHttpsRequest(req);
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: https,
    sameSite: https ? "none" : "lax",
    path: "/",
  });
}

export async function createSession(req: Request, res: Response, userId: string): Promise<string> {
  const db = await getDb();
  const rawToken = randomToken(32);
  const tokenHash = sha256(rawToken);
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  const ip = String(req.headers["x-forwarded-for"] || req.ip || "").slice(0, 60);

  await db.insert(schema.sessions).values({
    id,
    userId,
    tokenHash,
    expiresAt,
    ip,
  });

  setSessionCookie(req, res, rawToken);
  return rawToken;
}

export async function loadSessionMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
    if (!rawToken || typeof rawToken !== "string") {
      return next();
    }

    const db = await getDb();
    const tokenHash = sha256(rawToken);
    const now = new Date();
    const sessRows = await db
      .select()
      .from(schema.sessions)
      .where(and(eq(schema.sessions.tokenHash, tokenHash), gt(schema.sessions.expiresAt, now)))
      .limit(1);

    const sess = sessRows[0];
    if (!sess) return next();

    const userRows = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, sess.userId))
      .limit(1);
    const user = userRows[0];
    if (!user) return next();

    // Sliding renewal if more than 1 day elapsed
    const halfLife = new Date(Date.now() + (SESSION_TTL_DAYS - 1) * 24 * 60 * 60 * 1000);
    if (sess.expiresAt < halfLife) {
      const nextExpiry = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
      await db
        .update(schema.sessions)
        .set({ expiresAt: nextExpiry })
        .where(eq(schema.sessions.id, sess.id));
    }

    const memRows = await db
      .select({
        orgId: schema.memberships.orgId,
        role: schema.memberships.role,
        orgName: schema.organizations.name,
        orgKind: schema.organizations.kind,
      })
      .from(schema.memberships)
      .innerJoin(schema.organizations, eq(schema.memberships.orgId, schema.organizations.id))
      .where(and(eq(schema.memberships.userId, user.id), eq(schema.memberships.status, "active")))
      .limit(1);

    const mem = memRows[0];
    req.sessionId = sess.id;
    req.authUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      platformRole: user.platformRole,
      locale: user.locale,
      theme: user.theme,
      orgId: mem?.orgId ?? null,
      orgName: mem?.orgName ?? null,
      orgKind: mem?.orgKind ?? null,
      memberRole: mem?.role ?? null,
    };
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.authUser) {
    return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } });
  }
  next();
}

export function requireOrg(req: Request, res: Response, next: NextFunction) {
  if (!req.authUser) {
    return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } });
  }
  if (!req.authUser.orgId) {
    return res.status(403).json({
      error: { code: "NO_ORG", message: "This action requires a family or school workspace." },
    });
  }
  next();
}

export function requireRole(allowed: Array<MemberRole | PlatformRole>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const u = req.authUser;
    if (!u) {
      return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } });
    }
    const ok =
      (u.memberRole && allowed.includes(u.memberRole)) ||
      (u.platformRole !== "none" && allowed.includes(u.platformRole));
    if (!ok) {
      return res.status(403).json({
        error: { code: "FORBIDDEN", message: "Your role does not permit this action." },
      });
    }
    next();
  };
}

export async function logAudit(input: {
  orgId?: string | null;
  actorUserId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  meta?: Record<string, unknown>;
}) {
  try {
    const db = await getDb();
    await db.insert(schema.auditLog).values({
      id: crypto.randomUUID(),
      orgId: input.orgId ?? null,
      actorUserId: input.actorUserId ?? null,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      meta: input.meta ?? null,
    });
  } catch {
    // Non-fatal
  }
}
