// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { lazy, Suspense, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { apiFetch } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import { AdultShell } from "../../components/adult/AdultShell";
import { PageHeader } from "../../components/adult/Primitives";
import { Illustration } from "../../components/kid/illustrations";
import type { AgeBand, ClassLevel, LanguageCode } from "../../../../shared/learning/constants";

const LettersIntoWords = lazy(() => import("../../components/three/LettersIntoWords"));

const AVATARS = ["parrot", "mango", "kite", "lotus", "lamp", "bus"];

export function OnboardingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [parentName, setParentName] = useState(user?.name ?? "");
  const [consentChecked, setConsentChecked] = useState(false);
  const [nickname, setNickname] = useState("");
  const [avatarKey, setAvatarKey] = useState("parrot");
  const [ageBand, setAgeBand] = useState<AgeBand>(6);
  const [classLevel, setClassLevel] = useState<ClassLevel>("class_1");
  const [learningLanguage, setLearningLanguage] = useState<LanguageCode>("kn");
  const [createdChildId, setCreatedChildId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submitConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!consentChecked || !parentName.trim()) {
      setError("Please confirm parental consent and enter your full name.");
      return;
    }
    setBusy(true);
    try {
      await apiFetch("/api/v1/guardian-verification", {
        method: "POST",
        body: JSON.stringify({
          guardianName: parentName.trim(),
          method: "digilocker_sim",
        }),
      });
      setStep(2);
    } catch (err: any) {
      setError(err.message || "Could not record consent");
    } finally {
      setBusy(false);
    }
  };

  const createChild = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!nickname.trim()) {
      setError("Please enter a nickname for your child (never a full legal name).");
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ child: { id: string } }>("/api/v1/children", {
        method: "POST",
        body: JSON.stringify({
          nickname: nickname.trim(),
          avatarKey,
          ageBand,
          classLevel,
          homeLanguage: learningLanguage,
          learningLanguage,
        }),
      });
      setCreatedChildId(res.child.id);
      setStep(3);
    } catch (err: any) {
      setError(err.message || "Could not create child profile");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdultShell>
      <PageHeader
        title="Add a child profile"
        subtitle="Verifiable parental consent first, then a minimal profile (nickname, avatar, age band, language)."
      />

      <div className="mx-auto max-w-2xl rounded-md border p-6" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
        {error && (
          <div className="mb-4 rounded-sm border p-3 text-sm" style={{ borderColor: "var(--alert)", color: "var(--alert)" }}>
            {error}
          </div>
        )}

        {step === 1 && (
          <form onSubmit={submitConsent} className="space-y-4">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <ShieldCheck className="h-5 w-5" style={{ color: "var(--primary)" }} />
              <span>Step 1 of 2 · Verifiable parental consent (DPDP Act Section 9)</span>
            </div>
            <p className="type-body-sm text-ink-2">
              Akshara stores only a nickname, avatar, age band, class level, language choice, and learning progress. No photos,
              no school roll numbers, no ads, and no third-party tracking. You can export or delete everything anytime.
            </p>
            <div>
              <label className="type-label mb-1 block text-ink-2" htmlFor="parent-name">
                Parent / legal guardian full name
              </label>
              <input
                id="parent-name"
                type="text"
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                required
                className="h-11 w-full rounded-sm border px-3"
                style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}
              />
            </div>
            <label className="flex items-start gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1"
              />
              <span>
                I am the parent or legal guardian and give verifiable consent to create a minimal learning profile and store
                practice progress for my child.
              </span>
            </label>
            <button
              type="submit"
              disabled={busy}
              className="h-11 rounded-md px-5 text-sm font-semibold"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              {busy ? "Recording consent…" : "Confirm consent & continue"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={createChild} className="space-y-5">
            <div className="font-semibold text-ink">Step 2 of 2 · Child profile</div>
            <div>
              <label className="type-label mb-1 block text-ink-2" htmlFor="child-nickname">
                Nickname (first name or pet name only)
              </label>
              <input
                id="child-nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="e.g. Diya"
                required
                className="h-11 w-full rounded-sm border px-3"
                style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}
              />
            </div>

            <div>
              <div className="type-label mb-2 text-ink-2">Choose an avatar</div>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {AVATARS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setAvatarKey(av)}
                    className="flex flex-col items-center rounded-md border-2 p-2"
                    style={{
                      borderColor: avatarKey === av ? "var(--primary)" : "var(--line)",
                      backgroundColor: avatarKey === av ? "var(--surface-2)" : "var(--paper)",
                    }}
                  >
                    <Illustration name={av} size={48} label={av} />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="type-label mb-1 block text-ink-2" htmlFor="age-band">
                  Age band
                </label>
                <select
                  id="age-band"
                  value={ageBand}
                  onChange={(e) => setAgeBand(Number(e.target.value) as AgeBand)}
                  className="h-11 w-full rounded-sm border px-3"
                  style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}
                >
                  <option value={5}>5 years</option>
                  <option value={6}>6 years</option>
                  <option value={7}>7 years</option>
                  <option value={8}>8 years</option>
                  <option value={9}>9 years</option>
                </select>
              </div>
              <div>
                <label className="type-label mb-1 block text-ink-2" htmlFor="class-level">
                  Class level
                </label>
                <select
                  id="class-level"
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value as ClassLevel)}
                  className="h-11 w-full rounded-sm border px-3"
                  style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}
                >
                  <option value="balvatika">Balvatika</option>
                  <option value="class_1">Class 1</option>
                  <option value="class_2">Class 2</option>
                  <option value="class_3">Class 3</option>
                </select>
              </div>
              <div>
                <label className="type-label mb-1 block text-ink-2" htmlFor="learn-lang">
                  Learning language
                </label>
                <select
                  id="learn-lang"
                  value={learningLanguage}
                  onChange={(e) => setLearningLanguage(e.target.value as LanguageCode)}
                  className="h-11 w-full rounded-sm border px-3"
                  style={{ borderColor: "var(--line)", backgroundColor: "var(--paper)" }}
                >
                  <option value="kn">Kannada (ಕನ್ನಡ)</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="h-11 rounded-md px-5 text-sm font-semibold"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              {busy ? "Creating profile…" : "Create child profile"}
            </button>
          </form>
        )}

        {step === 3 && (
          <div className="space-y-5 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10" style={{ color: "var(--secure)" }} />
            <h2 className="type-h1 text-ink">{nickname} is ready to play!</h2>
            <p className="type-body-sm text-ink-2">
              Hand the phone to {nickname} for a gentle 5-minute audio placement, or return to your adult dashboard.
            </p>
            <Suspense fallback={<div className="h-56 rounded-xl" style={{ backgroundColor: "var(--surface-2)" }} />}>
              <LettersIntoWords className="h-56 w-full" />
            </Suspense>
            <div className="flex flex-wrap justify-center gap-3">
              {createdChildId && (
                <button
                  type="button"
                  onClick={() => navigate(`/play/${createdChildId}/placement`)}
                  className="h-11 rounded-md px-6 text-sm font-semibold"
                  style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                >
                  Start 5-minute placement
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate("/app")}
                className="h-11 rounded-md border px-5 text-sm font-semibold"
                style={{ borderColor: "var(--line)", color: "var(--ink)" }}
              >
                Back to adult home
              </button>
            </div>
          </div>
        )}
      </div>
    </AdultShell>
  );
}

export function ConsentManagePage() {
  const [consents, setConsents] = useState<Array<{ id: string; parentName: string; method: string; status: string; grantedAt: string }>>([]);

  useEffect(() => {
    apiFetch<{ consents: typeof consents }>("/api/v1/consents")
      .then((d) => setConsents(d.consents))
      .catch(() => {});
  }, []);

  return (
    <AdultShell>
      <PageHeader
        title="Parental consent & child data rights"
        subtitle="Audit trail of verifiable parental consent records under India's DPDP Act Section 9."
      />
      <div className="rounded-md border p-5" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
        <h2 className="type-h2 mb-3 text-ink">Consent ledger</h2>
        {consents.length === 0 ? (
          <p className="type-body-sm text-ink-2">No consent records found yet. Complete onboarding to record parental consent.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-ink-2" style={{ borderColor: "var(--line)" }}>
                  <th className="py-2 pr-4">Guardian</th>
                  <th className="py-2 pr-4">Verification method</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Recorded</th>
                </tr>
              </thead>
              <tbody>
                {consents.map((c) => (
                  <tr key={c.id} className="border-b" style={{ borderColor: "var(--line)" }}>
                    <td className="py-2.5 pr-4 font-medium text-ink">{c.parentName}</td>
                    <td className="py-2.5 pr-4 text-ink-2">{c.method}</td>
                    <td className="py-2.5 pr-4 font-semibold" style={{ color: "var(--secure)" }}>{c.status}</td>
                    <td className="py-2.5 text-ink-2">{new Date(c.grantedAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdultShell>
  );
}
