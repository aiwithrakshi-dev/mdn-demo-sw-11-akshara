// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { Router } from "express";
import { and, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "../../db";
import {
  clearSessionCookie,
  createSession,
  logAudit,
  randomToken,
  requireAuth,
  sha256,
} from "../lib/auth";

const COMMON_PASSWORDS = new Set([
  "password123",
  "1234567890",
  "qwerty1234",
  "welcome123",
  "admin12345",
]);

const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), "Include at least one letter and one number")
  .refine((v) => !COMMON_PASSWORDS.has(v.toLowerCase()), "Choose a less common password");

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const signupSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: passwordSchema,
  orgKind: z.enum(["family", "school"]).default("family"),
  orgName: z.string().min(2).max(140),
  district: z.string().min(2).max(100).default("Hassan"),
  locale: z.enum(["en", "kn", "hi"]).default("en"),
});

export const authRouter = Router();

authRouter.get("/me", async (req, res) => {
  if (!req.authUser) {
    return res.json({ user: null, demoMode: process.env.DEMO_MODE !== "false" });
  }
  const db = await getDb();
  let guardianVerified = false;
  if (req.authUser.orgId) {
    const gv = await db
      .select()
      .from(schema.guardianVerifications)
      .where(eq(schema.guardianVerifications.userId, req.authUser.id))
      .limit(1);
    guardianVerified = gv.length > 0;
  }
  return res.json({
    user: { ...req.authUser, guardianVerified },
    demoMode: process.env.DEMO_MODE !== "false",
  });
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: "VALIDATION_ERROR", message: "Enter a valid email and password.", fields: parsed.error.flatten().fieldErrors },
      });
    }

    const db = await getDb();
    const email = parsed.data.email.trim().toLowerCase();
    const rows = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
    const user = rows[0];

    if (!user) {
      await logAudit({ action: "auth.login_failed", targetType: "user", meta: { reason: "unknown_email" } });
      return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." } });
    }

    const now = new Date();
    if (user.lockedUntil && user.lockedUntil > now) {
      const minsLeft = Math.max(1, Math.ceil((user.lockedUntil.getTime() - now.getTime()) / 60000));
      return res.status(423).json({
        error: {
          code: "ACCOUNT_LOCKED",
          message: `Account locked after 5 failed sign-in attempts. Try again in ${minsLeft} minute(s).`,
        },
      });
    }

    const match = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!match) {
      const nextFails = user.failedLogins + 1;
      const shouldLock = nextFails >= 5;
      const lockedUntil = shouldLock ? new Date(Date.now() + 15 * 60 * 1000) : null;
      await db
        .update(schema.users)
        .set({ failedLogins: nextFails, lockedUntil })
        .where(eq(schema.users.id, user.id));
      await logAudit({
        actorUserId: user.id,
        action: shouldLock ? "auth.account_locked" : "auth.login_failed",
        targetType: "user",
        targetId: user.id,
      });
      return res.status(shouldLock ? 423 : 401).json({
        error: {
          code: shouldLock ? "ACCOUNT_LOCKED" : "INVALID_CREDENTIALS",
          message: shouldLock
            ? "Too many wrong passwords. Account locked for 15 minutes."
            : `Email or password is incorrect. (${5 - nextFails} attempts remaining)`,
        },
      });
    }

    // Success: reset failed attempts & create session
    await db
      .update(schema.users)
      .set({ failedLogins: 0, lockedUntil: null })
      .where(eq(schema.users.id, user.id));

    await createSession(req, res, user.id);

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
    await logAudit({
      orgId: mem?.orgId ?? null,
      actorUserId: user.id,
      action: "auth.login_succeeded",
      targetType: "user",
      targetId: user.id,
    });

    const gv = await db
      .select()
      .from(schema.guardianVerifications)
      .where(eq(schema.guardianVerifications.userId, user.id))
      .limit(1);

    return res.json({
      user: {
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
        guardianVerified: gv.length > 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/signup", async (req, res, next) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Please check the form fields.",
          fields: parsed.error.flatten().fieldErrors,
        },
      });
    }

    const db = await getDb();
    const email = parsed.data.email.trim().toLowerCase();
    const existing = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
    if (existing.length > 0) {
      return res.status(409).json({
        error: { code: "EMAIL_EXISTS", message: "An adult account with this email already exists." },
      });
    }

    const userId = crypto.randomUUID();
    const orgId = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    await db.insert(schema.users).values({
      id: userId,
      email,
      name: parsed.data.name.trim(),
      passwordHash,
      platformRole: "none",
      locale: parsed.data.locale,
      theme: "light",
    });

    await db.insert(schema.organizations).values({
      id: orgId,
      kind: parsed.data.orgKind,
      name: parsed.data.orgName.trim(),
      district: parsed.data.district.trim(),
      languages: [parsed.data.locale, "en"],
      settings: {
        sessionMinutes: 15,
        dailyLimitMinutes: 30,
        quietHoursStart: "21:00",
        quietHoursEnd: "07:00",
        listeningMode: "buddy",
        recordingOptIn: false,
        recordingRetentionDays: 30,
        classAutoListeningEnabled: false,
      },
      isDemo: false,
    });

    const role = parsed.data.orgKind === "school" ? "school_admin" : "parent";
    await db.insert(schema.memberships).values({
      id: crypto.randomUUID(),
      orgId,
      userId,
      role,
      status: "active",
    });

    for (const kind of ["whatsapp", "sms", "email", "digilocker"] as const) {
      await db.insert(schema.integrations).values({
        id: crypto.randomUUID(),
        orgId,
        kind,
        status: "active",
        simulated: true,
      });
    }

    await createSession(req, res, userId);
    await logAudit({ orgId, actorUserId: userId, action: "auth.signup", targetType: "user", targetId: userId });

    return res.status(201).json({
      user: {
        id: userId,
        email,
        name: parsed.data.name.trim(),
        platformRole: "none",
        locale: parsed.data.locale,
        theme: "light",
        orgId,
        orgName: parsed.data.orgName.trim(),
        orgKind: parsed.data.orgKind,
        memberRole: role,
        guardianVerified: false,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/logout", async (req, res, next) => {
  try {
    if (req.sessionId) {
      const db = await getDb();
      await db.delete(schema.sessions).where(eq(schema.sessions.id, req.sessionId));
    }
    clearSessionCookie(req, res);
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.patch("/preferences", requireAuth, async (req, res, next) => {
  try {
    const body = z
      .object({
        theme: z.enum(["light", "dark"]).optional(),
        locale: z.enum(["en", "kn", "hi"]).optional(),
        name: z.string().min(2).max(120).optional(),
      })
      .safeParse(req.body);
    if (!body.success) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid preferences" } });
    }
    const db = await getDb();
    await db.update(schema.users).set(body.data).where(eq(schema.users.id, req.authUser!.id));
    return res.json({ ok: true, ...body.data });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/forgot-password", async (req, res, next) => {
  try {
    const parsed = z.object({ email: z.string().email() }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Enter a valid email" } });
    }
    const db = await getDb();
    const email = parsed.data.email.trim().toLowerCase();
    const rows = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
    const demoMode = process.env.DEMO_MODE !== "false";

    if (!rows[0]) {
      return res.json({ ok: true, message: "If that adult account exists, a reset link was queued." });
    }

    const rawToken = randomToken(24);
    await db.insert(schema.passwordResets).values({
      id: crypto.randomUUID(),
      userId: rows[0].id,
      tokenHash: sha256(rawToken),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });

    await db.insert(schema.outbox).values({
      id: crypto.randomUUID(),
      channel: "email",
      recipientMasked: email,
      subject: "Reset your Akshara adult password",
      body: `Reset link: /reset-password/${rawToken} (valid for 30 minutes).`,
      simulated: true,
    });

    return res.json({
      ok: true,
      message: "Password reset link queued in the simulated outbox.",
      ...(demoMode ? { demoResetLink: `/reset-password/${rawToken}`, demoNote: "Demo mode: this link would be emailed." } : {}),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/reset-password", async (req, res, next) => {
  try {
    const parsed = z.object({ token: z.string().min(8), password: passwordSchema }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: "VALIDATION_ERROR", message: "Check password requirements.", fields: parsed.error.flatten().fieldErrors },
      });
    }
    const db = await getDb();
    const tokenHash = sha256(parsed.data.token);
    const now = new Date();
    const rows = await db
      .select()
      .from(schema.passwordResets)
      .where(and(eq(schema.passwordResets.tokenHash, tokenHash), isNull(schema.passwordResets.usedAt), gt(schema.passwordResets.expiresAt, now)))
      .limit(1);

    if (!rows[0]) {
      return res.status(400).json({ error: { code: "INVALID_TOKEN", message: "This reset link has expired or was already used." } });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    await db
      .update(schema.users)
      .set({ passwordHash, failedLogins: 0, lockedUntil: null })
      .where(eq(schema.users.id, rows[0].userId));
    await db
      .update(schema.passwordResets)
      .set({ usedAt: now })
      .where(eq(schema.passwordResets.id, rows[0].id));

    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.get("/invite/:token", async (req, res, next) => {
  try {
    const db = await getDb();
    const tokenHash = sha256(req.params.token);
    const now = new Date();
    const rows = await db
      .select({
        id: schema.invites.id,
        email: schema.invites.email,
        role: schema.invites.role,
        orgName: schema.organizations.name,
      })
      .from(schema.invites)
      .innerJoin(schema.organizations, eq(schema.invites.orgId, schema.organizations.id))
      .where(and(eq(schema.invites.tokenHash, tokenHash), isNull(schema.invites.usedAt), gt(schema.invites.expiresAt, now)))
      .limit(1);

    if (!rows[0]) {
      return res.status(404).json({ error: { code: "INVITE_INVALID", message: "Invite link is invalid or expired." } });
    }
    return res.json({ invite: rows[0] });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/invite/:token/accept", async (req, res, next) => {
  try {
    const parsed = z.object({ name: z.string().min(2).max(120), password: passwordSchema }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Enter your name and a strong password." } });
    }
    const db = await getDb();
    const tokenHash = sha256(req.params.token);
    const now = new Date();
    const rows = await db
      .select()
      .from(schema.invites)
      .where(and(eq(schema.invites.tokenHash, tokenHash), isNull(schema.invites.usedAt), gt(schema.invites.expiresAt, now)))
      .limit(1);
    const inv = rows[0];
    if (!inv) {
      return res.status(404).json({ error: { code: "INVITE_INVALID", message: "Invite link is invalid or expired." } });
    }

    const existing = await db.select().from(schema.users).where(eq(schema.users.email, inv.email)).limit(1);
    let userId = existing[0]?.id;
    if (!userId) {
      userId = crypto.randomUUID();
      const passwordHash = await bcrypt.hash(parsed.data.password, 12);
      await db.insert(schema.users).values({
        id: userId,
        email: inv.email,
        name: parsed.data.name.trim(),
        passwordHash,
        platformRole: "none",
        locale: "en",
        theme: "light",
      });
    }

    await db
      .insert(schema.memberships)
      .values({
        id: crypto.randomUUID(),
        orgId: inv.orgId,
        userId,
        role: inv.role,
        status: "active",
      })
      .onDuplicateKeyUpdate({ set: { role: inv.role, status: "active" } });

    await db.update(schema.invites).set({ usedAt: now }).where(eq(schema.invites.id, inv.id));
    await createSession(req, res, userId);

    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
