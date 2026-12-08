// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../../lib/api";
import { cacheLanguageBundle } from "../../offline/db";
import { speakText } from "../../lib/speech";
import { KidShell } from "../../components/kid/KidShell";
import { Gini } from "../../components/kid/Gini";
import { Illustration } from "../../components/kid/illustrations";
import type { LanguageCode } from "../../../../shared/learning/constants";

interface ChildSummary {
  id: string;
  nickname: string;
  avatarKey: string;
  learningLanguage: LanguageCode;
  placementDone: boolean;
}

export default function ProfilePickerPage() {
  const navigate = useNavigate();
  const [childrenList, setChildrenList] = useState<ChildSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ children: ChildSummary[] }>("/api/v1/children")
      .then((d) => {
        setChildrenList(d.children);
        // Pre-cache language packs for offline practice
        const langs = Array.from(new Set(d.children.map((c) => c.learningLanguage)));
        langs.forEach((lang) => {
          apiFetch<{ version: string }>(`/api/v1/curriculum/bundle?language=${lang}`)
            .then((bundle) => cacheLanguageBundle(lang, bundle.version, bundle))
            .catch(() => {});
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const speakPrompt = () => speakText("Tap your picture to start playing!", "en");

  return (
    <KidShell homeTo="/play" onReplayAudio={speakPrompt}>
      <div className="flex w-full flex-col items-center gap-5 text-center">
        <Gini pose="cheer" size={88} />
        <h1 className="type-kid-ui text-ink">Who is playing today?</h1>

        {loading ? (
          <div className="grid w-full grid-cols-2 gap-4">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-[24px]"
                style={{ backgroundColor: "var(--surface-2)" }}
              />
            ))}
          </div>
        ) : childrenList.length === 0 ? (
          <div className="rounded-[24px] border-2 p-6" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
            <p className="type-body text-ink-2">
              Ask a grown-up to add a child profile in the adult space first.
            </p>
          </div>
        ) : (
          <div className="grid w-full max-w-md grid-cols-2 gap-4">
            {childrenList.slice(0, 6).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate(c.placementDone ? `/play/${c.id}` : `/play/${c.id}/placement`)}
                className="kid-tile flex flex-col items-center justify-center gap-2 p-4"
              >
                <Illustration name={c.avatarKey} size={76} label={c.nickname} />
                <span className="type-kid-ui text-ink">{c.nickname}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </KidShell>
  );
}
