// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../../lib/api";
import { getCachedLanguageBundle, recordAttemptOfflineFirst } from "../../offline/db";
import { speakText } from "../../lib/speech";
import { KidShell } from "../../components/kid/KidShell";
import { Gini, type GiniPose } from "../../components/kid/Gini";
import { Illustration } from "../../components/kid/illustrations";
import { TracingPad } from "../../components/kid/TracingPad";
import { Celebrate, triggerGentleSway } from "../../motion/primitives";
import type { LanguageCode } from "../../../../shared/learning/constants";

interface BundleItem {
  id: string;
  skillId: string;
  kind: string;
  payload: Record<string, any>;
  audioText: string;
  illustrationKey?: string;
}

interface BundleData {
  language: LanguageCode;
  skills: Array<{ id: string; symbol: string; title: string; domain: string }>;
  items: BundleItem[];
}

async function loadChildBundle(childId: string): Promise<{ lang: LanguageCode; bundle: BundleData | null }> {
  try {
    const childRes = await apiFetch<{ child: { learningLanguage: LanguageCode } }>(`/api/v1/children/${childId}`);
    const lang = childRes.child.learningLanguage;
    const bundle = await apiFetch<BundleData>(`/api/v1/curriculum/bundle?language=${lang}`);
    return { lang, bundle };
  } catch {
    const cached = await getCachedLanguageBundle("kn") || await getCachedLanguageBundle("en") || await getCachedLanguageBundle("hi");
    const data = cached?.data as BundleData | undefined;
    return { lang: data?.language ?? "kn", bundle: data ?? null };
  }
}

export function LettersPlayPage() {
  const { childId } = useParams();
  const navigate = useNavigate();
  const [lang, setLang] = useState<LanguageCode>("kn");
  const [letterItems, setLetterItems] = useState<BundleItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [pose, setPose] = useState<GiniPose>("idle");
  const [celebrate, setCelebrate] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!childId) return;
    loadChildBundle(childId).then(({ lang: l, bundle }) => {
      setLang(l);
      const list = (bundle?.items ?? []).filter((it) => it.kind === "letter_sound").slice(0, 6);
      setLetterItems(list);
    });
  }, [childId]);

  const item = letterItems[idx];
  useEffect(() => {
    if (item) speakText(item.audioText, lang);
  }, [item, lang]);

  const choose = async (pic: string) => {
    if (!item || !childId) return;
    const correct = pic === item.payload.correctPic;
    await recordAttemptOfflineFirst({
      childId,
      skillId: item.skillId,
      itemId: item.id,
      result: correct ? "correct" : "not_yet",
    });

    if (correct) {
      setPose("cheer");
      setCelebrate(true);
      setFeedback(null);
      window.setTimeout(() => {
        setCelebrate(false);
        setPose("idle");
        if (idx + 1 < letterItems.length) setIdx(idx + 1);
        else navigate(`/play/${childId}/trace/${item.skillId}`);
      }, 900);
    } else {
      // Gentle sky sway — NEVER red
      setPose("think");
      setFeedback("Not yet — listen and try again");
      triggerGentleSway(cardRef.current);
      speakText(item.audioText, lang);
    }
  };

  return (
    <KidShell homeTo={`/play/${childId}`} onReplayAudio={() => item && speakText(item.audioText, lang)}>
      <Celebrate show={celebrate} />
      <div ref={cardRef} className="flex w-full flex-col items-center gap-4 text-center">
        <div className="flex items-center gap-4">
          <Gini pose={pose} size={72} />
          <div
            className="kid-tile flex h-28 w-28 items-center justify-center type-akshara text-ink"
            onClick={() => item && speakText(item.audioText, lang)}
          >
            {item?.payload.symbol ?? "ಅ"}
          </div>
        </div>

        {feedback && (
          <div className="type-kid-ui" style={{ color: "var(--sky)" }}>
            {feedback}
          </div>
        )}

        <div className="grid w-full grid-cols-3 gap-4">
          {((item?.payload.choices as string[]) ?? ["mango", "bus", "kite"]).slice(0, 3).map((pic) => (
            <button
              key={pic}
              type="button"
              onClick={() => void choose(pic)}
              className="kid-tile flex h-28 flex-col items-center justify-center p-2"
              aria-label={pic}
            >
              <Illustration name={pic} size={72} />
            </button>
          ))}
        </div>
      </div>
    </KidShell>
  );
}

export function TracePlayPage() {
  const { childId, skillId } = useParams();
  const navigate = useNavigate();
  const [symbol, setSymbol] = useState("ಅ");
  const [lang, setLang] = useState<LanguageCode>("kn");
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (!childId) return;
    loadChildBundle(childId).then(({ lang: l, bundle }) => {
      setLang(l);
      const found = bundle?.skills.find((s) => s.id === skillId) ?? bundle?.skills[0];
      if (found) setSymbol(found.symbol);
    });
  }, [childId, skillId]);

  const handleDone = async () => {
    if (childId && skillId) {
      await recordAttemptOfflineFirst({ childId, skillId, result: "correct" });
    }
    setCelebrate(true);
    speakText(symbol, lang);
    window.setTimeout(() => {
      setCelebrate(false);
      navigate(`/play/${childId}/words`);
    }, 900);
  };

  return (
    <KidShell homeTo={`/play/${childId}`} onReplayAudio={() => speakText(symbol, lang)}>
      <Celebrate show={celebrate} />
      <div className="flex w-full flex-col items-center gap-3">
        <Gini pose={celebrate ? "cheer" : "idle"} size={64} />
        <TracingPad symbol={symbol} onComplete={() => void handleDone()} />
      </div>
    </KidShell>
  );
}

export function WordsPlayPage() {
  const { childId } = useParams();
  const navigate = useNavigate();
  const [lang, setLang] = useState<LanguageCode>("kn");
  const [wordItems, setWordItems] = useState<BundleItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [built, setBuilt] = useState<string[]>([]);
  const [celebrate, setCelebrate] = useState(false);
  const [notYet, setNotYet] = useState(false);

  useEffect(() => {
    if (!childId) return;
    loadChildBundle(childId).then(({ lang: l, bundle }) => {
      setLang(l);
      setWordItems((bundle?.items ?? []).filter((it) => it.kind === "word_build").slice(0, 5));
    });
  }, [childId]);

  const item = wordItems[idx];
  const syllables: string[] = item?.payload.syllables ?? ["man", "go"];
  const shuffled = [...syllables].reverse();

  useEffect(() => {
    if (item) speakText(item.audioText, lang);
  }, [item, lang]);

  const tapSyllable = async (syl: string) => {
    if (!item || !childId) return;
    const next = [...built, syl];
    setBuilt(next);
    setNotYet(false);

    if (next.length === syllables.length) {
      const correct = next.join("") === syllables.join("");
      await recordAttemptOfflineFirst({
        childId,
        skillId: item.skillId,
        itemId: item.id,
        result: correct ? "correct" : "not_yet",
      });

      if (correct) {
        setCelebrate(true);
        window.setTimeout(() => {
          setCelebrate(false);
          setBuilt([]);
          if (idx + 1 < wordItems.length) setIdx(idx + 1);
          else navigate(`/play/${childId}`);
        }, 900);
      } else {
        setNotYet(true);
        speakText(item.audioText, lang);
        window.setTimeout(() => setBuilt([]), 600);
      }
    }
  };

  return (
    <KidShell homeTo={`/play/${childId}`} onReplayAudio={() => item && speakText(item.audioText, lang)}>
      <Celebrate show={celebrate} />
      <div className="flex w-full flex-col items-center gap-5 text-center">
        <div className="flex items-center gap-4">
          <Gini pose={celebrate ? "cheer" : notYet ? "think" : "idle"} size={72} />
          <Illustration name={item?.illustrationKey ?? "mango"} size={84} />
        </div>

        {/* Built word slot */}
        <div
          className="flex min-h-[76px] w-full max-w-sm items-center justify-center gap-2 rounded-[24px] border-2 px-4 type-word"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: notYet ? "var(--sky)" : "var(--primary)",
          }}
        >
          {built.length > 0 ? built.join("") : "···"}
        </div>

        {/* Syllable tiles */}
        <div className="flex flex-wrap justify-center gap-4">
          {shuffled.map((syl, i) => (
            <button
              key={`${syl}-${i}`}
              type="button"
              onClick={() => void tapSyllable(syl)}
              className="kid-tile flex h-20 min-w-[80px] items-center justify-center px-6 type-word text-ink"
            >
              {syl}
            </button>
          ))}
        </div>
      </div>
    </KidShell>
  );
}

export function ReviewPlayPage() {
  return <LettersPlayPage />;
}
