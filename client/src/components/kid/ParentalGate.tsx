// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useRef, useState } from "react";
import { Lock, X } from "lucide-react";

export function ParentalGate({
  onUnlock,
  label = "Grown-up",
}: {
  onUnlock: () => void;
  label?: string;
}) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [nums, setNums] = useState<[number, number]>([7, 8]);
  const [answer, setAnswer] = useState("");
  const [hint, setHint] = useState("");
  const intervalRef = useRef<number | null>(null);

  const startHold = () => {
    setHolding(true);
    const start = Date.now();
    intervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / 3000) * 100);
      setProgress(pct);
      if (pct >= 100) {
        stopHold();
        const a = 6 + Math.floor(Math.random() * 8);
        const b = 5 + Math.floor(Math.random() * 8);
        setNums([a, b]);
        setAnswer("");
        setHint("");
        setChallengeOpen(true);
      }
    }, 50);
  };

  const stopHold = () => {
    setHolding(false);
    setProgress(0);
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const submitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(answer.trim()) === nums[0] + nums[1]) {
      setChallengeOpen(false);
      onUnlock();
    } else {
      setHint("Not quite — try adding both numbers again.");
      setAnswer("");
    }
  };

  return (
    <>
      <button
        type="button"
        onPointerDown={startHold}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        onKeyDown={(e) => {
          // Accessible keyboard path for adults using screen readers
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setChallengeOpen(true);
          }
        }}
        className="relative inline-flex h-16 min-w-[64px] items-center justify-center gap-2 overflow-hidden rounded-full border-2 px-4 text-base font-bold select-none"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
          color: "var(--ink-2)",
        }}
        aria-label="Parental gate: press and hold for 3 seconds to exit child mode"
      >
        {holding && (
          <span
            className="absolute inset-y-0 left-0 opacity-25"
            style={{ width: `${progress}%`, backgroundColor: "var(--primary)" }}
          />
        )}
        <Lock className="relative z-10 h-5 w-5" strokeWidth={2} />
        <span className="relative z-10 hidden sm:inline">{holding ? "Hold..." : label}</span>
      </button>

      {challengeOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pg-title"
        >
          <div
            className="w-full max-w-sm rounded-xl border p-6"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)", boxShadow: "var(--shadow-2)" }}
          >
            <div className="flex items-center justify-between">
              <h2 id="pg-title" className="type-h2 text-ink">
                Grown-up check
              </h2>
              <button
                type="button"
                onClick={() => setChallengeOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-md"
                aria-label="Close"
              >
                <X className="h-5 w-5 text-ink-2" />
              </button>
            </div>
            <p className="type-body-sm mt-2 text-ink-2">
              Answer this quick sum to leave child mode and return to the adult space.
            </p>
            <form onSubmit={submitAnswer} className="mt-4 space-y-4">
              <div className="type-h1 text-center text-ink">
                {nums[0]} + {nums[1]} = ?
              </div>
              <input
                type="number"
                inputMode="numeric"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                autoFocus
                className="h-12 w-full rounded-sm border px-3 text-center text-xl font-bold"
                style={{ borderColor: "var(--line)", backgroundColor: "var(--surface-2)", color: "var(--ink)" }}
                aria-label="Sum answer"
              />
              {hint && (
                <p className="type-body-sm text-center" style={{ color: "var(--sky)" }}>
                  {hint}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setChallengeOpen(false)}
                  className="h-11 rounded-md border px-4 text-sm font-medium"
                  style={{ borderColor: "var(--line)", color: "var(--ink)" }}
                >
                  Stay in child mode
                </button>
                <button
                  type="submit"
                  className="h-11 rounded-md px-5 text-sm font-semibold"
                  style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                >
                  Leave child mode
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
