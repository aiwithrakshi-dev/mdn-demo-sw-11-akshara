import { describe, expect, it } from "vitest";
import {
  alignSpokenToPassage,
  buildDailyHomePath,
  generateNumeracyQuestion,
  masteryStatusFromProbability,
  scoreReadingCheck,
  spokenNumber,
  updateBkt,
  updateLeitner,
  validateStoryForReview,
} from "../shared/learning";

describe("BKT & Leitner mastery engine", () => {
  it("increases pKnown on correct attempts and reaches secure threshold", () => {
    let p = 0.15;
    for (let i = 0; i < 6; i++) {
      p = updateBkt(p, true);
    }
    expect(p).toBeGreaterThan(0.95);
    expect(masteryStatusFromProbability(p, 6)).toBe("secure");
  });

  it("decreases pKnown gently on not_yet without dropping below floor", () => {
    const p = updateBkt(0.5, false);
    expect(p).toBeLessThan(0.5);
    expect(p).toBeGreaterThan(0.01);
  });

  it("advances and resets Leitner boxes cleanly", () => {
    const now = new Date("2026-06-01T00:00:00Z");
    const up = updateLeitner(1, true, now);
    expect(up.box).toBe(2);
    expect(up.nextReviewAt.getTime()).toBeGreaterThan(now.getTime());
    const down = updateLeitner(4, false, now);
    expect(down.box).toBe(1);
  });
});

describe("Reading fluency, NIPUN Lakshya bands, and tri-lingual aligner", () => {
  it("computes WCPM, accuracy, and NIPUN Lakshya band for Class 2", () => {
    const res = scoreReadingCheck({
      wordsAttempted: 50,
      errors: [
        { wordIndex: 4, kind: "misread", selfCorrected: false },
        { wordIndex: 9, kind: "misread", selfCorrected: true },
      ],
      seconds: 60,
      comprehensionCorrect: 3,
      comprehensionTotal: 3,
      classLevel: "class_2",
    });
    expect(res.wcpm).toBe(49);
    expect(res.accuracy).toBeCloseTo(0.98, 2);
    expect(res.band).toBe("above");
  });

  it("aligns spoken text tolerantly and proposes skipped/misread words", () => {
    const aligned = alignSpokenToPassage("Gini sits by the mango tree", "Gini sits by mango tree", "en");
    expect(aligned.proposedErrors.length).toBeGreaterThanOrEqual(1);
  });
});

describe("Decodability & safety guard", () => {
  it("flags blocklisted unsafe words and validates clean decodable stories", () => {
    const bad = validateStoryForReview({
      title: "Unsafe",
      level: 1,
      topic: "play",
      pages: [{ text: "The monster took a gun and ran away" }],
      allowedLettersOrWords: ["t", "h", "e", "m", "a", "n"],
    });
    expect(bad.passed).toBe(false);
    expect(bad.blocklistHits.length).toBeGreaterThan(0);

    const good = validateStoryForReview({
      title: "Amma",
      level: 1,
      topic: "family",
      pages: [{ text: "am ma am ma am ma am" }],
      allowedLettersOrWords: ["a", "m"],
    });
    expect(good.passed).toBe(true);
    expect(good.decodabilityScore).toBeGreaterThanOrEqual(0.9);
  });
});

describe("Numeracy games & spoken numbers", () => {
  it("generates all 6 numeracy games across 3 difficulty steps in Kannada, Hindi, and English", () => {
    const games = ["counting", "number_line", "place_value", "ten_frame", "coins", "shapes"] as const;
    const langs = ["kn", "hi", "en"] as const;
    for (const g of games) {
      for (const step of [1, 2, 3] as const) {
        for (const lang of langs) {
          const q = generateNumeracyQuestion(g, step, lang, 0);
          expect(q.promptText.length).toBeGreaterThan(0);
          expect(q.spokenPrompt.length).toBeGreaterThan(0);
        }
      }
    }
    expect(spokenNumber(5, "kn")).toContain("ಐದು");
    expect(spokenNumber(5, "hi")).toContain("पाँच");
    expect(spokenNumber(5, "en")).toBe("five");
  });
});

describe("Daily home path planner", () => {
  it("builds a balanced child path", () => {
    const steps = buildDailyHomePath({
      childId: "child-1",
      skills: [
        { id: "sk-1", code: "kn-a", language: "kn", domain: "letters", title: "Letter ಅ", prerequisites: [], level: 1 },
        { id: "sk-2", code: "kn-aa", language: "kn", domain: "letters", title: "Letter ಆ", prerequisites: ["kn-a"], level: 1 },
        { id: "sk-3", code: "kn-num-1", language: "kn", domain: "numbers", title: "Count 1-10", prerequisites: [], level: 1 },
      ],
      states: [
        { skillId: "sk-1", pKnown: 0.96, status: "secure", nextReviewAt: new Date(Date.now() - 86400000), leitnerBox: 2 },
      ],
      approvedStories: [{ id: "st-1", title: "Mango", level: 1 }],
    });
    expect(steps.length).toBeGreaterThanOrEqual(3);
    expect(steps.some((s) => s.kind === "numbers")).toBe(true);
  });
});
