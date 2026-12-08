// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Award, BookOpen, Calculator, Check, PenTool, Sparkles, Volume2 } from "lucide-react";
import { apiFetch } from "../../lib/api";
import { speakText } from "../../lib/speech";
import { KidShell } from "../../components/kid/KidShell";
import { Gini } from "../../components/kid/Gini";
import { Illustration } from "../../components/kid/illustrations";
import { Celebrate } from "../../motion/primitives";
import type { LanguageCode } from "../../../../shared/learning/constants";
import type { DailyPathStep } from "../../../../shared/learning/planner";

interface ChildDetail {
  child: {
    id: string;
    nickname: string;
    avatarKey: string;
    learningLanguage: LanguageCode;
    placementDone: boolean;
  };
  homePath: DailyPathStep[];
  stickers: Array<{ id: string; stickerKey: string }>;
  skills: Array<{ id: string; symbol: string; title: string; domain: string }>;
}

export function HomePathPage() {
  const { childId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<ChildDetail | null>(null);
  const [showStickers, setShowStickers] = useState(false);

  useEffect(() => {
    if (!childId) return;
    apiFetch<ChildDetail>(`/api/v1/children/${childId}`)
      .then((d) => setData(d))
      .catch(() => {});
  }, [childId]);

  const lang: LanguageCode = data?.child.learningLanguage ?? "kn";
  const speakGreeting = () => {
    const msg =
      lang === "kn"
        ? `ನಮಸ್ಕಾರ ${data?.child.nickname ?? ""}! ಇಂದಿನ ಆಟ ಶುರು ಮಾಡೋಣ.`
        : lang === "hi"
        ? `नमस्ते ${data?.child.nickname ?? ""}! आज का अभ्यास शुरू करें।`
        : `Hello ${data?.child.nickname ?? ""}! Let's tap the first step.`;
    speakText(msg, lang);
  };

  const iconFor = (kind: DailyPathStep["kind"]) => {
    if (kind === "trace") return PenTool;
    if (kind === "story") return BookOpen;
    if (kind === "numbers") return Calculator;
    return Sparkles;
  };

  return (
    <KidShell homeTo="/play" onReplayAudio={speakGreeting}>
      <div className="flex w-full flex-col items-center gap-4">
        <div className="flex w-full items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Gini pose="idle" size={68} />
            <div>
              <div className="type-kid-ui text-ink">{data?.child.nickname ?? "Friend"}</div>
              <div className="reading-ribbon mt-1 w-20" />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowStickers((s) => !s)}
            className="kid-tile flex h-16 items-center gap-2 px-4"
            aria-label="Open sticker book"
          >
            <Award className="h-7 w-7" style={{ color: "var(--sun-text)" }} />
            <span className="type-kid-ui">{data?.stickers.length ?? 0}</span>
          </button>
        </div>

        {showStickers ? (
          <div
            className="w-full rounded-[24px] border-2 p-5"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="type-kid-ui mb-3 text-center text-ink">Sticker book</div>
            <div className="grid grid-cols-3 gap-3">
              {(data?.stickers.length ? data.stickers : [{ id: "empty", stickerKey: "parrot" }]).map((st) => (
                <div
                  key={st.id}
                  className="flex flex-col items-center justify-center rounded-xl border p-3"
                  style={{ backgroundColor: "var(--paper)", borderColor: "var(--line)" }}
                >
                  <Illustration name={st.stickerKey} size={56} />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex w-full flex-col gap-3">
            {(data?.homePath ?? []).map((step, idx) => {
              const Icon = iconFor(step.kind);
              const isCurrent = idx === 0;
              return (
                <button
                  key={`${step.kind}-${idx}`}
                  type="button"
                  onClick={() => navigate(step.route)}
                  className="kid-tile flex w-full items-center justify-between gap-4 px-5 py-3 text-left"
                  style={{
                    borderColor: isCurrent ? "var(--primary)" : "var(--line)",
                  }}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                      style={{
                        backgroundColor: step.kind === "numbers" ? "var(--berry)" : isCurrent ? "var(--primary)" : "var(--surface-2)",
                        color: step.kind === "numbers" || isCurrent ? "var(--on-primary)" : "var(--ink)",
                      }}
                    >
                      <Icon className="h-6 w-6" />
                    </span>
                    <div className="min-w-0">
                      <div className="type-kid-ui truncate text-ink">{step.title}</div>
                      {isCurrent && <div className="reading-ribbon mt-1 w-24" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-1 flex w-full gap-3">
          <button
            type="button"
            onClick={() => navigate(`/play/${childId}/check`)}
            className="kid-tile flex h-16 flex-1 items-center justify-center gap-2 px-4 text-lg font-bold"
            style={{ color: "var(--sky)" }}
          >
            <Volume2 className="h-6 w-6" />
            <span>Reading check</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(`/play/${childId}/done`)}
            className="kid-tile flex h-16 items-center justify-center gap-2 px-5 text-lg font-bold"
            style={{ color: "var(--primary)" }}
          >
            <Check className="h-6 w-6" />
            <span>Finish</span>
          </button>
        </div>
      </div>
    </KidShell>
  );
}

export function PlacementPage() {
  const { childId } = useParams();
  const navigate = useNavigate();
  const [skills, setSkills] = useState<Array<{ id: string; symbol: string; title: string }>>([]);
  const [lang, setLang] = useState<LanguageCode>("kn");
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Array<{ skillId: string; correct: boolean }>>([]);

  useEffect(() => {
    if (!childId) return;
    apiFetch<ChildDetail>(`/api/v1/children/${childId}`).then((d) => {
      setLang(d.child.learningLanguage);
      const letterSkills = d.skills.filter((s) => s.domain === "letters").slice(0, 4);
      setSkills(letterSkills);
    });
  }, [childId]);

  const current = skills[index];
  const choices = current
    ? [current, ...skills.filter((s) => s.id !== current.id).slice(0, 2)].sort((a, b) => a.symbol.localeCompare(b.symbol))
    : [];

  useEffect(() => {
    if (current) speakText(current.symbol, lang);
  }, [current, lang]);

  const pick = async (chosenId: string) => {
    if (!current || !childId) return;
    const nextRes = [...results, { skillId: current.id, correct: chosenId === current.id }];
    setResults(nextRes);
    if (index + 1 < skills.length) {
      setIndex(index + 1);
    } else {
      await apiFetch(`/api/v1/children/${childId}/placement`, {
        method: "POST",
        body: JSON.stringify({ results: nextRes }),
      }).catch(() => {});
      navigate(`/play/${childId}`);
    }
  };

  return (
    <KidShell homeTo={`/play/${childId}`} onReplayAudio={() => current && speakText(current.symbol, lang)}>
      <div className="flex w-full flex-col items-center gap-6 text-center">
        <Gini pose="listen" size={84} />
        <div className="type-kid-ui text-ink">Tap the sound you hear</div>
        <div className="grid w-full grid-cols-3 gap-4">
          {choices.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => void pick(ch.id)}
              className="kid-tile flex h-28 items-center justify-center text-5xl font-bold text-ink"
            >
              {ch.symbol}
            </button>
          ))}
        </div>
      </div>
    </KidShell>
  );
}

export function SessionEndPage() {
  const { childId } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    speakText("Well done today! See you tomorrow!", "en");
    if (childId) {
      apiFetch("/api/v1/sync", {
        method: "POST",
        body: JSON.stringify({ attempts: [], sticker: { childId, stickerKey: "mango" } }),
      }).catch(() => {});
    }
  }, [childId]);

  return (
    <KidShell homeTo="/play" onReplayAudio={() => speakText("Well done today! See you tomorrow!", "en")}>
      <Celebrate show />
      <div className="flex flex-col items-center gap-5 text-center">
        <Gini pose="cheer" size={120} />
        <div className="type-word text-ink">Great practice!</div>
        <div
          className="flex items-center gap-3 rounded-[24px] border-2 px-6 py-4"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--sun)" }}
        >
          <Illustration name="mango" size={64} />
          <span className="type-kid-ui" style={{ color: "var(--sun-text)" }}>
            New sticker earned
          </span>
        </div>
        <button
          type="button"
          onClick={() => navigate("/play")}
          className="kid-tile mt-2 h-16 px-10 type-kid-ui"
          style={{ backgroundColor: "var(--primary)", borderColor: "var(--primary)", color: "var(--on-primary)" }}
        >
          See you tomorrow
        </button>
      </div>
    </KidShell>
  );
}
