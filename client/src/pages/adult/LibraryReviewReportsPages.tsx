// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CheckCircle2, FileText, Moon, Plus, Sun, Volume2, XCircle } from "lucide-react";
import { apiFetch } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import { AdultShell } from "../../components/adult/AdultShell";
import { BandPill, EmptyState, PageHeader } from "../../components/adult/Primitives";
import type { LanguageCode, TargetBand } from "../../../../shared/learning/constants";

export function ChecksHubPage() {
  const [childrenList, setChildrenList] = useState<
    Array<{ id: string; nickname: string; classLevel: string; learningLanguage: string; latestBand?: TargetBand | null; latestWcpm?: number | null }>
  >([]);

  useEffect(() => {
    apiFetch<{ children: typeof childrenList }>("/api/v1/children")
      .then((d) => setChildrenList(d.children))
      .catch(() => {});
  }, []);

  return (
    <AdultShell>
      <PageHeader
        title="Timed reading checks"
        subtitle="30–60 second Listening Buddy checks measured against NIPUN Bharat Lakshya WCPM and comprehension targets."
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {childrenList.map((c) => (
          <div
            key={c.id}
            className="flex flex-col justify-between rounded-md border p-5"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div>
              <div className="type-h2 text-ink">{c.nickname}</div>
              <div className="type-body-sm text-ink-2">
                {c.classLevel.toUpperCase()} · {c.learningLanguage.toUpperCase()}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <BandPill band={c.latestBand} />
                {c.latestWcpm != null && <span className="text-xs text-ink-2">{c.latestWcpm} WCPM</span>}
              </div>
            </div>
            <Link
              to={`/play/${c.id}/check`}
              className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <Volume2 className="h-4 w-4" />
              <span>Start reading check</span>
            </Link>
          </div>
        ))}
      </div>
    </AdultShell>
  );
}

export function StoryLibraryPage() {
  const [stories, setStories] = useState<Array<{ id: string; title: string; language: LanguageCode; stage: number; status: string }>>([]);
  const [langFilter, setLangFilter] = useState<string>("all");
  const [showPropose, setShowPropose] = useState(false);
  const [title, setTitle] = useState("");
  const [lang, setLang] = useState<LanguageCode>("kn");
  const [pageText, setPageText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    apiFetch<{ stories: typeof stories }>("/api/v1/stories")
      .then((d) => setStories(d.stories))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const proposeStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !pageText.trim()) return;
    await apiFetch("/api/v1/stories/propose", {
      method: "POST",
      body: JSON.stringify({
        title: title.trim(),
        language: lang,
        level: 1,
        topic: "family",
        pages: [
          { text: pageText.trim(), illustrationKey: "mango" },
          { text: pageText.trim(), illustrationKey: "parrot" },
        ],
      }),
    });
    setTitle("");
    setPageText("");
    setShowPropose(false);
    setMsg("Story submitted to the reviewer queue. It will stay hidden from children until approved.");
    load();
  };

  const filtered = langFilter === "all" ? stories : stories.filter((s) => s.language === langFilter);

  return (
    <AdultShell>
      <PageHeader
        title="Decodable story library"
        subtitle="Only reviewer-approved stories are visible in Child Mode."
        action={
          <button
            type="button"
            onClick={() => setShowPropose((s) => !s)}
            className="inline-flex h-10 items-center gap-1.5 rounded-md px-4 text-sm font-semibold"
            style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
          >
            <Plus className="h-4 w-4" />
            <span>Propose a story</span>
          </button>
        }
      />

      {msg && (
        <div className="mb-4 rounded-md border p-3 text-sm" style={{ borderColor: "var(--secure)", color: "var(--secure)" }}>
          {msg}
        </div>
      )}

      {showPropose && (
        <form
          onSubmit={proposeStory}
          className="mb-6 space-y-3 rounded-md border p-5"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
        >
          <h2 className="type-h2 text-ink">Propose a new decodable story</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Story title"
              required
              className="h-10 rounded-sm border px-3 text-sm"
              style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}
            />
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as LanguageCode)}
              className="h-10 rounded-sm border px-3 text-sm"
              style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}
            >
              <option value="kn">Kannada</option>
              <option value="hi">Hindi</option>
              <option value="en">English</option>
            </select>
          </div>
          <textarea
            value={pageText}
            onChange={(e) => setPageText(e.target.value)}
            placeholder="First page decodable text…"
            required
            rows={3}
            className="w-full rounded-sm border p-3 text-sm"
            style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}
          />
          <button
            type="submit"
            className="h-10 rounded-md px-4 text-sm font-semibold"
            style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
          >
            Submit for review
          </button>
        </form>
      )}

      <div className="mb-4 flex gap-2">
        {["all", "kn", "hi", "en"].map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLangFilter(l)}
            className="h-9 rounded-sm border px-3 text-xs font-semibold uppercase"
            style={{
              backgroundColor: langFilter === l ? "var(--primary)" : "var(--surface)",
              color: langFilter === l ? "var(--on-primary)" : "var(--ink)",
              borderColor: "var(--line)",
            }}
          >
            {l === "all" ? "All languages" : l}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((st) => (
          <div
            key={st.id}
            className="rounded-md border p-4"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="font-semibold text-ink">{st.title}</div>
              <BookOpen className="h-4 w-4 shrink-0 text-ink-2" />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-ink-2">
              <span>
                {st.language.toUpperCase()} · Stage {st.stage}
              </span>
              <span className="font-semibold" style={{ color: st.status === "approved" ? "var(--secure)" : "var(--sun-text)" }}>
                {st.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </AdultShell>
  );
}

export function ReviewQueuePage() {
  const [queue, setQueue] = useState<Array<{ id: string; title: string; language: string; level: number; pages: Array<{ text: string }> }>>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = () => {
    apiFetch<{ stories: typeof queue }>("/api/v1/stories?status=in_review")
      .then((d) => setQueue(d.stories))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const decide = async (storyId: string, decision: "approved" | "changes_requested") => {
    await apiFetch(`/api/v1/stories/${storyId}/review`, {
      method: "POST",
      body: JSON.stringify({ decision: decision === "approved" ? "approve" : "return", reviewNotes: notes[storyId] || "" }),
    });
    load();
  };

  return (
    <AdultShell>
      <PageHeader
        title="Story review queue"
        subtitle="Check decodability, cultural fit, and child safety before approving a story for Child Mode."
      />
      {queue.length === 0 ? (
        <EmptyState
          illustration="lamp"
          title="Review queue is clear"
          description="All proposed stories have been reviewed. New proposals will appear here."
        />
      ) : (
        <div className="space-y-4">
          {queue.map((st) => (
            <div
              key={st.id}
              className="rounded-md border p-5 space-y-3"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
            >
              <div className="flex items-center justify-between">
                <h2 className="type-h2 text-ink">{st.title}</h2>
                <span className="type-label text-ink-2">
                  {st.language.toUpperCase()} · Level {st.level}
                </span>
              </div>
              <p className="type-body-sm rounded-sm border p-3" style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}>
                {st.pages?.[0]?.text ?? ""}
              </p>
              <input
                type="text"
                value={notes[st.id] ?? ""}
                onChange={(e) => setNotes((n) => ({ ...n, [st.id]: e.target.value }))}
                placeholder="Reviewer note (optional for approval, helpful for changes)"
                className="h-10 w-full rounded-sm border px-3 text-sm"
                style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void decide(st.id, "approved")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-md px-4 text-sm font-semibold"
                  style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Approve for children</span>
                </button>
                <button
                  type="button"
                  onClick={() => void decide(st.id, "changes_requested")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-md border px-4 text-sm font-semibold"
                  style={{ borderColor: "var(--alert)", color: "var(--alert)" }}
                >
                  <XCircle className="h-4 w-4" />
                  <span>Request changes</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdultShell>
  );
}

export function ReportsHubPage() {
  const [childrenList, setChildrenList] = useState<Array<{ id: string; nickname: string; classLevel: string }>>([]);
  const [classes, setClasses] = useState<Array<{ id: string; name: string; classLevel: string }>>([]);

  useEffect(() => {
    apiFetch<{ children: typeof childrenList }>("/api/v1/children").then((d) => setChildrenList(d.children)).catch(() => {});
    apiFetch<{ classes: typeof classes }>("/api/v1/classes").then((d) => setClasses(d.classes)).catch(() => {});
  }, []);

  return (
    <AdultShell>
      <PageHeader
        title="Printable A4 PDF reports & worksheets"
        subtitle="Clean ink-friendly A4 PDFs with Kannada, Devanagari, and English script support."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <h2 className="type-h2 mb-3 text-ink">Child progress reports</h2>
          <div className="space-y-2">
            {childrenList.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-sm border px-3 py-2.5" style={{ borderColor: "var(--line)" }}>
                <span className="font-medium text-ink">
                  {c.nickname} ({c.classLevel})
                </span>
                <a
                  href={`/api/v1/reports/child/${c.id}.pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold"
                  style={{ color: "var(--primary)" }}
                >
                  <FileText className="h-4 w-4" />
                  <span>Download PDF</span>
                </a>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <h2 className="type-h2 mb-3 text-ink">Class tracing &amp; word worksheets</h2>
          {classes.length === 0 ? (
            <p className="type-body-sm text-ink-2">Class worksheets are available for school accounts.</p>
          ) : (
            <div className="space-y-2">
              {classes.map((cl) => (
                <div key={cl.id} className="flex items-center justify-between rounded-sm border px-3 py-2.5" style={{ borderColor: "var(--line)" }}>
                  <span className="font-medium text-ink">{cl.name}</span>
                  <a
                    href={`/api/v1/worksheets/class/${cl.id}.pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold"
                    style={{ color: "var(--primary)" }}
                  >
                    <FileText className="h-4 w-4" />
                    <span>Worksheet PDF</span>
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdultShell>
  );
}

export function ActivityLogPage() {
  const [logs, setLogs] = useState<Array<{ id: string; action: string; entityType: string; createdAt: string }>>([]);

  useEffect(() => {
    apiFetch<{ logs: typeof logs }>("/api/v1/activity")
      .then((d) => setLogs(d.logs))
      .catch(() => {});
  }, []);

  return (
    <AdultShell>
      <PageHeader title="Activity & audit log" subtitle="Recent consent, reading check, and review events in your workspace." />
      <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
        {logs.length === 0 ? (
          <p className="type-body-sm text-ink-2">No activity logged yet.</p>
        ) : (
          <ul className="divide-y" style={{ borderColor: "var(--line)" }}>
            {logs.map((l) => (
              <li key={l.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="font-medium text-ink">
                  {l.action} <span className="text-ink-2">({l.entityType})</span>
                </span>
                <span className="text-xs text-ink-2">{new Date(l.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AdultShell>
  );
}

export function SettingsPage() {
  const { user, setTheme } = useAuth();

  return (
    <AdultShell>
      <PageHeader title="Account & workspace settings" subtitle="Preferences for your adult dashboard. Child Mode always stays warm and sunlit." />
      <div className="max-w-2xl space-y-4">
        <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <h2 className="type-h2 text-ink">Profile</h2>
          <div className="mt-3 space-y-1 text-sm text-ink-2">
            <div>
              <strong className="text-ink">Name:</strong> {user?.name}
            </div>
            <div>
              <strong className="text-ink">Email:</strong> {user?.email}
            </div>
            <div>
              <strong className="text-ink">Role:</strong> {user?.memberRole ?? user?.platformRole}
            </div>
            <div>
              <strong className="text-ink">Plan:</strong> Demo plan, no billing
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <div>
            <h2 className="type-h2 text-ink">Adult appearance</h2>
            <p className="type-body-sm text-ink-2">Switch between Courtyard Light and Night Slate for adult views.</p>
          </div>
          <button
            type="button"
            onClick={() => void setTheme(user?.theme === "dark" ? "light" : "dark")}
            className="inline-flex h-11 items-center gap-2 rounded-md border px-4 text-sm font-semibold"
            style={{ borderColor: "var(--line)", backgroundColor: "var(--surface-2)", color: "var(--ink)" }}
          >
            {user?.theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span>{user?.theme === "dark" ? "Switch to Light" : "Switch to Dark"}</span>
          </button>
        </div>
      </div>
    </AdultShell>
  );
}
