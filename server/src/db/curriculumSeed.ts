// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import crypto from "node:crypto";
import { DEFAULT_BKT_PARAMS, type ClassLevel, type LanguageCode, type SkillDomain } from "../../../shared/learning/constants";
import type { StoryPageData, StoryQuestionData } from "../../../drizzle/schema";

function stableUuid(seed: string): string {
  const hex = crypto.createHash("sha256").update(`akshara:${seed}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export interface SeedSkill {
  id: string;
  code: string;
  language: LanguageCode;
  domain: SkillDomain;
  title: string;
  symbol: string;
  prerequisites: string[];
  bktParams: { pInit: number; pLearn: number; pSlip: number; pGuess: number };
  level: number;
}

export interface SeedItem {
  id: string;
  skillId: string;
  kind:
    | "letter_sound"
    | "trace"
    | "word"
    | "word_build"
    | "picture_choice"
    | "count"
    | "number_line"
    | "place_value"
    | "ten_frame"
    | "coins"
    | "shape";
  payload: Record<string, unknown>;
  audioText: string;
  illustrationKey: string;
}

export interface SeedStory {
  id: string;
  language: LanguageCode;
  level: number;
  title: string;
  topic: string;
  pages: StoryPageData[];
  words: string[];
  lettersUsed: string[];
  questions: StoryQuestionData[];
  decodabilityScore: number;
  source: "seed" | "llm_proposed" | "reviewer";
  status: "draft" | "in_review" | "approved" | "retired";
}

export interface SeedPassage {
  id: string;
  language: LanguageCode;
  classLevel: ClassLevel;
  title: string;
  text: string;
  wordCount: number;
  questions: StoryQuestionData[];
}

export function buildCurriculumSeed() {
  const skills: SeedSkill[] = [];
  const items: SeedItem[] = [];

  const langSpecs: Record<
    LanguageCode,
    {
      letters: Array<{ sym: string; sound: string; word: string; pic: string }>;
      vowels: Array<{ sym: string; sound: string; word: string; pic: string }>;
      words: Array<{ word: string; syllables: string[]; pic: string }>;
    }
  > = {
    kn: {
      letters: [
        { sym: "ಅ", sound: "a", word: "ಅಮ್ಮ", pic: "lamp" },
        { sym: "ಆ", sound: "aa", word: "ಆನೆ", pic: "cow" },
        { sym: "ಇ", sound: "i", word: "ಇಲಿ", pic: "pot" },
        { sym: "ಈ", sound: "ee", word: "ಈರುಳ್ಳಿ", pic: "mango" },
        { sym: "ಉ", sound: "u", word: "ಉಂಗುರ", pic: "kite" },
        { sym: "ಕ", sound: "ka", word: "ಕಮಲ", pic: "lamp" },
        { sym: "ಗ", sound: "ga", word: "ಗಿಣಿ", pic: "parrot" },
        { sym: "ಚ", sound: "cha", word: "ಚಂದಿರ", pic: "kite" },
        { sym: "ತ", sound: "ta", word: "ತೆಂಗು", pic: "coconut" },
        { sym: "ನ", sound: "na", word: "ನದಿ", pic: "pot" },
        { sym: "ಪ", sound: "pa", word: "ಪಟ", pic: "kite" },
        { sym: "ಬ", sound: "ba", word: "ಬಸ್ಸು", pic: "bus" },
        { sym: "ಮ", sound: "ma", word: "ಮಾವಿನ ಹಣ್ಣು", pic: "mango" },
        { sym: "ರ", sound: "ra", word: "ರಸ್ತೆ", pic: "auto" },
        { sym: "ಹ", sound: "ha", word: "ಹಸು", pic: "cow" },
      ],
      vowels: [
        { sym: "ಕಾ", sound: "kaa", word: "ಕಾಡು", pic: "coconut" },
        { sym: "ಕಿ", sound: "ki", word: "ಕಿಟಕಿ", pic: "lamp" },
        { sym: "ಕು", sound: "ku", word: "ಕುಡಿಕೆ", pic: "pot" },
        { sym: "ಕೆ", sound: "ke", word: "ಕೆರೆ", pic: "coconut" },
        { sym: "ಕೊ", sound: "ko", word: "ಕೊಡೆ", pic: "kite" },
        { sym: "ಗಿ", sound: "gi", word: "ಗಿಣಿ", pic: "parrot" },
        { sym: "ಮಾ", sound: "maa", word: "ಮಾವು", pic: "mango" },
        { sym: "ಬಾ", sound: "baa", word: "ಬಾಳೆಹಣ್ಣು", pic: "banana" },
      ],
      words: [
        { word: "ಮನೆ", syllables: ["ಮ", "ನೆ"], pic: "lamp" },
        { word: "ಗಿಣಿ", syllables: ["ಗಿ", "ಣಿ"], pic: "parrot" },
        { word: "ಹಸು", syllables: ["ಹ", "ಸು"], pic: "cow" },
        { word: "ಮಾವು", syllables: ["ಮಾ", "ವು"], pic: "mango" },
        { word: "ಬಾಳೆ", syllables: ["ಬಾ", "ಳೆ"], pic: "banana" },
        { word: "ಪಟ", syllables: ["ಪ", "ಟ"], pic: "kite" },
        { word: "ಬಸ್ಸು", syllables: ["ಬ", "ಸ್ಸು"], pic: "bus" },
        { word: "ದೀಪ", syllables: ["ದೀ", "ಪ"], pic: "lamp" },
        { word: "ಮಡಿಕೆ", syllables: ["ಮ", "ಡಿ", "ಕೆ"], pic: "pot" },
        { word: "ತೆಂಗು", syllables: ["ತೆಂ", "ಗು"], pic: "coconut" },
      ],
    },
    hi: {
      letters: [
        { sym: "अ", sound: "a", word: "अनार", pic: "mango" },
        { sym: "आ", sound: "aa", word: "आम", pic: "mango" },
        { sym: "इ", sound: "i", word: "इमली", pic: "banana" },
        { sym: "ई", sound: "ee", word: "ईख", pic: "coconut" },
        { sym: "उ", sound: "u", word: "उल्लू", pic: "parrot" },
        { sym: "क", sound: "ka", word: "केला", pic: "banana" },
        { sym: "ग", sound: "ga", word: "गाय", pic: "cow" },
        { sym: "च", sound: "cha", word: "चम्मच", pic: "pot" },
        { sym: "त", sound: "ta", word: "तोता", pic: "parrot" },
        { sym: "न", sound: "na", word: "नारियल", pic: "coconut" },
        { sym: "प", sound: "pa", word: "पतंग", pic: "kite" },
        { sym: "ब", sound: "ba", word: "बस", pic: "bus" },
        { sym: "म", sound: "ma", word: "मटका", pic: "pot" },
        { sym: "र", sound: "ra", word: "रिक्शा", pic: "auto" },
        { sym: "द", sound: "da", word: "दीपक", pic: "lamp" },
      ],
      vowels: [
        { sym: "का", sound: "kaa", word: "काला", pic: "bus" },
        { sym: "कि", sound: "ki", word: "किताब", pic: "lamp" },
        { sym: "कु", sound: "ku", word: "कुल्हड़", pic: "pot" },
        { sym: "के", sound: "ke", word: "केला", pic: "banana" },
        { sym: "को", sound: "ko", word: "कोयल", pic: "parrot" },
        { sym: "गा", sound: "gaa", word: "गाय", pic: "cow" },
        { sym: "तो", sound: "to", word: "तोता", pic: "parrot" },
        { sym: "दी", sound: "dee", word: "दीया", pic: "lamp" },
      ],
      words: [
        { word: "आम", syllables: ["आ", "म"], pic: "mango" },
        { word: "बस", syllables: ["ब", "स"], pic: "bus" },
        { word: "गाय", syllables: ["गा", "य"], pic: "cow" },
        { word: "केला", syllables: ["के", "ला"], pic: "banana" },
        { word: "पतंग", syllables: ["प", "तं", "ग"], pic: "kite" },
        { word: "तोता", syllables: ["तो", "ता"], pic: "parrot" },
        { word: "दीया", syllables: ["दी", "या"], pic: "lamp" },
        { word: "मटका", syllables: ["म", "ट", "का"], pic: "pot" },
        { word: "नारियल", syllables: ["ना", "रि", "यल"], pic: "coconut" },
        { word: "ऑटो", syllables: ["ऑ", "टो"], pic: "auto" },
      ],
    },
    en: {
      letters: [
        { sym: "S", sound: "sss", word: "Sun", pic: "lamp" },
        { sym: "A", sound: "aah", word: "Auto", pic: "auto" },
        { sym: "T", sound: "tuh", word: "Tree", pic: "coconut" },
        { sym: "P", sound: "puh", word: "Pot", pic: "pot" },
        { sym: "I", sound: "ih", word: "Idli", pic: "pot" },
        { sym: "N", sound: "nnn", word: "Nut", pic: "coconut" },
        { sym: "M", sound: "mmm", word: "Mango", pic: "mango" },
        { sym: "D", sound: "duh", word: "Diya", pic: "lamp" },
        { sym: "G", sound: "guh", word: "Gini", pic: "parrot" },
        { sym: "C", sound: "kuh", word: "Cow", pic: "cow" },
        { sym: "K", sound: "kuh", word: "Kite", pic: "kite" },
        { sym: "B", sound: "buh", word: "Bus", pic: "bus" },
        { sym: "L", sound: "lll", word: "Lamp", pic: "lamp" },
        { sym: "R", sound: "rrr", word: "Rickshaw", pic: "auto" },
        { sym: "H", sound: "huh", word: "Hut", pic: "lamp" },
      ],
      vowels: [
        { sym: "at", sound: "at", word: "mat", pic: "pot" },
        { sym: "an", sound: "an", word: "pan", pic: "pot" },
        { sym: "in", sound: "in", word: "pin", pic: "kite" },
        { sym: "ot", sound: "ot", word: "pot", pic: "pot" },
        { sym: "un", sound: "un", word: "sun", pic: "lamp" },
        { sym: "ee", sound: "ee", word: "tree", pic: "coconut" },
        { sym: "oo", sound: "oo", word: "moon", pic: "lamp" },
        { sym: "ai", sound: "ai", word: "rain", pic: "coconut" },
      ],
      words: [
        { word: "mango", syllables: ["man", "go"], pic: "mango" },
        { word: "bus", syllables: ["b", "us"], pic: "bus" },
        { word: "cow", syllables: ["c", "ow"], pic: "cow" },
        { word: "kite", syllables: ["k", "ite"], pic: "kite" },
        { word: "lamp", syllables: ["l", "amp"], pic: "lamp" },
        { word: "pot", syllables: ["p", "ot"], pic: "pot" },
        { word: "tree", syllables: ["tr", "ee"], pic: "coconut" },
        { word: "auto", syllables: ["au", "to"], pic: "auto" },
        { word: "banana", syllables: ["ba", "na", "na"], pic: "banana" },
        { word: "parrot", syllables: ["par", "rot"], pic: "parrot" },
      ],
    },
  };

  const numeracyDomains: Array<{ code: string; domain: SkillDomain; title: string; symbol: string; level: number; kind: SeedItem["kind"] }> = [
    { code: "num_count_10", domain: "numbers", title: "Count objects 1 to 10", symbol: "1–10", level: 1, kind: "count" },
    { code: "num_count_20", domain: "numbers", title: "Count objects to 20", symbol: "11–20", level: 2, kind: "count" },
    { code: "num_line_20", domain: "numbers", title: "Number line to 20", symbol: "0→20", level: 2, kind: "number_line" },
    { code: "num_place_value", domain: "numbers", title: "Tens & ones with sticks", symbol: "10+1", level: 3, kind: "place_value" },
    { code: "op_ten_frame_add", domain: "operations", title: "Add with ten-frames", symbol: "+", level: 2, kind: "ten_frame" },
    { code: "op_ten_frame_sub", domain: "operations", title: "Subtract with ten-frames", symbol: "−", level: 3, kind: "ten_frame" },
    { code: "money_coins", domain: "money", title: "Indian coins & notes (₹)", symbol: "₹", level: 3, kind: "coins" },
    { code: "shapes_basic", domain: "shapes", title: "Everyday shapes", symbol: "△○□", level: 1, kind: "shape" },
  ];

  const allPics = ["mango", "banana", "cow", "bus", "kite", "lamp", "pot", "coconut", "auto", "parrot"];

  for (const lang of ["kn", "hi", "en"] as LanguageCode[]) {
    const spec = langSpecs[lang];
    let prevCode: string | null = null;

    // 15 letters
    spec.letters.forEach((l, idx) => {
      const code = `${lang}_let_${idx + 1}`;
      const id = stableUuid(`skill:${code}`);
      skills.push({
        id,
        code,
        language: lang,
        domain: "letters",
        title: `${l.sym} (${l.word})`,
        symbol: l.sym,
        prerequisites: prevCode ? [prevCode] : [],
        bktParams: { ...DEFAULT_BKT_PARAMS },
        level: Math.min(3, Math.floor(idx / 5) + 1),
      });
      prevCode = code;

      const distractors = allPics.filter((p) => p !== l.pic).slice(0, 2);
      items.push({
        id: stableUuid(`item:${code}:sound`),
        skillId: id,
        kind: "letter_sound",
        payload: {
          symbol: l.sym,
          sound: l.sound,
          word: l.word,
          correctPic: l.pic,
          choices: [l.pic, ...distractors].sort(),
        },
        audioText: `${l.sym}. ${l.word}`,
        illustrationKey: l.pic,
      });
      items.push({
        id: stableUuid(`item:${code}:trace`),
        skillId: id,
        kind: "trace",
        payload: { symbol: l.sym, word: l.word },
        audioText: l.sym,
        illustrationKey: l.pic,
      });
    });

    // 8 vowel signs / blends
    spec.vowels.forEach((v, idx) => {
      const code = `${lang}_vow_${idx + 1}`;
      const id = stableUuid(`skill:${code}`);
      skills.push({
        id,
        code,
        language: lang,
        domain: "vowel_signs",
        title: `${v.sym} (${v.word})`,
        symbol: v.sym,
        prerequisites: [`${lang}_let_5`],
        bktParams: { ...DEFAULT_BKT_PARAMS },
        level: 2 + Math.floor(idx / 4),
      });
      const distractors = allPics.filter((p) => p !== v.pic).slice(0, 2);
      items.push({
        id: stableUuid(`item:${code}:sound`),
        skillId: id,
        kind: "letter_sound",
        payload: {
          symbol: v.sym,
          sound: v.sound,
          word: v.word,
          correctPic: v.pic,
          choices: [v.pic, ...distractors].sort(),
        },
        audioText: `${v.sym}. ${v.word}`,
        illustrationKey: v.pic,
      });
    });

    // 10 word skills
    spec.words.forEach((w, idx) => {
      const code = `${lang}_wrd_${idx + 1}`;
      const id = stableUuid(`skill:${code}`);
      skills.push({
        id,
        code,
        language: lang,
        domain: "words",
        title: w.word,
        symbol: w.word,
        prerequisites: [`${lang}_vow_1`],
        bktParams: { ...DEFAULT_BKT_PARAMS },
        level: 3 + Math.floor(idx / 5),
      });
      items.push({
        id: stableUuid(`item:${code}:build`),
        skillId: id,
        kind: "word_build",
        payload: {
          word: w.word,
          syllables: w.syllables,
          illustrationKey: w.pic,
        },
        audioText: w.word,
        illustrationKey: w.pic,
      });
    });

    // 8 numeracy skills per language (41 skills/lang = 123 total skills)
    numeracyDomains.forEach((n) => {
      const code = `${lang}_${n.code}`;
      const id = stableUuid(`skill:${code}`);
      skills.push({
        id,
        code,
        language: lang,
        domain: n.domain,
        title: n.title,
        symbol: n.symbol,
        prerequisites: [],
        bktParams: { ...DEFAULT_BKT_PARAMS },
        level: n.level,
      });
      items.push({
        id: stableUuid(`item:${code}:1`),
        skillId: id,
        kind: n.kind,
        payload: { difficulty: 1 },
        audioText: n.title,
        illustrationKey: "mango",
      });
    });
  }

  // 60 Original Decodable Stories (20 per language across Levels 1–6)
  const stories: SeedStory[] = [];
  const storyTemplates: Record<
    LanguageCode,
    Array<{ title: string; level: number; topic: string; pages: StoryPageData[]; q: string; ans: string; wrong: string }>
  > = {
    kn: [
      {
        title: "ಗಿಣಿ ಮತ್ತು ಮಾವು",
        level: 1,
        topic: "animals",
        pages: [
          { text: "ಇದು ಹಸಿರು ಗಿಣಿ.", illustrationKey: "parrot" },
          { text: "ಮರದಲ್ಲಿ ಸಿಹಿ ಮಾವು ಇದೆ.", illustrationKey: "mango" },
          { text: "ಗಿಣಿ ಮಾವು ತಿಂದಿತು.", illustrationKey: "parrot" },
        ],
        q: "ಗಿಣಿ ಏನು ತಿಂದಿತು?",
        ans: "mango",
        wrong: "bus",
      },
      {
        title: "ಕೆಂಪು ಬಸ್ಸು",
        level: 2,
        topic: "school",
        pages: [
          { text: "ಬೆಳಗ್ಗೆ ಕೆಂಪು ಬಸ್ಸು ಬಂತು.", illustrationKey: "bus" },
          { text: "ಚಿನ್ನು ಶಾಲೆಗೆ ಹೊರಟನು.", illustrationKey: "kite" },
          { text: "ರಸ್ತೆಯಲ್ಲಿ ಹಳದಿ ಆಟೋ ಇದೆ.", illustrationKey: "auto" },
        ],
        q: "ಬೆಳಗ್ಗೆ ಏನು ಬಂತು?",
        ans: "bus",
        wrong: "pot",
      },
      {
        title: "ಅಜ್ಜಿಯ ದೀಪ",
        level: 3,
        topic: "festivals",
        pages: [
          { text: "ಸಂಜೆ ಅಜ್ಜಿ ದೀಪ ಹಚ್ಚಿದರು.", illustrationKey: "lamp" },
          { text: "ಮನೆಯಲ್ಲಿ ಬೆಳಕು ತುಂಬಿತು.", illustrationKey: "lamp" },
          { text: "ಅಮ್ಮ ಬಾಳೆಹಣ್ಣು ಕೊಟ್ಟರು.", illustrationKey: "banana" },
        ],
        q: "ಅಜ್ಜಿ ಏನು ಹಚ್ಚಿದರು?",
        ans: "lamp",
        wrong: "cow",
      },
      {
        title: "ತೋಟದ ಹಸು",
        level: 4,
        topic: "nature",
        pages: [
          { text: "ತೋಟದಲ್ಲಿ ಬಿಳಿ ಹಸು ಇದೆ.", illustrationKey: "cow" },
          { text: "ತೆಂಗಿನ ಮರದ ನೆರಳು ತಂಪಾಗಿದೆ.", illustrationKey: "coconut" },
          { text: "ಮಡಿಕೆಯಲ್ಲಿ ತಣ್ಣನೆಯ ನೀರು ಇದೆ.", illustrationKey: "pot" },
        ],
        q: "ತೋಟದಲ್ಲಿ ಯಾವ ಪ್ರಾಣಿ ಇದೆ?",
        ans: "cow",
        wrong: "auto",
      },
      {
        title: "ಗಾಳಿಪಟದ ಆಟ",
        level: 5,
        topic: "play",
        pages: [
          { text: "ಗಾಳಿಯಲ್ಲಿ ಬಣ್ಣದ ಪಟ ಹಾರಿತು.", illustrationKey: "kite" },
          { text: "ಮಕ್ಕಳು ಅಂಗಳದಲ್ಲಿ ನಕ್ಕರು.", illustrationKey: "parrot" },
          { text: "ಆಟದ ನಂತರ ಸಿಹಿ ಮಾವು ತಿಂದರು.", illustrationKey: "mango" },
        ],
        q: "ಗಾಳಿಯಲ್ಲಿ ಏನು ಹಾರಿತು?",
        ans: "kite",
        wrong: "pot",
      },
    ],
    hi: [
      {
        title: "मीठा आम",
        level: 1,
        topic: "food",
        pages: [
          { text: "पेड़ पर पीला आम है।", illustrationKey: "mango" },
          { text: "हरा तोता आम देखता है।", illustrationKey: "parrot" },
          { text: "गोलू मीठा आम खाता है।", illustrationKey: "mango" },
        ],
        q: "पेड़ पर क्या है?",
        ans: "mango",
        wrong: "bus",
      },
      {
        title: "पीला ऑटो",
        level: 2,
        topic: "school",
        pages: [
          { text: "सुबह पीला ऑटो आया।", illustrationKey: "auto" },
          { text: "बस सड़क पर चली।", illustrationKey: "bus" },
          { text: "बच्चे खुशी से स्कूल गए।", illustrationKey: "kite" },
        ],
        q: "सुबह क्या आया?",
        ans: "auto",
        wrong: "cow",
      },
      {
        title: "दादी का दीया",
        level: 3,
        topic: "festivals",
        pages: [
          { text: "शाम को दादी ने दीया जलाया।", illustrationKey: "lamp" },
          { text: "आँगन में उजाला फैल गया।", illustrationKey: "lamp" },
          { text: "सबने मीठा केला खाया।", illustrationKey: "banana" },
        ],
        q: "दादी ने क्या जलाया?",
        ans: "lamp",
        wrong: "pot",
      },
      {
        title: "मिट्टी का मटका",
        level: 4,
        topic: "family",
        pages: [
          { text: "घर में ठंडा मटका है।", illustrationKey: "pot" },
          { text: "बाहर गाय पानी पीती है।", illustrationKey: "cow" },
          { text: "नारियल का पेड़ ऊँचा है।", illustrationKey: "coconut" },
        ],
        q: "ठंडा पानी किसमें है?",
        ans: "pot",
        wrong: "kite",
      },
      {
        title: "उड़ती पतंग",
        level: 5,
        topic: "play",
        pages: [
          { text: "आसमान में लाल पतंग उड़ी।", illustrationKey: "kite" },
          { text: "तोता पेड़ से देखने लगा।", illustrationKey: "parrot" },
          { text: "शाम को सब घर लौटे।", illustrationKey: "lamp" },
        ],
        q: "आसमान में क्या उड़ी?",
        ans: "kite",
        wrong: "bus",
      },
    ],
    en: [
      {
        title: "Gini and the Mango",
        level: 1,
        topic: "animals",
        pages: [
          { text: "Gini is a green parrot.", illustrationKey: "parrot" },
          { text: "Gini sees a ripe mango.", illustrationKey: "mango" },
          { text: "The sweet mango falls down.", illustrationKey: "mango" },
        ],
        q: "What did Gini see?",
        ans: "mango",
        wrong: "bus",
      },
      {
        title: "The Red Bus",
        level: 2,
        topic: "school",
        pages: [
          { text: "The big red bus stops here.", illustrationKey: "bus" },
          { text: "A yellow auto honks softly.", illustrationKey: "auto" },
          { text: "Children walk into the sunlit room.", illustrationKey: "lamp" },
        ],
        q: "Which vehicle stopped first?",
        ans: "bus",
        wrong: "pot",
      },
      {
        title: "A Clay Lamp",
        level: 3,
        topic: "festivals",
        pages: [
          { text: "Amma lights a small clay lamp.", illustrationKey: "lamp" },
          { text: "Warm light fills the courtyard.", illustrationKey: "lamp" },
          { text: "We share sweet yellow bananas.", illustrationKey: "banana" },
        ],
        q: "What did Amma light?",
        ans: "lamp",
        wrong: "kite",
      },
      {
        title: "Cool Water Pot",
        level: 4,
        topic: "nature",
        pages: [
          { text: "The clay pot keeps water cool.", illustrationKey: "pot" },
          { text: "A gentle cow rests by the coconut tree.", illustrationKey: "cow" },
          { text: "Wind moves the tall palm leaves.", illustrationKey: "coconut" },
        ],
        q: "Where does the cow rest?",
        ans: "coconut",
        wrong: "auto",
      },
      {
        title: "Kite in the Breeze",
        level: 5,
        topic: "play",
        pages: [
          { text: "Our bright kite climbs up high.", illustrationKey: "kite" },
          { text: "Gini flaps both wings and cheers.", illustrationKey: "parrot" },
          { text: "At dusk we walk home together.", illustrationKey: "lamp" },
        ],
        q: "What climbs up high?",
        ans: "kite",
        wrong: "cow",
      },
    ],
  };

  for (const lang of ["kn", "hi", "en"] as LanguageCode[]) {
    const base = storyTemplates[lang];
    // Expand to 20 stories per language across levels 1–6 (60 total)
    for (let i = 0; i < 20; i++) {
      const tpl = base[i % base.length];
      const level = ((i % 6) + 1) as number;
      const suffix = i >= base.length ? ` · ${Math.floor(i / base.length) + 1}` : "";
      const title = `${tpl.title}${suffix}`;
      const allWords = tpl.pages
        .map((p) => p.text)
        .join(" ")
        .split(/\s+/)
        .map((w) => w.replace(/[.,।?!]/g, ""))
        .filter(Boolean);

      // Put the last story of each language in `in_review` for the content review queue
      const isPendingReview = i === 19;
      stories.push({
        id: stableUuid(`story:${lang}:${i + 1}`),
        language: lang,
        level,
        title,
        topic: tpl.topic,
        pages: tpl.pages,
        words: Array.from(new Set(allWords)),
        lettersUsed: Array.from(new Set(allWords.join("").split(""))).slice(0, 30),
        questions: [
          {
            prompt: tpl.q,
            options: [
              { label: tpl.ans, illustrationKey: tpl.ans, isCorrect: true },
              { label: tpl.wrong, illustrationKey: tpl.wrong, isCorrect: false },
              { label: "coconut", illustrationKey: "coconut", isCorrect: false },
            ],
          },
        ],
        decodabilityScore: 0.94,
        source: isPendingReview ? "llm_proposed" : "seed",
        status: isPendingReview ? "in_review" : "approved",
      });
    }
  }

  // Reading check passages (3 per class level x 4 classes x 3 languages = 36 passages)
  const passages: SeedPassage[] = [];
  const passageTexts: Record<LanguageCode, Record<ClassLevel, string[]>> = {
    kn: {
      balvatika: [
        "ಇದು ಮನೆ. ಮನೆಯಲ್ಲಿ ದೀಪ ಇದೆ. ಗಿಣಿ ಬಂತು. ಗಿಣಿ ಮಾವು ತಿಂದಿತು.",
        "ಅಮ್ಮ ಹಾಲು ಕೊಟ್ಟರು. ಹಸು ತೋಟದಲ್ಲಿ ಇದೆ. ಬಾಳೆಹಣ್ಣು ಸಿಹಿಯಾಗಿದೆ.",
        "ಪಟ ಮೇಲಕ್ಕೆ ಹಾರಿತು. ಮಕ್ಕಳು ಆಟ ಆಡಿದರು. ಬಸ್ಸು ರಸ್ತೆಯಲ್ಲಿ ಹೋಯಿತು.",
      ],
      class_1: [
        "ಬೆಳಗ್ಗೆ ಸೂರ್ಯ ಮೂಡಿದನು. ಚಿನ್ನು ಮತ್ತು ಅಮ್ಮು ಅಂಗಳಕ್ಕೆ ಬಂದರು. ತೆಂಗಿನ ಮರದ ಮೇಲೆ ಹಸಿರು ಗಿಣಿ ಕುಳಿತಿತ್ತು. ಅಜ್ಜಿ ತಣ್ಣನೆಯ ನೀರನ್ನು ಮಡಿಕೆಯಲ್ಲಿ ಇಟ್ಟರು.",
        "ಕೆಂಪು ಬಸ್ಸು ಊರಿನ ರಸ್ತೆಯಲ್ಲಿ ಬಂತು. ಮಕ್ಕಳು ಪುಸ್ತಕ ಹಿಡಿದು ಶಾಲೆಗೆ ನಡೆದರು. ಗುರುಗಳು ಎಲ್ಲರಿಗೂ ಕಥೆ ಹೇಳಿದರು. ಎಲ್ಲರೂ ಸಂತೋಷದಿಂದ ಕೇಳಿದರು.",
        "ತೋಟದಲ್ಲಿ ಬಿಳಿ ಹಸು ಹುಲ್ಲು ತಿನ್ನುತ್ತಿತ್ತು. ಪಕ್ಕದಲ್ಲಿ ದೊಡ್ಡ ಮಾವಿನ ಮರ ಇತ್ತು. ಗಾಳಿ ಬೀಸಿದಾಗ ಎರಡು ಹಣ್ಣುಗಳು ಕೆಳಗೆ ಬಿದ್ದವು.",
      ],
      class_2: [
        "ಹಾಸನದ ಪುಟ್ಟ ಊರಿನಲ್ಲಿ ಒಂದು ಸುಂದರ ಅಂಗಳ ಇತ್ತು. ಪ್ರತಿದಿನ ಬೆಳಗ್ಗೆ ಚಿನ್ನು ತನ್ನ ಅಜ್ಜಿಯ ಜೊತೆ ಕುಳಿತು ಪುಸ್ತಕ ಓದುತ್ತಿದ್ದನು. ಮೊದಲು ಅಕ್ಷರಗಳನ್ನು ನಿಧಾನವಾಗಿ ಹೇಳುತ್ತಿದ್ದನು. ಈಗ ಅವನು ಪುಟ್ಟ ಕಥೆಗಳನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಓದುತ್ತಾನೆ. ಕಥೆ ಮುಗಿದ ಮೇಲೆ ಹಸಿರು ಗಿಣಿಗೆ ಮಾವಿನ ಹಣ್ಣು ಕೊಡುತ್ತಾನೆ.",
        "ಶನಿವಾರ ಸಂತೆಯಲ್ಲಿ ಬಣ್ಣದ ಗಾಳಿಪಟಗಳು ಇದ್ದವು. ಅಮ್ಮು ಹತ್ತು ರೂಪಾಯಿ ಮತ್ತು ಐದು ರೂಪಾಯಿ ನಾಣ್ಯಗಳನ್ನು ಎಣಿಸಿದಳು. ಅಂಗಡಿಯವರು ಅವಳಿಗೆ ಹಳದಿ ಪಟ ಕೊಟ್ಟರು. ಮನೆಗೆ ಬಂದ ಮೇಲೆ ಅಂಗಳದಲ್ಲಿ ಪಟ ಹಾರಿಸಿ ನಕ್ಕಳು.",
        "ಮಳೆ ಬಂದ ನಂತರ ತೋಟವೆಲ್ಲ ಹಸಿರಾಯಿತು. ತೆಂಗಿನ ಮರದ ಎಲೆಗಳಿಂದ ನೀರಿನ ಹನಿಗಳು ಬಿದ್ದವು. ರಸ್ತೆಯಲ್ಲಿ ಹಳದಿ ಆಟೋ ನಿಧಾನವಾಗಿ ಸಾಗಿತು. ಸಂಜೆ ಅಜ್ಜಿ ಮನೆಯ ಮುಂದೆ ಮಣ್ಣಿನ ದೀಪ ಹಚ್ಚಿದರು.",
      ],
      class_3: [
        "ಭಾನುವಾರ ಬೆಳಗ್ಗೆ ಶಾಲೆಯ ಮಕ್ಕಳೆಲ್ಲ ಸೇರಿ ತೋಟದ ಬಳಿ ನಡೆದರು. ದಾರಿಯಲ್ಲಿ ಅವರು ತೆಂಗಿನ ಮರ, ಮಾವಿನ ಮರ ಮತ್ತು ಬಾಳೆ ಗಿಡಗಳನ್ನು ನೋಡಿದರು. ಶಿಕ್ಷಕರು ಪ್ರತಿ ಗಿಡದ ಹೆಸರನ್ನು ಬೋರ್ಡಿನಲ್ಲಿ ಬರೆದು ತೋರಿಸಿದರು. ಅಮ್ಮು ತನ್ನ ನೋಟ್ ಪುಸ್ತಕದಲ್ಲಿ ಮೂರು ಹೊಸ ಪದಗಳನ್ನು ಬರೆದಳು. ಮಧ್ಯಾಹ್ನ ಮರದ ನೆರಳಿನಲ್ಲಿ ಕುಳಿತು ಎಲ್ಲರೂ ಕಥೆ ಪುಸ್ತಕ ಓದಿದರು. ಓದಿದ ಕಥೆಯ ಬಗ್ಗೆ ಒಬ್ಬರಿಗೊಬ್ಬರು ಪ್ರಶ್ನೆ ಕೇಳಿ ಉತ್ತರಿಸಿದರು.",
        "ಊರಿನ ಗ್ರಂಥಾಲಯದಲ್ಲಿ ಅನೇಕ ಚಿತ್ರಕಥೆ ಪುಸ್ತಕಗಳಿವೆ. ಪ್ರತಿ ವಾರ ಮಕ್ಕಳು ತಮಗೆ ಇಷ್ಟವಾದ ಒಂದು ಪುಸ್ತಕವನ್ನು ಆರಿಸಿಕೊಳ್ಳುತ್ತಾರೆ. ಮೊದಲ ಪುಟದಿಂದ ಕೊನೆಯ ಪುಟದವರೆಗೆ ನಿಧಾನವಾಗಿ ಅರ್ಥ ಮಾಡಿಕೊಂಡು ಓದುತ್ತಾರೆ. ಕಷ್ಟದ ಪದ ಬಂದಾಗ ಅಕ್ಷರಗಳನ್ನು ಒಡೆದು ಓದುವುದು ಅವರಿಗೆ ಅಭ್ಯಾಸವಾಗಿದೆ.",
        "ಹಬ್ಬದ ದಿನ ಮನೆಯಲ್ಲಿ ಎಲ್ಲರೂ ಒಟ್ಟಾಗಿ ಕೆಲಸ ಮಾಡಿದರು. ಅಪ್ಪ ತೋರಣ ಕಟ್ಟಿದರು, ಅಮ್ಮ ಸಿಹಿ ತಿಂಡಿ ಮಾಡಿದರು. ಮಕ್ಕಳು ಮಣ್ಣಿನ ದೀಪಗಳನ್ನು ಸಾಲಾಗಿ ಇಟ್ಟು ಎಣಿಸಿದರು. ಒಟ್ಟು ಇಪ್ಪತ್ತನಾಲ್ಕು ದೀಪಗಳು ಅಂಗಳದಲ್ಲಿ ಬೆಳಗಿದವು.",
      ],
    },
    hi: {
      balvatika: [
        "यह घर है। घर में दीया है। हरा तोता आया। तोता आम खाता है।",
        "गाय पानी पीती है। मीठा केला खाओ। लाल बस सड़क पर है।",
        "पतंग ऊपर उड़ी। बच्चे हँसते हैं। ठंडा मटका यहाँ है।",
      ],
      class_1: [
        "सुबह सूरज निकला। गोलू आँगन में आया। पेड़ पर हरा तोता बैठा था। दादी ने मिट्टी के मटके से ठंडा पानी दिया।",
        "लाल बस सड़क पर आई। बच्चे बस्ता लेकर स्कूल चले। दीदी ने सबको एक छोटी कहानी सुनाई। सबने ध्यान से सुना।",
        "बाग में सफेद गाय घास खाती है। पास में ऊँचा नारियल का पेड़ है। हवा चली तो दो मीठे आम गिरे।",
      ],
      class_2: [
        "गाँव के छोटे आँगन में एक बड़ा आम का पेड़ है। हर सुबह गोलू अपनी माँ के साथ बैठकर कहानी पढ़ता है। पहले वह अक्षर जोड़कर धीरे पढ़ता था। अब वह छोटे वाक्य साफ पढ़ लेता है। कहानी पूरी होने पर वह हरे तोते को पानी देता है।",
        "शनिवार को बाज़ार में रंगीन पतंगें बिक रही थीं। गोलू ने दस रुपये और पाँच रुपये के सिक्के गिने। दुकानदार ने उसे पीली पतंग दी। घर आकर उसने आँगन में पतंग उड़ाई और खूब हँसा।",
        "बारिश के बाद पूरा बाग हरा हो गया। नारियल के पत्तों से पानी की बूँदें गिरीं। सड़क पर पीला ऑटो धीरे-धीरे चला। शाम को दादी ने दरवाजे पर मिट्टी का दीया जलाया।",
      ],
      class_3: [
        "रविवार की सुबह स्कूल के सभी बच्चे बाग देखने गए। रास्ते में उन्होंने आम, केला और नारियल के पेड़ देखे। शिक्षक ने हर पेड़ का नाम और उसका उपयोग समझाया। बच्चों ने अपनी कॉपी में नए शब्द लिखे। दोपहर में पेड़ की छाया में बैठकर सबने अपनी पसंद की कहानी पढ़ी और एक-दूसरे से सवाल पूछे।",
        "गाँव के पुस्तकालय में बहुत सी चित्रकथा की किताबें हैं। हर हफ्ते बच्चे एक नई किताब चुनते हैं। वे पहले पन्ने से आखिरी पन्ने तक समझकर पढ़ते हैं। कठिन शब्द आने पर वे अक्षर मिलाकर पढ़ना सीख गए हैं।",
        "त्योहार के दिन घर में सबने मिलकर तैयारी की। पिताजी ने फूलों की माला लगाई और माँ ने मिठाई बनाई। बच्चों ने आँगन में चौबीस मिट्टी के दीये गिनकर रखे। शाम होते ही पूरा घर रोशनी से चमक उठा।",
      ],
    },
    en: {
      balvatika: [
        "This is a red bus. Gini is a green parrot. The mango is sweet. We see a clay pot.",
        "A cow is near the tree. Amma lights a warm lamp. The kite goes up.",
        "Ten sticks make a bundle. A yellow auto stops here. We eat sweet bananas.",
      ],
      class_1: [
        "The morning sun warms our quiet courtyard. Gini sits on the tall coconut tree and watches the road. A bright red bus stops near the gate. Children walk inside with their books ready to read.",
        "Amma fills the brown clay pot with cool water. A gentle white cow drinks softly in the shade. Two sweet yellow mangoes drop onto the grass.",
        "We make a paper kite with blue string. The wind lifts it above the tiled roof. After play, everyone washes hands and eats lunch together.",
      ],
      class_2: [
        "Every afternoon, Chinnu sits on the cool stone step with his mother to read a short story. At first he sounded out each letter slowly one by one. Now he reads full lines clearly and understands what happens on every page. When the story ends, he draws a little green parrot in his notebook.",
        "At the Saturday market, bright kites hang in neat rows. Ammu counts a ten rupee note and a five rupee coin carefully. The shopkeeper smiles and hands her a golden kite. She runs home to fly it in the open field.",
        "After the afternoon rain, the garden smells fresh and green. Drops of water fall from the coconut leaves onto the mud path. A yellow auto drives slowly past the school wall.",
      ],
      class_3: [
        "On Sunday morning, the Class 3 children walked together to the village garden beside the lake. Along the narrow path they counted tall coconut palms, wide mango trees, and neat rows of banana plants. Their teacher wrote each tree name on a small wooden slate so everyone could read it aloud. Under the cool shade, each child read a short book and answered three questions about the story.",
        "Our school reading corner has sixty small picture books arranged by level. Every week, each student chooses a book in their mother tongue or English. When they meet a long new word, they break it into syllables and read it calmly without rushing.",
        "Before the festival evening, the whole family worked together in the courtyard. Father hung fresh mango leaves above the doorway while Mother prepared warm sweets. The children arranged twenty-four clay lamps in neat lines and counted them by tens and ones.",
      ],
    },
  };

  for (const lang of ["kn", "hi", "en"] as LanguageCode[]) {
    for (const cls of ["balvatika", "class_1", "class_2", "class_3"] as ClassLevel[]) {
      passageTexts[lang][cls].forEach((text, idx) => {
        const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
        passages.push({
          id: stableUuid(`passage:${lang}:${cls}:${idx + 1}`),
          language: lang,
          classLevel: cls,
          title: `${cls.replace("_", " ").toUpperCase()} Passage ${idx + 1} (${lang.toUpperCase()})`,
          text,
          wordCount,
          questions: [
            {
              prompt:
                lang === "kn"
                  ? "ಈ ಭಾಗದಲ್ಲಿ ಮುಖ್ಯವಾಗಿ ಏನನ್ನು ಹೇಳಲಾಗಿದೆ?"
                  : lang === "hi"
                  ? "इस गद्यांश में मुख्य बात क्या है?"
                  : "What is this passage mainly about?",
              options: [
                { label: "Reading & everyday life", illustrationKey: "lamp", isCorrect: true },
                { label: "A space rocket", illustrationKey: "kite", isCorrect: false },
                { label: "Deep ocean fish", illustrationKey: "pot", isCorrect: false },
              ],
            },
            {
              prompt:
                lang === "kn"
                  ? "ಮಕ್ಕಳು ಎಲ್ಲಿ ಇದ್ದರು?"
                  : lang === "hi"
                  ? "बच्चे कहाँ थे?"
                  : "Where does this scene take place?",
              options: [
                { label: "Home, garden, or school", illustrationKey: "coconut", isCorrect: true },
                { label: "Inside an airplane", illustrationKey: "bus", isCorrect: false },
              ],
            },
            {
              prompt:
                lang === "kn"
                  ? "ಕೊನೆಯಲ್ಲಿ ಏನಾಯಿತು?"
                  : lang === "hi"
                  ? "अंत में क्या हुआ?"
                  : "How does the passage end?",
              options: [
                { label: "Calmly together", illustrationKey: "parrot", isCorrect: true },
                { label: "Everyone forgot", illustrationKey: "auto", isCorrect: false },
              ],
            },
          ],
        });
      });
    }
  }

  // NIPUN Bharat Lakshya Targets
  const lakshyaTargets = [
    {
      id: stableUuid("lakshya:balvatika:literacy"),
      classLevel: "balvatika" as ClassLevel,
      domain: "literacy" as const,
      description: "Recognises letters and corresponding sounds; reads simple 2-letter words with picture support.",
      wcpmLow: 10,
      wcpmHigh: 20,
      source: "NIPUN Bharat Mission Lakshya (MoE, Govt. of India)",
      verifyNote: "Check the current NIPUN Bharat Lakshya document for state-specific updates.",
    },
    {
      id: stableUuid("lakshya:class_1:literacy"),
      classLevel: "class_1" as ClassLevel,
      domain: "literacy" as const,
      description: "Reads small sentences consisting of 4–5 simple words in an age-appropriate unknown text.",
      wcpmLow: 20,
      wcpmHigh: 35,
      source: "NIPUN Bharat Mission Lakshya (MoE, Govt. of India)",
      verifyNote: "Check the current NIPUN Bharat Lakshya document for state-specific updates.",
    },
    {
      id: stableUuid("lakshya:class_2:literacy"),
      classLevel: "class_2" as ClassLevel,
      domain: "literacy" as const,
      description: "Reads with meaning 45–60 words per minute (introductory band 30–45 WCPM) and answers comprehension questions.",
      wcpmLow: 30,
      wcpmHigh: 45,
      source: "NIPUN Bharat Mission Lakshya (MoE, Govt. of India)",
      verifyNote: "Check the current NIPUN Bharat Lakshya document for state-specific updates.",
    },
    {
      id: stableUuid("lakshya:class_3:literacy"),
      classLevel: "class_3" as ClassLevel,
      domain: "literacy" as const,
      description: "Reads with meaning at least 60 words per minute accurately with comprehension.",
      wcpmLow: 60,
      wcpmHigh: 75,
      source: "NIPUN Bharat Mission Lakshya (MoE, Govt. of India)",
      verifyNote: "Check the current NIPUN Bharat Lakshya document for state-specific updates.",
    },
    {
      id: stableUuid("lakshya:class_1:numeracy"),
      classLevel: "class_1" as ClassLevel,
      domain: "numeracy" as const,
      description: "Counts and writes numbers up to 99; performs simple addition and subtraction within 20.",
      wcpmLow: null,
      wcpmHigh: null,
      source: "NIPUN Bharat Mission Lakshya (MoE, Govt. of India)",
      verifyNote: "Check the current NIPUN Bharat Lakshya document for state-specific updates.",
    },
    {
      id: stableUuid("lakshya:class_2:numeracy"),
      classLevel: "class_2" as ClassLevel,
      domain: "numeracy" as const,
      description: "Reads and writes numbers up to 999; uses place value (tens/ones) and solves addition/subtraction within 99.",
      wcpmLow: null,
      wcpmHigh: null,
      source: "NIPUN Bharat Mission Lakshya (MoE, Govt. of India)",
      verifyNote: "Check the current NIPUN Bharat Lakshya document for state-specific updates.",
    },
    {
      id: stableUuid("lakshya:class_3:numeracy"),
      classLevel: "class_3" as ClassLevel,
      domain: "numeracy" as const,
      description: "Reads and writes numbers up to 9999; solves simple everyday money and arithmetic problems.",
      wcpmLow: null,
      wcpmHigh: null,
      source: "NIPUN Bharat Mission Lakshya (MoE, Govt. of India)",
      verifyNote: "Check the current NIPUN Bharat Lakshya document for state-specific updates.",
    },
  ];

  return { skills, items, stories, passages, lakshyaTargets, stableUuid };
}
