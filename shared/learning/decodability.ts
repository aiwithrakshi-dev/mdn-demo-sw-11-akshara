// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import { APPROVED_STORY_TOPICS, STORY_BLOCKLIST, type StoryTopic } from "./constants";

export interface StorySafetyCheck {
  passed: boolean;
  decodabilityScore: number;
  wordCount: number;
  blocklistHits: string[];
  topicValid: boolean;
  reasons: string[];
}

export function computeDecodability(
  pages: Array<{ text: string }>,
  allowedLettersOrWords: string[]
): { score: number; totalWords: number; decodableWords: number } {
  const allText = pages.map((p) => p.text).join(" ");
  const words = allText
    .split(/\s+/)
    .map((w) => w.replace(/[.,!?;:"'()\-–—।॥]/g, "").trim())
    .filter(Boolean);

  if (words.length === 0) return { score: 0, totalWords: 0, decodableWords: 0 };

  const allowedSet = new Set(allowedLettersOrWords.map((s) => s.toLowerCase()));
  const allowedChars = new Set(
    allowedLettersOrWords
      .join("")
      .toLowerCase()
      .split("")
      .filter((c) => c.trim().length > 0)
  );

  let decodableWords = 0;
  for (const w of words) {
    const lower = w.toLowerCase();
    if (allowedSet.has(lower)) {
      decodableWords++;
      continue;
    }
    const chars = Array.from(lower);
    const matchedChars = chars.filter((c) => allowedChars.has(c) || /[\u0900-\u097F\u0C80-\u0CFF]/.test(c) && allowedChars.size === 0).length;
    if (allowedChars.size > 0 && matchedChars / chars.length >= 0.85) {
      decodableWords++;
    }
  }

  return {
    score: Math.round((decodableWords / words.length) * 1000) / 1000,
    totalWords: words.length,
    decodableWords,
  };
}

export function validateStoryForReview(input: {
  title: string;
  level: number;
  topic?: string;
  pages: Array<{ text: string }>;
  allowedLettersOrWords: string[];
}): StorySafetyCheck {
  const fullText = `${input.title} ${input.pages.map((p) => p.text).join(" ")}`.toLowerCase();
  const blocklistHits = STORY_BLOCKLIST.filter((term) => fullText.includes(term));

  const topicValid =
    !input.topic || (APPROVED_STORY_TOPICS as readonly string[]).includes(input.topic as StoryTopic);

  const { score, totalWords } = computeDecodability(input.pages, input.allowedLettersOrWords);
  const minDecodability = input.level <= 3 ? 0.9 : 0.8;

  const reasons: string[] = [];
  if (blocklistHits.length > 0) reasons.push(`Blocked terms found: ${blocklistHits.join(", ")}`);
  if (!topicValid) reasons.push(`Topic "${input.topic}" is not on the approved child-safe topic list`);
  if (totalWords < 6 || totalWords > 220) reasons.push(`Word count (${totalWords}) outside safe bounds (6–220)`);
  if (input.allowedLettersOrWords.length > 0 && score < minDecodability) {
    reasons.push(`Decodability ${Math.round(score * 100)}% is below ${Math.round(minDecodability * 100)}% for level ${input.level}`);
  }
  if (input.pages.some((p) => p.text.split(/\s+/).filter(Boolean).length > 24)) {
    reasons.push("A story page has too many words for young readers (max 24 words per page)");
  }

  return {
    passed: reasons.length === 0,
    decodabilityScore: score,
    wordCount: totalWords,
    blocklistHits,
    topicValid,
    reasons,
  };
}
