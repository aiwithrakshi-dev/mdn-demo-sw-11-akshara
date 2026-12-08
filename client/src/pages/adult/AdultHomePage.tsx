// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, FileText, Play, Plus, ShieldCheck, Users } from "lucide-react";
import { apiFetch } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import { AdultShell } from "../../components/adult/AdultShell";
import { BandPill, CardSkeleton, EmptyState, ErrorState, KpiCard, PageHeader } from "../../components/adult/Primitives";
import { Illustration } from "../../components/kid/illustrations";
import type { TargetBand } from "../../../../shared/learning/constants";

interface ChildCardItem {
  id: string;
  nickname: string;
  avatarKey: string;
  ageBand: string;
  classLevel: string;
  learningLanguage: string;
  consentStatus: string;
  latestBand?: TargetBand | null;
  latestWcpm?: number | null;
  secureSkills?: number;
}

interface ClassItem {
  id: string;
  name: string;
  classLevel: string;
  language: string;
  consentedCount: number;
  pendingCount: number;
}

export default function AdultHomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [childrenList, setChildrenList] = useState<ChildCardItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      apiFetch<{ children: ChildCardItem[] }>("/api/v1/children").catch(() => ({ children: [] })),
      user?.orgKind === "school"
        ? apiFetch<{ classes: ClassItem[] }>("/api/v1/classes").catch(() => ({ classes: [] }))
        : Promise.resolve({ classes: [] }),
    ])
      .then(([cRes, clRes]) => {
        setChildrenList(cRes.children);
        setClasses(clRes.classes);
      })
      .catch((e) => setError(e.message || "Could not load dashboard"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [user?.orgKind]);

  const isSchool = user?.orgKind === "school";
  const pendingConsent = childrenList.filter((c) => c.consentStatus !== "verified").length;

  return (
    <AdultShell>
      <PageHeader
        title={isSchool ? `${user?.orgName ?? "School"} workspace` : `Welcome, ${user?.name ?? "Parent"}`}
        subtitle={
          isSchool
            ? "Track classroom fluency against NIPUN Bharat Lakshya targets and manage parent consent."
            : "15 calm minutes a day in Kannada, Hindi, or English. Hand the phone to your child whenever you are ready."
        }
        action={
          <>
            <Link
              to="/app/onboarding"
              className="inline-flex h-11 items-center gap-2 rounded-md border px-4 text-sm font-semibold"
              style={{ borderColor: "var(--line)", backgroundColor: "var(--surface)", color: "var(--ink)" }}
            >
              <Plus className="h-4 w-4" />
              <span>{isSchool ? "Add class / child" : "Add child"}</span>
            </Link>
            {(user?.memberRole === "parent" || user?.memberRole === "teacher") && (
              <Link
                to="/play"
                className="inline-flex h-11 items-center gap-2 rounded-md px-4 text-sm font-semibold"
                style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
              >
                <Play className="h-4 w-4" />
                <span>Hand phone to child</span>
              </Link>
            )}
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          <CardSkeleton rows={2} />
          <CardSkeleton rows={2} />
          <CardSkeleton rows={2} />
        </div>
      ) : (
        <div className="space-y-8">
          {/* KPI strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label={isSchool ? "Consented children" : "Children"}
              value={childrenList.filter((c) => c.consentStatus === "verified").length}
              hint={isSchool ? "Active in practice" : "Profiles with verified consent"}
            />
            {isSchool && (
              <KpiCard
                label="Classes"
                value={classes.length}
                hint="Assigned sections"
                accent="sky"
              />
            )}
            <KpiCard
              label="Pending consent"
              value={pendingConsent}
              hint={pendingConsent > 0 ? "Awaiting parent sign-off" : "All consent verified"}
              accent={pendingConsent > 0 ? "sun" : "primary"}
            />
            <KpiCard
              label="Reading checks"
              value={childrenList.filter((c) => c.latestBand).length}
              hint="Children with recent WCPM"
              accent="berry"
            />
          </div>

          {/* School classes section */}
          {isSchool && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="type-h2 text-ink">Classes</h2>
                <Link to="/app/reports" className="text-sm font-semibold" style={{ color: "var(--primary)" }}>
                  Printable reports →
                </Link>
              </div>
              {classes.length === 0 ? (
                <EmptyState
                  illustration="bell"
                  title="No classes yet"
                  description="Create your first class to generate parent consent links and track reading fluency."
                  action={
                    <Link
                      to="/app/onboarding"
                      className="inline-flex h-11 items-center gap-2 rounded-md px-4 text-sm font-semibold"
                      style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                    >
                      Create class
                    </Link>
                  }
                />
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {classes.map((cls) => (
                    <Link
                      key={cls.id}
                      to={`/app/classes/${cls.id}`}
                      className="group flex flex-col justify-between rounded-md border p-5 transition-colors hover:border-[var(--primary)]"
                      style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)", boxShadow: "var(--shadow-1)" }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="type-h2 text-ink">{cls.name}</div>
                          <div className="type-body-sm mt-1 text-ink-2">
                            {cls.classLevel.toUpperCase()} · Language: {cls.language.toUpperCase()}
                          </div>
                        </div>
                        <Users className="h-5 w-5 text-ink-2" />
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t pt-3 text-sm" style={{ borderColor: "var(--line)" }}>
                        <span className="text-ink-2">
                          <strong className="text-ink">{cls.consentedCount}</strong> active ·{" "}
                          <strong style={{ color: cls.pendingCount > 0 ? "var(--sun-text)" : "var(--ink)" }}>
                            {cls.pendingCount}
                          </strong>{" "}
                          pending consent
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold" style={{ color: "var(--primary)" }}>
                          Open <ArrowRight className="h-4 w-4" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Children list */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="type-h2 text-ink">{isSchool ? "Students" : "Your children"}</h2>
              <Link to="/app/checks" className="text-sm font-semibold" style={{ color: "var(--primary)" }}>
                Start a reading check →
              </Link>
            </div>
            {childrenList.length === 0 ? (
              <EmptyState
                illustration="mango"
                title="Add your first child profile"
                description="Give verifiable parental consent once, choose a nickname and avatar, and start 15-minute practice."
                action={
                  <Link
                    to="/app/onboarding"
                    className="inline-flex h-11 items-center gap-2 rounded-md px-5 text-sm font-semibold"
                    style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                  >
                    Start onboarding
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {childrenList.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-col justify-between rounded-md border p-5"
                    style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)", boxShadow: "var(--shadow-1)" }}
                  >
                    <div className="flex items-center gap-3.5">
                      <Illustration name={c.avatarKey} size={56} label={c.nickname} />
                      <div className="min-w-0">
                        <div className="type-h2 truncate text-ink">{c.nickname}</div>
                        <div className="type-body-sm text-ink-2">
                          {c.classLevel.replace("class", "Class ")} · {c.learningLanguage.toUpperCase()}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <BandPill band={c.latestBand} />
                      {c.latestWcpm != null && (
                        <span className="type-label text-ink-2">{c.latestWcpm} WCPM</span>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t pt-3" style={{ borderColor: "var(--line)" }}>
                      <button
                        type="button"
                        onClick={() => navigate(`/app/children/${c.id}`)}
                        className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md border text-sm font-semibold"
                        style={{ borderColor: "var(--line)", backgroundColor: "var(--surface-2)", color: "var(--ink)" }}
                      >
                        <FileText className="h-4 w-4" />
                        <span>Progress</span>
                      </button>
                      {(user?.memberRole === "parent" || user?.memberRole === "teacher") && c.consentStatus === "verified" && (
                        <button
                          type="button"
                          onClick={() => navigate(`/play/${c.id}`)}
                          className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md text-sm font-semibold"
                          style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                        >
                          <Play className="h-4 w-4" />
                          <span>Practice</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Quick links */}
          <section className="grid gap-4 sm:grid-cols-3">
            <Link
              to="/app/library"
              className="flex items-center gap-3 rounded-md border p-4 hover:border-[var(--primary)]"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
            >
              <BookOpen className="h-5 w-5" style={{ color: "var(--primary)" }} />
              <div>
                <div className="font-semibold text-ink">Decodable story library</div>
                <div className="text-xs text-ink-2">Browse Kannada, Hindi &amp; English stories</div>
              </div>
            </Link>
            <Link
              to="/app/reports"
              className="flex items-center gap-3 rounded-md border p-4 hover:border-[var(--primary)]"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
            >
              <FileText className="h-5 w-5" style={{ color: "var(--sky)" }} />
              <div>
                <div className="font-semibold text-ink">Printable A4 PDFs</div>
                <div className="text-xs text-ink-2">Progress reports &amp; tracing worksheets</div>
              </div>
            </Link>
            <Link
              to="/app/consent"
              className="flex items-center gap-3 rounded-md border p-4 hover:border-[var(--primary)]"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
            >
              <ShieldCheck className="h-5 w-5" style={{ color: "var(--berry)" }} />
              <div>
                <div className="font-semibold text-ink">Consent &amp; child data rights</div>
                <div className="text-xs text-ink-2">DPDP Act Section 9 export &amp; deletion</div>
              </div>
            </Link>
          </section>
        </div>
      )}
    </AdultShell>
  );
}
