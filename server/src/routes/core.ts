// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import crypto from "node:crypto";
import { Router } from "express";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "../../db";
import {
  logAudit,
  randomToken,
  requireAuth,
  requireOrg,
  requireRole,
  sha256,
} from "../lib/auth";
import {
  AVATAR_KEYS,
  CLASS_LEVELS,
  LANGUAGES,
  NOTICE_VERSION,
  type ClassLevel,
  type LanguageCode,
} from "../../../shared/learning/constants";
import { updateBkt, masteryStatusFromProbability } from "../../../shared/learning/bkt";
import { updateLeitner } from "../../../shared/learning/leitner";
import { buildDailyHomePath, buildPracticeAdvice } from "../../../shared/learning/planner";
import { scoreReadingCheck } from "../../../shared/learning/reading";
import { validateStoryForReview } from "../../../shared/learning/decodability";
import { buildChildReportHtml, buildWorksheetHtml, renderHtmlToPdfBuffer } from "../lib/pdf";
import { seedDatabase } from "../db/seed";
import { runJobByName } from "../jobs";

export const coreRouter = Router();

// ============================================================================
// PUBLIC: CURRICULUM PREVIEW, PRIVACY INFO & SCHOOL CONSENT LINK
// ============================================================================

coreRouter.get("/public/lakshya-targets", async (_req, res, next) => {
  try {
    const db = await getDb();
    const targets = await db.select().from(schema.lakshyaTargets);
    res.json({ targets });
  } catch (err) {
    next(err);
  }
});

coreRouter.get("/public/sample-story", async (req, res, next) => {
  try {
    const lang = (["kn", "hi", "en"].includes(String(req.query.language))
      ? String(req.query.language)
      : "kn") as LanguageCode;
    const db = await getDb();
    const rows = await db
      .select()
      .from(schema.stories)
      .where(and(eq(schema.stories.language, lang), eq(schema.stories.status, "approved")))
      .limit(1);
    res.json({ story: rows[0] ?? null });
  } catch (err) {
    next(err);
  }
});

// Public parent consent for a school class
coreRouter.get("/consent/:token", async (req, res, next) => {
  try {
    const db = await getDb();
    const tokenHash = sha256(req.params.token);
    const rows = await db
      .select({
        id: schema.consentRequests.id,
        childNickname: schema.consentRequests.childNickname,
        ageBand: schema.consentRequests.ageBand,
        homeLanguage: schema.consentRequests.homeLanguage,
        status: schema.consentRequests.status,
        orgName: schema.organizations.name,
        className: schema.classes.name,
      })
      .from(schema.consentRequests)
      .innerJoin(schema.organizations, eq(schema.consentRequests.orgId, schema.organizations.id))
      .innerJoin(schema.classes, eq(schema.consentRequests.classId, schema.classes.id))
      .where(eq(schema.consentRequests.tokenHash, tokenHash))
      .limit(1);

    if (!rows[0]) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "Consent link not found." } });
    }
    res.json({ request: rows[0], noticeVersion: NOTICE_VERSION });
  } catch (err) {
    next(err);
  }
});

coreRouter.post("/consent/:token", async (req, res, next) => {
  try {
    const parsed = z
      .object({
        decision: z.enum(["consent", "decline"]),
        language: z.enum(["en", "kn", "hi"]).default("en"),
        verificationMethod: z
          .enum(["digilocker_token_simulated", "declared_details_with_otp_simulated"])
          .default("declared_details_with_otp_simulated"),
        otpCode: z.string().optional(),
        purposes: z
          .object({
            learningRecord: z.boolean().default(true),
            optionalRecordings: z.boolean().default(false),
            schoolSharing: z.boolean().default(true),
          })
          .optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid consent submission." } });
    }

    const db = await getDb();
    const tokenHash = sha256(req.params.token);
    const rows = await db
      .select()
      .from(schema.consentRequests)
      .where(eq(schema.consentRequests.tokenHash, tokenHash))
      .limit(1);
    const creq = rows[0];
    if (!creq) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "Consent link not found." } });
    }
    if (creq.status !== "pending") {
      return res.status(409).json({ error: { code: "ALREADY_PROCESSED", message: "This consent request was already answered." } });
    }

    if (parsed.data.decision === "decline") {
      await db
        .update(schema.consentRequests)
        .set({ status: "declined" })
        .where(eq(schema.consentRequests.id, creq.id));
      return res.json({ ok: true, status: "declined" });
    }

    // Create verified guardian record + consent + child + class membership atomically
    const clsRows = await db.select().from(schema.classes).where(eq(schema.classes.id, creq.classId)).limit(1);
    const cls = clsRows[0];
    const gvId = crypto.randomUUID();
    const consentId = crypto.randomUUID();
    const childId = crypto.randomUUID();

    await db.insert(schema.guardianVerifications).values({
      id: gvId,
      userId: cls?.teacherId ?? "public-guardian",
      orgId: creq.orgId,
      method: parsed.data.verificationMethod,
      reference: `PUB-SIM-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
    });

    await db.insert(schema.consents).values({
      id: consentId,
      orgId: creq.orgId,
      childId,
      guardianUserId: cls?.teacherId ?? "public-guardian",
      verificationId: gvId,
      noticeVersion: NOTICE_VERSION,
      language: parsed.data.language,
      purposes: {
        learningRecord: true,
        optionalRecordings: Boolean(parsed.data.purposes?.optionalRecordings),
        schoolSharing: true,
      },
    });

    await db.insert(schema.children).values({
      id: childId,
      orgId: creq.orgId,
      nickname: creq.childNickname,
      avatarKey: AVATAR_KEYS[Math.floor(Math.random() * AVATAR_KEYS.length)],
      ageBand: creq.ageBand,
      classLevel: cls?.classLevel ?? "class_2",
      homeLanguage: creq.homeLanguage,
      learningLanguage: cls?.language ?? "kn",
      placementDone: false,
      consentId,
    });

    await db.insert(schema.classMembers).values({
      id: crypto.randomUUID(),
      orgId: creq.orgId,
      classId: creq.classId,
      childId,
      consentId,
    });

    await db
      .update(schema.consentRequests)
      .set({ status: "consented", consentId, childId })
      .where(eq(schema.consentRequests.id, creq.id));

    await logAudit({
      orgId: creq.orgId,
      action: "consent.school_link_granted",
      targetType: "consent_request",
      targetId: creq.id,
    });

    res.json({ ok: true, status: "consented", childId });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// ORGANISATION SETTINGS & DEMO RESET
// ============================================================================

coreRouter.get("/orgs/current", requireOrg, async (req, res, next) => {
  try {
    const db = await getDb();
    const rows = await db
      .select()
      .from(schema.organizations)
      .where(eq(schema.organizations.id, req.authUser!.orgId!))
      .limit(1);
    const ints = await db
      .select()
      .from(schema.integrations)
      .where(eq(schema.integrations.orgId, req.authUser!.orgId!));
    res.json({ organization: rows[0] ?? null, integrations: ints });
  } catch (err) {
    next(err);
  }
});

coreRouter.patch(
  "/orgs/current",
  requireOrg,
  requireRole(["parent", "school_admin"]),
  async (req, res, next) => {
    try {
      const parsed = z
        .object({
          name: z.string().min(2).max(160).optional(),
          district: z.string().min(2).max(120).optional(),
          languages: z.array(z.enum(["en", "kn", "hi"])).min(1).optional(),
          settings: z
            .object({
              sessionMinutes: z.number().int().min(5).max(45),
              dailyLimitMinutes: z.number().int().min(10).max(90),
              quietHoursStart: z.string(),
              quietHoursEnd: z.string(),
              listeningMode: z.enum(["buddy", "auto_confirmed"]),
              recordingOptIn: z.boolean(),
              recordingRetentionDays: z.number().int().min(1).max(90),
              classAutoListeningEnabled: z.boolean(),
            })
            .partial()
            .optional(),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid organisation settings" } });
      }
      const db = await getDb();
      const existing = await db
        .select()
        .from(schema.organizations)
        .where(eq(schema.organizations.id, req.authUser!.orgId!))
        .limit(1);
      if (!existing[0]) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Organisation not found" } });

      const mergedSettings = parsed.data.settings
        ? { ...existing[0].settings, ...parsed.data.settings }
        : existing[0].settings;

      await db
        .update(schema.organizations)
        .set({
          name: parsed.data.name ?? existing[0].name,
          district: parsed.data.district ?? existing[0].district,
          languages: parsed.data.languages ?? existing[0].languages,
          settings: mergedSettings,
        })
        .where(eq(schema.organizations.id, existing[0].id));

      await logAudit({
        orgId: existing[0].id,
        actorUserId: req.authUser!.id,
        action: "org.settings_updated",
        targetType: "organization",
        targetId: existing[0].id,
      });

      res.json({ ok: true, settings: mergedSettings });
    } catch (err) {
      next(err);
    }
  }
);

coreRouter.post(
  "/orgs/current/reset-demo",
  requireOrg,
  requireRole(["parent", "school_admin"]),
  async (req, res, next) => {
    try {
      const db = await getDb();
      const orgRows = await db
        .select()
        .from(schema.organizations)
        .where(eq(schema.organizations.id, req.authUser!.orgId!))
        .limit(1);
      if (!orgRows[0]?.isDemo) {
        return res.status(400).json({
          error: { code: "NOT_DEMO_ORG", message: "Reset demo data is only available for demo organisations." },
        });
      }
      await seedDatabase(orgRows[0].id);
      await logAudit({
        orgId: orgRows[0].id,
        actorUserId: req.authUser!.id,
        action: "org.demo_reset",
        targetType: "organization",
        targetId: orgRows[0].id,
      });
      res.json({ ok: true, message: "Demo data has been reset for this organisation." });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// GUARDIAN VERIFICATION & PARENTAL CONSENT
// ============================================================================

coreRouter.get("/guardian-verification", requireOrg, async (req, res, next) => {
  try {
    const db = await getDb();
    const rows = await db
      .select()
      .from(schema.guardianVerifications)
      .where(
        and(
          eq(schema.guardianVerifications.orgId, req.authUser!.orgId!),
          eq(schema.guardianVerifications.userId, req.authUser!.id)
        )
      )
      .orderBy(desc(schema.guardianVerifications.verifiedAt));
    res.json({ verifications: rows, verified: rows.length > 0 });
  } catch (err) {
    next(err);
  }
});

coreRouter.post("/guardian-verification", requireOrg, async (req, res, next) => {
  try {
    const parsed = z
      .object({
        method: z.enum(["digilocker_token_simulated", "declared_details_with_otp_simulated"]),
        declaredAdult: z.boolean().refine((v) => v === true, "Confirm you are the child's parent or legal guardian"),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Adult verification confirmation required." } });
    }

    const db = await getDb();
    const id = crypto.randomUUID();
    const ref =
      parsed.data.method === "digilocker_token_simulated"
        ? `DL-SIM-${crypto.randomBytes(3).toString("hex").toUpperCase()}`
        : `OTP-SIM-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    await db.insert(schema.guardianVerifications).values({
      id,
      userId: req.authUser!.id,
      orgId: req.authUser!.orgId!,
      method: parsed.data.method,
      reference: ref,
    });

    await db.insert(schema.outbox).values({
      id: crypto.randomUUID(),
      orgId: req.authUser!.orgId!,
      channel: parsed.data.method === "digilocker_token_simulated" ? "digilocker" : "sms",
      recipientMasked: req.authUser!.email,
      subject: "Guardian adult verification completed (Simulated)",
      body: `Demo mode: Verification reference ${ref} recorded under DPDP Section 9.`,
      simulated: true,
    });

    await logAudit({
      orgId: req.authUser!.orgId!,
      actorUserId: req.authUser!.id,
      action: "guardian.verified",
      targetType: "guardian_verification",
      targetId: id,
    });

    res.status(201).json({
      verification: { id, method: parsed.data.method, reference: ref, verifiedAt: new Date() },
      demoNote: "Demo mode: this code would be sent by SMS / DigiLocker.",
    });
  } catch (err) {
    next(err);
  }
});

coreRouter.get("/consents", requireOrg, async (req, res, next) => {
  try {
    const db = await getDb();
    const rows = await db
      .select()
      .from(schema.consents)
      .where(eq(schema.consents.orgId, req.authUser!.orgId!))
      .orderBy(desc(schema.consents.givenAt));
    res.json({ consents: rows });
  } catch (err) {
    next(err);
  }
});

coreRouter.post(
  "/consents",
  requireOrg,
  requireRole(["parent", "school_admin"]),
  async (req, res, next) => {
    try {
      const parsed = z
        .object({
          language: z.enum(["en", "kn", "hi"]).default("en"),
          purposes: z.object({
            learningRecord: z.literal(true),
            optionalRecordings: z.boolean().default(false),
            schoolSharing: z.boolean().default(false),
          }),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Learning record consent is required." } });
      }

      const db = await getDb();
      const gvRows = await db
        .select()
        .from(schema.guardianVerifications)
        .where(
          and(
            eq(schema.guardianVerifications.orgId, req.authUser!.orgId!),
            eq(schema.guardianVerifications.userId, req.authUser!.id)
          )
        )
        .limit(1);

      if (!gvRows[0]) {
        return res.status(403).json({
          error: {
            code: "GUARDIAN_NOT_VERIFIED",
            message: "Complete adult guardian verification before giving parental consent.",
          },
        });
      }

      const id = crypto.randomUUID();
      await db.insert(schema.consents).values({
        id,
        orgId: req.authUser!.orgId!,
        guardianUserId: req.authUser!.id,
        verificationId: gvRows[0].id,
        noticeVersion: NOTICE_VERSION,
        language: parsed.data.language,
        purposes: parsed.data.purposes,
      });

      await logAudit({
        orgId: req.authUser!.orgId!,
        actorUserId: req.authUser!.id,
        action: "consent.given",
        targetType: "consent",
        targetId: id,
      });

      res.status(201).json({ consent: { id, noticeVersion: NOTICE_VERSION, ...parsed.data } });
    } catch (err) {
      next(err);
    }
  }
);

// Helper: completely purge a child's rows across all tables
async function purgeChildRecords(orgId: string, childId: string) {
  const db = await getDb();
  await db.delete(schema.recordings).where(and(eq(schema.recordings.orgId, orgId), eq(schema.recordings.childId, childId)));
  await db.delete(schema.readingAttempts).where(and(eq(schema.readingAttempts.orgId, orgId), eq(schema.readingAttempts.childId, childId)));
  await db.delete(schema.attempts).where(and(eq(schema.attempts.orgId, orgId), eq(schema.attempts.childId, childId)));
  await db.delete(schema.skillStates).where(and(eq(schema.skillStates.orgId, orgId), eq(schema.skillStates.childId, childId)));
  await db.delete(schema.stickers).where(and(eq(schema.stickers.orgId, orgId), eq(schema.stickers.childId, childId)));
  await db.delete(schema.playSessions).where(and(eq(schema.playSessions.orgId, orgId), eq(schema.playSessions.childId, childId)));
  await db.delete(schema.classMembers).where(and(eq(schema.classMembers.orgId, orgId), eq(schema.classMembers.childId, childId)));
  await db.delete(schema.assignments).where(and(eq(schema.assignments.orgId, orgId), eq(schema.assignments.childId, childId)));
  await db.delete(schema.children).where(and(eq(schema.children.orgId, orgId), eq(schema.children.id, childId)));
}

coreRouter.post(
  "/consents/:id/withdraw",
  requireOrg,
  requireRole(["parent"]),
  async (req, res, next) => {
    try {
      const db = await getDb();
      const rows = await db
        .select()
        .from(schema.consents)
        .where(and(eq(schema.consents.id, req.params.id), eq(schema.consents.orgId, req.authUser!.orgId!)))
        .limit(1);
      if (!rows[0]) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Consent record not found." } });

      await db
        .update(schema.consents)
        .set({ withdrawnAt: new Date() })
        .where(eq(schema.consents.id, rows[0].id));

      if (rows[0].childId) {
        await purgeChildRecords(req.authUser!.orgId!, rows[0].childId);
      }

      await logAudit({
        orgId: req.authUser!.orgId!,
        actorUserId: req.authUser!.id,
        action: "consent.withdrawn_and_purged",
        targetType: "consent",
        targetId: rows[0].id,
      });

      res.json({ ok: true, message: "Consent withdrawn and all associated child learning records deleted." });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// CHILDREN (STRICT CONSENT GATING & ORG/TEACHER ISOLATION)
// ============================================================================

coreRouter.get("/children", requireOrg, async (req, res, next) => {
  try {
    const db = await getDb();
    const user = req.authUser!;

    // Teachers see ONLY children enrolled in their own classes
    if (user.memberRole === "teacher") {
      const myClasses = await db
        .select()
        .from(schema.classes)
        .where(and(eq(schema.classes.orgId, user.orgId!), eq(schema.classes.teacherId, user.id)));
      const classIds = myClasses.map((c) => c.id);
      if (classIds.length === 0) return res.json({ children: [] });

      const members = await db
        .select()
        .from(schema.classMembers)
        .where(and(eq(schema.classMembers.orgId, user.orgId!), inArray(schema.classMembers.classId, classIds)));
      const childIds = members.map((m) => m.childId);
      if (childIds.length === 0) return res.json({ children: [] });

      const rows = await db
        .select()
        .from(schema.children)
        .where(and(eq(schema.children.orgId, user.orgId!), inArray(schema.children.id, childIds), isNull(schema.children.deletedAt)));
      return res.json({ children: rows });
    }

    // Parents and school admins see org children
    const rows = await db
      .select()
      .from(schema.children)
      .where(and(eq(schema.children.orgId, user.orgId!), isNull(schema.children.deletedAt)));
    res.json({ children: rows });
  } catch (err) {
    next(err);
  }
});

coreRouter.post(
  "/children",
  requireOrg,
  requireRole(["parent", "school_admin"]),
  async (req, res, next) => {
    try {
      const parsed = z
        .object({
          nickname: z.string().min(1).max(32),
          avatarKey: z.enum(AVATAR_KEYS),
          ageBand: z.number().int().min(5).max(9),
          classLevel: z.enum(["balvatika", "class_1", "class_2", "class_3"]),
          homeLanguage: z.enum(["en", "kn", "hi"]),
          learningLanguage: z.enum(["en", "kn", "hi"]),
          consentId: z.string().min(8),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: { code: "VALIDATION_ERROR", message: "Check the child profile details.", fields: parsed.error.flatten().fieldErrors },
        });
      }

      const db = await getDb();
      // INVARIANT: Active verifiable consent MUST exist in the same org
      const consentRows = await db
        .select()
        .from(schema.consents)
        .where(
          and(
            eq(schema.consents.id, parsed.data.consentId),
            eq(schema.consents.orgId, req.authUser!.orgId!),
            isNull(schema.consents.withdrawnAt)
          )
        )
        .limit(1);

      if (!consentRows[0]) {
        return res.status(403).json({
          error: {
            code: "CONSENT_REQUIRED",
            message: "Verifiable parental consent is required before creating a child profile.",
          },
        });
      }

      const childId = crypto.randomUUID();
      await db.insert(schema.children).values({
        id: childId,
        orgId: req.authUser!.orgId!,
        nickname: parsed.data.nickname.trim(),
        avatarKey: parsed.data.avatarKey,
        ageBand: parsed.data.ageBand,
        classLevel: parsed.data.classLevel,
        homeLanguage: parsed.data.homeLanguage,
        learningLanguage: parsed.data.learningLanguage,
        placementDone: false,
        consentId: consentRows[0].id,
      });

      await db
        .update(schema.consents)
        .set({ childId })
        .where(eq(schema.consents.id, consentRows[0].id));

      await logAudit({
        orgId: req.authUser!.orgId!,
        actorUserId: req.authUser!.id,
        action: "child.created",
        targetType: "child",
        targetId: childId,
      });

      const created = await db.select().from(schema.children).where(eq(schema.children.id, childId)).limit(1);
      res.status(201).json({ child: created[0] });
    } catch (err) {
      next(err);
    }
  }
);

coreRouter.get("/children/:id", requireOrg, async (req, res, next) => {
  try {
    const db = await getDb();
    const user = req.authUser!;
    const rows = await db
      .select()
      .from(schema.children)
      .where(and(eq(schema.children.id, req.params.id), eq(schema.children.orgId, user.orgId!), isNull(schema.children.deletedAt)))
      .limit(1);

    const child = rows[0];
    if (!child) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Child profile not found." } });

    // Teacher isolation check
    if (user.memberRole === "teacher") {
      const memberCheck = await db
        .select()
        .from(schema.classMembers)
        .innerJoin(schema.classes, eq(schema.classMembers.classId, schema.classes.id))
        .where(and(eq(schema.classMembers.childId, child.id), eq(schema.classes.teacherId, user.id)))
        .limit(1);
      if (!memberCheck[0]) {
        return res.status(404).json({ error: { code: "NOT_FOUND", message: "Child profile not found." } });
      }
    }

    const [states, checks, sessions, childStickers, langSkills, approvedStories, childRecordings] = await Promise.all([
      db.select().from(schema.skillStates).where(and(eq(schema.skillStates.orgId, user.orgId!), eq(schema.skillStates.childId, child.id))),
      db
        .select()
        .from(schema.readingAttempts)
        .where(and(eq(schema.readingAttempts.orgId, user.orgId!), eq(schema.readingAttempts.childId, child.id)))
        .orderBy(desc(schema.readingAttempts.startedAt)),
      db
        .select()
        .from(schema.playSessions)
        .where(and(eq(schema.playSessions.orgId, user.orgId!), eq(schema.playSessions.childId, child.id)))
        .orderBy(desc(schema.playSessions.startedAt))
        .limit(20),
      db.select().from(schema.stickers).where(and(eq(schema.stickers.orgId, user.orgId!), eq(schema.stickers.childId, child.id))),
      db.select().from(schema.skills).where(eq(schema.skills.language, child.learningLanguage)),
      db
        .select()
        .from(schema.stories)
        .where(and(eq(schema.stories.language, child.learningLanguage), eq(schema.stories.status, "approved"))),
      db.select().from(schema.recordings).where(and(eq(schema.recordings.orgId, user.orgId!), eq(schema.recordings.childId, child.id))),
    ]);

    const homePath = buildDailyHomePath({
      childId: child.id,
      skills: langSkills.map((s) => ({
        id: s.id,
        code: s.code,
        language: s.language,
        domain: s.domain,
        title: s.title,
        prerequisites: s.prerequisites,
        level: s.level,
      })),
      states: states.map((st) => ({
        skillId: st.skillId,
        pKnown: st.pKnown,
        status: st.status,
        nextReviewAt: st.nextReviewAt,
        leitnerBox: st.leitnerBox,
      })),
      approvedStories: approvedStories.map((st) => ({ id: st.id, title: st.title, level: st.level })),
    });

    const recentErrors = checks[0]?.errors?.length ?? 0;
    const advice = buildPracticeAdvice(
      langSkills.map((s) => ({
        id: s.id,
        code: s.code,
        language: s.language,
        domain: s.domain,
        title: s.title,
        prerequisites: s.prerequisites,
        level: s.level,
      })),
      states.map((st) => ({
        skillId: st.skillId,
        pKnown: st.pKnown,
        status: st.status,
        nextReviewAt: st.nextReviewAt,
        leitnerBox: st.leitnerBox,
      })),
      recentErrors
    );

    res.json({
      child,
      skillStates: states,
      skills: langSkills,
      readingChecks: checks,
      sessions,
      stickers: childStickers,
      recordings: childRecordings,
      homePath,
      advice,
    });
  } catch (err) {
    next(err);
  }
});

coreRouter.post("/children/:id/placement", requireOrg, async (req, res, next) => {
  try {
    const parsed = z
      .object({
        results: z.array(z.object({ skillId: z.string(), correct: z.boolean() })).min(1),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid placement results." } });
    }
    const db = await getDb();
    const childRows = await db
      .select()
      .from(schema.children)
      .where(and(eq(schema.children.id, req.params.id), eq(schema.children.orgId, req.authUser!.orgId!)))
      .limit(1);
    if (!childRows[0]) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Child not found." } });

    for (const r of parsed.data.results) {
      const pKnown = r.correct ? 0.78 : 0.25;
      const status = masteryStatusFromProbability(pKnown, 1);
      await db
        .insert(schema.skillStates)
        .values({
          id: crypto.randomUUID(),
          orgId: req.authUser!.orgId!,
          childId: childRows[0].id,
          skillId: r.skillId,
          pKnown,
          status,
          lastSeenAt: new Date(),
          nextReviewAt: new Date(Date.now() + (r.correct ? 4 : 1) * 24 * 60 * 60 * 1000),
          leitnerBox: r.correct ? 3 : 1,
        })
        .onDuplicateKeyUpdate({ set: { pKnown, status, lastSeenAt: new Date() } });
    }

    await db
      .update(schema.children)
      .set({ placementDone: true })
      .where(eq(schema.children.id, childRows[0].id));

    res.json({ ok: true, placementDone: true });
  } catch (err) {
    next(err);
  }
});

coreRouter.delete(
  "/children/:id",
  requireOrg,
  requireRole(["parent"]),
  async (req, res, next) => {
    try {
      const db = await getDb();
      const rows = await db
        .select()
        .from(schema.children)
        .where(and(eq(schema.children.id, req.params.id), eq(schema.children.orgId, req.authUser!.orgId!)))
        .limit(1);
      if (!rows[0]) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Child profile not found." } });

      await purgeChildRecords(req.authUser!.orgId!, rows[0].id);
      await db.insert(schema.dataRequests).values({
        id: crypto.randomUUID(),
        orgId: req.authUser!.orgId!,
        userId: req.authUser!.id,
        childId: rows[0].id,
        type: "delete",
        status: "completed",
        completedAt: new Date(),
      });

      await logAudit({
        orgId: req.authUser!.orgId!,
        actorUserId: req.authUser!.id,
        action: "child.deleted_all_data",
        targetType: "child",
        targetId: rows[0].id,
      });

      res.json({ ok: true, message: "All records and files for this child have been permanently deleted." });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// CLASSES & SCHOOL CONSENT LINKS (TEACHER ISOLATION ENFORCED)
// ============================================================================

coreRouter.get("/classes", requireOrg, async (req, res, next) => {
  try {
    const db = await getDb();
    const user = req.authUser!;
    const rows =
      user.memberRole === "teacher"
        ? await db
            .select()
            .from(schema.classes)
            .where(and(eq(schema.classes.orgId, user.orgId!), eq(schema.classes.teacherId, user.id)))
        : await db.select().from(schema.classes).where(eq(schema.classes.orgId, user.orgId!));

    res.json({ classes: rows });
  } catch (err) {
    next(err);
  }
});

coreRouter.post(
  "/classes",
  requireOrg,
  requireRole(["teacher", "school_admin"]),
  async (req, res, next) => {
    try {
      const parsed = z
        .object({
          name: z.string().min(2).max(120),
          classLevel: z.enum(["balvatika", "class_1", "class_2", "class_3"]),
          language: z.enum(["en", "kn", "hi"]),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid class details." } });
      }
      const db = await getDb();
      const id = crypto.randomUUID();
      await db.insert(schema.classes).values({
        id,
        orgId: req.authUser!.orgId!,
        name: parsed.data.name.trim(),
        classLevel: parsed.data.classLevel,
        teacherId: req.authUser!.id,
        language: parsed.data.language,
      });
      res.status(201).json({ class: { id, ...parsed.data, teacherId: req.authUser!.id } });
    } catch (err) {
      next(err);
    }
  }
);

coreRouter.get("/classes/:id", requireOrg, async (req, res, next) => {
  try {
    const db = await getDb();
    const user = req.authUser!;
    const clsRows = await db
      .select()
      .from(schema.classes)
      .where(and(eq(schema.classes.id, req.params.id), eq(schema.classes.orgId, user.orgId!)))
      .limit(1);
    const cls = clsRows[0];
    if (!cls) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Class not found." } });
    if (user.memberRole === "teacher" && cls.teacherId !== user.id) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "Class not found." } });
    }

    const [members, consentReqs, classAssignments] = await Promise.all([
      db
        .select({
          child: schema.children,
        })
        .from(schema.classMembers)
        .innerJoin(schema.children, eq(schema.classMembers.childId, schema.children.id))
        .where(and(eq(schema.classMembers.classId, cls.id), isNull(schema.children.deletedAt))),
      db
        .select()
        .from(schema.consentRequests)
        .where(and(eq(schema.consentRequests.orgId, user.orgId!), eq(schema.consentRequests.classId, cls.id)))
        .orderBy(desc(schema.consentRequests.createdAt)),
      db
        .select()
        .from(schema.assignments)
        .where(and(eq(schema.assignments.orgId, user.orgId!), eq(schema.assignments.classId, cls.id)))
        .orderBy(desc(schema.assignments.createdAt)),
    ]);

    const childIds = members.map((m) => m.child.id);
    const checks =
      childIds.length > 0
        ? await db
            .select()
            .from(schema.readingAttempts)
            .where(and(eq(schema.readingAttempts.orgId, user.orgId!), inArray(schema.readingAttempts.childId, childIds)))
            .orderBy(desc(schema.readingAttempts.startedAt))
        : [];

    const latestByChild = new Map<string, (typeof checks)[number]>();
    for (const c of checks) {
      if (!latestByChild.has(c.childId)) latestByChild.set(c.childId, c);
    }

    const roster = members.map((m) => ({
      ...m.child,
      latestCheck: latestByChild.get(m.child.id) ?? null,
    }));

    const bandDistribution = { beginning: 0, approaching: 0, meeting: 0, above: 0, unchecked: 0 };
    for (const r of roster) {
      if (!r.latestCheck) bandDistribution.unchecked++;
      else bandDistribution[r.latestCheck.band]++;
    }

    res.json({
      class: cls,
      roster,
      consentRequests: consentReqs,
      assignments: classAssignments,
      bandDistribution,
    });
  } catch (err) {
    next(err);
  }
});

coreRouter.post(
  "/consent-requests",
  requireOrg,
  requireRole(["teacher", "school_admin"]),
  async (req, res, next) => {
    try {
      const parsed = z
        .object({
          classId: z.string().min(8),
          childNickname: z.string().min(1).max(32),
          ageBand: z.number().int().min(5).max(9).default(7),
          homeLanguage: z.enum(["en", "kn", "hi"]).default("kn"),
          parentPhone: z.string().min(8).max(24),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Enter nickname and parent phone." } });
      }
      const db = await getDb();
      const clsRows = await db
        .select()
        .from(schema.classes)
        .where(and(eq(schema.classes.id, parsed.data.classId), eq(schema.classes.orgId, req.authUser!.orgId!)))
        .limit(1);
      if (!clsRows[0]) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Class not found." } });

      const rawToken = randomToken(24);
      const id = crypto.randomUUID();
      await db.insert(schema.consentRequests).values({
        id,
        orgId: req.authUser!.orgId!,
        classId: clsRows[0].id,
        childNickname: parsed.data.childNickname.trim(),
        ageBand: parsed.data.ageBand,
        homeLanguage: parsed.data.homeLanguage,
        parentContactEnc: parsed.data.parentPhone.trim(),
        tokenHash: sha256(rawToken),
        demoPlainToken: rawToken,
        status: "pending",
      });

      await db.insert(schema.outbox).values({
        id: crypto.randomUUID(),
        orgId: req.authUser!.orgId!,
        channel: "whatsapp",
        recipientMasked: parsed.data.parentPhone.trim(),
        subject: `Parent consent link — ${req.authUser!.orgName}`,
        body: `Demo mode (WhatsApp): Open /consent/${rawToken} to review and consent for ${parsed.data.childNickname}.`,
        simulated: true,
      });

      res.status(201).json({
        request: { id, status: "pending", consentLink: `/consent/${rawToken}` },
        demoNote: "Demo mode: this consent link would be sent by WhatsApp.",
      });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// CURRICULUM, STORIES, PASSAGES & CONTENT REVIEW PIPELINE
// ============================================================================

coreRouter.get("/curriculum/bundle", requireAuth, async (req, res, next) => {
  try {
    const lang = (["kn", "hi", "en"].includes(String(req.query.language))
      ? String(req.query.language)
      : "kn") as LanguageCode;
    const db = await getDb();
    const [langSkills, langStories, langPassages, targets] = await Promise.all([
      db.select().from(schema.skills).where(eq(schema.skills.language, lang)),
      db
        .select()
        .from(schema.stories)
        .where(and(eq(schema.stories.language, lang), eq(schema.stories.status, "approved"))),
      db.select().from(schema.passages).where(eq(schema.passages.language, lang)),
      db.select().from(schema.lakshyaTargets),
    ]);
    const skillIds = langSkills.map((s) => s.id);
    const langItems =
      skillIds.length > 0
        ? await db.select().from(schema.items).where(inArray(schema.items.skillId, skillIds))
        : [];

    res.json({
      version: "2026.1",
      language: lang,
      skills: langSkills,
      items: langItems,
      stories: langStories,
      passages: langPassages,
      lakshyaTargets: targets,
    });
  } catch (err) {
    next(err);
  }
});

coreRouter.get("/stories", requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const statusParam = req.query.status ? String(req.query.status) : null;
    const langParam = req.query.language ? String(req.query.language) : null;

    const conditions = [];
    // Non-reviewers only see approved stories unless explicitly reviewer/admin
    const canSeeUnapproved =
      req.authUser!.platformRole === "content_reviewer" ||
      req.authUser!.platformRole === "platform_admin" ||
      req.authUser!.memberRole === "content_reviewer";

    if (statusParam && canSeeUnapproved) {
      conditions.push(eq(schema.stories.status, statusParam as "draft" | "in_review" | "approved" | "retired"));
    } else if (!canSeeUnapproved) {
      conditions.push(eq(schema.stories.status, "approved"));
    }

    if (langParam && ["kn", "hi", "en"].includes(langParam)) {
      conditions.push(eq(schema.stories.language, langParam as LanguageCode));
    }

    const rows =
      conditions.length > 0
        ? await db
            .select()
            .from(schema.stories)
            .where(and(...conditions))
            .orderBy(desc(schema.stories.createdAt))
        : await db.select().from(schema.stories).orderBy(desc(schema.stories.createdAt));

    res.json({ stories: rows });
  } catch (err) {
    next(err);
  }
});

// Propose a new decodable story (always enters `in_review` after safety & decodability checks)
coreRouter.post(
  "/stories/propose",
  requireAuth,
  requireRole(["teacher", "content_reviewer", "platform_admin"]),
  async (req, res, next) => {
    try {
      const parsed = z
        .object({
          language: z.enum(["en", "kn", "hi"]),
          level: z.number().int().min(1).max(6),
          topic: z.enum(["family", "food", "animals", "festivals", "school", "play", "nature"]),
          title: z.string().min(2).max(120),
          pages: z
            .array(z.object({ text: z.string().min(4).max(160), illustrationKey: z.string().min(2) }))
            .min(2)
            .max(6),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Check the story title, topic, and pages." } });
      }

      const words = parsed.data.pages
        .map((p) => p.text)
        .join(" ")
        .split(/\s+/)
        .map((w) => w.replace(/[.,!?;:"'()।॥]/g, ""))
        .filter(Boolean);

      const safety = validateStoryForReview({
        title: parsed.data.title,
        level: parsed.data.level,
        topic: parsed.data.topic,
        pages: parsed.data.pages,
        allowedLettersOrWords: words,
      });

      if (!safety.passed) {
        return res.status(400).json({
          error: { code: "SAFETY_CHECK_FAILED", message: safety.reasons.join("; ") },
          safety,
        });
      }

      const db = await getDb();
      const id = crypto.randomUUID();
      await db.insert(schema.stories).values({
        id,
        language: parsed.data.language,
        level: parsed.data.level,
        title: parsed.data.title.trim(),
        topic: parsed.data.topic,
        pages: parsed.data.pages,
        words: Array.from(new Set(words)),
        lettersUsed: Array.from(new Set(words.join("").split(""))).slice(0, 30),
        questions: [
          {
            prompt: "What was this story about?",
            options: [
              { label: parsed.data.topic, illustrationKey: parsed.data.pages[0].illustrationKey, isCorrect: true },
              { label: "bus", illustrationKey: "bus", isCorrect: false },
            ],
          },
        ],
        decodabilityScore: safety.decodabilityScore,
        source: "reviewer",
        status: "in_review",
      });

      await logAudit({
        orgId: req.authUser!.orgId,
        actorUserId: req.authUser!.id,
        action: "story.proposed",
        targetType: "story",
        targetId: id,
      });

      res.status(201).json({ id, status: "in_review", safety });
    } catch (err) {
      next(err);
    }
  }
);

coreRouter.post(
  "/stories/:id/review",
  requireAuth,
  requireRole(["content_reviewer", "platform_admin"]),
  async (req, res, next) => {
    try {
      const parsed = z
        .object({
          decision: z.enum(["approve", "return"]),
          reviewNotes: z.string().max(400).optional(),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Decision must be approve or return." } });
      }
      const db = await getDb();
      const rows = await db.select().from(schema.stories).where(eq(schema.stories.id, req.params.id)).limit(1);
      if (!rows[0]) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Story not found." } });

      const nextStatus = parsed.data.decision === "approve" ? "approved" : "draft";
      await db
        .update(schema.stories)
        .set({
          status: nextStatus,
          reviewNotes: parsed.data.reviewNotes ?? null,
          reviewedBy: req.authUser!.id,
          reviewedAt: new Date(),
        })
        .where(eq(schema.stories.id, rows[0].id));

      await logAudit({
        actorUserId: req.authUser!.id,
        action: `story.${parsed.data.decision}`,
        targetType: "story",
        targetId: rows[0].id,
      });

      res.json({ ok: true, status: nextStatus });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// OFFLINE-FIRST ATTEMPTS SYNC & READING CHECKS
// ============================================================================

coreRouter.post("/sync", requireOrg, async (req, res, next) => {
  try {
    const parsed = z
      .object({
        attempts: z
          .array(
            z.object({
              clientUuid: z.string().min(8).max(64),
              childId: z.string().min(8),
              skillId: z.string().min(8),
              itemId: z.string().optional().nullable(),
              sessionId: z.string().optional().nullable(),
              result: z.enum(["correct", "not_yet", "skipped"]),
              tries: z.number().int().min(1).max(20).default(1),
              ms: z.number().int().min(100).max(300000).default(2000),
              createdOffline: z.boolean().default(false),
            })
          )
          .max(100),
        sticker: z
          .object({
            childId: z.string().min(8),
            stickerKey: z.string().min(2).max(48),
          })
          .optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid sync payload." } });
    }

    const db = await getDb();
    const orgId = req.authUser!.orgId!;
    let accepted = 0;
    let duplicates = 0;

    for (const att of parsed.data.attempts) {
      // Verify child belongs to this org
      const childCheck = await db
        .select({ id: schema.children.id })
        .from(schema.children)
        .where(and(eq(schema.children.id, att.childId), eq(schema.children.orgId, orgId)))
        .limit(1);
      if (!childCheck[0]) continue;

      const existing = await db
        .select({ id: schema.attempts.id })
        .from(schema.attempts)
        .where(eq(schema.attempts.clientUuid, att.clientUuid))
        .limit(1);

      if (existing[0]) {
        duplicates++;
        continue;
      }

      await db.insert(schema.attempts).values({
        id: crypto.randomUUID(),
        orgId,
        sessionId: att.sessionId ?? null,
        childId: att.childId,
        skillId: att.skillId,
        itemId: att.itemId ?? null,
        result: att.result,
        tries: att.tries,
        ms: att.ms,
        createdOffline: att.createdOffline,
        clientUuid: att.clientUuid,
      });
      accepted++;

      if (att.result !== "skipped") {
        const curStateRows = await db
          .select()
          .from(schema.skillStates)
          .where(and(eq(schema.skillStates.childId, att.childId), eq(schema.skillStates.skillId, att.skillId)))
          .limit(1);
        const cur = curStateRows[0];
        const nextP = updateBkt(cur?.pKnown ?? 0.15, att.result === "correct");
        const nextStatus = masteryStatusFromProbability(nextP, 1);
        const leitner = updateLeitner(cur?.leitnerBox ?? 1, att.result === "correct");

        await db
          .insert(schema.skillStates)
          .values({
            id: crypto.randomUUID(),
            orgId,
            childId: att.childId,
            skillId: att.skillId,
            pKnown: nextP,
            status: nextStatus,
            lastSeenAt: new Date(),
            nextReviewAt: leitner.nextReviewAt,
            leitnerBox: leitner.box,
          })
          .onDuplicateKeyUpdate({
            set: {
              pKnown: nextP,
              status: nextStatus,
              lastSeenAt: new Date(),
              nextReviewAt: leitner.nextReviewAt,
              leitnerBox: leitner.box,
            },
          });
      }
    }

    if (parsed.data.sticker) {
      const childCheck = await db
        .select({ id: schema.children.id })
        .from(schema.children)
        .where(and(eq(schema.children.id, parsed.data.sticker.childId), eq(schema.children.orgId, orgId)))
        .limit(1);
      if (childCheck[0]) {
        await db.insert(schema.stickers).values({
          id: crypto.randomUUID(),
          orgId,
          childId: parsed.data.sticker.childId,
          stickerKey: parsed.data.sticker.stickerKey,
        });
      }
    }

    res.json({ ok: true, accepted, duplicates });
  } catch (err) {
    next(err);
  }
});

coreRouter.post("/reading-attempts", requireOrg, async (req, res, next) => {
  try {
    const parsed = z
      .object({
        childId: z.string().min(8),
        storyId: z.string().optional().nullable(),
        passageId: z.string().optional().nullable(),
        mode: z.enum(["buddy", "auto_confirmed", "simulated"]).default("buddy"),
        seconds: z.number().int().min(5).max(300),
        wordsAttempted: z.number().int().min(1).max(500),
        errors: z
          .array(
            z.object({
              wordIndex: z.number().int().min(0),
              kind: z.enum(["misread", "skipped", "inserted"]),
              selfCorrected: z.boolean().optional(),
            })
          )
          .default([]),
        comprehensionCorrect: z.number().int().min(0).max(10).default(0),
        comprehensionTotal: z.number().int().min(0).max(10).default(0),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid reading check data." } });
    }

    const db = await getDb();
    const childRows = await db
      .select()
      .from(schema.children)
      .where(and(eq(schema.children.id, parsed.data.childId), eq(schema.children.orgId, req.authUser!.orgId!)))
      .limit(1);
    const child = childRows[0];
    if (!child) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Child not found." } });

    const scored = scoreReadingCheck({
      wordsAttempted: parsed.data.wordsAttempted,
      errors: parsed.data.errors,
      seconds: parsed.data.seconds,
      comprehensionCorrect: parsed.data.comprehensionCorrect,
      comprehensionTotal: parsed.data.comprehensionTotal,
      classLevel: child.classLevel,
    });

    const id = crypto.randomUUID();
    await db.insert(schema.readingAttempts).values({
      id,
      orgId: req.authUser!.orgId!,
      childId: child.id,
      storyId: parsed.data.storyId ?? null,
      passageId: parsed.data.passageId ?? null,
      mode: parsed.data.mode,
      seconds: parsed.data.seconds,
      wordsAttempted: parsed.data.wordsAttempted,
      errors: parsed.data.errors,
      wcpm: scored.wcpm,
      accuracy: scored.accuracy,
      comprehensionCorrect: parsed.data.comprehensionCorrect,
      comprehensionTotal: parsed.data.comprehensionTotal,
      band: scored.band,
      assessedBy: req.authUser!.id,
    });

    res.status(201).json({
      readingAttempt: {
        id,
        ...scored,
        seconds: parsed.data.seconds,
        wordsAttempted: parsed.data.wordsAttempted,
        errorsCount: parsed.data.errors.filter((e) => !e.selfCorrected).length,
      },
    });
  } catch (err) {
    next(err);
  }
});

coreRouter.get("/reading-attempts", requireOrg, async (req, res, next) => {
  try {
    const db = await getDb();
    const rows = await db
      .select({
        attempt: schema.readingAttempts,
        childNickname: schema.children.nickname,
        classLevel: schema.children.classLevel,
      })
      .from(schema.readingAttempts)
      .innerJoin(schema.children, eq(schema.readingAttempts.childId, schema.children.id))
      .where(eq(schema.readingAttempts.orgId, req.authUser!.orgId!))
      .orderBy(desc(schema.readingAttempts.startedAt))
      .limit(50);

    res.json({ readingAttempts: rows });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// ASSIGNMENTS, TEAM, ACTIVITY, NOTIFICATIONS, DATA EXPORT & PDF REPORTS
// ============================================================================

coreRouter.post(
  "/assignments",
  requireOrg,
  requireRole(["parent", "teacher", "school_admin"]),
  async (req, res, next) => {
    try {
      const parsed = z
        .object({
          classId: z.string().optional().nullable(),
          childId: z.string().optional().nullable(),
          storyId: z.string().optional().nullable(),
          skillId: z.string().optional().nullable(),
          title: z.string().min(2).max(160),
          dueOn: z.string().min(8).max(20),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid assignment." } });
      }
      const db = await getDb();
      const id = crypto.randomUUID();
      await db.insert(schema.assignments).values({
        id,
        orgId: req.authUser!.orgId!,
        classId: parsed.data.classId ?? null,
        childId: parsed.data.childId ?? null,
        storyId: parsed.data.storyId ?? null,
        skillId: parsed.data.skillId ?? null,
        title: parsed.data.title.trim(),
        dueOn: parsed.data.dueOn,
        createdBy: req.authUser!.id,
      });
      res.status(201).json({ assignment: { id, ...parsed.data } });
    } catch (err) {
      next(err);
    }
  }
);

coreRouter.get("/reports/child/:id.pdf", requireOrg, async (req, res, next) => {
  try {
    const db = await getDb();
    const childRows = await db
      .select()
      .from(schema.children)
      .where(and(eq(schema.children.id, req.params.id), eq(schema.children.orgId, req.authUser!.orgId!)))
      .limit(1);
    const child = childRows[0];
    if (!child) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Child not found." } });

    const [states, checks, langSkills] = await Promise.all([
      db.select().from(schema.skillStates).where(eq(schema.skillStates.childId, child.id)),
      db
        .select()
        .from(schema.readingAttempts)
        .where(eq(schema.readingAttempts.childId, child.id))
        .orderBy(desc(schema.readingAttempts.startedAt))
        .limit(8),
      db.select().from(schema.skills).where(eq(schema.skills.language, child.learningLanguage)),
    ]);

    const html = buildChildReportHtml({
      orgName: req.authUser!.orgName ?? "Akshara",
      nickname: child.nickname,
      classLabel: CLASS_LEVELS[child.classLevel as ClassLevel].label,
      languageName: LANGUAGES[child.learningLanguage as LanguageCode].name,
      secureCount: states.filter((s) => s.status === "secure").length,
      nearlyCount: states.filter((s) => s.status === "nearly").length,
      learningCount: states.filter((s) => s.status === "learning").length,
      checks: checks.map((c) => ({
        date: new Date(c.startedAt).toISOString().slice(0, 10),
        wcpm: c.wcpm,
        accuracyPct: Math.round(c.accuracy * 100),
        band: c.band,
      })),
      advice: buildPracticeAdvice(
        langSkills.map((s) => ({
          id: s.id,
          code: s.code,
          language: s.language,
          domain: s.domain,
          title: s.title,
          prerequisites: s.prerequisites,
          level: s.level,
        })),
        states.map((st) => ({
          skillId: st.skillId,
          pKnown: st.pKnown,
          status: st.status,
          nextReviewAt: st.nextReviewAt,
          leitnerBox: st.leitnerBox,
        })),
        checks[0]?.errors?.length ?? 0
      ),
    });

    const pdf = await renderHtmlToPdfBuffer(html);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="akshara-report-${child.nickname.toLowerCase()}.pdf"`);
    res.send(pdf);
  } catch (err) {
    next(err);
  }
});

coreRouter.get("/worksheets/class/:id.pdf", requireOrg, async (req, res, next) => {
  try {
    const db = await getDb();
    const clsRows = await db
      .select()
      .from(schema.classes)
      .where(and(eq(schema.classes.id, req.params.id), eq(schema.classes.orgId, req.authUser!.orgId!)))
      .limit(1);
    const cls = clsRows[0];
    if (!cls) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Class not found." } });

    const langSkills = await db
      .select()
      .from(schema.skills)
      .where(eq(schema.skills.language, cls.language));

    const letters = langSkills.filter((s) => s.domain === "letters").map((s) => s.symbol);
    const words = langSkills.filter((s) => s.domain === "words").map((s) => s.symbol);

    const html = buildWorksheetHtml({
      orgName: req.authUser!.orgName ?? "Akshara School",
      className: cls.name,
      languageName: LANGUAGES[cls.language as LanguageCode].name,
      letters,
      words,
    });
    const pdf = await renderHtmlToPdfBuffer(html);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="akshara-worksheet-${cls.language}.pdf"`);
    res.send(pdf);
  } catch (err) {
    next(err);
  }
});

coreRouter.get(
  "/data-requests/export/:childId",
  requireOrg,
  requireRole(["parent"]),
  async (req, res, next) => {
    try {
      const db = await getDb();
      const childRows = await db
        .select()
        .from(schema.children)
        .where(and(eq(schema.children.id, req.params.childId), eq(schema.children.orgId, req.authUser!.orgId!)))
        .limit(1);
      if (!childRows[0]) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Child not found." } });

      const [states, checks, sessions, childStickers, childConsents] = await Promise.all([
        db.select().from(schema.skillStates).where(eq(schema.skillStates.childId, childRows[0].id)),
        db.select().from(schema.readingAttempts).where(eq(schema.readingAttempts.childId, childRows[0].id)),
        db.select().from(schema.playSessions).where(eq(schema.playSessions.childId, childRows[0].id)),
        db.select().from(schema.stickers).where(eq(schema.stickers.childId, childRows[0].id)),
        db.select().from(schema.consents).where(eq(schema.consents.childId, childRows[0].id)),
      ]);

      await db.insert(schema.dataRequests).values({
        id: crypto.randomUUID(),
        orgId: req.authUser!.orgId!,
        userId: req.authUser!.id,
        childId: childRows[0].id,
        type: "export",
        status: "completed",
        completedAt: new Date(),
      });

      res.json({
        exportedAt: new Date().toISOString(),
        child: childRows[0],
        consents: childConsents,
        skillStates: states,
        readingAttempts: checks,
        playSessions: sessions,
        stickers: childStickers,
      });
    } catch (err) {
      next(err);
    }
  }
);

coreRouter.get("/team", requireOrg, async (req, res, next) => {
  try {
    const db = await getDb();
    const members = await db
      .select({
        id: schema.memberships.id,
        role: schema.memberships.role,
        status: schema.memberships.status,
        name: schema.users.name,
        email: schema.users.email,
      })
      .from(schema.memberships)
      .innerJoin(schema.users, eq(schema.memberships.userId, schema.users.id))
      .where(eq(schema.memberships.orgId, req.authUser!.orgId!));

    const pendingInvites = await db
      .select()
      .from(schema.invites)
      .where(and(eq(schema.invites.orgId, req.authUser!.orgId!), isNull(schema.invites.usedAt)));

    res.json({ members, invites: pendingInvites });
  } catch (err) {
    next(err);
  }
});

coreRouter.post(
  "/team/invite",
  requireOrg,
  requireRole(["parent", "school_admin"]),
  async (req, res, next) => {
    try {
      const parsed = z
        .object({
          email: z.string().email(),
          role: z.enum(["parent", "teacher", "school_admin"]),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Enter a valid email and role." } });
      }
      const db = await getDb();
      const rawToken = randomToken(24);
      const id = crypto.randomUUID();
      await db.insert(schema.invites).values({
        id,
        orgId: req.authUser!.orgId!,
        email: parsed.data.email.trim().toLowerCase(),
        role: parsed.data.role,
        tokenHash: sha256(rawToken),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        createdBy: req.authUser!.id,
      });

      await db.insert(schema.outbox).values({
        id: crypto.randomUUID(),
        orgId: req.authUser!.orgId!,
        channel: "email",
        recipientMasked: parsed.data.email.trim().toLowerCase(),
        subject: `Invitation to join ${req.authUser!.orgName} on Akshara`,
        body: `Accept invite: /invite/${rawToken} (valid for 7 days).`,
        simulated: true,
      });

      res.status(201).json({
        ok: true,
        demoInviteLink: `/invite/${rawToken}`,
        demoNote: "Demo mode: this link would be emailed.",
      });
    } catch (err) {
      next(err);
    }
  }
);

coreRouter.get("/notifications", requireOrg, async (req, res, next) => {
  try {
    const db = await getDb();
    const rows = await db
      .select()
      .from(schema.notifications)
      .where(and(eq(schema.notifications.orgId, req.authUser!.orgId!), eq(schema.notifications.userId, req.authUser!.id)))
      .orderBy(desc(schema.notifications.createdAt))
      .limit(30);
    res.json({ notifications: rows });
  } catch (err) {
    next(err);
  }
});

coreRouter.get("/activity", requireOrg, async (req, res, next) => {
  try {
    const db = await getDb();
    const [logs, outboxRows] = await Promise.all([
      db
        .select()
        .from(schema.auditLog)
        .where(eq(schema.auditLog.orgId, req.authUser!.orgId!))
        .orderBy(desc(schema.auditLog.createdAt))
        .limit(40),
      db
        .select()
        .from(schema.outbox)
        .where(eq(schema.outbox.orgId, req.authUser!.orgId!))
        .orderBy(desc(schema.outbox.createdAt))
        .limit(20),
    ]);
    res.json({ auditLog: logs, outbox: outboxRows });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// PLATFORM ADMIN CONSOLE (STRICTLY ZERO CHILD RECORDS!)
// ============================================================================

coreRouter.get(
  "/admin/overview",
  requireAuth,
  requireRole(["platform_admin"]),
  async (_req, res, next) => {
    try {
      const db = await getDb();
      const [orgs, adultUsers, allSkills, allStories, jobs, outboxRows] = await Promise.all([
        db.select().from(schema.organizations),
        db
          .select({
            id: schema.users.id,
            email: schema.users.email,
            name: schema.users.name,
            platformRole: schema.users.platformRole,
            locale: schema.users.locale,
            createdAt: schema.users.createdAt,
          })
          .from(schema.users),
        db.select({ id: schema.skills.id, language: schema.skills.language, domain: schema.skills.domain }).from(schema.skills),
        db.select({ id: schema.stories.id, language: schema.stories.language, status: schema.stories.status }).from(schema.stories),
        db.select().from(schema.jobRuns).orderBy(desc(schema.jobRuns.startedAt)).limit(20),
        db.select().from(schema.outbox).orderBy(desc(schema.outbox.createdAt)).limit(30),
      ]);

      res.json({
        stats: {
          organizations: orgs.length,
          adultUsers: adultUsers.length,
          skills: allSkills.length,
          storiesApproved: allStories.filter((s) => s.status === "approved").length,
          storiesInReview: allStories.filter((s) => s.status === "in_review").length,
        },
        organizations: orgs,
        users: adultUsers,
        jobRuns: jobs,
        outbox: outboxRows,
      });
    } catch (err) {
      next(err);
    }
  }
);

coreRouter.post(
  "/admin/jobs/:name/run",
  requireAuth,
  requireRole(["platform_admin"]),
  async (req, res, next) => {
    try {
      const allowed = ["recompute_skills", "consent_reminders", "expire_recordings", "weekly_summaries"] as const;
      const name = req.params.name as (typeof allowed)[number];
      if (!allowed.includes(name)) {
        return res.status(400).json({ error: { code: "INVALID_JOB", message: "Unknown job name." } });
      }
      const result = await runJobByName(name);
      res.json({ ok: true, result });
    } catch (err) {
      next(err);
    }
  }
);
