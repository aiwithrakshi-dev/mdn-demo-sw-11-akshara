// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import type { ClassLevel, LanguageCode, TargetBand } from "./constants";

export interface ReadingErrorItem {
  wordIndex: number;
  kind: "misread" | "skipped" | "inserted";
  selfCorrected?: boolean;
  spoken?: string;
  expected?: string;
}

export interface LakshyaRange {
  wcpmLow: number;
  wcpmHigh: number;
  minComprehensionRatio?: number;
}

export const DEFAULT_LAKSHYA_WCPM: Record<ClassLevel, LakshyaRange> = {
  balvatika: { wcpmLow: 10, wcpmHigh: 20, minComprehensionRatio: 0.5 },
  class_1: { wcpmLow: 20, wcpmHigh: 35, minComprehensionRatio: 0.6 },
  class_2: { wcpmLow: 30, wcpmHigh: 45, minComprehensionRatio: 0.66 },
  class_3: { wcpmLow: 60, wcpmHigh: 75, minComprehensionRatio: 0.75 },
};

export interface ReadingScore {
  wcpm: number;
  accuracy: number;
  comprehensionRatio: number;
  band: TargetBand;
  validDuration: boolean;
}

/**
 * Computes WCPM = (wordsAttempted - unCorrectedErrors) / minutes
 * Accuracy = correct / wordsAttempted
 * Compares against NIPUN Bharat Lakshya target range.
 */
export function scoreReadingCheck(input: {
  wordsAttempted: number;
  errors: ReadingErrorItem[];
  seconds: number;
  comprehensionCorrect: number;
  comprehensionTotal: number;
  classLevel: ClassLevel;
  targetOverride?: LakshyaRange;
}): ReadingScore {
  const safeSeconds = Math.max(1, Math.min(600, input.seconds));
  const validDuration = input.seconds >= 30 && input.seconds <= 60;
  const minutes = safeSeconds / 60;
  const attempted = Math.max(0, input.wordsAttempted);

  // Self-corrected errors do not count against final accuracy/WCPM
  const countedErrors = input.errors.filter((e) => !e.selfCorrected).length;
  const correctWords = Math.max(0, attempted - countedErrors);

  const wcpm = attempted > 0 ? Math.round((correctWords / minutes) * 10) / 10 : 0;
  const accuracy = attempted > 0 ? Math.round((correctWords / attempted) * 1000) / 1000 : 0;
  const comprehensionRatio =
    input.comprehensionTotal > 0
      ? Math.round((input.comprehensionCorrect / input.comprehensionTotal) * 1000) / 1000
      : 1;

  const target = input.targetOverride ?? DEFAULT_LAKSHYA_WCPM[input.classLevel];
  const minComp = target.minComprehensionRatio ?? 0.66;

  let band: TargetBand;
  if (wcpm >= target.wcpmHigh && accuracy >= 0.92 && comprehensionRatio >= minComp) {
    band = "above";
  } else if (wcpm >= target.wcpmLow && accuracy >= 0.85 && comprehensionRatio >= minComp) {
    band = "meeting";
  } else if (wcpm >= target.wcpmLow * 0.65 && accuracy >= 0.72) {
    band = "approaching";
  } else {
    band = "beginning";
  }

  return {
    wcpm,
    accuracy,
    comprehensionRatio,
    band,
    validDuration,
  };
}

/**
 * Normalize punctuation and common child-speech variants across Kannada, Hindi, and English.
 */
export function normalizeWord(word: string, language: LanguageCode): string {
  const cleaned = word
    .toLowerCase()
    .replace(/[.,!?;:"'()\-–—।॥]/g, "")
    .trim();

  if (language === "en") {
    return cleaned.replace(/ph/g, "f").replace(/ck/g, "k").replace(/(.)\1+/g, "$1");
  }
  if (language === "hi") {
    // Tolerate common child chandrabindu/anusvara & nukta variations
    return cleaned
      .replace(/ँ/g, "ं")
      .replace(/क़/g, "क")
      .replace(/ख़/g, "ख")
      .replace(/ग़/g, "ग")
      .replace(/ज़/g, "ज")
      .replace(/फ़/g, "फ")
      .replace(/ड़/g, "ड")
      .replace(/ढ़/g, "ढ");
  }
  // Kannada: tolerate common anusvara/short-long vowel slight drift in speech recognition
  return cleaned.replace(/ೀ/g, "ಿ").replace(/ೂ/g, "ು").replace(/ೇ/g, "ೆ").replace(/ೋ/g, "ೊ");
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export function wordsMatchTolerantly(expected: string, spoken: string, language: LanguageCode): boolean {
  const a = normalizeWord(expected, language);
  const b = normalizeWord(spoken, language);
  if (!a || !b) return false;
  if (a === b) return true;
  const maxDist = a.length <= 3 ? 1 : Math.floor(a.length * 0.34);
  return levenshtein(a, b) <= maxDist;
}

/**
 * Aligns recognized speech words against a known passage with tolerant matching.
 * Returns proposed errors for adult confirmation (never auto-saved without adult review).
 */
export function alignSpokenToPassage(
  passageText: string,
  spokenText: string,
  language: LanguageCode
): {
  wordsAttempted: number;
  proposedErrors: ReadingErrorItem[];
} {
  const expectedWords = passageText.trim().split(/\s+/).filter(Boolean);
  const spokenWords = spokenText.trim().split(/\s+/).filter(Boolean);

  if (expectedWords.length === 0) {
    return { wordsAttempted: 0, proposedErrors: [] };
  }

  const proposedErrors: ReadingErrorItem[] = [];
  let eIdx = 0;
  let sIdx = 0;

  while (eIdx < expectedWords.length && sIdx < spokenWords.length) {
    if (wordsMatchTolerantly(expectedWords[eIdx], spokenWords[sIdx], language)) {
      eIdx++;
      sIdx++;
      continue;
    }

    // Look ahead 1 word in expected (skipped word)
    if (
      eIdx + 1 < expectedWords.length &&
      wordsMatchTolerantly(expectedWords[eIdx + 1], spokenWords[sIdx], language)
    ) {
      proposedErrors.push({
        wordIndex: eIdx,
        kind: "skipped",
        expected: expectedWords[eIdx],
      });
      eIdx++;
      continue;
    }

    // Look ahead 1 word in spoken (inserted word)
    if (
      sIdx + 1 < spokenWords.length &&
      wordsMatchTolerantly(expectedWords[eIdx], spokenWords[sIdx + 1], language)
    ) {
      proposedErrors.push({
        wordIndex: eIdx,
        kind: "inserted",
        spoken: spokenWords[sIdx],
        expected: expectedWords[eIdx],
      });
      sIdx++;
      continue;
    }

    // Otherwise misread
    proposedErrors.push({
      wordIndex: eIdx,
      kind: "misread",
      expected: expectedWords[eIdx],
      spoken: spokenWords[sIdx],
    });
    eIdx++;
    sIdx++;
  }

  const wordsAttempted = Math.min(expectedWords.length, Math.max(eIdx, spokenWords.length));
  return { wordsAttempted, proposedErrors };
}

/**
 * Estimate word timing map (ms per word) from syllable/grapheme counts
 * used when speechSynthesis does not emit word boundary events.
 */
export function estimateWordTimingMap(text: string, wpm = 75): Array<{ word: string; startMs: number; endMs: number }> {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const baseMsPerWord = Math.round((60 * 1000) / Math.max(40, wpm));
  let cursor = 0;
  return words.map((word) => {
    const weight = Math.max(0.7, Math.min(1.8, word.length / 4));
    const duration = Math.round(baseMsPerWord * weight);
    const entry = { word, startMs: cursor, endMs: cursor + duration };
    cursor += duration;
    return entry;
  });
}
