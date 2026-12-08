// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import "dotenv/config";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { faker } from "@faker-js/faker";
import { eq, inArray } from "drizzle-orm";
import { closeDb, getDb, schema } from "../../db";
import { buildCurriculumSeed } from "./curriculumSeed";
import { AVATAR_KEYS, NOTICE_VERSION } from "../../../shared/learning/constants";
import { scoreReadingCheck } from "../../../shared/learning/reading";

function sha256(val: string) {
  return crypto.createHash("sha256").update(val).digest("hex");
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

export async function seedDatabase(onlyOrgId?: string) {
  faker.seed(12);
  const db = await getDb();
  const { skills, items, stories, passages, lakshyaTargets, stableUuid } = buildCurriculumSeed();

  const gowdaOrgId = stableUuid("org:gowda");
  const sharmaOrgId = stableUuid("org:sharma");
  const schoolOrgId = stableUuid("org:sahyadri");
  const demoOrgIds = onlyOrgId ? [onlyOrgId] : [gowdaOrgId, sharmaOrgId, schoolOrgId];

  // 1. Upsert global curriculum (only when running full seed)
  if (!onlyOrgId) {
    for (const sk of skills) {
      await db
        .insert(schema.skills)
        .values({ ...sk, reviewNote: "Sample curriculum, needs educator review" })
        .onDuplicateKeyUpdate({ set: { title: sk.title, symbol: sk.symbol } });
    }
    for (const it of items) {
      await db
        .insert(schema.items)
        .values(it)
        .onDuplicateKeyUpdate({ set: { audioText: it.audioText } });
    }
    for (const st of stories) {
      await db
        .insert(schema.stories)
        .values(st)
        .onDuplicateKeyUpdate({ set: { title: st.title, status: st.status } });
    }
    for (const ps of passages) {
      await db
        .insert(schema.passages)
        .values(ps)
        .onDuplicateKeyUpdate({ set: { title: ps.title } });
    }
    for (const lt of lakshyaTargets) {
      await db
        .insert(schema.lakshyaTargets)
        .values(lt)
        .onDuplicateKeyUpdate({ set: { description: lt.description } });
    }
  }

  // 2. Wipe demo org tenant rows cleanly (idempotent)
  const tenantTables = [
    schema.recordings,
    schema.readingAttempts,
    schema.attempts,
    schema.skillStates,
    schema.stickers,
    schema.playSessions,
    schema.assignments,
    schema.classMembers,
    schema.classes,
    schema.consentRequests,
    schema.children,
    schema.consents,
    schema.guardianVerifications,
    schema.integrations,
    schema.outbox,
    schema.dataRequests,
    schema.notifications,
    schema.invites,
    schema.memberships,
  ] as const;

  for (const tbl of tenantTables) {
    await db.delete(tbl).where(inArray(tbl.orgId, demoOrgIds));
  }
  await db.delete(schema.organizations).where(inArray(schema.organizations.id, demoOrgIds));

  // 3. Upsert all 6 demo accounts (password: Demo@12345, bcrypt cost 12)
  const passwordHash = await bcrypt.hash("Demo@12345", 12);
  const demoUsers = [
    { id: stableUuid("user:gowda"), email: "parent@gowda.demo", name: "Kavitha Gowda", platformRole: "none" as const, locale: "kn" as const },
    { id: stableUuid("user:sharma"), email: "parent@sharma.demo", name: "Rajesh Sharma", platformRole: "none" as const, locale: "hi" as const },
    { id: stableUuid("user:teacher"), email: "teacher@sahyadrischool.demo", name: "Meera Kulkarni", platformRole: "none" as const, locale: "kn" as const },
    { id: stableUuid("user:schooladmin"), email: "admin@sahyadrischool.demo", name: "Suresh Hegde", platformRole: "none" as const, locale: "en" as const },
    { id: stableUuid("user:reviewer"), email: "reviewer@akshara.demo", name: "Dr. Ananya Rao", platformRole: "content_reviewer" as const, locale: "en" as const },
    { id: stableUuid("user:admin"), email: "admin@akshara.demo", name: "Platform Operator", platformRole: "platform_admin" as const, locale: "en" as const },
  ];

  for (const u of demoUsers) {
    await db
      .insert(schema.users)
      .values({
        id: u.id,
        email: u.email,
        name: u.name,
        passwordHash,
        platformRole: u.platformRole,
        locale: u.locale,
        theme: "light",
        failedLogins: 0,
        lockedUntil: null,
      })
      .onDuplicateKeyUpdate({
        set: {
          name: u.name,
          passwordHash,
          platformRole: u.platformRole,
          failedLogins: 0,
          lockedUntil: null,
        },
      });
  }

  const defaultSettings = {
    sessionMinutes: 15,
    dailyLimitMinutes: 30,
    quietHoursStart: "21:00",
    quietHoursEnd: "07:00",
    listeningMode: "buddy" as const,
    recordingOptIn: false,
    recordingRetentionDays: 30,
    classAutoListeningEnabled: false,
  };

  // Helper to seed integrations for an org
  const seedIntegrations = async (orgId: string) => {
    for (const kind of ["whatsapp", "sms", "email", "digilocker"] as const) {
      await db.insert(schema.integrations).values({
        id: stableUuid(`int:${orgId}:${kind}`),
        orgId,
        kind,
        status: "active",
        simulated: true,
      });
    }
  };

  const knSkills = skills.filter((s) => s.language === "kn");
  const enSkills = skills.filter((s) => s.language === "en");
  const hiSkills = skills.filter((s) => s.language === "hi");
  const knPassages = passages.filter((p) => p.language === "kn");
  const enPassages = passages.filter((p) => p.language === "en");

  // ============================================================================
  // ORG 1: THE GOWDA FAMILY, HASSAN
  // ============================================================================
  if (demoOrgIds.includes(gowdaOrgId)) {
    const parentId = demoUsers[0].id;
    await db.insert(schema.organizations).values({
      id: gowdaOrgId,
      kind: "family",
      name: "The Gowda family",
      district: "Hassan",
      languages: ["kn", "en"],
      settings: defaultSettings,
      isDemo: true,
    });
    await db.insert(schema.memberships).values({
      id: stableUuid("mem:gowda"),
      orgId: gowdaOrgId,
      userId: parentId,
      role: "parent",
      status: "active",
    });
    await seedIntegrations(gowdaOrgId);

    const gvId = stableUuid("gv:gowda");
    await db.insert(schema.guardianVerifications).values({
      id: gvId,
      userId: parentId,
      orgId: gowdaOrgId,
      method: "digilocker_token_simulated",
      verifiedAt: daysAgo(60),
      reference: "DL-SIM-HASSAN-8841",
    });

    const chinnuId = stableUuid("child:chinnu");
    const ammuId = stableUuid("child:ammu");
    const chinnuConsentId = stableUuid("consent:chinnu");
    const ammuConsentId = stableUuid("consent:ammu");

    await db.insert(schema.consents).values([
      {
        id: chinnuConsentId,
        orgId: gowdaOrgId,
        childId: chinnuId,
        guardianUserId: parentId,
        verificationId: gvId,
        noticeVersion: NOTICE_VERSION,
        language: "kn",
        purposes: { learningRecord: true, optionalRecordings: false, schoolSharing: false },
        givenAt: daysAgo(58),
      },
      {
        id: ammuConsentId,
        orgId: gowdaOrgId,
        childId: ammuId,
        guardianUserId: parentId,
        verificationId: gvId,
        noticeVersion: NOTICE_VERSION,
        language: "kn",
        purposes: { learningRecord: true, optionalRecordings: false, schoolSharing: false },
        givenAt: daysAgo(58),
      },
    ]);

    await db.insert(schema.children).values([
      {
        id: chinnuId,
        orgId: gowdaOrgId,
        nickname: "Chinnu",
        avatarKey: "mango",
        ageBand: 6,
        classLevel: "class_1",
        homeLanguage: "kn",
        learningLanguage: "en",
        placementDone: true,
        consentId: chinnuConsentId,
      },
      {
        id: ammuId,
        orgId: gowdaOrgId,
        nickname: "Ammu",
        avatarKey: "parrot",
        ageBand: 8,
        classLevel: "class_3",
        homeLanguage: "kn",
        learningLanguage: "kn",
        placementDone: true,
        consentId: ammuConsentId,
      },
    ]);

    // 8 weeks of sessions for Chinnu & Ammu
    for (let w = 0; w < 8; w++) {
      for (const child of [chinnuId, ammuId]) {
        const sId = stableUuid(`sess:${child}:${w}`);
        await db.insert(schema.playSessions).values({
          id: sId,
          orgId: gowdaOrgId,
          childId: child,
          startedAt: daysAgo((7 - w) * 7 + 1),
          endedAt: daysAgo((7 - w) * 7 + 1),
          durationSeconds: 780 + (w % 4) * 60,
          deviceMode: "home",
          activities: ["letters", "trace", "story", "numbers"],
        });
      }
    }

    // Skill states for Chinnu (English) & Ammu (Kannada)
    for (let i = 0; i < 16; i++) {
      const sk = enSkills[i];
      if (!sk) continue;
      const pKnown = i < 6 ? 0.96 : i < 11 ? 0.78 : 0.52;
      const status = pKnown >= 0.95 ? "secure" : pKnown >= 0.7 ? "nearly" : "learning";
      await db.insert(schema.skillStates).values({
        id: stableUuid(`ss:chinnu:${sk.code}`),
        orgId: gowdaOrgId,
        childId: chinnuId,
        skillId: sk.id,
        pKnown,
        status,
        lastSeenAt: daysAgo(i % 5),
        nextReviewAt: i % 3 === 0 ? daysAgo(1) : daysFromNow(3),
        leitnerBox: status === "secure" ? 4 : status === "nearly" ? 3 : 2,
      });
    }

    for (let i = 0; i < 20; i++) {
      const sk = knSkills[i];
      if (!sk) continue;
      const pKnown = i < 12 ? 0.97 : i < 17 ? 0.82 : 0.58;
      const status = pKnown >= 0.95 ? "secure" : pKnown >= 0.7 ? "nearly" : "learning";
      await db.insert(schema.skillStates).values({
        id: stableUuid(`ss:ammu:${sk.code}`),
        orgId: gowdaOrgId,
        childId: ammuId,
        skillId: sk.id,
        pKnown,
        status,
        lastSeenAt: daysAgo(i % 4),
        nextReviewAt: i % 4 === 0 ? daysAgo(1) : daysFromNow(4),
        leitnerBox: status === "secure" ? 5 : status === "nearly" ? 3 : 2,
      });
    }

    // Ammu's reading checks rising from Approaching -> Meeting over 8 weeks
    const ammuChecks = [
      { days: 52, words: 48, errCount: 5, secs: 55, comp: 2 },
      { days: 38, words: 54, errCount: 4, secs: 56, comp: 3 },
      { days: 22, words: 60, errCount: 3, secs: 54, comp: 3 },
      { days: 5, words: 68, errCount: 2, secs: 58, comp: 3 },
    ];
    for (let idx = 0; idx < ammuChecks.length; idx++) {
      const c = ammuChecks[idx];
      const errors = Array.from({ length: c.errCount }, (_, e) => ({
        wordIndex: e * 7 + 2,
        kind: "misread" as const,
      }));
      const scored = scoreReadingCheck({
        wordsAttempted: c.words,
        errors,
        seconds: c.secs,
        comprehensionCorrect: c.comp,
        comprehensionTotal: 3,
        classLevel: "class_3",
      });
      await db.insert(schema.readingAttempts).values({
        id: stableUuid(`ra:ammu:${idx}`),
        orgId: gowdaOrgId,
        childId: ammuId,
        passageId: knPassages[idx % knPassages.length]?.id ?? null,
        mode: "buddy",
        startedAt: daysAgo(c.days),
        seconds: c.secs,
        wordsAttempted: c.words,
        errors,
        wcpm: scored.wcpm,
        accuracy: scored.accuracy,
        comprehensionCorrect: c.comp,
        comprehensionTotal: 3,
        band: scored.band,
        assessedBy: parentId,
      });
    }

    // Chinnu's reading check
    const chinnuScored = scoreReadingCheck({
      wordsAttempted: 28,
      errors: [{ wordIndex: 4, kind: "misread" }, { wordIndex: 12, kind: "skipped" }],
      seconds: 54,
      comprehensionCorrect: 2,
      comprehensionTotal: 3,
      classLevel: "class_1",
    });
    await db.insert(schema.readingAttempts).values({
      id: stableUuid("ra:chinnu:0"),
      orgId: gowdaOrgId,
      childId: chinnuId,
      passageId: enPassages[3]?.id ?? null,
      mode: "buddy",
      startedAt: daysAgo(6),
      seconds: 54,
      wordsAttempted: 28,
      errors: [{ wordIndex: 4, kind: "misread" }, { wordIndex: 12, kind: "skipped" }],
      wcpm: chinnuScored.wcpm,
      accuracy: chinnuScored.accuracy,
      comprehensionCorrect: 2,
      comprehensionTotal: 3,
      band: chinnuScored.band,
      assessedBy: parentId,
    });

    // Stickers
    for (const key of ["mango", "kite", "lamp", "parrot"]) {
      await db.insert(schema.stickers).values({
        id: stableUuid(`stk:ammu:${key}`),
        orgId: gowdaOrgId,
        childId: ammuId,
        stickerKey: key,
        earnedAt: daysAgo(3),
      });
    }
    for (const key of ["bus", "cow"]) {
      await db.insert(schema.stickers).values({
        id: stableUuid(`stk:chinnu:${key}`),
        orgId: gowdaOrgId,
        childId: chinnuId,
        stickerKey: key,
        earnedAt: daysAgo(2),
      });
    }

    await db.insert(schema.notifications).values({
      id: stableUuid("notif:gowda:1"),
      orgId: gowdaOrgId,
      userId: parentId,
      title: "Weekly reading summary ready",
      body: "Ammu reached the Meeting band (68 WCPM) in Kannada this week. Chinnu completed 4 sessions.",
    });
  }

  // ============================================================================
  // ORG 2: THE SHARMA FAMILY, BENGALURU
  // ============================================================================
  if (demoOrgIds.includes(sharmaOrgId)) {
    const parentId = demoUsers[1].id;
    await db.insert(schema.organizations).values({
      id: sharmaOrgId,
      kind: "family",
      name: "The Sharma family",
      district: "Bengaluru",
      languages: ["hi", "en"],
      settings: { ...defaultSettings, recordingOptIn: true },
      isDemo: true,
    });
    await db.insert(schema.memberships).values({
      id: stableUuid("mem:sharma"),
      orgId: sharmaOrgId,
      userId: parentId,
      role: "parent",
      status: "active",
    });
    await seedIntegrations(sharmaOrgId);

    const gvId = stableUuid("gv:sharma");
    await db.insert(schema.guardianVerifications).values({
      id: gvId,
      userId: parentId,
      orgId: sharmaOrgId,
      method: "declared_details_with_otp_simulated",
      verifiedAt: daysAgo(22),
      reference: "OTP-SIM-BLR-3319",
    });

    const goluId = stableUuid("child:golu");
    const goluConsentId = stableUuid("consent:golu");
    await db.insert(schema.consents).values({
      id: goluConsentId,
      orgId: sharmaOrgId,
      childId: goluId,
      guardianUserId: parentId,
      verificationId: gvId,
      noticeVersion: NOTICE_VERSION,
      language: "hi",
      purposes: { learningRecord: true, optionalRecordings: true, schoolSharing: false },
      givenAt: daysAgo(21),
    });

    await db.insert(schema.children).values({
      id: goluId,
      orgId: sharmaOrgId,
      nickname: "Golu",
      avatarKey: "kite",
      ageBand: 7,
      classLevel: "class_2",
      homeLanguage: "hi",
      learningLanguage: "en",
      placementDone: true,
      consentId: goluConsentId,
    });

    for (let w = 0; w < 3; w++) {
      await db.insert(schema.playSessions).values({
        id: stableUuid(`sess:golu:${w}`),
        orgId: sharmaOrgId,
        childId: goluId,
        startedAt: daysAgo((2 - w) * 7 + 1),
        endedAt: daysAgo((2 - w) * 7 + 1),
        durationSeconds: 840,
        deviceMode: "home",
        activities: ["letters", "words", "story", "numbers"],
      });
    }

    for (let i = 0; i < 12; i++) {
      const sk = enSkills[i];
      if (!sk) continue;
      await db.insert(schema.skillStates).values({
        id: stableUuid(`ss:golu:${sk.code}`),
        orgId: sharmaOrgId,
        childId: goluId,
        skillId: sk.id,
        pKnown: i < 5 ? 0.95 : 0.72,
        status: i < 5 ? "secure" : "nearly",
        lastSeenAt: daysAgo(2),
        nextReviewAt: daysFromNow(2),
        leitnerBox: i < 5 ? 4 : 2,
      });
    }

    const raId = stableUuid("ra:golu:0");
    const goluScored = scoreReadingCheck({
      wordsAttempted: 38,
      errors: [{ wordIndex: 6, kind: "misread" }, { wordIndex: 19, kind: "misread" }],
      seconds: 56,
      comprehensionCorrect: 3,
      comprehensionTotal: 3,
      classLevel: "class_2",
    });
    await db.insert(schema.readingAttempts).values({
      id: raId,
      orgId: sharmaOrgId,
      childId: goluId,
      passageId: enPassages[6]?.id ?? null,
      mode: "buddy",
      startedAt: daysAgo(4),
      seconds: 56,
      wordsAttempted: 38,
      errors: [{ wordIndex: 6, kind: "misread" }, { wordIndex: 19, kind: "misread" }],
      wcpm: goluScored.wcpm,
      accuracy: goluScored.accuracy,
      comprehensionCorrect: 3,
      comprehensionTotal: 3,
      band: goluScored.band,
      assessedBy: parentId,
    });

    // One opted-in encrypted recording expiring in 26 days
    await db.insert(schema.recordings).values({
      id: stableUuid("rec:golu:0"),
      orgId: sharmaOrgId,
      childId: goluId,
      readingAttemptId: raId,
      filePathEnc: "private/recordings/demo-golu-encrypted.enc",
      expiresAt: daysFromNow(26),
    });
  }

  // ============================================================================
  // ORG 3: SAHYADRI PUBLIC SCHOOL, HASSAN (DEMO)
  // ============================================================================
  if (demoOrgIds.includes(schoolOrgId)) {
    const teacherId = demoUsers[2].id;
    const schoolAdminId = demoUsers[3].id;

    await db.insert(schema.organizations).values({
      id: schoolOrgId,
      kind: "school",
      name: "Sahyadri Public School, Hassan (demo)",
      district: "Hassan",
      languages: ["kn", "en", "hi"],
      settings: defaultSettings,
      isDemo: true,
    });
    await db.insert(schema.memberships).values([
      {
        id: stableUuid("mem:sahyadri:teacher"),
        orgId: schoolOrgId,
        userId: teacherId,
        role: "teacher",
        status: "active",
      },
      {
        id: stableUuid("mem:sahyadri:admin"),
        orgId: schoolOrgId,
        userId: schoolAdminId,
        role: "school_admin",
        status: "active",
      },
    ]);
    await seedIntegrations(schoolOrgId);

    const class2Id = stableUuid("class:sahyadri:2a");
    await db.insert(schema.classes).values({
      id: class2Id,
      orgId: schoolOrgId,
      name: "Class 2 — Kannada & Reading",
      classLevel: "class_2",
      teacherId,
      language: "kn",
    });

    const nicknames = [
      "Aarav", "Anvi", "Bhoomi", "Charan", "Diya", "Eshan", "Gagana", "Harsha",
      "Isha", "Jeevan", "Kavya", "Likhith", "Manvi", "Nikhil", "Oviya", "Pranav",
      "Riya", "Sanvi", "Tanvi", "Uday", "Vanya", "Yash", "Zoya", "Kiran",
    ];

    const schoolGvId = stableUuid("gv:sahyadri:parents");
    await db.insert(schema.guardianVerifications).values({
      id: schoolGvId,
      userId: schoolAdminId,
      orgId: schoolOrgId,
      method: "declared_details_with_otp_simulated",
      verifiedAt: daysAgo(45),
      reference: "SCHOOL-CONSENT-BATCH-01",
    });

    // 24 consented children with 2 rounds of reading checks
    for (let i = 0; i < nicknames.length; i++) {
      const childId = stableUuid(`child:sahyadri:${i}`);
      const consentId = stableUuid(`consent:sahyadri:${i}`);
      await db.insert(schema.consents).values({
        id: consentId,
        orgId: schoolOrgId,
        childId,
        guardianUserId: schoolAdminId,
        verificationId: schoolGvId,
        noticeVersion: NOTICE_VERSION,
        language: "kn",
        purposes: { learningRecord: true, optionalRecordings: false, schoolSharing: true },
        givenAt: daysAgo(40),
      });

      await db.insert(schema.children).values({
        id: childId,
        orgId: schoolOrgId,
        nickname: nicknames[i],
        avatarKey: AVATAR_KEYS[i % AVATAR_KEYS.length],
        ageBand: 7,
        classLevel: "class_2",
        homeLanguage: "kn",
        learningLanguage: "kn",
        placementDone: true,
        consentId,
      });

      await db.insert(schema.classMembers).values({
        id: stableUuid(`cm:sahyadri:${i}`),
        orgId: schoolOrgId,
        classId: class2Id,
        childId,
        consentId,
      });

      // Round 1 & Round 2 reading checks
      const r1Words = 18 + (i % 28);
      const r2Words = Math.min(54, r1Words + 6 + (i % 5));
      for (const [roundIdx, words, days] of [
        [0, r1Words, 30],
        [1, r2Words, 5],
      ] as const) {
        const errCount = Math.max(0, 4 - (i % 5));
        const errors = Array.from({ length: errCount }, (_, e) => ({
          wordIndex: e * 4 + 1,
          kind: "misread" as const,
        }));
        const scored = scoreReadingCheck({
          wordsAttempted: words,
          errors,
          seconds: 55,
          comprehensionCorrect: words > 30 ? 3 : 2,
          comprehensionTotal: 3,
          classLevel: "class_2",
        });
        await db.insert(schema.readingAttempts).values({
          id: stableUuid(`ra:sahyadri:${i}:r${roundIdx}`),
          orgId: schoolOrgId,
          childId,
          passageId: knPassages[6 + (roundIdx % 3)]?.id ?? null,
          mode: "buddy",
          startedAt: daysAgo(days),
          seconds: 55,
          wordsAttempted: words,
          errors,
          wcpm: scored.wcpm,
          accuracy: scored.accuracy,
          comprehensionCorrect: words > 30 ? 3 : 2,
          comprehensionTotal: 3,
          band: scored.band,
          assessedBy: teacherId,
        });
      }
    }

    // 4 pending consent requests (total 28 class roster: 24 consented + 4 pending)
    const pendingNames = ["Rohan", "Sinchana", "Tejas", "Varsha"];
    for (let p = 0; p < pendingNames.length; p++) {
      const plainToken = `demo-consent-sahyadri-${p + 1}`;
      await db.insert(schema.consentRequests).values({
        id: stableUuid(`creq:sahyadri:${p}`),
        orgId: schoolOrgId,
        classId: class2Id,
        childNickname: pendingNames[p],
        ageBand: 7,
        homeLanguage: "kn",
        parentContactEnc: `+91 90000 0410${p}`,
        tokenHash: sha256(plainToken),
        demoPlainToken: plainToken,
        status: "pending",
        remindersSent: 1,
        lastReminderAt: daysAgo(2),
      });
    }

    // Assignments
    await db.insert(schema.assignments).values([
      {
        id: stableUuid("asgn:sahyadri:1"),
        orgId: schoolOrgId,
        classId: class2Id,
        storyId: stories.find((s) => s.language === "kn" && s.level === 2)?.id ?? null,
        title: "Read 'ಕೆಂಪು ಬಸ್ಸು' with a parent",
        dueOn: daysFromNow(5).toISOString().slice(0, 10),
        createdBy: teacherId,
      },
      {
        id: stableUuid("asgn:sahyadri:2"),
        orgId: schoolOrgId,
        classId: class2Id,
        skillId: knSkills[15]?.id ?? null,
        title: "Practise ಕಾಗುಣಿತ vowel signs",
        dueOn: daysFromNow(7).toISOString().slice(0, 10),
        createdBy: teacherId,
      },
    ]);

    await db.insert(schema.outbox).values({
      id: stableUuid("outbox:sahyadri:1"),
      orgId: schoolOrgId,
      channel: "whatsapp",
      recipientMasked: "+91 90000 04100",
      subject: "Parent consent request — Sahyadri Public School (demo)",
      body: "Demo mode: Consent link /consent/demo-consent-sahyadri-1 for Rohan (Class 2).",
      simulated: true,
    });
  }

  // Initial job run log
  if (!onlyOrgId) {
    await db
      .insert(schema.jobRuns)
      .values({
        id: stableUuid("job:initial:seed"),
        jobName: "seed_bootstrap",
        status: "succeeded",
        summary: `Seeded ${skills.length} skills, ${items.length} items, ${stories.length} stories, ${passages.length} passages, and 3 demo organisations.`,
        startedAt: new Date(),
        finishedAt: new Date(),
      })
      .onDuplicateKeyUpdate({ set: { finishedAt: new Date() } });
  }

  return {
    skillsCount: skills.length,
    itemsCount: items.length,
    storiesCount: stories.length,
    passagesCount: passages.length,
  };
}

// Run when executed directly via tsx server/src/db/seed.ts
if (process.argv[1]?.endsWith("seed.ts")) {
  seedDatabase()
    .then((stats) => {
      console.log("[Seed] Completed:", stats);
      return closeDb();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("[Seed] Failed:", err);
      process.exit(1);
    });
}
