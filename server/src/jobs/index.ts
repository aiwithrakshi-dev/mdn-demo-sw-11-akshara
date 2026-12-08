// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import crypto from "node:crypto";
import cron from "node-cron";
import { and, eq, lt, sql } from "drizzle-orm";
import { getDb, schema } from "../../db";
import { recomputeBktFromAttempts } from "../../../shared/learning/bkt";
import { logger } from "../lib/logger";

const runningLocks = new Set<string>();

export async function runJobByName(
  jobName: "recompute_skills" | "consent_reminders" | "expire_recordings" | "weekly_summaries"
): Promise<{ status: "succeeded" | "skipped" | "failed"; summary: string }> {
  if (runningLocks.has(jobName)) {
    return { status: "skipped", summary: `Job ${jobName} already running` };
  }
  runningLocks.add(jobName);
  const db = await getDb();
  const runId = crypto.randomUUID();
  const startedAt = new Date();

  await db.insert(schema.jobRuns).values({
    id: runId,
    jobName,
    status: "running",
    summary: "Started",
    startedAt,
  });

  try {
    let summary = "";

    if (jobName === "recompute_skills") {
      // Recompute BKT states for any child/skill pair that has recorded attempts
      const allAttempts = await db.select().from(schema.attempts).limit(2000);
      const grouped = new Map<string, { orgId: string; childId: string; skillId: string; list: Array<{ result: "correct" | "not_yet" | "skipped" }> }>();
      for (const a of allAttempts) {
        const key = `${a.childId}:${a.skillId}`;
        const bucket = grouped.get(key) ?? { orgId: a.orgId, childId: a.childId, skillId: a.skillId, list: [] };
        bucket.list.push({ result: a.result });
        grouped.set(key, bucket);
      }
      let updated = 0;
      for (const g of grouped.values()) {
        const { pKnown, status } = recomputeBktFromAttempts(g.list);
        await db
          .insert(schema.skillStates)
          .values({
            id: crypto.randomUUID(),
            orgId: g.orgId,
            childId: g.childId,
            skillId: g.skillId,
            pKnown,
            status,
            lastSeenAt: new Date(),
            nextReviewAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
            leitnerBox: status === "secure" ? 4 : status === "nearly" ? 3 : 1,
          })
          .onDuplicateKeyUpdate({ set: { pKnown, status, lastSeenAt: new Date() } });
        updated++;
      }
      summary = `Recomputed ${updated} child-skill states from ${allAttempts.length} attempts.`;
    } else if (jobName === "consent_reminders") {
      const pending = await db
        .select()
        .from(schema.consentRequests)
        .where(and(eq(schema.consentRequests.status, "pending"), lt(schema.consentRequests.remindersSent, 2)));
      for (const req of pending) {
        await db.insert(schema.outbox).values({
          id: crypto.randomUUID(),
          orgId: req.orgId,
          channel: "whatsapp",
          recipientMasked: req.parentContactEnc,
          subject: "Reminder: parent consent for school reading practice",
          body: `Demo mode reminder for class reading check consent link.`,
          simulated: true,
        });
        await db
          .update(schema.consentRequests)
          .set({ remindersSent: req.remindersSent + 1, lastReminderAt: new Date() })
          .where(eq(schema.consentRequests.id, req.id));
      }
      summary = `Queued ${pending.length} simulated consent reminders (max 2 per parent).`;
    } else if (jobName === "expire_recordings") {
      const now = new Date();
      const expired = await db
        .select()
        .from(schema.recordings)
        .where(lt(schema.recordings.expiresAt, now));
      if (expired.length > 0) {
        await db.delete(schema.recordings).where(lt(schema.recordings.expiresAt, now));
      }
      summary = `Expired and removed ${expired.length} recordings past retention date.`;
    } else if (jobName === "weekly_summaries") {
      const families = await db
        .select()
        .from(schema.organizations)
        .where(eq(schema.organizations.kind, "family"));
      for (const fam of families) {
        await db.insert(schema.outbox).values({
          id: crypto.randomUUID(),
          orgId: fam.id,
          channel: "whatsapp",
          recipientMasked: "+91 90000 00000",
          subject: `Weekly Akshara summary — ${fam.name}`,
          body: "Simulated weekly parent summary: view this week's calm practice progress in Akshara.",
          simulated: true,
        });
      }
      summary = `Generated ${families.length} simulated weekly parent summaries.`;
    }

    await db
      .update(schema.jobRuns)
      .set({ status: "succeeded", summary, finishedAt: new Date() })
      .where(eq(schema.jobRuns.id, runId));

    return { status: "succeeded", summary };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error({ jobName, msg }, "Background job failed");
    await db
      .update(schema.jobRuns)
      .set({ status: "failed", summary: msg, finishedAt: new Date() })
      .where(eq(schema.jobRuns.id, runId));
    return { status: "failed", summary: msg };
  } finally {
    runningLocks.delete(jobName);
  }
}

let started = false;
export function startScheduledJobs() {
  if (started || process.env.NODE_ENV === "test") return;
  started = true;
  // Hourly skill recompute & consent reminders
  cron.schedule("15 * * * *", () => {
    void runJobByName("recompute_skills");
    const hour = new Date().getHours();
    if (hour >= 9 && hour <= 20) {
      void runJobByName("consent_reminders");
    }
  });
  // Nightly recording expiry
  cron.schedule("0 2 * * *", () => {
    void runJobByName("expire_recordings");
  });
  // Weekly Sunday 6 PM parent summaries
  cron.schedule("0 18 * * 0", () => {
    void runJobByName("weekly_summaries");
  });
}
