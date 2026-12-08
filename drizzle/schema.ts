import {
  boolean,
  double,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

// ============================================================================
// 1. IDENTITY & TENANCY (ADULTS ONLY)
// ============================================================================

export const users = mysqlTable(
  "users",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    platformRole: mysqlEnum("platform_role", ["none", "content_reviewer", "platform_admin"])
      .default("none")
      .notNull(),
    locale: mysqlEnum("locale", ["en", "kn", "hi"]).default("en").notNull(),
    theme: mysqlEnum("theme", ["light", "dark"]).default("light").notNull(),
    failedLogins: int("failed_logins").default(0).notNull(),
    lockedUntil: timestamp("locked_until"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    emailIdx: uniqueIndex("users_email_uq").on(t.email),
  })
);

export const sessions = mysqlTable(
  "sessions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    ip: varchar("ip", { length: 64 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    tokenIdx: uniqueIndex("sessions_token_hash_uq").on(t.tokenHash),
    userIdx: index("sessions_user_id_idx").on(t.userId),
  })
);

export interface OrgSettings {
  sessionMinutes: number;
  dailyLimitMinutes: number;
  quietHoursStart: string;
  quietHoursEnd: string;
  listeningMode: "buddy" | "auto_confirmed";
  recordingOptIn: boolean;
  recordingRetentionDays: number;
  classAutoListeningEnabled: boolean;
}

export const organizations = mysqlTable("organizations", {
  id: varchar("id", { length: 36 }).primaryKey(),
  kind: mysqlEnum("kind", ["family", "school"]).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  district: varchar("district", { length: 120 }).default("Hassan").notNull(),
  languages: json("languages").$type<string[]>().notNull(),
  settings: json("settings").$type<OrgSettings>().notNull(),
  isDemo: boolean("is_demo").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const memberships = mysqlTable(
  "memberships",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    role: mysqlEnum("role", ["parent", "teacher", "school_admin", "content_reviewer"]).notNull(),
    status: mysqlEnum("status", ["active", "invited", "revoked"]).default("active").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    orgIdx: index("memberships_org_idx").on(t.orgId),
    userIdx: index("memberships_user_idx").on(t.userId),
    orgUserUq: uniqueIndex("memberships_org_user_uq").on(t.orgId, t.userId),
  })
);

export const invites = mysqlTable(
  "invites",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    role: mysqlEnum("role", ["parent", "teacher", "school_admin", "content_reviewer"]).notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),
    createdBy: varchar("created_by", { length: 36 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    tokenIdx: uniqueIndex("invites_token_hash_uq").on(t.tokenHash),
    orgIdx: index("invites_org_idx").on(t.orgId),
  })
);

export const passwordResets = mysqlTable(
  "password_resets",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    tokenIdx: uniqueIndex("password_resets_token_hash_uq").on(t.tokenHash),
  })
);

// ============================================================================
// 2. GUARDIAN VERIFICATION & VERIFIABLE PARENTAL CONSENT
// ============================================================================

export const guardianVerifications = mysqlTable(
  "guardian_verifications",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    method: mysqlEnum("method", [
      "digilocker_token_simulated",
      "declared_details_with_otp_simulated",
    ]).notNull(),
    verifiedAt: timestamp("verified_at").defaultNow().notNull(),
    reference: varchar("reference", { length: 120 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    userIdx: index("gv_user_idx").on(t.userId),
    orgIdx: index("gv_org_idx").on(t.orgId),
  })
);

export interface ConsentPurposes {
  learningRecord: boolean;
  optionalRecordings: boolean;
  schoolSharing: boolean;
}

export const consents = mysqlTable(
  "consents",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    childId: varchar("child_id", { length: 36 }),
    guardianUserId: varchar("guardian_user_id", { length: 36 }).notNull(),
    verificationId: varchar("verification_id", { length: 36 }).notNull(),
    noticeVersion: varchar("notice_version", { length: 32 }).notNull(),
    language: mysqlEnum("language", ["en", "kn", "hi"]).default("en").notNull(),
    purposes: json("purposes").$type<ConsentPurposes>().notNull(),
    givenAt: timestamp("given_at").defaultNow().notNull(),
    withdrawnAt: timestamp("withdrawn_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    orgIdx: index("consents_org_idx").on(t.orgId),
    childIdx: index("consents_child_idx").on(t.childId),
  })
);

export const consentRequests = mysqlTable(
  "consent_requests",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    classId: varchar("class_id", { length: 36 }).notNull(),
    childNickname: varchar("child_nickname", { length: 48 }).notNull(),
    ageBand: int("age_band").default(7).notNull(),
    homeLanguage: mysqlEnum("home_language", ["en", "kn", "hi"]).default("kn").notNull(),
    parentContactEnc: varchar("parent_contact_enc", { length: 255 }).notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    demoPlainToken: varchar("demo_plain_token", { length: 96 }),
    status: mysqlEnum("status", ["pending", "consented", "declined", "expired"])
      .default("pending")
      .notNull(),
    remindersSent: int("reminders_sent").default(0).notNull(),
    lastReminderAt: timestamp("last_reminder_at"),
    consentId: varchar("consent_id", { length: 36 }),
    childId: varchar("child_id", { length: 36 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    orgIdx: index("consent_req_org_idx").on(t.orgId),
    tokenIdx: uniqueIndex("consent_req_token_uq").on(t.tokenHash),
  })
);

// ============================================================================
// 3. CHILDREN & CLASSES (STRICT DATA MINIMIZATION)
// ============================================================================

export const children = mysqlTable(
  "children",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    nickname: varchar("nickname", { length: 48 }).notNull(),
    avatarKey: varchar("avatar_key", { length: 32 }).notNull(),
    ageBand: int("age_band").notNull(),
    classLevel: mysqlEnum("class_level", ["balvatika", "class_1", "class_2", "class_3"]).notNull(),
    homeLanguage: mysqlEnum("home_language", ["en", "kn", "hi"]).notNull(),
    learningLanguage: mysqlEnum("learning_language", ["en", "kn", "hi"]).notNull(),
    placementDone: boolean("placement_done").default(false).notNull(),
    consentId: varchar("consent_id", { length: 36 }).notNull(),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    orgIdx: index("children_org_idx").on(t.orgId),
  })
);

export const classes = mysqlTable(
  "classes",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    classLevel: mysqlEnum("class_level", ["balvatika", "class_1", "class_2", "class_3"]).notNull(),
    teacherId: varchar("teacher_id", { length: 36 }).notNull(),
    language: mysqlEnum("language", ["en", "kn", "hi"]).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    orgIdx: index("classes_org_idx").on(t.orgId),
    teacherIdx: index("classes_teacher_idx").on(t.teacherId),
  })
);

export const classMembers = mysqlTable(
  "class_members",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    classId: varchar("class_id", { length: 36 }).notNull(),
    childId: varchar("child_id", { length: 36 }).notNull(),
    consentId: varchar("consent_id", { length: 36 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    orgIdx: index("class_members_org_idx").on(t.orgId),
    classIdx: index("class_members_class_idx").on(t.classId),
    childIdx: index("class_members_child_idx").on(t.childId),
  })
);

// ============================================================================
// 4. CURRICULUM (GLOBAL, NO ORG_ID)
// ============================================================================

export const skills = mysqlTable(
  "skills",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    code: varchar("code", { length: 64 }).notNull(),
    language: mysqlEnum("language", ["en", "kn", "hi"]).notNull(),
    domain: mysqlEnum("domain", [
      "letters",
      "vowel_signs",
      "words",
      "reading",
      "numbers",
      "operations",
      "shapes",
      "money",
    ]).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    symbol: varchar("symbol", { length: 32 }).notNull(),
    prerequisites: json("prerequisites").$type<string[]>().notNull(),
    bktParams: json("bkt_params")
      .$type<{ pInit: number; pLearn: number; pSlip: number; pGuess: number }>()
      .notNull(),
    level: int("level").default(1).notNull(),
    reviewNote: varchar("review_note", { length: 120 })
      .default("Sample curriculum, needs educator review")
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    codeUq: uniqueIndex("skills_code_uq").on(t.code),
    langDomainIdx: index("skills_lang_domain_idx").on(t.language, t.domain),
  })
);

export const items = mysqlTable(
  "items",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    skillId: varchar("skill_id", { length: 36 }).notNull(),
    kind: mysqlEnum("kind", [
      "letter_sound",
      "trace",
      "word",
      "word_build",
      "picture_choice",
      "count",
      "number_line",
      "place_value",
      "ten_frame",
      "coins",
      "shape",
    ]).notNull(),
    payload: json("payload").$type<Record<string, unknown>>().notNull(),
    audioText: varchar("audio_text", { length: 240 }).notNull(),
    illustrationKey: varchar("illustration_key", { length: 48 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    skillIdx: index("items_skill_idx").on(t.skillId),
  })
);

export interface StoryPageData {
  text: string;
  illustrationKey: string;
  timingMs?: number[];
}

export interface StoryQuestionData {
  prompt: string;
  options: Array<{ label: string; illustrationKey: string; isCorrect: boolean }>;
}

export const stories = mysqlTable(
  "stories",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    language: mysqlEnum("language", ["en", "kn", "hi"]).notNull(),
    level: int("level").notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    topic: varchar("topic", { length: 48 }).default("animals").notNull(),
    pages: json("pages").$type<StoryPageData[]>().notNull(),
    words: json("words").$type<string[]>().notNull(),
    lettersUsed: json("letters_used").$type<string[]>().notNull(),
    questions: json("questions").$type<StoryQuestionData[]>().notNull(),
    decodabilityScore: double("decodability_score").default(0.95).notNull(),
    source: mysqlEnum("source", ["seed", "llm_proposed", "reviewer"]).default("seed").notNull(),
    status: mysqlEnum("status", ["draft", "in_review", "approved", "retired"])
      .default("approved")
      .notNull(),
    reviewNotes: text("review_notes"),
    reviewedBy: varchar("reviewed_by", { length: 36 }),
    reviewedAt: timestamp("reviewed_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    langLevelIdx: index("stories_lang_level_idx").on(t.language, t.level),
    statusIdx: index("stories_status_idx").on(t.status),
  })
);

export const passages = mysqlTable(
  "passages",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    language: mysqlEnum("language", ["en", "kn", "hi"]).notNull(),
    classLevel: mysqlEnum("class_level", ["balvatika", "class_1", "class_2", "class_3"]).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    text: text("text").notNull(),
    wordCount: int("word_count").notNull(),
    questions: json("questions").$type<StoryQuestionData[]>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    langClassIdx: index("passages_lang_class_idx").on(t.language, t.classLevel),
  })
);

export const lakshyaTargets = mysqlTable("lakshya_targets", {
  id: varchar("id", { length: 36 }).primaryKey(),
  classLevel: mysqlEnum("class_level", ["balvatika", "class_1", "class_2", "class_3"]).notNull(),
  domain: mysqlEnum("domain", ["literacy", "numeracy"]).notNull(),
  description: text("description").notNull(),
  wcpmLow: int("wcpm_low"),
  wcpmHigh: int("wcpm_high"),
  source: varchar("source", { length: 240 }).notNull(),
  verifyNote: varchar("verify_note", { length: 240 })
    .default("Check the current NIPUN Bharat Lakshya document for state updates.")
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================================================
// 5. LEARNING RECORD (TENANT-SCOPED BY ORG_ID)
// ============================================================================

export const playSessions = mysqlTable(
  "play_sessions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    childId: varchar("child_id", { length: 36 }).notNull(),
    startedAt: timestamp("started_at").defaultNow().notNull(),
    endedAt: timestamp("ended_at"),
    durationSeconds: int("duration_seconds").default(0).notNull(),
    deviceMode: mysqlEnum("device_mode", ["home", "class"]).default("home").notNull(),
    activities: json("activities").$type<string[]>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    orgIdx: index("play_sessions_org_idx").on(t.orgId),
    childIdx: index("play_sessions_child_idx").on(t.childId),
  })
);

export const attempts = mysqlTable(
  "attempts",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    sessionId: varchar("session_id", { length: 36 }),
    childId: varchar("child_id", { length: 36 }).notNull(),
    skillId: varchar("skill_id", { length: 36 }).notNull(),
    itemId: varchar("item_id", { length: 36 }),
    result: mysqlEnum("result", ["correct", "not_yet", "skipped"]).notNull(),
    tries: int("tries").default(1).notNull(),
    ms: int("ms").default(2000).notNull(),
    createdOffline: boolean("created_offline").default(false).notNull(),
    clientUuid: varchar("client_uuid", { length: 64 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    clientUuidUq: uniqueIndex("attempts_client_uuid_uq").on(t.clientUuid),
    orgIdx: index("attempts_org_idx").on(t.orgId),
    childIdx: index("attempts_child_idx").on(t.childId),
  })
);

export const skillStates = mysqlTable(
  "skill_states",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    childId: varchar("child_id", { length: 36 }).notNull(),
    skillId: varchar("skill_id", { length: 36 }).notNull(),
    pKnown: double("p_known").default(0.15).notNull(),
    status: mysqlEnum("status", ["not_started", "learning", "nearly", "secure"])
      .default("not_started")
      .notNull(),
    lastSeenAt: timestamp("last_seen_at"),
    nextReviewAt: timestamp("next_review_at"),
    leitnerBox: int("leitner_box").default(1).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    childSkillUq: uniqueIndex("skill_states_child_skill_uq").on(t.childId, t.skillId),
    orgIdx: index("skill_states_org_idx").on(t.orgId),
  })
);

export const readingAttempts = mysqlTable(
  "reading_attempts",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    childId: varchar("child_id", { length: 36 }).notNull(),
    storyId: varchar("story_id", { length: 36 }),
    passageId: varchar("passage_id", { length: 36 }),
    mode: mysqlEnum("mode", ["buddy", "auto_confirmed", "simulated"]).default("buddy").notNull(),
    startedAt: timestamp("started_at").defaultNow().notNull(),
    seconds: int("seconds").notNull(),
    wordsAttempted: int("words_attempted").notNull(),
    errors: json("errors")
      .$type<Array<{ wordIndex: number; kind: "misread" | "skipped" | "inserted"; selfCorrected?: boolean }>>()
      .notNull(),
    wcpm: double("wcpm").notNull(),
    accuracy: double("accuracy").notNull(),
    comprehensionCorrect: int("comprehension_correct").default(0).notNull(),
    comprehensionTotal: int("comprehension_total").default(0).notNull(),
    band: mysqlEnum("band", ["beginning", "approaching", "meeting", "above"]).notNull(),
    assessedBy: varchar("assessed_by", { length: 36 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    orgIdx: index("reading_attempts_org_idx").on(t.orgId),
    childIdx: index("reading_attempts_child_idx").on(t.childId),
  })
);

export const recordings = mysqlTable(
  "recordings",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    childId: varchar("child_id", { length: 36 }).notNull(),
    readingAttemptId: varchar("reading_attempt_id", { length: 36 }).notNull(),
    filePathEnc: varchar("file_path_enc", { length: 255 }).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    orgIdx: index("recordings_org_idx").on(t.orgId),
    childIdx: index("recordings_child_idx").on(t.childId),
  })
);

export const stickers = mysqlTable(
  "stickers",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    childId: varchar("child_id", { length: 36 }).notNull(),
    stickerKey: varchar("sticker_key", { length: 48 }).notNull(),
    earnedAt: timestamp("earned_at").defaultNow().notNull(),
  },
  (t) => ({
    orgIdx: index("stickers_org_idx").on(t.orgId),
    childIdx: index("stickers_child_idx").on(t.childId),
  })
);

export const assignments = mysqlTable(
  "assignments",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    classId: varchar("class_id", { length: 36 }),
    childId: varchar("child_id", { length: 36 }),
    storyId: varchar("story_id", { length: 36 }),
    skillId: varchar("skill_id", { length: 36 }),
    title: varchar("title", { length: 160 }).notNull(),
    dueOn: varchar("due_on", { length: 20 }).notNull(),
    createdBy: varchar("created_by", { length: 36 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    orgIdx: index("assignments_org_idx").on(t.orgId),
  })
);

// ============================================================================
// 6. SYSTEM, SIMULATED INTEGRATIONS, DATA RIGHTS, AUDIT & JOBS
// ============================================================================

export const integrations = mysqlTable(
  "integrations",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    kind: mysqlEnum("kind", ["whatsapp", "sms", "email", "digilocker"]).notNull(),
    status: mysqlEnum("status", ["active", "paused"]).default("active").notNull(),
    simulated: boolean("simulated").default(true).notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    orgIdx: index("integrations_org_idx").on(t.orgId),
  })
);

export const outbox = mysqlTable(
  "outbox",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }),
    channel: mysqlEnum("channel", ["whatsapp", "sms", "email", "digilocker"]).notNull(),
    recipientMasked: varchar("recipient_masked", { length: 160 }).notNull(),
    subject: varchar("subject", { length: 200 }).notNull(),
    body: text("body").notNull(),
    simulated: boolean("simulated").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    orgIdx: index("outbox_org_idx").on(t.orgId),
  })
);

export const dataRequests = mysqlTable(
  "data_requests",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    childId: varchar("child_id", { length: 36 }),
    type: mysqlEnum("type", ["export", "delete"]).notNull(),
    status: mysqlEnum("status", ["pending", "completed"]).default("completed").notNull(),
    completedAt: timestamp("completed_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    orgIdx: index("data_requests_org_idx").on(t.orgId),
  })
);

export const notifications = mysqlTable(
  "notifications",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    body: text("body").notNull(),
    readAt: timestamp("read_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    orgIdx: index("notifications_org_idx").on(t.orgId),
    userIdx: index("notifications_user_idx").on(t.userId),
  })
);

export const auditLog = mysqlTable(
  "audit_log",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }),
    actorUserId: varchar("actor_user_id", { length: 36 }),
    action: varchar("action", { length: 96 }).notNull(),
    targetType: varchar("target_type", { length: 64 }).notNull(),
    targetId: varchar("target_id", { length: 64 }),
    meta: json("meta").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    orgIdx: index("audit_log_org_idx").on(t.orgId),
    actionIdx: index("audit_log_action_idx").on(t.action),
  })
);

export const jobRuns = mysqlTable(
  "job_runs",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    jobName: varchar("job_name", { length: 64 }).notNull(),
    status: mysqlEnum("status", ["running", "succeeded", "failed"]).notNull(),
    summary: text("summary"),
    startedAt: timestamp("started_at").defaultNow().notNull(),
    finishedAt: timestamp("finished_at"),
  },
  (t) => ({
    jobNameIdx: index("job_runs_name_idx").on(t.jobName),
  })
);

export type User = typeof users.$inferSelect;
