// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Check } from "lucide-react";
import { apiFetch } from "../../lib/api";
import { recordAttemptOfflineFirst } from "../../offline/db";
import { speakText } from "../../lib/speech";
import {
  formatNativeDigits,
  generateNumeracyQuestion,
  spokenNumber,
  type DifficultyStep,
  type NumeracyGameKind,
} from "../../../../shared/learning/numeracy";
import type { LanguageCode } from "../../../../shared/learning/constants";
import { KidShell } from "../../components/kid/KidShell";
import { Gini } from "../../components/kid/Gini";
import { Illustration } from "../../components/kid/illustrations";
import { Celebrate } from "../../motion/primitives";

const GAMES: Array<{ id: NumeracyGameKind; label: string }> = [
  { id: "counting", label: "Count" },
  { id: "number_line", label: "Line" },
  { id: "place_value", label: "Sticks" },
  { id: "ten_frame", label: "Ten-frame" },
  { id: "coins", label: "₹ Coins" },
  { id: "shapes", label: "Shapes" },
];

export default function NumbersPlayPage() {
  const { childId, gameId } = useParams();
  const navigate = useNavigate();
  const activeGame = (GAMES.some((g) => g.id === gameId) ? gameId : "counting") as NumeracyGameKind;

  const [lang, setLang] = useState<LanguageCode>("kn");
  const [difficulty, setDifficulty] = useState<DifficultyStep>(1);
  const [round, setRound] = useState(0);
  const [tappedCount, setTappedCount] = useState(0);
  const [tens, setTens] = useState(0);
  const [ones, setOnes] = useState(0);
  const [coinTotal, setCoinTotal] = useState(0);
  const [sliderVal, setSliderVal] = useState(0);
  const [celebrate, setCelebrate] = useState(false);
  const [notYet, setNotYet] = useState(false);

  useEffect(() => {
    if (!childId) return;
    apiFetch<{ child: { learningLanguage: LanguageCode } }>(`/api/v1/children/${childId}`)
      .then((d) => setLang(d.child.learningLanguage))
      .catch(() => {});
  }, [childId]);

  const q = generateNumeracyQuestion(activeGame, difficulty, lang, round);

  useEffect(() => {
    setTappedCount(0);
    setTens(0);
    setOnes(0);
    setCoinTotal(0);
    setSliderVal(0);
    setNotYet(false);
    speakText(q.spokenPrompt, lang);
  }, [activeGame, difficulty, round, lang]);

  const checkAnswer = async (isCorrect: boolean) => {
    if (childId) {
      await recordAttemptOfflineFirst({
        childId,
        skillId: `num-${activeGame}`,
        result: isCorrect ? "correct" : "not_yet",
      }).catch(() => {});
    }
    if (isCorrect) {
      setCelebrate(true);
      setNotYet(false);
      window.setTimeout(() => {
        setCelebrate(false);
        if (difficulty < 3) setDifficulty((d) => (d + 1) as DifficultyStep);
        setRound((r) => r + 1);
      }, 900);
    } else {
      setNotYet(true);
      speakText(q.spokenPrompt, lang);
    }
  };

  return (
    <KidShell homeTo={`/play/${childId}`} onReplayAudio={() => speakText(q.spokenPrompt, lang)}>
      <Celebrate show={celebrate} />
      <div className="flex w-full flex-col items-center gap-4 text-center">
        {/* Game switcher chips */}
        <div className="flex flex-wrap justify-center gap-2">
          {GAMES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => navigate(`/play/${childId}/numbers/${g.id}`)}
              className="h-11 rounded-full border px-3.5 text-sm font-bold"
              style={{
                backgroundColor: activeGame === g.id ? "var(--berry)" : "var(--surface)",
                color: activeGame === g.id ? "var(--on-primary)" : "var(--ink)",
                borderColor: activeGame === g.id ? "var(--berry)" : "var(--line)",
              }}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <Gini pose={celebrate ? "cheer" : notYet ? "think" : "idle"} size={60} />
          <div className="type-kid-ui text-ink">{q.promptText}</div>
        </div>

        {/* 1. Counting */}
        {activeGame === "counting" && (
          <>
            <div className="flex max-w-md flex-wrap justify-center gap-2">
              {Array.from({ length: q.targetValue }).map((_, i) => {
                const counted = i < tappedCount;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      const next = Math.min(q.targetValue, tappedCount + 1);
                      setTappedCount(next);
                      speakText(spokenNumber(next, lang), lang);
                    }}
                    className="kid-tile flex h-16 w-16 items-center justify-center"
                    style={{ borderColor: counted ? "var(--berry)" : "var(--line)" }}
                  >
                    <Illustration name={q.illustrationKey ?? "mango"} size={44} />
                  </button>
                );
              })}
            </div>
            <div className="grid w-full max-w-sm grid-cols-3 gap-4">
              {q.choices?.map((c) => (
                <button
                  key={String(c.value)}
                  type="button"
                  onClick={() => void checkAnswer(Number(c.value) === q.targetValue)}
                  className="kid-tile h-20 type-word text-ink"
                >
                  {c.nativeLabel}
                </button>
              ))}
            </div>
          </>
        )}

        {/* 2. Number Line */}
        {activeGame === "number_line" && (
          <div className="w-full max-w-md space-y-4 rounded-[24px] border-2 p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
            <div className="type-word" style={{ color: "var(--berry)" }}>
              {formatNativeDigits(sliderVal, lang)} ({sliderVal})
            </div>
            <input
              type="range"
              min={q.min ?? 0}
              max={q.max ?? 10}
              value={sliderVal}
              onChange={(e) => {
                const v = Number(e.target.value);
                setSliderVal(v);
                speakText(spokenNumber(v, lang), lang);
              }}
              className="h-12 w-full accent-[var(--berry)]"
              aria-label="Number line position"
            />
            <button
              type="button"
              onClick={() => void checkAnswer(sliderVal === q.targetValue)}
              className="kid-tile inline-flex h-16 items-center gap-2 px-8 type-kid-ui"
              style={{ backgroundColor: "var(--primary)", borderColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <Check className="h-6 w-6" />
              <span>Check</span>
            </button>
          </div>
        )}

        {/* 3. Place Value Stick Bundles */}
        {activeGame === "place_value" && (
          <div className="w-full max-w-md space-y-4">
            <div className="type-word" style={{ color: "var(--berry)" }}>
              {tens * 10 + ones}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setTens((t) => (t + 1) % 20)}
                className="kid-tile flex h-24 flex-col items-center justify-center p-3"
              >
                <span className="type-kid-ui">+10 bundle</span>
                <span className="text-sm text-ink-2">Bundles: {tens}</span>
              </button>
              <button
                type="button"
                onClick={() => setOnes((o) => (o + 1) % 10)}
                className="kid-tile flex h-24 flex-col items-center justify-center p-3"
              >
                <span className="type-kid-ui">+1 stick</span>
                <span className="text-sm text-ink-2">Sticks: {ones}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => void checkAnswer(tens * 10 + ones === q.targetValue)}
              className="kid-tile inline-flex h-16 items-center gap-2 px-8 type-kid-ui"
              style={{ backgroundColor: "var(--primary)", borderColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <Check className="h-6 w-6" />
              <span>Check</span>
            </button>
          </div>
        )}

        {/* 4. Ten-Frame */}
        {activeGame === "ten_frame" && (
          <>
            <div className="grid grid-cols-5 gap-2 rounded-[24px] border-2 p-4" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
              {Array.from({ length: 10 }).map((_, i) => {
                const filled = i < Math.min(10, q.addendA ?? 0);
                return (
                  <div
                    key={i}
                    className="flex h-12 w-12 items-center justify-center rounded-xl border"
                    style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}
                  >
                    {filled && <span className="h-7 w-7 rounded-full" style={{ backgroundColor: "var(--berry)" }} />}
                  </div>
                );
              })}
            </div>
            <div className="grid w-full max-w-sm grid-cols-3 gap-4">
              {q.choices?.map((c) => (
                <button
                  key={String(c.value)}
                  type="button"
                  onClick={() => void checkAnswer(Number(c.value) === q.targetValue)}
                  className="kid-tile h-20 type-word text-ink"
                >
                  {c.nativeLabel}
                </button>
              ))}
            </div>
          </>
        )}

        {/* 5. Indian Coins & Notes */}
        {activeGame === "coins" && (
          <div className="w-full max-w-md space-y-4">
            <div className="type-word" style={{ color: "var(--berry)" }}>
              ₹{coinTotal}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              {(q.denominations ?? [1, 2, 5, 10, 20]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    const next = coinTotal + d;
                    setCoinTotal(next);
                    speakText(String(next), lang);
                  }}
                  className="kid-tile flex h-16 min-w-[72px] items-center justify-center px-4 type-kid-ui"
                  style={{ borderColor: "var(--sun)" }}
                >
                  ₹{d}
                </button>
              ))}
            </div>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setCoinTotal(0)}
                className="kid-tile h-16 px-6 type-kid-ui text-ink-2"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => void checkAnswer(coinTotal === q.targetValue)}
                className="kid-tile inline-flex h-16 items-center gap-2 px-8 type-kid-ui"
                style={{ backgroundColor: "var(--primary)", borderColor: "var(--primary)", color: "var(--on-primary)" }}
              >
                <Check className="h-6 w-6" />
                <span>Check</span>
              </button>
            </div>
          </div>
        )}

        {/* 6. Shapes */}
        {activeGame === "shapes" && (
          <div className="grid w-full max-w-md grid-cols-3 gap-4">
            {q.choices?.map((c) => (
              <button
                key={String(c.value)}
                type="button"
                onClick={() => void checkAnswer(String(c.value) === q.shapeTarget)}
                className="kid-tile flex h-28 flex-col items-center justify-center gap-2 p-3"
              >
                <svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true">
                  {c.value === "circle" && <circle cx="32" cy="32" r="22" fill="var(--berry)" />}
                  {c.value === "square" && <rect x="12" y="12" width="40" height="40" rx="4" fill="var(--primary)" />}
                  {c.value === "triangle" && <polygon points="32,10 54,52 10,52" fill="var(--sun)" />}
                  {c.value === "rectangle" && <rect x="6" y="18" width="52" height="28" rx="4" fill="var(--sky)" />}
                </svg>
              </button>
            ))}
          </div>
        )}

        {notYet && (
          <div className="type-kid-ui" style={{ color: "var(--sky)" }}>
            Not yet — try once more!
          </div>
        )}
      </div>
    </KidShell>
  );
}
