// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import { DEFAULT_BKT_PARAMS, MASTERY_THRESHOLDS, type MasteryStatus } from "./constants";

export interface BktParams {
  pInit: number;
  pLearn: number;
  pSlip: number;
  pGuess: number;
}

export function masteryStatusFromProbability(pKnown: number, seenCount: number): MasteryStatus {
  if (seenCount <= 0) return "not_started";
  if (pKnown >= MASTERY_THRESHOLDS.secure) return "secure";
  if (pKnown >= MASTERY_THRESHOLDS.nearly) return "nearly";
  if (pKnown >= MASTERY_THRESHOLDS.learning) return "learning";
  return "learning";
}

/**
 * Standard Bayesian Knowledge Tracing single-step update.
 * Clamps probabilities cleanly within [0.01, 0.999].
 */
export function updateBkt(
  currentPKnown: number,
  correct: boolean,
  params: Partial<BktParams> = {}
): number {
  const pLearn = params.pLearn ?? DEFAULT_BKT_PARAMS.pLearn;
  const pSlip = params.pSlip ?? DEFAULT_BKT_PARAMS.pSlip;
  const pGuess = params.pGuess ?? DEFAULT_BKT_PARAMS.pGuess;

  const prior = Math.min(0.999, Math.max(0.01, currentPKnown));

  let posterior: number;
  if (correct) {
    const pCorrectGivenKnown = 1 - pSlip;
    const numerator = prior * pCorrectGivenKnown;
    const denominator = numerator + (1 - prior) * pGuess;
    posterior = denominator > 0 ? numerator / denominator : prior;
  } else {
    const numerator = prior * pSlip;
    const denominator = numerator + (1 - prior) * (1 - pGuess);
    posterior = denominator > 0 ? numerator / denominator : prior;
  }

  const next = posterior + (1 - posterior) * pLearn;
  return Number(Math.min(0.999, Math.max(0.01, next)).toFixed(4));
}

export function recomputeBktFromAttempts(
  attempts: Array<{ result: "correct" | "not_yet" | "skipped" }>,
  params: Partial<BktParams> = {}
): { pKnown: number; status: MasteryStatus } {
  const pInit = params.pInit ?? DEFAULT_BKT_PARAMS.pInit;
  let p = pInit;
  let seen = 0;
  for (const a of attempts) {
    if (a.result === "skipped") continue;
    seen += 1;
    p = updateBkt(p, a.result === "correct", params);
  }
  return {
    pKnown: seen === 0 ? pInit : p,
    status: masteryStatusFromProbability(p, seen),
  };
}
