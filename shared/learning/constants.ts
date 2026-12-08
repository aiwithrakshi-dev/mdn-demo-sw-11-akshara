// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
export const APP_NAME = "Akshara" as const;
export const APP_NAME_NATIVE = "ಅಕ್ಷರ · अक्षर" as const;

export type LanguageCode = "kn" | "hi" | "en";
export type ClassLevel = "balvatika" | "class_1" | "class_2" | "class_3";
export type AgeBand = 5 | 6 | 7 | 8 | 9;
export type SkillDomain =
  | "letters"
  | "vowel_signs"
  | "words"
  | "reading"
  | "numbers"
  | "operations"
  | "shapes"
  | "money";

export type MasteryStatus = "not_started" | "learning" | "nearly" | "secure";
export type TargetBand = "beginning" | "approaching" | "meeting" | "above";
export type OrgKind = "family" | "school";
export type MemberRole = "parent" | "teacher" | "school_admin" | "content_reviewer";
export type PlatformRole = "none" | "content_reviewer" | "platform_admin";

export const LANGUAGES: Record<
  LanguageCode,
  { code: LanguageCode; name: string; nativeName: string; bcp47: string; scriptLabel: string }
> = {
  kn: { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", bcp47: "kn-IN", scriptLabel: "ಕಾಗುಣಿತ" },
  hi: { code: "hi", name: "Hindi", nativeName: "हिन्दी", bcp47: "hi-IN", scriptLabel: "बारहखड़ी" },
  en: { code: "en", name: "English", nativeName: "English", bcp47: "en-IN", scriptLabel: "Phonics" },
};

export const CLASS_LEVELS: Record<ClassLevel, { label: string; shortLabel: string; typicalAge: number }> = {
  balvatika: { label: "Balvatika", shortLabel: "BV", typicalAge: 5 },
  class_1: { label: "Class 1", shortLabel: "C1", typicalAge: 6 },
  class_2: { label: "Class 2", shortLabel: "C2", typicalAge: 7 },
  class_3: { label: "Class 3", shortLabel: "C3", typicalAge: 8 },
};

export const MASTERY_THRESHOLDS = {
  learning: 0.4,
  nearly: 0.7,
  secure: 0.95,
} as const;

export const DEFAULT_BKT_PARAMS = {
  pInit: 0.15,
  pLearn: 0.25,
  pSlip: 0.1,
  pGuess: 0.2,
} as const;

export const LEITNER_INTERVAL_DAYS = [1, 2, 4, 7, 14] as const;

export const APPROVED_STORY_TOPICS = [
  "family",
  "food",
  "animals",
  "festivals",
  "school",
  "play",
  "nature",
] as const;

export type StoryTopic = (typeof APPROVED_STORY_TOPICS)[number];

export const STORY_BLOCKLIST = [
  "kill",
  "blood",
  "gun",
  "weapon",
  "hate",
  "stupid",
  "dumb",
  "ugly",
  "die",
  "dead",
  "ghost",
  "monster",
  "buy now",
  "subscribe",
  "click here",
  "password",
  "phone number",
  "address",
];

export const AVATAR_KEYS = [
  "mango",
  "banana",
  "cow",
  "bus",
  "kite",
  "lamp",
  "pot",
  "coconut",
  "auto",
  "parrot",
] as const;

export type AvatarKey = (typeof AVATAR_KEYS)[number];

export const NOTICE_VERSION = "2026-v1";
