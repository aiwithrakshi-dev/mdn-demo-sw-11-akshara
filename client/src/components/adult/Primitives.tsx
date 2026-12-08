// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  CircleDashed,
  Clock,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { MasteryStatus, TargetBand } from "../../../../shared/learning/constants";
import { Illustration } from "../kid/illustrations";

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="type-h1 text-ink">{title}</h1>
        {subtitle && <p className="type-body-sm mt-1 text-ink-2">{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  accent = "primary",
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: "primary" | "sky" | "sun" | "berry";
}) {
  const colorVar =
    accent === "sky"
      ? "var(--sky)"
      : accent === "sun"
      ? "var(--sun-text)"
      : accent === "berry"
      ? "var(--berry)"
      : "var(--primary)";
  return (
    <div
      className="rounded-md border p-5"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--line)",
        boxShadow: "var(--shadow-1)",
      }}
    >
      <div className="type-label text-ink-2">{label}</div>
      <div className="type-figure-xl mt-2" style={{ color: colorVar }}>
        {value}
      </div>
      {hint && <div className="type-body-sm mt-1 text-ink-2">{hint}</div>}
    </div>
  );
}

export function MasteryPill({ status }: { status: MasteryStatus }) {
  const map: Record<MasteryStatus, { label: string; color: string; bg: string; Icon: React.ElementType }> = {
    not_started: { label: "Not started", color: "var(--ink-2)", bg: "var(--surface-2)", Icon: CircleDashed },
    learning: { label: "Learning", color: "var(--sky)", bg: "var(--surface-2)", Icon: Clock },
    nearly: { label: "Nearly", color: "var(--sun-text)", bg: "var(--surface-2)", Icon: TrendingUp },
    secure: { label: "Secure", color: "var(--secure)", bg: "var(--surface-2)", Icon: CheckCircle2 },
  };
  const cfg = map[status] ?? map.not_started;
  const Icon = cfg.Icon;
  return (
    <span
      className="type-label inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1"
      style={{ color: cfg.color, backgroundColor: cfg.bg, borderColor: "var(--line)" }}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

export function BandPill({ band }: { band: TargetBand | null | undefined }) {
  if (!band) {
    return (
      <span
        className="type-label inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1"
        style={{ color: "var(--ink-2)", backgroundColor: "var(--surface-2)", borderColor: "var(--line)" }}
      >
        <CircleDashed className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
        <span>Not checked</span>
      </span>
    );
  }
  const map: Record<TargetBand, { label: string; color: string; Icon: React.ElementType }> = {
    beginning: { label: "Beginning", color: "var(--ink-2)", Icon: Clock },
    approaching: { label: "Approaching", color: "var(--sky)", Icon: TrendingUp },
    meeting: { label: "Meeting", color: "var(--secure)", Icon: CheckCircle2 },
    above: { label: "Above", color: "var(--primary)", Icon: Sparkles },
  };
  const cfg = map[band];
  const Icon = cfg.Icon;
  return (
    <span
      className="type-label inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1"
      style={{ color: cfg.color, backgroundColor: "var(--surface-2)", borderColor: "var(--line)" }}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

export function EmptyState({
  illustration = "lamp",
  title,
  description,
  action,
}: {
  illustration?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-md border p-8 text-center"
      style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
    >
      <Illustration name={illustration} size={76} />
      <h2 className="type-h2 mt-4 text-ink">{title}</h2>
      <p className="type-body-sm mt-2 max-w-md text-ink-2">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-md border p-8 text-center"
      style={{ backgroundColor: "var(--surface)", borderColor: "var(--alert)" }}
      role="alert"
    >
      <AlertCircle className="h-8 w-8" style={{ color: "var(--alert)" }} strokeWidth={1.5} />
      <h2 className="type-h2 mt-3 text-ink">Unable to load this view</h2>
      <p className="type-body-sm mt-1 max-w-md text-ink-2">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-md px-4 text-sm font-semibold"
          style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
        >
          <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
          Try again
        </button>
      )}
    </div>
  );
}

export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div
      className="animate-pulse rounded-md border p-5"
      style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
      aria-busy="true"
    >
      <div className="h-5 w-1/3 rounded-sm" style={{ backgroundColor: "var(--surface-2)" }} />
      <div className="mt-4 space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-4 w-full rounded-sm" style={{ backgroundColor: "var(--surface-2)" }} />
        ))}
      </div>
    </div>
  );
}
