// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useState } from "react";
import { Play, ShieldAlert } from "lucide-react";
import { apiFetch } from "../../lib/api";
import { AdultShell } from "../../components/adult/AdultShell";
import { KpiCard, PageHeader } from "../../components/adult/Primitives";

interface AdminOverview {
  stats: {
    organizations: number;
    adultUsers: number;
    skills: number;
    storiesApproved: number;
    storiesInReview: number;
  };
  organizations: Array<{ id: string; name: string; kind: string; city: string | null; state: string | null }>;
  users: Array<{ id: string; name: string; email: string; platformRole: string; createdAt: string }>;
  jobRuns: Array<{ id: string; jobName: string; status: string; summary: string | null; startedAt: string }>;
}

export function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverview | null>(null);

  useEffect(() => {
    apiFetch<AdminOverview>("/api/v1/admin/overview").then(setData).catch(() => {});
  }, []);

  return (
    <AdultShell>
      <PageHeader
        title="Platform admin overview"
        subtitle="System-wide health, organisations, and curriculum metrics. Child profiles and child learning records are never exposed here."
      />
      <div className="mb-4 flex items-center gap-2 rounded-md border p-3 text-sm" style={{ borderColor: "var(--primary)", backgroundColor: "var(--surface)" }}>
        <ShieldAlert className="h-4 w-4" style={{ color: "var(--primary)" }} />
        <span>Privacy boundary active: Platform Admin has zero access to individual child records.</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Organisations" value={data?.stats.organizations ?? "—"} />
        <KpiCard label="Adult users" value={data?.stats.adultUsers ?? "—"} accent="sky" />
        <KpiCard label="Curriculum skills" value={data?.stats.skills ?? "—"} accent="berry" />
        <KpiCard label="Stories in review" value={data?.stats.storiesInReview ?? "—"} accent="sun" />
      </div>
    </AdultShell>
  );
}

export function AdminOrgsPage() {
  const [orgs, setOrgs] = useState<AdminOverview["organizations"]>([]);
  useEffect(() => {
    apiFetch<AdminOverview>("/api/v1/admin/overview").then((d) => setOrgs(d.organizations)).catch(() => {});
  }, []);
  return (
    <AdultShell>
      <PageHeader title="Organisations" subtitle="Families and schools registered on Akshara." />
      <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-ink-2" style={{ borderColor: "var(--line)" }}>
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Type</th>
              <th className="py-2">Location</th>
            </tr>
          </thead>
          <tbody>
            {orgs.map((o) => (
              <tr key={o.id} className="border-b" style={{ borderColor: "var(--line)" }}>
                <td className="py-2.5 pr-4 font-semibold text-ink">{o.name}</td>
                <td className="py-2.5 pr-4 uppercase text-ink-2">{o.kind}</td>
                <td className="py-2.5 text-ink-2">{[o.city, o.state].filter(Boolean).join(", ") || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdultShell>
  );
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminOverview["users"]>([]);
  useEffect(() => {
    apiFetch<AdminOverview>("/api/v1/admin/overview").then((d) => setUsers(d.users)).catch(() => {});
  }, []);
  return (
    <AdultShell>
      <PageHeader title="Adult users" subtitle="Adult accounts only — children never have accounts or credentials." />
      <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-ink-2" style={{ borderColor: "var(--line)" }}>
              <th className="py-2 pr-4">Full name</th>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2">Platform role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b" style={{ borderColor: "var(--line)" }}>
                <td className="py-2.5 pr-4 font-semibold text-ink">{u.name}</td>
                <td className="py-2.5 pr-4 text-ink-2">{u.email}</td>
                <td className="py-2.5 text-ink-2">{u.platformRole}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdultShell>
  );
}

export function AdminCurriculumPage() {
  const [stories, setStories] = useState<Array<{ id: string; title: string; language: string; status: string }>>([]);
  useEffect(() => {
    apiFetch<{ stories: typeof stories }>("/api/v1/stories").then((d) => setStories(d.stories)).catch(() => {});
  }, []);
  return (
    <AdultShell>
      <PageHeader title="Curriculum & stories" subtitle="Tri-lingual skill progression and story approval status." />
      <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
        <div className="mb-3 text-sm text-ink-2">Total stories: {stories.length}</div>
        <div className="grid gap-2 sm:grid-cols-2">
          {stories.slice(0, 20).map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-sm border px-3 py-2 text-sm" style={{ borderColor: "var(--line)" }}>
              <span className="truncate font-medium text-ink">{s.title}</span>
              <span className="text-xs text-ink-2">
                {s.language.toUpperCase()} · {s.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </AdultShell>
  );
}

export function AdminSystemJobsPage() {
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const runJob = async (jobName: string) => {
    setBusy(true);
    setResult(null);
    try {
      const res = await apiFetch<{ ok: boolean; result?: unknown }>(`/api/v1/admin/jobs/${jobName}/run`, {
        method: "POST",
      });
      setResult(`Job "${jobName}" completed (${res.ok ? "ok" : "done"}).`);
    } catch (e: any) {
      setResult(`Job "${jobName}" failed: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const jobs = [
    { id: "expire_recordings", label: "Expire optional audio recordings (>30 days)" },
    { id: "consent_reminders", label: "Send pending parental consent reminders" },
    { id: "recompute_skills", label: "Recompute BKT/Leitner skill mastery" },
    { id: "weekly_summaries", label: "Generate weekly family & school summaries" },
  ];

  return (
    <AdultShell>
      <PageHeader title="System & background jobs" subtitle="Manually trigger scheduled maintenance jobs or inspect system health." />
      {result && (
        <div className="mb-4 rounded-md border p-3 text-sm" style={{ borderColor: "var(--primary)", backgroundColor: "var(--surface)" }}>
          {result}
        </div>
      )}
      <div className="space-y-3">
        {jobs.map((j) => (
          <div
            key={j.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-4"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div>
              <div className="font-semibold text-ink">{j.label}</div>
              <div className="text-xs text-ink-2">Job ID: {j.id}</div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runJob(j.id)}
              className="inline-flex h-10 items-center gap-1.5 rounded-md px-4 text-sm font-semibold"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <Play className="h-4 w-4" />
              <span>Run now</span>
            </button>
          </div>
        ))}
      </div>
    </AdultShell>
  );
}
