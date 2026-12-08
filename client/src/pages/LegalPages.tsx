// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { APP_NAME, LANGUAGES, type LanguageCode } from "../../../shared/learning/constants";

const PRIVACY_COPY: Record<LanguageCode, { heading: string; intro: string; blocks: Array<{ t: string; p: string }> }> = {
  en: {
    heading: "Privacy Promise for Parents",
    intro: "Written in plain English, Kannada, and Hindi. Akshara collects only the minimum needed for your child's reading and number practice.",
    blocks: [
      { t: "What we collect", p: "Only a nickname, an illustrated avatar, age band (5–9), class level, home/learning languages, and practice records (mastery, reading checks, stickers)." },
      { t: "What we NEVER collect", p: "No full name, no date of birth, no photos, no GPS location, no child contact details, no free-text chat, no ads, and no third-party analytics SDKs." },
      { t: "How long we keep it & who sees it", p: "Records stay only as long as you keep your child's profile active. Only you (and your child's consented class teacher, for school accounts) can see progress. Optional recordings expire automatically after 30 days." },
      { t: "How to withdraw & delete", p: "Open Settings or Consent & Data to export your child's JSON record or delete all rows and files permanently in one step. All seeded demo families and schools are fictional." },
    ],
  },
  kn: {
    heading: "ಪೋಷಕರಿಗಾಗಿ ಗೌಪ್ಯತಾ ಭರವಸೆ",
    intro: "ನಿಮ್ಮ ಮಗುವಿನ ಓದು ಮತ್ತು ಗಣಿತ ಅಭ್ಯಾಸಕ್ಕೆ ಅಗತ್ಯವಿರುವ ಕನಿಷ್ಠ ಮಾಹಿತಿಯನ್ನು ಮಾತ್ರ ಅಕ್ಷರ ಸಂಗ್ರಹಿಸುತ್ತದೆ.",
    blocks: [
      { t: "ನಾವು ಸಂಗ್ರಹಿಸುವ ಮಾಹಿತಿ", p: "ಕೇವಲ ಮುದ್ದಿನ ಹೆಸರು, ಚಿತ್ರದ ಅವತಾರ್, ವಯಸ್ಸಿನ ಗುಂಪು (5–9), ತರಗತಿ, ಭಾಷೆಗಳು ಮತ್ತು ಕಲಿಕೆಯ ಪ್ರಗತಿ ಮಾತ್ರ." },
      { t: "ನಾವು ಎಂದಿಗೂ ಸಂಗ್ರಹಿಸದ ಮಾಹಿತಿ", p: "ಪೂರ್ಣ ಹೆಸರು, ಜನ್ಮ ದಿನಾಂಕ, ಫೋಟೋ, ಸ್ಥಳ, ಚಾಟ್, ಜಾಹೀರಾತು ಅಥವಾ ಯಾವುದೇ ಮೂರನೇ ವ್ಯಕ್ತಿಯ ಟ್ರ್ಯಾಕಿಂಗ್ ಇಲ್ಲ." },
      { t: "ಯಾರು ನೋಡಬಹುದು", p: "ಕೇವಲ ಪೋಷಕರು (ಮತ್ತು ಶಾಲೆಯ ಅನುಮತಿ ಇದ್ದರೆ ಅವರ ತರಗತಿಯ ಶಿಕ್ಷಕರು) ಮಾತ್ರ ಪ್ರಗತಿಯನ್ನು ನೋಡಬಹುದು." },
      { t: "ಅಳಿಸುವ ಹಕ್ಕು", p: "ಪೋಷಕರು ಯಾವಾಗ ಬೇಕಾದರೂ ಒಪ್ಪಿಗೆಯನ್ನು ಹಿಂಪಡೆದು ಮಗುವಿನ ಎಲ್ಲಾ ದಾಖಲೆಗಳನ್ನು ತಕ್ಷಣ ಅಳಿಸಬಹುದು." },
    ],
  },
  hi: {
    heading: "माता-पिता के लिए गोपनीयता वादा",
    intro: "अक्षर केवल वही न्यूनतम जानकारी रखता है जो आपके बच्चे के पढ़ने और संख्या अभ्यास के लिए ज़रूरी है।",
    blocks: [
      { t: "हम क्या जानकारी रखते हैं", p: "केवल छोटा नाम (निकनेम), चित्र अवतार, आयु वर्ग (5–9), कक्षा, भाषाएँ और सीखने की प्रगति।" },
      { t: "हम कभी क्या नहीं लेते", p: "पूरा नाम, जन्मतिथि, फोटो, लोकेशन, चैट, विज्ञापन या कोई भी थर्ड-पार्टी ट्रैकिंग कभी नहीं ली जाती।" },
      { t: "यह कौन देख सकता है", p: "केवल आप (और स्कूल सहमति होने पर आपके बच्चे के कक्षा शिक्षक)। वैकल्पिक ऑडियो क्लिप 30 दिनों में अपने आप मिट जाते हैं।" },
      { t: "डेटा हटाने का अधिकार", p: "आप कभी भी सहमति वापस ले सकते हैं और एक क्लिक में बच्चे का पूरा डेटा स्थायी रूप से हटा सकते हैं।" },
    ],
  },
};

export function PrivacyPage() {
  const [lang, setLang] = useState<LanguageCode>("en");
  const copy = PRIVACY_COPY[lang];

  return (
    <div className="min-h-screen px-4 py-10" style={{ backgroundColor: "var(--paper)", color: "var(--ink)" }}>
      <div className="mx-auto max-w-3xl">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-ink-2 hover:underline">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to {APP_NAME}</span>
        </Link>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="type-h1 text-ink">{copy.heading}</h1>
          <div className="flex gap-2">
            {(["en", "kn", "hi"] as LanguageCode[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className="h-9 rounded-md border px-3 text-sm font-semibold"
                style={{
                  backgroundColor: lang === l ? "var(--primary)" : "var(--surface)",
                  color: lang === l ? "var(--on-primary)" : "var(--ink)",
                  borderColor: "var(--line)",
                }}
              >
                {LANGUAGES[l].nativeName}
              </button>
            ))}
          </div>
        </div>

        <p className="type-body mt-3 text-ink-2">{copy.intro}</p>

        <div className="mt-6 space-y-4">
          {copy.blocks.map((b) => (
            <section
              key={b.t}
              className="rounded-md border p-5"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
            >
              <h2 className="type-h2 text-ink">{b.t}</h2>
              <p className="type-body-sm mt-2 text-ink-2">{b.p}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="min-h-screen px-4 py-10" style={{ backgroundColor: "var(--paper)", color: "var(--ink)" }}>
      <div className="mx-auto max-w-3xl">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-ink-2 hover:underline">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to {APP_NAME}</span>
        </Link>
        <h1 className="type-h1 mt-6 text-ink">Terms of Use</h1>
        <div
          className="mt-6 space-y-4 rounded-md border p-6"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
        >
          <p className="type-body">
            {APP_NAME} is an offline-first foundational reading and numeracy practice tool for children aged 5 to 9, managed exclusively by parents, legal guardians, and authorised primary-school educators.
          </p>
          <p className="type-body-sm text-ink-2">
            Demo plan, no billing: there are no paid subscriptions, in-app purchases, or advertisements. All seeded families, students, and schools are fictional demonstration records. Sample curriculum content is clearly marked for educator review, and NIPUN Bharat Lakshya targets should be cross-checked against current Ministry of Education publications.
          </p>
        </div>
      </div>
    </div>
  );
}
