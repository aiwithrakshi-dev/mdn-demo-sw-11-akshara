// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import { LEITNER_INTERVAL_DAYS } from "./constants";

export interface LeitnerResult {
  box: number;
  nextReviewAt: Date;
}

/**
 * Leitner boxes 1..5 with intervals 1, 2, 4, 7, 14 days.
 * Correct answer advances one box (max 5).
 * "not_yet" steps back gently to box 1 so the child sees it tomorrow.
 */
export function updateLeitner(
  currentBox: number,
  correct: boolean,
  now: Date = new Date()
): LeitnerResult {
  const clamped = Math.min(5, Math.max(1, Math.round(currentBox || 1)));
  const nextBox = correct ? Math.min(5, clamped + 1) : 1;
  const days = LEITNER_INTERVAL_DAYS[nextBox - 1] ?? 1;
  const nextReviewAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  return { box: nextBox, nextReviewAt };
}

export function isDueForReview(nextReviewAt: Date | string | null | undefined, now: Date = new Date()): boolean {
  if (!nextReviewAt) return false;
  const target = typeof nextReviewAt === "string" ? new Date(nextReviewAt) : nextReviewAt;
  return target.getTime() <= now.getTime();
}
