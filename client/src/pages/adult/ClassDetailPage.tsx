// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, Copy, FileText, Play, Send, Users } from "lucide-react";
import { apiFetch } from "../../lib/api";
import { AdultShell } from "../../components/adult/AdultShell";
import { BandPill, CardSkeleton, ErrorState, PageHeader } from "../../components/adult/Primitives";
import { Illustration } from "../../components/kid/illustrations";
import type { TargetBand } from "../../../../shared/learning/constants";

interface ClassDetailResponse {
  class: { id: string; name: string; classLevel: string; language: string };
  roster: Array<{
    id: string;
    nickname: string;
    avatarKey: string;
    consentStatus: string;
    latestCheck?: { band: TargetBand; wcpm: number } | null;
  }>;
  consentRequests: Array<{
    id: string;
    childNickname: string;
    status: string;
    token: string;
  }>;
  assignments: Array<{ id: string; title: string; dueOn: string | null }>;
}

export default function ClassDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState<ClassDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [assignTitle, setAssignTitle] = useState("");
  const [assignBusy, setAssignBusy] = useState(false);

  const load = () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    apiFetch<ClassDetailResponse>(`/api/v1/classes/${id}`)
      .then((d) => setData(d))
      .catch((e) => setError(e.message || "Could not load class"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const copyTokenUrl = async (reqId: string, token: string) => {
    const url = `${window.location.origin}/consent/${token}`;
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopiedId(reqId);
    window.setTimeout(() => setCopiedId(null), 2500);
  };

  const createAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !assignTitle.trim()) return;
    setAssignBusy(true);
    try {
      await apiFetch(`/api/v1/assignments`, {
        method: "POST",
        body: JSON.stringify({
          classId: id,
          title: assignTitle.trim(),
          dueOn: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        }),
      });
      setAssignTitle("");
      load();
    } finally {
      setAssignBusy(false);
    }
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
        <ErrorState message={error ?? "Class not found"} onRetry={load} />
      </AdultShell>
    );
  }

  const pendingReqs = (data.consentRequests ?? []).filter((r) => r.status === "pending");

  return (
    <AdultShell>
      <PageHeader
        title={data.class.name}
        subtitle={`${data.class.classLevel.replace("_", " ").toUpperCase()} · ${data.class.language.toUpperCase()} · ${data.roster.length} consented students`}
        action={
          <>
            <a
              href={`/api/v1/worksheets/class/${data.class.id}.pdf`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-md border px-3.5 text-sm font-semibold"
              style={{ borderColor: "var(--line)", backgroundColor: "var(--surface)", color: "var(--ink)" }}
            >
              <FileText className="h-4 w-4" />
              <span>Print A4 worksheet</span>
            </a>
            <Link
              to="/play"
              className="inline-flex h-10 items-center gap-2 rounded-md px-4 text-sm font-semibold"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <Play className="h-4 w-4" />
              <span>Class device mode</span>
            </Link>
          </>
        }
      />

      <div className="space-y-6">
        {/* Pending Parent Consent Requests */}
        {pendingReqs.length > 0 && (
          <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--sun)" }}>
            <h2 className="type-h2 mb-3 text-ink">Waiting for parent consent ({pendingReqs.length})</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {pendingReqs.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-2 rounded-sm border px-3 py-2 text-sm"
                  style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}
                >
                  <span className="font-semibold text-ink">{req.childNickname}</span>
                  <button
                    type="button"
                    onClick={() => void copyTokenUrl(req.id, req.token)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-sm border px-3 text-xs font-semibold"
                    style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
                  >
                    {copiedId === req.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedId === req.id ? "Link copied" : "Copy WhatsApp consent link"}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ClassGrid */}
        <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="type-h2 text-ink">Class grid</h2>
            <span className="type-label text-ink-2">
              <Users className="mr-1 inline h-4 w-4" />
              {data.roster.length} active · {pendingReqs.length} pending consent
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-ink-2" style={{ borderColor: "var(--line)" }}>
                  <th className="py-2 pr-4">Child</th>
                  <th className="py-2 pr-4">Reading band</th>
                  <th className="py-2 pr-4">WCPM</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.roster.map((st) => (
                  <tr key={st.id} className="border-b" style={{ borderColor: "var(--line)" }}>
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-2.5">
                        <Illustration name={st.avatarKey} size={36} label={st.nickname} />
                        <Link to={`/app/children/${st.id}`} className="font-semibold text-ink hover:underline">
                          {st.nickname}
                        </Link>
                      </div>
                    </td>
                    <td className="py-2.5 pr-4">
                      <BandPill band={st.latestCheck?.band} />
                    </td>
                    <td className="py-2.5 pr-4 text-ink-2">{st.latestCheck?.wcpm != null ? st.latestCheck.wcpm : "—"}</td>
                    <td className="py-2.5 text-right">
                      <Link
                        to={`/play/${st.id}/check`}
                        className="inline-flex h-9 items-center rounded-sm border px-3 text-xs font-semibold"
                        style={{ borderColor: "var(--line)", color: "var(--ink)" }}
                      >
                        Reading check
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Assignments */}
        <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <h2 className="type-h2 mb-3 text-ink">Class assignments</h2>
          <form onSubmit={createAssignment} className="mb-4 flex flex-wrap gap-2">
            <input
              type="text"
              value={assignTitle}
              onChange={(e) => setAssignTitle(e.target.value)}
              placeholder="e.g. Practise Kannada vowels ಅ–ಈ and read Mango Tree story"
              className="h-10 min-w-[240px] flex-1 rounded-sm border px-3 text-sm"
              style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}
            />
            <button
              type="submit"
              disabled={assignBusy}
              className="inline-flex h-10 items-center gap-1.5 rounded-md px-4 text-sm font-semibold"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <Send className="h-4 w-4" />
              <span>Assign to class</span>
            </button>
          </form>

          {data.assignments.length === 0 ? (
            <p className="type-body-sm text-ink-2">No assignments yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {data.assignments.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between rounded-sm border px-3 py-2"
                  style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}
                >
                  <span className="font-medium text-ink">{a.title}</span>
                  <span className="text-xs text-ink-2">{a.dueOn ? `Due ${a.dueOn}` : "Active"}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AdultShell>
  );
}
