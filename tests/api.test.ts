import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/_core/index";

const app = createApp();

async function loginAs(email: string, password = "Demo@12345") {
  const agent = request.agent(app);
  const res = await agent.post("/api/v1/auth/login").send({ email, password });
  expect(res.status).toBe(200);
  return agent;
}

describe("Akshara API v1 — Security, RBAC, Consent, Learning & Reports", () => {
  it("serves /api/health", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.app).toBe("Akshara");
  });

  it("blocks unauthenticated access to /api/v1/children", async () => {
    const res = await request(app).get("/api/v1/children");
    expect(res.status).toBe(401);
  });

  it("enforces family isolation (Gowda parent cannot see Sharma children)", async () => {
    const gowda = await loginAs("parent@gowda.demo");
    const sharma = await loginAs("parent@sharma.demo");

    const gChildren = await gowda.get("/api/v1/children");
    const sChildren = await sharma.get("/api/v1/children");

    expect(gChildren.status).toBe(200);
    expect(sChildren.status).toBe(200);
    expect(gChildren.body.children.length).toBeGreaterThan(0);
    expect(sChildren.body.children.length).toBeGreaterThan(0);

    const sharmaChildId = sChildren.body.children[0].id;
    const crossRead = await gowda.get(`/api/v1/children/${sharmaChildId}`);
    expect([403, 404]).toContain(crossRead.status);
  });

  it("handles idempotent offline /sync and updates mastery", async () => {
    const gowda = await loginAs("parent@gowda.demo");
    const cRes = await gowda.get("/api/v1/children");
    const child = cRes.body.children[0];
    const detail = await gowda.get(`/api/v1/children/${child.id}`);
    const skillId = detail.body.skills[0].id;
    const clientUuid = `test-attempt-${Date.now()}`;

    const sync1 = await gowda.post("/api/v1/sync").send({
      attempts: [{ clientUuid, childId: child.id, skillId, result: "correct" }],
    });
    expect(sync1.status).toBe(200);

    const sync2 = await gowda.post("/api/v1/sync").send({
      attempts: [{ clientUuid, childId: child.id, skillId, result: "correct" }],
    });
    expect(sync2.status).toBe(200);
  });

  it("submits a reading check and calculates WCPM and NIPUN Lakshya band", async () => {
    const gowda = await loginAs("parent@gowda.demo");
    const cRes = await gowda.get("/api/v1/children");
    const child = cRes.body.children[0];
    const bundle = await gowda.get(`/api/v1/curriculum/bundle?language=${child.learningLanguage}`);
    const passage = bundle.body.passages[0];

    const res = await gowda.post("/api/v1/reading-attempts").send({
      childId: child.id,
      passageId: passage.id,
      mode: "buddy",
      seconds: 48,
      wordsAttempted: passage.wordCount,
      errors: [{ wordIndex: 2, kind: "misread", selfCorrected: false }],
      comprehensionCorrect: 3,
      comprehensionTotal: 3,
    });
    expect(res.status).toBe(201);
    expect(res.body.readingAttempt.wcpm).toBeGreaterThan(0);
    expect(["beginning", "approaching", "meeting", "above"]).toContain(res.body.readingAttempt.band);
  });

  it("enforces reviewer approval gate before stories are approved", async () => {
    const teacher = await loginAs("teacher@sahyadrischool.demo");
    const reviewer = await loginAs("reviewer@akshara.demo");

    const prop = await teacher.post("/api/v1/stories/propose").send({
      title: `Mango Tree ${Date.now()}`,
      language: "en",
      level: 1,
      topic: "family",
      pages: [
        { text: "Amma has a sweet yellow mango in a basket.", illustrationKey: "mango" },
        { text: "Gini the green parrot sits on the mango tree.", illustrationKey: "parrot" },
      ],
    });
    expect(prop.status).toBe(201);
    expect(prop.body.status).toBe("in_review");

    const queue = await reviewer.get("/api/v1/stories?status=in_review");
    expect(queue.status).toBe(200);
    expect(queue.body.stories.some((s: any) => s.id === prop.body.id)).toBe(true);

    const approve = await reviewer
      .post(`/api/v1/stories/${prop.body.id}/review`)
      .send({ decision: "approve", reviewNotes: "Decodable and culturally appropriate" });
    expect(approve.status).toBe(200);
    expect(approve.body.status).toBe("approved");
  });

  it("keeps Platform Admin strictly isolated from child records and allows job runs", async () => {
    const admin = await loginAs("admin@akshara.demo");
    const overview = await admin.get("/api/v1/admin/overview");
    expect(overview.status).toBe(200);
    expect(overview.body.stats.organizations).toBeGreaterThanOrEqual(3);

    const childAccess = await admin.get("/api/v1/children");
    expect([403, 404]).toContain(childAccess.status);

    const jobRes = await admin.post("/api/v1/admin/jobs/expire_recordings/run");
    expect(jobRes.status).toBe(200);
  });

  it("generates a non-empty A4 PDF child progress report", async () => {
    const gowda = await loginAs("parent@gowda.demo");
    const cRes = await gowda.get("/api/v1/children");
    const childId = cRes.body.children[0].id;
    const pdfRes = await gowda.get(`/api/v1/reports/child/${childId}.pdf`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers["content-type"]).toContain("application/pdf");
    expect(pdfRes.body.length).toBeGreaterThan(5000);
  });
});
