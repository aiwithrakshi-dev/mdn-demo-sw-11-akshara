// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import type { LanguageCode } from "../../../../shared/learning/constants";
import { speakText } from "../../lib/speech";
import { Illustration } from "./illustrations";

export type WordMark = "misread" | "skipped" | "self_corrected";

export function StoryReader({
  text,
  illustrationKey,
  language,
  buddyMode = false,
  marks = {},
  onToggleWordMark,
}: {
  text: string;
  illustrationKey?: string;
  language: LanguageCode;
  buddyMode?: boolean;
  marks?: Record<number, WordMark>;
  onToggleWordMark?: (wordIndex: number) => void;
}) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const [activeIdx, setActiveIdx] = useState<number>(-1);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cancelRef.current?.();
    };
  }, [text]);

  const playModel = () => {
    cancelRef.current?.();
    setActiveIdx(0);
    const handle = speakText(text, language, {
      onWordIndex: (idx) => setActiveIdx(idx),
      onEnd: () => setActiveIdx(-1),
    });
    cancelRef.current = handle.cancel;
    if (!handle.voiceAvailable) {
      setVoiceNote("On-device voice unavailable for this script — tap any word to highlight step by step.");
    } else {
      setVoiceNote(null);
    }
  };

  const handleWordClick = (idx: number, word: string) => {
    if (buddyMode && onToggleWordMark) {
      onToggleWordMark(idx);
      return;
    }
    setActiveIdx(idx);
    speakText(word, language, { onEnd: () => setActiveIdx(-1) });
  };

  const isIndic = language === "kn" || language === "hi";

  return (
    <div
      className="w-full rounded-[32px] border-2 p-6"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--line)",
        boxShadow: "var(--shadow-1)",
      }}
    >
      {illustrationKey && (
        <div className="mb-4 flex justify-center">
          <Illustration name={illustrationKey} size={96} />
        </div>
      )}

      <div className={`flex flex-wrap gap-x-3 gap-y-4 ${isIndic ? "type-story-indic" : "type-story"}`}>
        {words.map((word, idx) => {
          const isActive = idx === activeIdx;
          const mark = marks[idx];
          const markBg =
            mark === "misread"
              ? "var(--surface-2)"
              : mark === "skipped"
              ? "var(--surface-2)"
              : mark === "self_corrected"
              ? "var(--surface-2)"
              : "transparent";
          const markBorder =
            mark === "misread"
              ? "var(--sky)"
              : mark === "skipped"
              ? "var(--ink-2)"
              : mark === "self_corrected"
              ? "var(--secure)"
              : "transparent";

          return (
            <button
              key={`${idx}-${word}`}
              type="button"
              onClick={() => handleWordClick(idx, word)}
              className="relative inline-flex flex-col items-center rounded-md border-2 px-2 py-1 text-left transition-colors"
              style={{
                backgroundColor: markBg,
                borderColor: markBorder,
                color: "var(--ink)",
              }}
            >
              <span>{word}</span>
              {/* Signature Reading Ribbon underline */}
              <span
                aria-hidden="true"
                className="reading-ribbon mt-1 w-full"
                style={{
                  opacity: isActive ? 1 : 0,
                  transform: isActive ? "scaleX(1)" : "scaleX(0.2)",
                }}
              />
              {buddyMode && mark && (
                <span className="type-label text-xs" style={{ color: markBorder }}>
                  {mark === "self_corrected" ? "self" : mark}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {!buddyMode && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={playModel}
            className="kid-tile inline-flex h-16 items-center gap-3 px-6 type-kid-ui"
            style={{ backgroundColor: "var(--sky)", borderColor: "var(--sky)", color: "var(--on-primary)" }}
          >
            <Volume2 className="h-7 w-7" />
            <span>Read aloud</span>
          </button>
          {voiceNote && <span className="type-body-sm text-ink-2">{voiceNote}</span>}
        </div>
      )}
    </div>
  );
}
