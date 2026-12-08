// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, Mic, MicOff, Play, Square, Users } from "lucide-react";
import { apiFetch } from "../../lib/api";
import { speakText, isSpeechRecognitionSupported, startOptInSpeechRecognition } from "../../lib/speech";
import { alignSpokenToPassage, scoreReadingCheck } from "../../../../shared/learning/reading";
import type { ClassLevel, LanguageCode } from "../../../../shared/learning/constants";
import { KidShell } from "../../components/kid/KidShell";
import { StoryReader, type WordMark } from "../../components/kid/StoryReader";
import { Illustration } from "../../components/kid/illustrations";
import { Celebrate } from "../../motion/primitives";
import { BandPill } from "../../components/adult/Primitives";

interface StoryRecord {
  id: string;
  language: LanguageCode;
  title: string;
  pages: Array<{ text: string; illustrationKey: string }>;
  questions: Array<{
    prompt: string;
    options: Array<{ label: string; illustrationKey: string; isCorrect: boolean }>;
  }>;
}

export function StoryTogetherPage() {
  const { childId, storyId } = useParams();
  const navigate = useNavigate();
  const [story, setStory] = useState<StoryRecord | null>(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [phase, setPhase] = useState<"model" | "child" | "question">("model");
  const [marks, setMarks] = useState<Record<number, WordMark>>({});
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    apiFetch<{ stories: StoryRecord[] }>("/api/v1/stories")
      .then((d) => {
        const found = d.stories.find((s) => s.id === storyId) ?? d.stories[0];
        setStory(found ?? null);
      })
      .catch(() => {});
  }, [storyId]);

  const currentPage = story?.pages[pageIdx];
  const currentQ = story?.questions[0];

  const cycleMark = (wordIdx: number) => {
    setMarks((prev) => {
      const cur = prev[wordIdx];
      const next = { ...prev };
      if (!cur) next[wordIdx] = "misread";
      else if (cur === "misread") next[wordIdx] = "skipped";
      else if (cur === "skipped") next[wordIdx] = "self_corrected";
      else delete next[wordIdx];
      return next;
    });
  };

  const nextStep = () => {
    if (!story) return;
    if (phase === "model") {
      setPhase("child");
    } else if (phase === "child") {
      setMarks({});
      if (pageIdx + 1 < story.pages.length) {
        setPageIdx(pageIdx + 1);
        setPhase("model");
      } else {
        setPhase("question");
      }
    }
  };

  const answerQuestion = (isCorrect: boolean) => {
    if (isCorrect) {
      setCelebrate(true);
      window.setTimeout(() => {
        setCelebrate(false);
        navigate(`/play/${childId}`);
      }, 950);
    } else if (currentQ) {
      speakText(currentQ.prompt, story?.language ?? "en");
    }
  };

  return (
    <KidShell
      homeTo={`/play/${childId}`}
      onReplayAudio={() => currentPage && speakText(currentPage.text, story?.language ?? "en")}
    >
      <Celebrate show={celebrate} />
      <div className="flex w-full flex-col gap-4">
        {phase === "question" && currentQ ? (
          <div className="flex flex-col items-center gap-5 text-center">
            <h1 className="type-kid-ui text-ink">{currentQ.prompt}</h1>
            <div className="grid w-full grid-cols-3 gap-4">
              {currentQ.options.slice(0, 3).map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => answerQuestion(opt.isCorrect)}
                  className="kid-tile flex flex-col items-center justify-center gap-2 p-4"
                >
                  <Illustration name={opt.illustrationKey} size={68} />
                </button>
              ))}
            </div>
          </div>
        ) : currentPage && story ? (
          <>
            <StoryReader
              text={currentPage.text}
              illustrationKey={currentPage.illustrationKey}
              language={story.language}
              buddyMode={phase === "child"}
              marks={marks}
              onToggleWordMark={cycleMark}
            />

            {/* Separated adult Listening Buddy bar */}
            {phase === "child" && (
              <div
                className="rounded-md border p-3 text-sm"
                style={{ backgroundColor: "var(--surface-2)", borderColor: "var(--line)" }}
              >
                <div className="flex items-center gap-2 font-semibold text-ink">
                  <Users className="h-4 w-4" style={{ color: "var(--primary)" }} />
                  <span>Listening buddy (for grown-up): tap any misread or skipped word above</span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={nextStep}
              className="kid-tile flex h-16 w-full items-center justify-center gap-2 type-kid-ui"
              style={{ backgroundColor: "var(--primary)", borderColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <span>{phase === "model" ? "Child's turn to read" : pageIdx + 1 < story.pages.length ? "Next page" : "Story question"}</span>
              <ArrowRight className="h-6 w-6" />
            </button>
          </>
        ) : (
          <div className="type-body text-center text-ink-2">Loading story…</div>
        )}
      </div>
    </KidShell>
  );
}

export function ReadingCheckPage() {
  const { childId } = useParams();
  const navigate = useNavigate();
  const [child, setChild] = useState<{ id: string; nickname: string; classLevel: ClassLevel; learningLanguage: LanguageCode } | null>(null);
  const [passage, setPassage] = useState<{ id: string; title: string; text: string; wordCount: number } | null>(null);
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [marks, setMarks] = useState<Record<number, WordMark>>({});
  const [autoListeningOptIn, setAutoListeningOptIn] = useState(false);
  const [listeningActive, setListeningActive] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [compCorrect, setCompCorrect] = useState(3);
  const [savedResult, setSavedResult] = useState<{ wcpm: number; accuracy: number; band: "beginning" | "approaching" | "meeting" | "above" } | null>(null);
  const timerRef = useRef<number | null>(null);
  const recRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    if (!childId) return;
    apiFetch<{ child: typeof child }>(`/api/v1/children/${childId}`)
      .then((d) => {
        setChild(d.child);
        if (d.child) {
          return apiFetch<{ passages: Array<{ id: string; title: string; text: string; wordCount: number; classLevel: string }> }>(
            `/api/v1/curriculum/bundle?language=${d.child.learningLanguage}`
          ).then((b) => {
            const match = b.passages.find((p) => p.classLevel === d.child!.classLevel) ?? b.passages[0];
            setPassage(match ?? null);
          });
        }
      })
      .catch(() => {});
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      recRef.current?.stop();
    };
  }, [childId]);

  const startTimer = () => {
    setRunning(true);
    setSeconds(0);
    timerRef.current = window.setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= 60) {
          stopTimer();
          return 60;
        }
        return s + 1;
      });
    }, 1000);
  };

  const stopTimer = () => {
    setRunning(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    recRef.current?.stop();
    setListeningActive(false);
  };

  const toggleMark = (wordIdx: number) => {
    setMarks((prev) => {
      const cur = prev[wordIdx];
      const next = { ...prev };
      if (!cur) next[wordIdx] = "misread";
      else if (cur === "misread") next[wordIdx] = "skipped";
      else if (cur === "skipped") next[wordIdx] = "self_corrected";
      else delete next[wordIdx];
      return next;
    });
  };

  const runSimulatedReader = () => {
    if (!passage) return;
    setSeconds(48);
    setMarks({ 3: "misread", 11: "skipped", 18: "self_corrected" });
  };

  const toggleAutoListen = () => {
    if (!passage || !child) return;
    if (listeningActive) {
      recRef.current?.stop();
      setListeningActive(false);
      return;
    }
    setListeningActive(true);
    recRef.current = startOptInSpeechRecognition(
      child.learningLanguage,
      (text) => {
        setTranscript(text);
        const aligned = alignSpokenToPassage(passage.text, text, child.learningLanguage);
        const nextMarks: Record<number, WordMark> = {};
        aligned.proposedErrors.forEach((e) => {
          nextMarks[e.wordIndex] = e.kind === "skipped" ? "skipped" : "misread";
        });
        setMarks(nextMarks);
      },
      () => setListeningActive(false)
    );
  };

  const saveCheck = async () => {
    if (!child || !passage) return;
    stopTimer();
    const errors = Object.entries(marks).map(([k, v]) => ({
      wordIndex: Number(k),
      kind: v === "skipped" ? ("skipped" as const) : ("misread" as const),
      selfCorrected: v === "self_corrected",
    }));
    const dur = Math.max(30, seconds || 45);
    const localScore = scoreReadingCheck({
      wordsAttempted: passage.wordCount,
      errors,
      seconds: dur,
      comprehensionCorrect: compCorrect,
      comprehensionTotal: 3,
      classLevel: child.classLevel,
    });

    await apiFetch("/api/v1/reading-attempts", {
      method: "POST",
      body: JSON.stringify({
        childId: child.id,
        passageId: passage.id,
        mode: autoListeningOptIn ? "auto_confirmed" : "buddy",
        seconds: dur,
        wordsAttempted: passage.wordCount,
        errors,
        comprehensionCorrect: compCorrect,
        comprehensionTotal: 3,
      }),
    }).catch(() => {});

    setSavedResult({ wcpm: localScore.wcpm, accuracy: localScore.accuracy, band: localScore.band });
  };

  return (
    <KidShell homeTo={`/play/${childId}`} onReplayAudio={() => speakText("Read the passage aloud calmly.", child?.learningLanguage ?? "en")}>
      <div className="flex w-full flex-col gap-4">
        {savedResult ? (
          <div
            className="rounded-[24px] border-2 p-6 text-center"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--primary)" }}
          >
            <CheckCircle2 className="mx-auto h-12 w-12" style={{ color: "var(--secure)" }} />
            <h1 className="type-h1 mt-3 text-ink">Reading check saved</h1>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-md border p-3" style={{ borderColor: "var(--line)" }}>
                <div className="type-label text-ink-2">WCPM</div>
                <div className="type-figure-xl text-primary">{savedResult.wcpm}</div>
              </div>
              <div className="rounded-md border p-3" style={{ borderColor: "var(--line)" }}>
                <div className="type-label text-ink-2">Accuracy</div>
                <div className="type-figure-xl text-primary">{Math.round(savedResult.accuracy * 100)}%</div>
              </div>
              <div className="flex flex-col items-center justify-center rounded-md border p-3" style={{ borderColor: "var(--line)" }}>
                <div className="type-label mb-1 text-ink-2">Target band</div>
                <BandPill band={savedResult.band} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/app/children/${childId}`)}
              className="mt-5 h-12 rounded-md px-6 font-semibold"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              View full child progress
            </button>
          </div>
        ) : passage && child ? (
          <>
            <StoryReader
              text={passage.text}
              language={child.learningLanguage}
              buddyMode
              marks={marks}
              onToggleWordMark={toggleMark}
            />

            {/* Adult-only BuddyBar & Timer (separate from child's reading card) */}
            <div
              className="rounded-xl border p-4 space-y-3"
              style={{ backgroundColor: "var(--surface-2)", borderColor: "var(--line)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="type-label text-ink">
                  Adult Listening Buddy · Elapsed: <strong>{seconds}s</strong> (30–60s check)
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={running ? stopTimer : startTimer}
                    className="inline-flex h-10 items-center gap-1.5 rounded-md px-3.5 text-sm font-semibold"
                    style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                  >
                    {running ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    <span>{running ? "Stop timer" : "Start timer"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={runSimulatedReader}
                    className="h-10 rounded-md border px-3 text-xs font-semibold"
                    style={{ borderColor: "var(--line)", backgroundColor: "var(--surface)", color: "var(--ink)" }}
                  >
                    Simulated reader (demo)
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: "var(--line)" }}>
                <label className="flex items-center gap-2 text-xs text-ink-2">
                  <input
                    type="checkbox"
                    checked={autoListeningOptIn}
                    onChange={(e) => setAutoListeningOptIn(e.target.checked)}
                  />
                  <span>Opt-in automatic listening (browser speech recognition proposes errors for you to confirm)</span>
                </label>
                {autoListeningOptIn && isSpeechRecognitionSupported() && (
                  <button
                    type="button"
                    onClick={toggleAutoListen}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold"
                    style={{ borderColor: "var(--sky)", color: "var(--sky)", backgroundColor: "var(--surface)" }}
                  >
                    {listeningActive ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                    <span>{listeningActive ? "Stop listening" : "Listen"}</span>
                  </button>
                )}
              </div>

              {transcript && (
                <div className="text-xs text-ink-2">Recognised: “{transcript}” (tap words above to confirm)</div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3" style={{ borderColor: "var(--line)" }}>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-ink-2">Comprehension (out of 3):</span>
                  {[0, 1, 2, 3].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCompCorrect(n)}
                      className="h-9 w-9 rounded-sm border font-bold"
                      style={{
                        backgroundColor: compCorrect === n ? "var(--primary)" : "var(--surface)",
                        color: compCorrect === n ? "var(--on-primary)" : "var(--ink)",
                        borderColor: "var(--line)",
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void saveCheck()}
                  className="h-10 rounded-md px-5 text-sm font-semibold"
                  style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                >
                  Confirm &amp; save check
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="type-body text-center text-ink-2">Loading reading check passage…</div>
        )}
      </div>
    </KidShell>
  );
}
