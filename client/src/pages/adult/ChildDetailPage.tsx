// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Download, FileText, Play, Trash2, Volume2 } from "lucide-react";
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiFetch } from "../../lib/api";
import { AdultShell } from "../../components/adult/AdultShell";
import { BandPill, CardSkeleton, ErrorState, MasteryPill, PageHeader } from "../../components/adult/Primitives";
import { Illustration } from "../../components/kid/illustrations";
import type { MasteryStatus, TargetBand } from "../../../../shared/learning/constants";

interface ChildDetailResponse {
  child: {
    id: string;
    nickname: string;
    avatarKey: string;
    ageBand: number | string;
    classLevel: string;
    learningLanguage: string;
    consentStatus: string;
  };
  skills: Array<{
    id: string;
    domain: string;
    code: string;
    title: string;
  }>;
  skillStates?: Array<{
    skillId: string;
    status: MasteryStatus;
    pKnown: number;
  }>;
  readingChecks?: Array<{
    id: string;
    wcpm: number;
    accuracy: number;
    band: TargetBand;
    createdAt: string;
  }>;
  advice?: string[];
}

function getLakshyaRange(classLevel: string): { minWcpm: number; maxWcpm: number } {
  if (classLevel === "class_3") return { minWcpm: 55, maxWcpm: 65 };
  if (classLevel === "class_2") return { minWcpm: 40, maxWcpm: 50 };
  if (classLevel === "class_1") return { minWcpm: 20, maxWcpm: 35 };
  return { minWcpm: 10, maxWcpm: 25 };
}

export default function ChildDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<ChildDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    apiFetch<ChildDetailResponse>(`/api/v1/children/${id}`)
      .then((d) => setData(d))
      .catch((e) => setError(e.message || "Could not load child progress"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const exportJson = async () => {
    if (!id) return;
    const payload = await apiFetch<Record<string, unknown>>(`/api/v1/data-requests/export/${id}`);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `akshara-child-${data?.child.nickname ?? id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const deleteChild = async () => {
    if (!id) return;
    await apiFetch(`/api/v1/children/${id}`, { method: "DELETE" });
    navigate("/app");
  };

  if (loading) {
    return (
      <AdultShell>
        <CardSkeleton rows={5} />
      </AdultShell>
    );
  }

  if (error || !data) {
    return (
      <AdultShell>
        <ErrorState message={error ?? "Child not found"} onRetry={load} />
      </AdultShell>
    );
  }

  const checks = data.readingChecks ?? [];
  const stateMap = new Map((data.skillStates ?? []).map((s) => [s.skillId, s]));
  const targetBandRange = getLakshyaRange(data.child.classLevel);

  const chartData = checks
    .slice()
    .reverse()
    .map((r, idx) => ({
      name: new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) || `Check ${idx + 1}`,
      wcpm: r.wcpm,
      accuracy: Math.round(r.accuracy * 100),
    }));

  const latest = checks[0];

  return (
    <AdultShell>
      <PageHeader
        title={data.child.nickname}
        subtitle={`${data.child.classLevel.replace("_", " ").replace("class", "Class")} · ${data.child.learningLanguage.toUpperCase()} · Age ${data.child.ageBand}`}
        action={
          <>
            <Link
              to={`/play/${data.child.id}/check`}
              className="inline-flex h-10 items-center gap-2 rounded-md border px-3.5 text-sm font-semibold"
              style={{ borderColor: "var(--line)", backgroundColor: "var(--surface)", color: "var(--ink)" }}
            >
              <Volume2 className="h-4 w-4" />
              <span>Reading check</span>
            </Link>
            <a
              href={`/api/v1/reports/child/${data.child.id}.pdf`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-md border px-3.5 text-sm font-semibold"
              style={{ borderColor: "var(--line)", backgroundColor: "var(--surface)", color: "var(--ink)" }}
            >
              <FileText className="h-4 w-4" />
              <span>Print A4 PDF</span>
            </a>
            <Link
              to={`/play/${data.child.id}`}
              className="inline-flex h-10 items-center gap-2 rounded-md px-4 text-sm font-semibold"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <Play className="h-4 w-4" />
              <span>Start practice</span>
            </Link>
          </>
        }
      />

      <div className="space-y-6">
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="flex items-center gap-4 rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
            <Illustration name={data.child.avatarKey} size={72} label={data.child.nickname} />
            <div>
              <div className="type-label text-ink-2">Latest reading band</div>
              <div className="mt-1.5">
                <BandPill band={latest?.band} />
              </div>
              {latest && (
                <div className="mt-2 text-sm text-ink-2">
                  <strong>{latest.wcpm} WCPM</strong> · {Math.round(latest.accuracy * 100)}% accuracy
                </div>
              )}
            </div>
          </div>

          <div className="rounded-md border p-5 lg:col-span-2" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
            <h2 className="type-h2 text-ink">What to practise next</h2>
            <ul className="mt-2 space-y-1.5 text-sm text-ink-2">
              {(data.advice?.length ? data.advice : ["Spend 10–15 calm minutes on today's home path and read one decodable story together."]).map(
                (tip, i) => (
                  <li key={i}>• {tip}</li>
                )
              )}
            </ul>
          </div>
        </div>

        <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="type-h2 text-ink">Reading fluency (WCPM)</h2>
              <p className="type-body-sm text-ink-2">
                Shaded band shows the NIPUN Bharat Lakshya target ({targetBandRange.minWcpm}–{targetBandRange.maxWcpm} WCPM).
              </p>
            </div>
          </div>
          {chartData.length === 0 ? (
            <p className="type-body-sm py-8 text-center text-ink-2">
              No reading checks yet. Run a 30–60 second Listening Buddy check to plot fluency over time.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                  <XAxis dataKey="name" stroke="var(--ink-2)" fontSize={12} />
                  <YAxis stroke="var(--ink-2)" fontSize={12} domain={[0, Math.max(70, targetBandRange.maxWcpm + 15)]} />
                  <Tooltip />
                  <ReferenceArea
                    y1={targetBandRange.minWcpm}
                    y2={targetBandRange.maxWcpm}
                    fill="var(--secure)"
                    fillOpacity={0.14}
                  />
                  <Line type="monotone" dataKey="wcpm" stroke="var(--primary)" strokeWidth={3} dot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <h2 className="type-h2 mb-4 text-ink">Skill map</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.skills.slice(0, 24).map((sk) => {
              const st = stateMap.get(sk.id);
              return (
                <div
                  key={sk.id}
                  className="flex items-center justify-between gap-2 rounded-sm border p-3"
                  style={{ backgroundColor: "var(--paper)", borderColor: "var(--line)" }}
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-ink">{sk.title}</div>
                    <div className="text-xs text-ink-2">{sk.domain}</div>
                  </div>
                  <MasteryPill status={st?.status ?? "not_started"} />
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <h2 className="type-h2 text-ink">Child data rights (DPDP Act)</h2>
          <p className="type-body-sm mt-1 text-ink-2">
            Export all stored practice records as JSON, or permanently delete this child profile and all associated history.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void exportJson()}
              className="inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-semibold"
              style={{ borderColor: "var(--line)", backgroundColor: "var(--surface-2)", color: "var(--ink)" }}
            >
              <Download className="h-4 w-4" />
              <span>Export child data (JSON)</span>
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-semibold"
                style={{ borderColor: "var(--alert)", color: "var(--alert)" }}
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete child data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void deleteChild()}
                  className="h-10 rounded-md px-4 text-sm font-semibold"
                  style={{ backgroundColor: "var(--alert)", color: "var(--on-primary)" }}
                >
                  Confirm permanent deletion
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="h-10 rounded-md border px-3 text-sm"
                  style={{ borderColor: "var(--line)" }}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdultShell>
  );
}
