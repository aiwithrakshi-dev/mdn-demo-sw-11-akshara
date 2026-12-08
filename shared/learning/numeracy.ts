// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import type { LanguageCode } from "./constants";

export type NumeracyGameKind =
  | "counting"
  | "number_line"
  | "place_value"
  | "ten_frame"
  | "coins"
  | "shapes";

export type DifficultyStep = 1 | 2 | 3;

const NUMBER_WORDS: Record<LanguageCode, string[]> = {
  en: [
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
    "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
  ],
  kn: [
    "ಸೊನ್ನೆ", "ಒಂದು", "ಎರಡು", "ಮೂರು", "ನಾಲ್ಕು", "ಐದು", "ಆರು", "ಏಳು", "ಎಂಟು", "ಒಂಬತ್ತು", "ಹತ್ತು",
    "ಹನ್ನೊಂದು", "ಹನ್ನೆರಡು", "ಹದಿಮೂರು", "ಹದಿನಾಲ್ಕು", "ಹದಿನೈದು", "ಹದಿನಾರು", "ಹದಿನೇಳು", "ಹದಿನೆಂಟು", "ಹತ್ತೊಂಬತ್ತು", "ಇಪ್ಪತ್ತು",
  ],
  hi: [
    "शून्य", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ", "दस",
    "ग्यारह", "बारह", "तेरह", "चौदह", "पंद्रह", "सोलह", "सत्रह", "अठारह", "उन्नीस", "बीस",
  ],
};

const KANNADA_DIGITS = ["೦", "೧", "೨", "೩", "೪", "೫", "೬", "೭", "೮", "೯"];
const DEVANAGARI_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

export function formatNativeDigits(n: number, language: LanguageCode): string {
  const s = String(n);
  if (language === "en") return s;
  const map = language === "kn" ? KANNADA_DIGITS : DEVANAGARI_DIGITS;
  return s.replace(/\d/g, (d) => map[Number(d)] ?? d);
}

export function spokenNumber(n: number, language: LanguageCode): string {
  if (n >= 0 && n <= 20) return NUMBER_WORDS[language][n] ?? String(n);
  return String(n);
}

export interface NumeracyQuestion {
  game: NumeracyGameKind;
  difficulty: DifficultyStep;
  promptText: string;
  spokenPrompt: string;
  targetValue: number;
  illustrationKey?: string;
  // Game-specific fields
  min?: number;
  max?: number;
  addendA?: number;
  addendB?: number;
  operation?: "add" | "sub";
  denominations?: number[];
  shapeTarget?: "circle" | "triangle" | "square" | "rectangle";
  choices?: Array<{ label: string; nativeLabel: string; value: number | string }>;
}

const OBJECT_ITEMS = ["mango", "banana", "kite", "lamp", "pot", "coconut"] as const;

export function generateNumeracyQuestion(
  game: NumeracyGameKind,
  difficulty: DifficultyStep,
  language: LanguageCode,
  seedIndex = 0
): NumeracyQuestion {
  const obj = OBJECT_ITEMS[seedIndex % OBJECT_ITEMS.length];

  if (game === "counting") {
    const ranges: Record<DifficultyStep, [number, number]> = { 1: [2, 5], 2: [5, 10], 3: [10, 18] };
    const [lo, hi] = ranges[difficulty];
    const target = lo + ((seedIndex * 3 + difficulty) % (hi - lo + 1));
    const distractorA = Math.max(1, target - 1);
    const distractorB = target + 1;
    const rawChoices = [distractorA, target, distractorB].sort((a, b) => a - b);

    const promptMap: Record<LanguageCode, string> = {
      en: "Tap each one and count!",
      kn: "ಒಂದೊಂದಾಗಿ ಮುಟ್ಟಿ ಎಣಿಸಿ!",
      hi: "हर एक को छूकर गिनो!",
    };

    return {
      game,
      difficulty,
      promptText: promptMap[language],
      spokenPrompt: promptMap[language],
      targetValue: target,
      illustrationKey: obj,
      choices: rawChoices.map((v) => ({
        label: String(v),
        nativeLabel: formatNativeDigits(v, language),
        value: v,
      })),
    };
  }

  if (game === "number_line") {
    const max = difficulty === 1 ? 10 : difficulty === 2 ? 20 : 50;
    const step = difficulty === 3 ? 5 : 1;
    const stepsCount = Math.floor(max / step);
    const target = step * (1 + ((seedIndex * 3 + 2) % (stepsCount - 1)));
    const promptMap: Record<LanguageCode, string> = {
      en: `Place ${target} on the number line`,
      kn: `ಸಂಖ್ಯಾ ರೇಖೆಯಲ್ಲಿ ${formatNativeDigits(target, "kn")} (${target}) ಇಡಿ`,
      hi: `संख्या रेखा पर ${formatNativeDigits(target, "hi")} (${target}) रखो`,
    };
    return {
      game,
      difficulty,
      promptText: promptMap[language],
      spokenPrompt: promptMap[language],
      targetValue: target,
      min: 0,
      max,
    };
  }

  if (game === "place_value") {
    const target =
      difficulty === 1
        ? 12 + ((seedIndex * 3) % 8) // 12..19
        : difficulty === 2
        ? 23 + ((seedIndex * 7) % 65) // 23..87
        : 112 + ((seedIndex * 11) % 85); // 112..196
    const promptMap: Record<LanguageCode, string> = {
      en: `Make ${target} with bundles of ten and loose sticks`,
      kn: `ಹತ್ತರ ಕಟ್ಟು ಮತ್ತು ಕಡ್ಡಿಗಳಿಂದ ${formatNativeDigits(target, "kn")} (${target}) ಮಾಡಿ`,
      hi: `दस के बंडल और तीलियों से ${formatNativeDigits(target, "hi")} (${target}) बनाओ`,
    };
    return {
      game,
      difficulty,
      promptText: promptMap[language],
      spokenPrompt: promptMap[language],
      targetValue: target,
    };
  }

  if (game === "ten_frame") {
    const operation: "add" | "sub" = seedIndex % 2 === 0 ? "add" : "sub";
    let a = 3;
    let b = 2;
    if (difficulty === 1) {
      a = 3 + (seedIndex % 4);
      b = operation === "add" ? 1 + (seedIndex % 3) : 1 + (seedIndex % 2);
    } else if (difficulty === 2) {
      a = 7 + (seedIndex % 5);
      b = operation === "add" ? 4 + (seedIndex % 5) : 3 + (seedIndex % 4);
    } else {
      a = 12 + (seedIndex % 6);
      b = operation === "add" ? 5 + (seedIndex % 6) : 4 + (seedIndex % 6);
    }
    const target = operation === "add" ? a + b : Math.max(1, a - b);
    const symbol = operation === "add" ? "+" : "−";
    const promptMap: Record<LanguageCode, string> = {
      en: `${a} ${symbol} ${b} = ?`,
      kn: `${formatNativeDigits(a, "kn")} ${symbol} ${formatNativeDigits(b, "kn")} = ?`,
      hi: `${formatNativeDigits(a, "hi")} ${symbol} ${formatNativeDigits(b, "hi")} = ?`,
    };
    const choices = [Math.max(1, target - 1), target, target + 1];
    return {
      game,
      difficulty,
      promptText: promptMap[language],
      spokenPrompt:
        operation === "add"
          ? `${spokenNumber(a, language)} + ${spokenNumber(b, language)}`
          : `${spokenNumber(a, language)} minus ${spokenNumber(b, language)}`,
      targetValue: target,
      addendA: a,
      addendB: b,
      operation,
      choices: choices.map((v) => ({
        label: String(v),
        nativeLabel: formatNativeDigits(v, language),
        value: v,
      })),
    };
  }

  if (game === "coins") {
    const targetsByDiff: Record<DifficultyStep, number[]> = {
      1: [7, 8, 12, 15],
      2: [27, 35, 42, 65],
      3: [78, 115, 132, 165],
    };
    const list = targetsByDiff[difficulty];
    const target = list[seedIndex % list.length];
    const denominations = difficulty === 1 ? [1, 2, 5, 10] : difficulty === 2 ? [1, 2, 5, 10, 20] : [1, 2, 5, 10, 20, 50, 100];
    const promptMap: Record<LanguageCode, string> = {
      en: `Make ₹${target} with coins and notes`,
      kn: `ನಾಣ್ಯ ಮತ್ತು ನೋಟುಗಳಿಂದ ₹${formatNativeDigits(target, "kn")} (${target}) ಮಾಡಿ`,
      hi: `सिक्कों और नोटों से ₹${formatNativeDigits(target, "hi")} (${target}) बनाओ`,
    };
    return {
      game,
      difficulty,
      promptText: promptMap[language],
      spokenPrompt: promptMap[language],
      targetValue: target,
      denominations,
    };
  }

  // shapes
  const shapes: Array<"circle" | "triangle" | "square" | "rectangle"> = [
    "circle",
    "triangle",
    "square",
    "rectangle",
  ];
  const targetShape = shapes[(seedIndex + difficulty) % shapes.length];
  const shapeNames: Record<LanguageCode, Record<string, string>> = {
    en: { circle: "circle", triangle: "triangle", square: "square", rectangle: "rectangle" },
    kn: { circle: "ವೃತ್ತ", triangle: "ತ್ರಿಕೋನ", square: "ಚೌಕ", rectangle: "ಆಯತ" },
    hi: { circle: "गोला", triangle: "त्रिभुज", square: "वर्ग", rectangle: "आयत" },
  };
  const distractorShapes = shapes.filter((s) => s !== targetShape).slice(0, 2);
  const options = [targetShape, ...distractorShapes].sort();
  const promptMap: Record<LanguageCode, string> = {
    en: `Tap the ${shapeNames.en[targetShape]}`,
    kn: `${shapeNames.kn[targetShape]} ಮುಟ್ಟಿ`,
    hi: `${shapeNames.hi[targetShape]} को छुओ`,
  };

  return {
    game: "shapes",
    difficulty,
    promptText: promptMap[language],
    spokenPrompt: promptMap[language],
    targetValue: 1,
    shapeTarget: targetShape,
    choices: options.map((s) => ({
      label: shapeNames[language][s],
      nativeLabel: shapeNames[language][s],
      value: s,
    })),
  };
}
