// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { APP_NAME, LANGUAGES, type LanguageCode } from "../../../shared/learning/constants";
import { apiFetch, ApiError } from "../lib/api";

export default function PublicConsentPage() {
  const { token } = useParams();
  const [reqData, setReqData] = useState<{
    childNickname: string;
    ageBand: number;
    homeLanguage: LanguageCode;
    status: string;
    orgName: string;
    className: string;
  } | null>(null);
  const [lang, setLang] = useState<LanguageCode>("en");
  const [method, setMethod] = useState<"digilocker_token_simulated" | "declared_details_with_otp_simulated">("digilocker_token_simulated");
  const [optRecordings, setOptRecordings] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    apiFetch<{ request: typeof reqData }>(`/api/v1/consent/${token}`)
      .then((d) => {
        setReqData(d.request);
        if (d.request?.homeLanguage) setLang(d.request.homeLanguage);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Consent link not found."));
  }, [token]);

  const submit = async (decision: "consent" | "decline") => {
    setError(null);
    try {
      const res = await apiFetch<{ status: string }>(`/api/v1/consent/${token}`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          language: lang,
          verificationMethod: method,
          purposes: { learningRecord: true, optionalRecordings: optRecordings, schoolSharing: true },
        }),
      });
      setDone(res.status);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not record decision.");
    }
  };

  return (
    <div className="min-h-screen px-4 py-10" style={{ backgroundColor: "var(--paper)", color: "var(--ink)" }}>
      <div
        className="mx-auto max-w-xl rounded-xl border p-6 sm:p-8"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)", boxShadow: "var(--shadow-1)" }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6" style={{ color: "var(--primary)" }} />
            <span className="type-h2">{APP_NAME} · Parent Consent</span>
          </div>
          <div className="flex gap-1.5">
            {(["en", "kn", "hi"] as LanguageCode[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className="rounded-sm border px-2.5 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: lang === l ? "var(--primary)" : "var(--surface-2)",
                  color: lang === l ? "var(--on-primary)" : "var(--ink)",
                  borderColor: "var(--line)",
                }}
              >
                {LANGUAGES[l].nativeName}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-sm border p-3 text-sm" style={{ borderColor: "var(--alert)", color: "var(--alert)" }}>
            {error}
          </div>
        )}

        {done ? (
          <div className="mt-6 space-y-3 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12" style={{ color: "var(--secure)" }} />
            <h1 className="type-h1">
              {done === "consented" ? "Parental consent recorded" : "Consent declined"}
            </h1>
            <p className="type-body-sm text-ink-2">
              {done === "consented"
                ? `Thank you. ${reqData?.childNickname}'s teacher can now run calm reading practice and checks in ${reqData?.className}. You may withdraw consent anytime.`
                : "No child profile or learning record has been created."}
            </p>
            <Link to="/" className="inline-block font-semibold underline" style={{ color: "var(--primary)" }}>
              Return to {APP_NAME}
            </Link>
          </div>
        ) : reqData ? (
          <div className="mt-5 space-y-5">
            <p className="type-body">
              <strong>{reqData.orgName}</strong> ({reqData.className}) requests your verifiable parental consent to include{" "}
              <strong>{reqData.childNickname}</strong> (age {reqData.ageBand}) in offline reading practice and 1-minute reading checks.
            </p>

            <div className="rounded-md border p-4 text-sm space-y-2" style={{ backgroundColor: "var(--paper)", borderColor: "var(--line)" }}>
              <div className="font-semibold">Plain privacy summary (DPDP Act Section 9):</div>
              <p>Stored: nickname only, illustrated avatar, age band, class, and reading/numeracy skill progress.</p>
              <p>Never collected: full name, birth date, photo, location, chat, or advertising profile.</p>
            </div>

            <div className="space-y-2">
              <div className="type-label text-ink">Adult verification method (Simulated in demo)</div>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMethod("digilocker_token_simulated")}
                  className="rounded-md border p-3 text-left text-sm"
                  style={{
                    borderColor: method === "digilocker_token_simulated" ? "var(--primary)" : "var(--line)",
                    backgroundColor: "var(--surface-2)",
                  }}
                >
                  <div className="font-semibold">DigiLocker Age Token</div>
                  <div className="text-xs text-ink-2">Simulated virtual adult token</div>
                </button>
                <button
                  type="button"
                  onClick={() => setMethod("declared_details_with_otp_simulated")}
                  className="rounded-md border p-3 text-left text-sm"
                  style={{
                    borderColor: method === "declared_details_with_otp_simulated" ? "var(--primary)" : "var(--line)",
                    backgroundColor: "var(--surface-2)",
                  }}
                >
                  <div className="font-semibold">Phone OTP (Demo code: 482910)</div>
                  <div className="text-xs text-ink-2">Simulated SMS verification</div>
                </button>
              </div>
            </div>

            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={optRecordings}
                onChange={(e) => setOptRecordings(e.target.checked)}
                className="mt-1 h-4 w-4"
              />
              <span>Optional: allow encrypted reading audio clips (auto-deleted after 30 days). Off by default.</span>
            </label>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => void submit("consent")}
                className="h-11 flex-1 rounded-md px-5 font-semibold"
                style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
              >
                Verify as adult &amp; give consent
              </button>
              <button
                type="button"
                onClick={() => void submit("decline")}
                className="h-11 rounded-md border px-5 font-medium"
                style={{ borderColor: "var(--line)", color: "var(--ink)" }}
              >
                Decline
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-5 type-body-sm text-ink-2">Loading consent request…</p>
        )}
      </div>
    </div>
  );
}
