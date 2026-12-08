// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React from "react";
import { useNavigate } from "react-router-dom";
import { Home, Volume2 } from "lucide-react";
import { ParentalGate } from "./ParentalGate";
import { BrandWatermark } from "../BrandWatermark";

export function KidShell({
  homeTo = "/play",
  onReplayAudio,
  children,
}: {
  homeTo?: string;
  onReplayAudio: () => void;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();

  return (
    <div className="kid-mode-root min-h-[100dvh] w-full flex flex-col justify-between p-5 sm:p-6">
      {/* Top Bar: Home (left), ParentalGate (center), AudioButton (right) — all >= 64x64px */}
      <header className="mx-auto flex w-full max-w-xl items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate(homeTo)}
          className="kid-tile flex h-16 w-16 items-center justify-center"
          aria-label="Go to child home"
        >
          <Home className="h-8 w-8" style={{ color: "var(--primary)" }} strokeWidth={2.2} />
        </button>

        <ParentalGate onUnlock={() => navigate("/app")} />

        <button
          type="button"
          onClick={onReplayAudio}
          className="kid-tile flex h-16 w-16 items-center justify-center"
          style={{ backgroundColor: "var(--sky)", borderColor: "var(--sky)" }}
          aria-label="Hear instruction again"
        >
          <Volume2 className="h-8 w-8" style={{ color: "var(--on-primary)" }} strokeWidth={2.2} />
        </button>
      </header>

      {/* Single-column child stage */}
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center py-4">
        {children}
      </main>
      <BrandWatermark variant="childSafe" />
    </div>
  );
}
