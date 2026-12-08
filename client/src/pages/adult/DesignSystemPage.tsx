// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React from "react";
import { AdultShell } from "../../components/adult/AdultShell";
import { BandPill, KpiCard, MasteryPill, PageHeader } from "../../components/adult/Primitives";
import { Gini } from "../../components/kid/Gini";

const SWATCHES = [
  { name: "--paper", label: "Paper" },
  { name: "--surface", label: "Surface" },
  { name: "--surface-2", label: "Surface 2" },
  { name: "--ink", label: "Ink" },
  { name: "--ink-2", label: "Ink 2" },
  { name: "--primary", label: "Primary (Leaf)" },
  { name: "--sun", label: "Sun (Turmeric)" },
  { name: "--sky", label: "Sky (Calm)" },
  { name: "--berry", label: "Berry (Numbers)" },
  { name: "--secure", label: "Secure" },
  { name: "--alert", label: "Alert (Adult only)" },
];

export default function DesignSystemPage() {
  return (
    <AdultShell>
      <PageHeader
        title="Courtyard Classroom Design System"
        subtitle="Living reference for tokens, tri-script typography, states, Gini poses, and ReadingRibbon."
      />

      <div className="space-y-8">
        <section className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <h2 className="type-h2 mb-4 text-ink">Color tokens</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {SWATCHES.map((s) => (
              <div key={s.name} className="rounded-sm border p-2" style={{ borderColor: "var(--line)" }}>
                <div className="h-12 w-full rounded-sm border" style={{ backgroundColor: `var(${s.name})`, borderColor: "var(--line)" }} />
                <div className="mt-2 text-xs font-semibold text-ink">{s.label}</div>
                <div className="text-xs text-ink-2">{s.name}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-md border p-5 space-y-4" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <h2 className="type-h2 text-ink">Tri-script typography</h2>
          <div className="type-hero text-ink">ಅಕ್ಷರ · अक्षर · Akshara</div>
          <div className="type-akshara text-primary">ಅ · अ · A</div>
          <div className="type-story text-ink">ಮಾವಿನ ಮರದ ಕೆಳಗೆ ಗಿಣಿ ಕುಳಿತಿದೆ. · आम के पेड़ पर तोता बैठा है। · Gini sits by the mango tree.</div>
          <div className="reading-ribbon w-48" />
        </section>

        <section className="rounded-md border p-5 space-y-4" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <h2 className="type-h2 text-ink">Mastery &amp; NIPUN Lakshya pills</h2>
          <div className="flex flex-wrap gap-2">
            <MasteryPill status="not_started" />
            <MasteryPill status="learning" />
            <MasteryPill status="nearly" />
            <MasteryPill status="secure" />
            <BandPill band="beginning" />
            <BandPill band="approaching" />
            <BandPill band="meeting" />
            <BandPill band="above" />
          </div>
        </section>

        <section className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <h2 className="type-h2 mb-4 text-ink">Gini the parrot (4 poses)</h2>
          <div className="flex flex-wrap items-center gap-6">
            {(["idle", "listen", "cheer", "think"] as const).map((pose) => (
              <div key={pose} className="flex flex-col items-center gap-2">
                <Gini pose={pose} size={84} />
                <span className="type-label text-ink-2">{pose}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <KpiCard label="Primary KPI" value={48} hint="WCPM Class 2" />
          <KpiCard label="Sky Accent" value="94%" hint="Accuracy" accent="sky" />
          <KpiCard label="Berry Numeracy" value={6} hint="Games × 3 steps" accent="berry" />
        </section>
      </div>
    </AdultShell>
  );
}
