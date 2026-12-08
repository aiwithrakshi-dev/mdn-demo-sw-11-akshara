// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { Suspense, lazy, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Lenis from "lenis";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  HeartHandshake,
  Lock,
  PlayCircle,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { APP_NAME, LANGUAGES, type LanguageCode } from "../../../shared/learning/constants";
import { prefersReducedMotion } from "../motion/tokens";
import { Reveal } from "../motion/primitives";
import { Gini } from "../components/kid/Gini";
import { StoryReader } from "../components/kid/StoryReader";
import { BrandWatermark } from "../components/BrandWatermark";

const LettersIntoWords = lazy(() => import("../components/three/LettersIntoWords"));

const SAMPLE_STORIES: Record<LanguageCode, { title: string; text: string; illustrationKey: string }> = {
  kn: {
    title: "ಗಿಣಿ ಮತ್ತು ಮಾವು",
    text: "ಇದು ಹಸಿರು ಗಿಣಿ. ಮರದಲ್ಲಿ ಸಿಹಿ ಮಾವು ಇದೆ.",
    illustrationKey: "mango",
  },
  hi: {
    title: "मीठा आम",
    text: "पेड़ पर पीला आम है। हरा तोता आम देखता है।",
    illustrationKey: "mango",
  },
  en: {
    title: "Gini and the Mango",
    text: "Gini is a green parrot. Gini sees a ripe mango.",
    illustrationKey: "mango",
  },
};

const FAQ_DATA: Record<LanguageCode, Array<{ q: string; a: string }>> = {
  en: [
    {
      q: "Does Akshara work without internet?",
      a: "Yes. Once you open a language pack, letters, tracing, stories, and number games work in airplane mode. Practice saves locally and syncs whenever internet returns.",
    },
    {
      q: "What data is collected about my child?",
      a: "Only a nickname, an illustrated avatar, age band, class, languages, and their learning progress. No full name, birth date, photo, location, chat, or advertising profile is ever collected.",
    },
    {
      q: "Are there any fees, ads, or subscriptions?",
      a: "No. Akshara has zero payments, zero ads, and zero third-party analytics SDKs.",
    },
  ],
  kn: [
    {
      q: "ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದಿದ್ದರೂ ಅಕ್ಷರ ಕೆಲಸ ಮಾಡುತ್ತದೆಯೇ?",
      a: "ಹೌದು. ಒಂದು ಭಾಷೆಯ ಪಾಠಗಳನ್ನು ತೆರೆದ ನಂತರ, ಅಕ್ಷರ, ಬರಹ, ಕಥೆ ಮತ್ತು ಸಂಖ್ಯಾ ಆಟಗಳು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತವೆ.",
    },
    {
      q: "ನನ್ನ ಮಗುವಿನ ಯಾವ ಮಾಹಿತಿಯನ್ನು ಸಂಗ್ರಹಿಸಲಾಗುತ್ತದೆ?",
      a: "ಕೇವಲ ಮುದ್ದಿನ ಹೆಸರು, ಚಿತ್ರದ ಅವತಾರ್, ವಯಸ್ಸಿನ ಗುಂಪು, ತರಗತಿ ಮತ್ತು ಕಲಿಕೆಯ ಪ್ರಗತಿ ಮಾತ್ರ. ಪೂರ್ಣ ಹೆಸರು, ಫೋಟೋ ಅಥವಾ ಸ್ಥಳವನ್ನು ಎಂದಿಗೂ ಸಂಗ್ರಹಿಸುವುದಿಲ್ಲ.",
    },
    {
      q: "ಜಾಹೀರಾತು ಅಥವಾ ಶುಲ್ಕ ಇದೆಯೇ?",
      a: "ಇಲ್ಲ. ಅಕ್ಷರದಲ್ಲಿ ಯಾವುದೇ ಜಾಹೀರಾತು ಅಥವಾ ಪಾವತಿ ಇಲ್ಲ.",
    },
  ],
  hi: [
    {
      q: "क्या अक्षर बिना इंटरनेट के काम करता है?",
      a: "हाँ। भाषा पैक खुलने के बाद अक्षर, लेखन, कहानियाँ और संख्या खेल पूरी तरह ऑफ़लाइन चलते हैं और नेटवर्क आने पर अपने आप सिंक हो जाते हैं।",
    },
    {
      q: "मेरे बच्चे की कौन सी जानकारी रखी जाती है?",
      a: "केवल एक छोटा नाम (निकनेम), चित्र अवतार, आयु वर्ग, कक्षा और सीखने की प्रगति। पूरा नाम, जन्मतिथि, फोटो या लोकेशन कभी नहीं लिया जाता।",
    },
    {
      q: "क्या इसमें विज्ञापन या शुल्क हैं?",
      a: "नहीं। अक्षर में कोई विज्ञापन, कोई भुगतान और कोई ट्रैकिंग नहीं है।",
    },
  ],
};

export default function LandingPage() {
  const [storyLang, setStoryLang] = useState<LanguageCode>("kn");
  const [faqLang, setFaqLang] = useState<LanguageCode>("en");

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const lenis = new Lenis({ duration: 1.05, smoothWheel: true });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--paper)", color: "var(--ink)" }}>
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b" style={{ backgroundColor: "var(--paper)", borderColor: "var(--line)" }}>
        <div className="mx-auto flex max-w-[1280px] items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-md text-xl font-bold"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)", fontFamily: "var(--font-display)" }}
            >
              ಅ
            </span>
            <span className="text-xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
              {APP_NAME}
            </span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/privacy"
              className="hidden h-10 items-center rounded-md px-3 text-sm font-medium text-ink-2 sm:inline-flex"
            >
              Privacy
            </Link>
            <Link
              to="/login"
              className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-semibold"
              style={{ borderColor: "var(--line)", backgroundColor: "var(--surface)", color: "var(--ink)" }}
            >
              Sign in
            </Link>
            <Link
              to="/login"
              className="inline-flex h-10 items-center gap-1.5 rounded-md px-4 text-sm font-semibold"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <span>Try the demo</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* 1. Hero */}
        <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-6">
              <div
                className="type-label inline-flex items-center gap-2 rounded-sm border px-3 py-1"
                style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)", color: "var(--primary)" }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Kannada · Hindi · English · Ages 5 to 9</span>
              </div>
              <h1
                className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl"
                style={{ fontFamily: "var(--font-display)", color: "var(--ink)" }}
              >
                Learn to read in your own language.
              </h1>
              <p className="type-body mt-4 max-w-xl text-ink-2">
                Short, calm, voice-led daily practice that works offline on an everyday Android phone. A parent or teacher listens along, taps any misread word, and sees clear progress against national foundational-learning targets.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/login"
                  className="inline-flex h-12 items-center gap-2 rounded-md px-6 text-base font-semibold"
                  style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                >
                  <span>Try the demo</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#story-together"
                  className="inline-flex h-12 items-center gap-2 rounded-md border px-6 text-base font-semibold"
                  style={{ borderColor: "var(--line)", backgroundColor: "var(--surface)", color: "var(--ink)" }}
                >
                  <BookOpen className="h-4 w-4" style={{ color: "var(--sky)" }} />
                  <span>See a story together</span>
                </a>
                <a
                  href="#product-video"
                  className="inline-flex h-12 items-center gap-2 rounded-md border px-6 text-base font-semibold"
                  style={{ borderColor: "var(--line)", backgroundColor: "var(--surface)", color: "var(--ink)" }}
                >
                  <PlayCircle className="h-4 w-4" style={{ color: "var(--primary)" }} />
                  <span>Watch product video</span>
                </a>
              </div>
            </Reveal>

            <div className="lg:col-span-6">
              <Suspense
                fallback={
                  <div
                    className="h-80 w-full rounded-xl border"
                    style={{ backgroundColor: "var(--surface-2)", borderColor: "var(--line)" }}
                  />
                }
              >
                <LettersIntoWords className="h-80 w-full sm:h-96" />
              </Suspense>
            </div>
          </div>
        </section>

        {/* 1b. Product Walkthrough Video */}
        <section
          id="product-video"
          className="border-t py-14"
          style={{ backgroundColor: "var(--paper)", borderColor: "var(--line)" }}
        >
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <Reveal className="max-w-2xl">
              <div
                className="type-label inline-flex items-center gap-2 rounded-sm border px-3 py-1"
                style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)", color: "var(--primary)" }}
              >
                <PlayCircle className="h-3.5 w-3.5" />
                <span>3-minute guided walkthrough · Audio narration</span>
              </div>
              <h2 className="type-h1 mt-3 text-ink">See every Akshara feature in action</h2>
              <p className="type-body mt-2 text-ink-2">
                Watch the complete journey across Parent, Child, Teacher, Content Reviewer, and Platform Admin workspaces — including Kannada, Hindi, and English reading checks and hands-on numeracy games.
              </p>
            </Reveal>

            <Reveal className="mt-6">
              <div
                className="overflow-hidden rounded-xl border"
                style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
              >
                <video
                  controls
                  playsInline
                  preload="metadata"
                  poster="/videos/akshara-walkthrough-poster.jpg"
                  className="aspect-video w-full"
                  style={{ backgroundColor: "var(--ink)" }}
                >
                  <source src="/videos/akshara-walkthrough.mp4" type="video/mp4" />
                  Your browser does not support HTML5 video.
                </video>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 2. The Problem in Three Short Statements */}
        <section className="border-y py-14" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <h2 className="type-h1 text-ink">Why many children still struggle by Class 2</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {[
                {
                  title: "School language is not home language",
                  body: "A six-year-old may speak Kannada at home, see English letters at school, and hear Hindi on television — without a gentle bridge between sounds and print.",
                },
                {
                  title: "Parents want to help for 15 minutes",
                  body: "Families care deeply about reading, but private tutors are costly and parents rarely have structured, bite-sized daily guidance.",
                },
                {
                  title: "Teachers have 40 children in one room",
                  body: "Listening to every child read aloud each week is hard without a quick one-minute check that runs on a single shared phone.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-md border p-6"
                  style={{ backgroundColor: "var(--paper)", borderColor: "var(--line)" }}
                >
                  <h3 className="type-h2 text-ink">{item.title}</h3>
                  <p className="type-body-sm mt-2 text-ink-2">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. How Akshara Works (5 Calm Steps) */}
        <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="type-h1 text-ink">Fifteen calm minutes a day</h2>
              <p className="type-body mt-2 max-w-2xl text-ink-2">
                Guided by Gini the parrot with spoken instructions, tactile tiles, and zero reading required to navigate.
              </p>
            </div>
            <Gini pose="cheer" size={76} />
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { title: "Letters & sounds", desc: "Hear the sound, match everyday pictures, and trace on a chalk slate." },
              { title: "Syllables to words", desc: "Build familiar words in ಕಾಗುಣಿತ, बारहखड़ी, or English phonics." },
              { title: "Read together", desc: "The golden reading ribbon glides word by word; a grown-up taps misread words." },
              { title: "Numbers with real things", desc: "Count mangoes, bundle ten sticks, use ten-frames, and make ₹27 with coins." },
              { title: "Plain progress", desc: "Parents and teachers see mastery states, WCPM bands, and what to practise next." },
            ].map((step) => (
              <div
                key={step.title}
                className="rounded-md border p-5"
                style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)", boxShadow: "var(--shadow-1)" }}
              >
                <div className="reading-ribbon mb-4 w-12" />
                <h3 className="type-h2 text-ink">{step.title}</h3>
                <p className="type-body-sm mt-2 text-ink-2">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Interactive Story Page with the Reading Ribbon */}
        <section id="story-together" className="border-y py-16" style={{ backgroundColor: "var(--surface-2)", borderColor: "var(--line)" }}>
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="type-h1 text-ink">Try a story page together</h2>
                <p className="type-body-sm mt-1 text-ink-2">
                  Tap "Read aloud" to watch the reading ribbon glide under each word, or tap any word to hear it again.
                </p>
              </div>
              <div className="flex gap-2">
                {(["kn", "hi", "en"] as LanguageCode[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setStoryLang(lang)}
                    className="h-10 rounded-md border px-3.5 text-sm font-semibold"
                    style={{
                      backgroundColor: storyLang === lang ? "var(--primary)" : "var(--surface)",
                      color: storyLang === lang ? "var(--on-primary)" : "var(--ink)",
                      borderColor: storyLang === lang ? "var(--primary)" : "var(--line)",
                    }}
                  >
                    {LANGUAGES[lang].nativeName}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <StoryReader
                text={SAMPLE_STORIES[storyLang].text}
                illustrationKey={SAMPLE_STORIES[storyLang].illustrationKey}
                language={storyLang}
              />
            </div>
          </div>
        </section>

        {/* 5. Foundational-Learning Targets (NIPUN Bharat Lakshya) */}
        <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
          <h2 className="type-h1 text-ink">Aligned with NIPUN Bharat Lakshya</h2>
          <p className="type-body mt-2 max-w-2xl text-ink-2">
            Every timed reading check compares words correct per minute (WCPM), accuracy, and comprehension against national foundational-learning bands.
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              { cls: "Class 1", band: "20–35 WCPM", note: "Reads simple 4–5 word sentences in an unseen text with meaning." },
              { cls: "Class 2", band: "30–45 WCPM", note: "Reads short passages smoothly and answers comprehension questions." },
              { cls: "Class 3", band: "60+ WCPM", note: "Reads age-appropriate stories fluently with full comprehension." },
            ].map((t) => (
              <div
                key={t.cls}
                className="rounded-md border p-5"
                style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
              >
                <div className="type-label text-ink-2">{t.cls}</div>
                <div className="type-figure-xl mt-1" style={{ color: "var(--primary)" }}>
                  {t.band}
                </div>
                <p className="type-body-sm mt-2 text-ink-2">{t.note}</p>
              </div>
            ))}
          </div>
          <p className="type-body-sm mt-4 text-ink-2">
            Source: NIPUN Bharat Mission Lakshya (Ministry of Education, Government of India). Always check the current Lakshya document for state-specific updates.
          </p>
        </section>

        {/* 6. Child Safety Promises */}
        <section className="border-y py-16" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <h2 className="type-h1 text-ink">Built for child safety first</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { Icon: Lock, title: "Verifiable consent", desc: "No child profile exists without verified adult parental consent." },
                { Icon: HeartHandshake, title: "No ads or tracking", desc: "Zero advertising, zero third-party SDKs, zero behavioural profiling." },
                { Icon: CheckCircle2, title: "No chat or links out", desc: "Child mode has no text box, no social feed, and a 3-second parental gate." },
                { Icon: WifiOff, title: "Works offline", desc: "Practice runs in airplane mode on low-RAM Android phones and syncs later." },
                { Icon: GraduationCap, title: "Delete anytime", desc: "Parents can export or permanently delete a child's data in one step." },
              ].map(({ Icon, title, desc }) => (
                <div
                  key={title}
                  className="rounded-md border p-5"
                  style={{ backgroundColor: "var(--paper)", borderColor: "var(--line)" }}
                >
                  <Icon className="h-6 w-6" style={{ color: "var(--primary)" }} strokeWidth={1.75} />
                  <h3 className="type-h2 mt-3 text-ink">{title}</h3>
                  <p className="type-body-sm mt-1.5 text-ink-2">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. For Schools */}
        <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
          <div
            className="grid items-center gap-8 rounded-xl border p-6 sm:p-10 lg:grid-cols-12"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)", boxShadow: "var(--shadow-1)" }}
          >
            <div className="lg:col-span-8">
              <h2 className="type-h1 text-ink">For primary schools &amp; teachers</h2>
              <p className="type-body mt-3 text-ink-2">
                Pass one phone around in class device mode: pick a child's avatar, run a one-minute listening-buddy reading check, and move to the next student. Send parent consent links over WhatsApp, track class bands privately, and print A4 Kannada, Hindi, or English practice worksheets.
              </p>
            </div>
            <div className="flex flex-col gap-3 lg:col-span-4 lg:items-end">
              <Link
                to="/login"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md px-6 text-base font-semibold"
                style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
              >
                <span>Explore school demo</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/signup" className="type-body-sm font-medium underline" style={{ color: "var(--primary)" }}>
                Create a free family or school account
              </Link>
            </div>
          </div>
        </section>

        {/* 8. FAQ in Kannada, Hindi & English */}
        <section className="border-t py-16" style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}>
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="type-h1 text-ink">Frequently asked questions</h2>
              <div className="flex gap-2">
                {(["en", "kn", "hi"] as LanguageCode[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setFaqLang(lang)}
                    className="h-9 rounded-md border px-3 text-sm font-medium"
                    style={{
                      backgroundColor: faqLang === lang ? "var(--primary)" : "var(--paper)",
                      color: faqLang === lang ? "var(--on-primary)" : "var(--ink)",
                      borderColor: "var(--line)",
                    }}
                  >
                    {LANGUAGES[lang].nativeName}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-6 space-y-4">
              {FAQ_DATA[faqLang].map((item) => (
                <div
                  key={item.q}
                  className="rounded-md border p-5"
                  style={{ backgroundColor: "var(--paper)", borderColor: "var(--line)" }}
                >
                  <h3 className="type-h2 text-ink">{item.q}</h3>
                  <p className="type-body-sm mt-2 text-ink-2">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-8" style={{ backgroundColor: "var(--paper)", borderColor: "var(--line)" }}>
        <div className="mx-auto max-w-[1280px] space-y-4 px-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="type-body-sm text-ink-2">
              {APP_NAME} (ಅಕ್ಷರ · अक्षर) — Mother-tongue reading &amp; numeracy tutor. Demo plan, no billing.
            </div>
            <div className="flex items-center gap-5 text-sm">
              <Link to="/privacy" className="text-ink-2 hover:underline">
                Privacy (EN / ಕನ್ನಡ / हिन्दी)
              </Link>
              <Link to="/terms" className="text-ink-2 hover:underline">
                Terms
              </Link>
              <Link to="/login" className="font-semibold" style={{ color: "var(--primary)" }}>
                Adult sign in
              </Link>
            </div>
          </div>
          <BrandWatermark variant="full" />
        </div>
      </footer>
    </div>
  );
}
