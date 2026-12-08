// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { Suspense, lazy, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { APP_NAME } from "../../../shared/learning/constants";
import { apiFetch, ApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { BrandWatermark } from "../components/BrandWatermark";

const LettersIntoWords = lazy(() => import("../components/three/LettersIntoWords"));

const DEMO_ACCOUNTS = [
  { label: "Parent (Gowda, Hassan)", email: "parent@gowda.demo" },
  { label: "Parent (Sharma, Bengaluru)", email: "parent@sharma.demo" },
  { label: "Teacher (Class 2)", email: "teacher@sahyadrischool.demo" },
  { label: "School Admin", email: "admin@sahyadrischool.demo" },
  { label: "Content Reviewer", email: "reviewer@akshara.demo" },
  { label: "Platform Admin", email: "admin@akshara.demo" },
];

function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-12" style={{ backgroundColor: "var(--paper)", color: "var(--ink)" }}>
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:col-span-6 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-ink-2 hover:underline">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to {APP_NAME}</span>
          </Link>
          <h1 className="type-h1 mt-6 text-ink">{title}</h1>
          <p className="type-body-sm mt-1.5 text-ink-2">{subtitle}</p>
          <div className="mt-6">{children}</div>
          <div className="mt-8 border-t pt-4" style={{ borderColor: "var(--line)" }}>
            <BrandWatermark variant="compact" />
          </div>
        </div>
      </div>

      <aside
        className="hidden lg:flex lg:col-span-6 flex-col items-center justify-center border-l p-12"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
      >
        <div className="w-full max-w-md">
          <Suspense
            fallback={
              <div className="h-72 w-full rounded-xl border" style={{ backgroundColor: "var(--surface-2)", borderColor: "var(--line)" }} />
            }
          >
            <LettersIntoWords className="h-80 w-full" />
          </Suspense>
          <h2 className="type-h2 mt-6 text-ink">Adults stay in charge</h2>
          <p className="type-body-sm mt-2 text-ink-2">
            Children never have passwords, email addresses, or chat. Parents and teachers sign in here, manage consent, and open child mode behind a parental gate.
          </p>
        </div>
      </aside>
    </div>
  );
}

export function LoginPage() {
  const { refresh, demoMode } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ user: { platformRole: string } }>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      await refresh();
      if (res.user.platformRole === "platform_admin") navigate("/admin");
      else if (res.user.platformRole === "content_reviewer") navigate("/app/review");
      else navigate("/app");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Adult sign in"
      subtitle="Sign in with your parent, teacher, reviewer, or administrator account."
    >
      {demoMode && (
        <div
          className="mb-6 rounded-md border p-4"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
        >
          <div className="type-label text-ink-2">Try a demo account (fills email &amp; password)</div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword("Demo@12345");
                  setError(null);
                }}
                className="rounded-sm border px-2.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: email === acc.email ? "var(--primary)" : "var(--surface-2)",
                  color: email === acc.email ? "var(--on-primary)" : "var(--ink)",
                  borderColor: "var(--line)",
                }}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="type-label block text-ink">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="parent@gowda.demo"
            className="mt-1.5 h-10 w-full rounded-sm border px-3 text-base"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)", color: "var(--ink)" }}
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="type-label block text-ink">
              Password
            </label>
            <Link to="/forgot-password" className="type-label underline" style={{ color: "var(--primary)" }}>
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-sm border px-3 text-base"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)", color: "var(--ink)" }}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-sm border p-3 text-sm"
            style={{ borderColor: "var(--alert)", color: "var(--alert)", backgroundColor: "var(--surface)" }}
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md text-base font-semibold disabled:opacity-60"
          style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Sign in</span>
        </button>

        <p className="type-body-sm text-center text-ink-2">
          New to {APP_NAME}?{" "}
          <Link to="/signup" className="font-semibold underline" style={{ color: "var(--primary)" }}>
            Create a family or school account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export function SignupPage() {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [orgKind, setOrgKind] = useState<"family" | "school">("family");
  const [orgName, setOrgName] = useState("");
  const [locale, setLocale] = useState<"en" | "kn" | "hi">("en");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await apiFetch("/api/v1/auth/signup", {
        method: "POST",
        body: JSON.stringify({ name, email, password, orgKind, orgName, locale }),
      });
      await refresh();
      navigate("/app/onboarding");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create account.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Create an adult account"
      subtitle="Next, we'll verify your adult guardian status and collect verifiable consent before adding any child."
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {(["family", "school"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setOrgKind(k)}
              className="h-10 rounded-md border text-sm font-semibold capitalize"
              style={{
                backgroundColor: orgKind === k ? "var(--primary)" : "var(--surface)",
                color: orgKind === k ? "var(--on-primary)" : "var(--ink)",
                borderColor: orgKind === k ? "var(--primary)" : "var(--line)",
              }}
            >
              {k}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="su-name" className="type-label block text-ink">Your name</label>
          <input
            id="su-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 h-10 w-full rounded-sm border px-3"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          />
        </div>

        <div>
          <label htmlFor="su-org" className="type-label block text-ink">
            {orgKind === "family" ? "Family name" : "School name"}
          </label>
          <input
            id="su-org"
            required
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder={orgKind === "family" ? "The Naik family" : "Vidya Primary School"}
            className="mt-1 h-10 w-full rounded-sm border px-3"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          />
        </div>

        <div>
          <label htmlFor="su-email" className="type-label block text-ink">Email</label>
          <input
            id="su-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 h-10 w-full rounded-sm border px-3"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          />
        </div>

        <div>
          <label htmlFor="su-pass" className="type-label block text-ink">Password (min 10 chars, letter + number)</label>
          <input
            id="su-pass"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 h-10 w-full rounded-sm border px-3"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          />
        </div>

        <div>
          <label htmlFor="su-lang" className="type-label block text-ink">Preferred notice language</label>
          <select
            id="su-lang"
            value={locale}
            onChange={(e) => setLocale(e.target.value as "en" | "kn" | "hi")}
            className="mt-1 h-10 w-full rounded-sm border px-3"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          >
            <option value="en">English</option>
            <option value="kn">ಕನ್ನಡ (Kannada)</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>
        </div>

        {error && (
          <div role="alert" className="rounded-sm border p-3 text-sm" style={{ borderColor: "var(--alert)", color: "var(--alert)" }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md text-base font-semibold"
          style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Continue to guardian verification</span>
        </button>

        <p className="type-body-sm text-center text-ink-2">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold underline" style={{ color: "var(--primary)" }}>
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<{ message: string; demoResetLink?: string; demoNote?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const data = await apiFetch<{ message: string; demoResetLink?: string; demoNote?: string }>(
        "/api/v1/auth/forgot-password",
        { method: "POST", body: JSON.stringify({ email }) }
      );
      setResult(data);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Reset adult password" subtitle="We'll queue a single-use 30-minute reset link.">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="fp-email" className="type-label block text-ink">Adult account email</label>
          <input
            id="fp-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 h-10 w-full rounded-sm border px-3"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="h-11 w-full rounded-md font-semibold"
          style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
        >
          Send reset link
        </button>
      </form>

      {result && (
        <div className="mt-5 rounded-md border p-4" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <p className="type-body-sm text-ink">{result.message}</p>
          {result.demoResetLink && (
            <div className="mt-3">
              <div className="type-label text-ink-2">{result.demoNote}</div>
              <Link to={result.demoResetLink} className="mt-1 inline-block font-semibold underline" style={{ color: "var(--primary)" }}>
                Open reset link now →
              </Link>
            </div>
          )}
        </div>
      )}
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/api/v1/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
      setTimeout(() => navigate("/login"), 1400);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reset password.");
    }
  };

  return (
    <AuthLayout title="Choose a new password" subtitle="Use at least 10 characters with a letter and a number.">
      {done ? (
        <div className="flex items-center gap-2 rounded-md border p-4" style={{ borderColor: "var(--secure)", color: "var(--secure)" }}>
          <CheckCircle2 className="h-5 w-5" />
          <span>Password updated. Redirecting to sign in…</span>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="rp-pass" className="type-label block text-ink">New password</label>
            <input
              id="rp-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 h-10 w-full rounded-sm border px-3"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
            />
          </div>
          {error && <p className="text-sm" style={{ color: "var(--alert)" }}>{error}</p>}
          <button type="submit" className="h-11 w-full rounded-md font-semibold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
            Update password
          </button>
        </form>
      )}
    </AuthLayout>
  );
}

export function InviteAcceptPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [invite, setInvite] = useState<{ email: string; role: string; orgName: string } | null>(null);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    apiFetch<{ invite: { email: string; role: string; orgName: string } }>(`/api/v1/auth/invite/${token}`)
      .then((d) => setInvite(d.invite))
      .catch((e) => setError(e instanceof ApiError ? e.message : "Invalid invite"));
  }, [token]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch(`/api/v1/auth/invite/${token}/accept`, {
        method: "POST",
        body: JSON.stringify({ name, password }),
      });
      await refresh();
      navigate("/app");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not accept invite.");
    }
  };

  return (
    <AuthLayout
      title={invite ? `Join ${invite.orgName}` : "Accept invitation"}
      subtitle={invite ? `Invited as ${invite.role} (${invite.email})` : "Checking your invitation…"}
    >
      {error && <div className="mb-4 rounded-sm border p-3 text-sm" style={{ borderColor: "var(--alert)", color: "var(--alert)" }}>{error}</div>}
      {invite && (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="inv-name" className="type-label block text-ink">Your name</label>
            <input
              id="inv-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 h-10 w-full rounded-sm border px-3"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
            />
          </div>
          <div>
            <label htmlFor="inv-pass" className="type-label block text-ink">Password (min 10 chars, letter + number)</label>
            <input
              id="inv-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 h-10 w-full rounded-sm border px-3"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
            />
          </div>
          <button type="submit" className="h-11 w-full rounded-md font-semibold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
            Accept &amp; sign in
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
