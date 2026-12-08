// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import type { LanguageCode, MasteryStatus, SkillDomain } from "./constants";
import { isDueForReview } from "./leitner";

export interface SkillNode {
  id: string;
  code: string;
  language: LanguageCode;
  domain: SkillDomain;
  title: string;
  prerequisites: string[];
  level: number;
}

export interface SkillStateRecord {
  skillId: string;
  pKnown: number;
  status: MasteryStatus;
  nextReviewAt: string | Date | null;
  leitnerBox: number;
}

export interface DailyPathStep {
  stepIndex: number;
  kind: "letters" | "trace" | "words" | "story" | "numbers" | "review";
  title: string;
  route: string;
  skillId?: string;
  storyId?: string;
  gameId?: string;
  completed?: boolean;
}

/**
 * Generates 4–5 short daily practice steps for the child's home path:
 * 1. Next unmastered letter/word skill whose prerequisites are Nearly or Secure
 * 2. Tracing practice for that skill
 * 3. Due spaced-repetition review (if any) OR word builder
 * 4. An approved decodable story at the child's current level
 * 5. A numeracy game
 */
export function buildDailyHomePath(input: {
  childId: string;
  skills: SkillNode[];
  states: SkillStateRecord[];
  approvedStories: Array<{ id: string; title: string; level: number }>;
  now?: Date;
}): DailyPathStep[] {
  const now = input.now ?? new Date();
  const stateMap = new Map(input.states.map((s) => [s.skillId, s]));

  const isPrereqMet = (prereqCode: string) => {
    const skill = input.skills.find((sk) => sk.code === prereqCode || sk.id === prereqCode);
    if (!skill) return true;
    const st = stateMap.get(skill.id);
    return st?.status === "nearly" || st?.status === "secure";
  };

  // 1. Find next new literacy skill whose prerequisites are met
  const literacySkills = input.skills
    .filter((s) => s.domain === "letters" || s.domain === "vowel_signs" || s.domain === "words")
    .sort((a, b) => a.level - b.level);

  const nextSkill =
    literacySkills.find((s) => {
      const st = stateMap.get(s.id);
      const notMastered = !st || st.status === "not_started" || st.status === "learning";
      return notMastered && s.prerequisites.every(isPrereqMet);
    }) ?? literacySkills[0];

  // 2. Check due reviews
  const dueReviews = input.states.filter((st) => isDueForReview(st.nextReviewAt, now));

  // 3. Pick a story matching the child's estimated level
  const masteredCount = input.states.filter((s) => s.status === "secure" || s.status === "nearly").length;
  const targetStoryLevel = Math.min(6, Math.max(1, Math.ceil((masteredCount + 1) / 6)));
  const story =
    input.approvedStories.find((st) => st.level === targetStoryLevel) ??
    input.approvedStories[0];

  const steps: DailyPathStep[] = [];

  if (nextSkill) {
    steps.push({
      stepIndex: 0,
      kind: nextSkill.domain === "words" ? "words" : "letters",
      title: nextSkill.title,
      route:
        nextSkill.domain === "words"
          ? `/play/${input.childId}/words`
          : `/play/${input.childId}/letters`,
      skillId: nextSkill.id,
    });

    steps.push({
      stepIndex: 1,
      kind: "trace",
      title: `Trace ${nextSkill.title}`,
      route: `/play/${input.childId}/trace/${nextSkill.id}`,
      skillId: nextSkill.id,
    });
  }

  if (dueReviews.length > 0) {
    steps.push({
      stepIndex: steps.length,
      kind: "review",
      title: "Quick review",
      route: `/play/${input.childId}/review`,
    });
  } else {
    steps.push({
      stepIndex: steps.length,
      kind: "words",
      title: "Word builder",
      route: `/play/${input.childId}/words`,
    });
  }

  if (story) {
    steps.push({
      stepIndex: steps.length,
      kind: "story",
      title: story.title,
      route: `/play/${input.childId}/stories/${story.id}`,
      storyId: story.id,
    });
  }

  const games = ["counting", "ten_frame", "place_value", "coins", "number_line", "shapes"];
  const gameId = games[now.getDay() % games.length];
  steps.push({
    stepIndex: steps.length,
    kind: "numbers",
    title: "Number play",
    route: `/play/${input.childId}/numbers/${gameId}`,
    gameId,
  });

  return steps.slice(0, 5);
}

/**
 * Generates plain-language "What to practise next" guidance for parents and teachers.
 */
export function buildPracticeAdvice(
  skills: SkillNode[],
  states: SkillStateRecord[],
  recentErrorCount: number
): string[] {
  const stateMap = new Map(states.map((s) => [s.skillId, s]));
  const advice: string[] = [];

  const nearlySkills = skills
    .filter((s) => stateMap.get(s.id)?.status === "nearly")
    .sort((a, b) => (stateMap.get(a.id)?.pKnown ?? 0) - (stateMap.get(b.id)?.pKnown ?? 0));

  if (nearlySkills.length > 0) {
    advice.push(
      `Almost secure on ${nearlySkills
        .slice(0, 2)
        .map((s) => s.title)
        .join(" and ")} — two short reviews this week will make these steady.`
    );
  }

  const learningSkills = skills.filter((s) => stateMap.get(s.id)?.status === "learning");
  if (learningSkills.length > 0) {
    advice.push(
      `Spend 5 minutes sounding out ${learningSkills[0].title} aloud together before tracing it.`
    );
  }

  if (recentErrorCount >= 4) {
    advice.push(
      "Re-read the same short story twice with the reading ribbon before trying a new level."
    );
  } else {
    advice.push(
      "Keep daily practice to one calm 15-minute sitting and celebrate effort rather than speed."
    );
  }

  return advice.slice(0, 3);
}
