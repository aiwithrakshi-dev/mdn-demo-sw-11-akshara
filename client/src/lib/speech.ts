// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import { LANGUAGES, type LanguageCode } from "../../../shared/learning/constants";
import { estimateWordTimingMap } from "../../../shared/learning/reading";

export function speakText(
  text: string,
  language: LanguageCode,
  options?: {
    rate?: number;
    onWordIndex?: (idx: number) => void;
    onEnd?: () => void;
  }
): { cancel: () => void; voiceAvailable: boolean } {
  const bcp47 = LANGUAGES[language]?.bcp47 ?? "en-IN";
  const timers: number[] = [];
  let cancelled = false;

  const scheduleFallbackTiming = () => {
    const map = estimateWordTimingMap(text, 75);
    map.forEach((entry, idx) => {
      const id = window.setTimeout(() => {
        if (!cancelled) options?.onWordIndex?.(idx);
      }, entry.startMs);
      timers.push(id);
    });
    const lastEnd = map[map.length - 1]?.endMs ?? 1200;
    timers.push(
      window.setTimeout(() => {
        if (!cancelled) options?.onEnd?.();
      }, lastEnd + 250)
    );
  };

  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    scheduleFallbackTiming();
    return {
      voiceAvailable: false,
      cancel: () => {
        cancelled = true;
        timers.forEach((t) => window.clearTimeout(t));
      },
    };
  }

  window.speechSynthesis.cancel();
  const voices = window.speechSynthesis.getVoices();
  const matchingVoice =
    voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(language));

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = bcp47;
  utter.rate = options?.rate ?? 0.88;
  if (matchingVoice) utter.voice = matchingVoice;

  let boundarySeen = false;
  const words = text.trim().split(/\s+/);

  utter.onboundary = (ev) => {
    if (ev.name === "word" && typeof ev.charIndex === "number") {
      boundarySeen = true;
      const prefix = text.slice(0, ev.charIndex).trim();
      const idx = prefix ? prefix.split(/\s+/).length : 0;
      if (idx < words.length) options?.onWordIndex?.(idx);
    }
  };

  utter.onend = () => {
    if (!cancelled) options?.onEnd?.();
  };

  utter.onerror = () => {
    if (!cancelled && !boundarySeen) {
      scheduleFallbackTiming();
    }
  };

  // Start fallback visual ribbon timer in case on-device voice doesn't emit word boundaries
  const map = estimateWordTimingMap(text, 75);
  map.forEach((entry, idx) => {
    const id = window.setTimeout(() => {
      if (!cancelled && !boundarySeen) options?.onWordIndex?.(idx);
    }, entry.startMs);
    timers.push(id);
  });

  try {
    window.speechSynthesis.speak(utter);
  } catch {
    scheduleFallbackTiming();
  }

  return {
    voiceAvailable: Boolean(matchingVoice),
    cancel: () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    },
  };
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startOptInSpeechRecognition(
  language: LanguageCode,
  onTranscript: (transcript: string, isFinal: boolean) => void,
  onError?: (msg: string) => void
): { stop: () => void } {
  const w = window as unknown as Record<string, any>;
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) {
    onError?.("Browser speech recognition is unavailable on this device.");
    return { stop: () => {} };
  }
  const rec = new Ctor();
  rec.lang = LANGUAGES[language]?.bcp47 ?? "en-IN";
  rec.continuous = true;
  rec.interimResults = true;

  rec.onresult = (event: any) => {
    let full = "";
    let final = false;
    for (let i = 0; i < event.results.length; i++) {
      full += event.results[i][0].transcript + " ";
      if (event.results[i].isFinal) final = true;
    }
    onTranscript(full.trim(), final);
  };
  rec.onerror = (e: any) => {
    onError?.(e?.error ? `Speech recognition: ${e.error}` : "Speech recognition stopped.");
  };
  rec.start();
  return {
    stop: () => {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    },
  };
}
