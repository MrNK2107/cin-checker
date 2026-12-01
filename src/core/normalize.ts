/** Turns one pasted token into a clean candidate identifier and records every change it made. */

/** The cleaned text and a plain-language note for each kind of change applied. */
export interface Cleaned {
  readonly text: string;
  readonly cleanups: readonly string[];
}

/** Zero-width characters and the byte-order mark, which survive copy-paste from PDFs and web pages. */
const INVISIBLE = /[\u200B-\u200D\u2060\uFEFF]/g;

/** Every dash-like character people paste in place of a hyphen. */
const DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g;

/**
 * A leading label such as "CIN:", "CIN No.", "LLPIN -" copied along with the number. It is only removed
 * when at least 7 characters follow, so an LLPIN whose series happens to be "CIN" (CIN-1234) survives.
 */
const LABEL = /^(?:CIN|LLPIN|LLP\s*IN)\s*(?:NO\.?|NUMBER)?\s*[:\-.#]?\s*(?=\S.{6,})/i;

/** Quotes and trailing punctuation that come along from spreadsheets and sentences. */
const WRAPPING = /^["'`“”‘’([]+|["'`“”‘’)\].,;:]+$/g;

/** Any whitespace, including the non-breaking space. */
const SPACES = /[\s\u00A0]+/g;

/** One cleaning step: a pattern, what it becomes, and the note shown when it changed something. */
interface Step {
  readonly pattern: RegExp;
  readonly replacement: string;
  readonly note: string;
}

/**
 * Applied in order. Wrapping quotes come off first so a quoted "CIN: ..." still shows its label, and the
 * label comes off before spaces so "CIN No. L17..." loses the whole label.
 */
const STEPS: readonly Step[] = [
  { pattern: INVISIBLE, replacement: "", note: "Removed invisible characters" },
  { pattern: WRAPPING, replacement: "", note: "Removed quotes or punctuation around it" },
  { pattern: LABEL, replacement: "", note: "Removed the label in front of the number" },
  { pattern: SPACES, replacement: "", note: "Removed spaces" },
  { pattern: DASHES, replacement: "-", note: "Replaced a long dash with a hyphen" },
];

/**
 * Cleans one token. Never changes letters into digits or the other way round: guessing would hide
 * mistakes, so look-alike characters are left for the checker to report.
 */
export function clean(raw: string): Cleaned {
  const cleanups: string[] = [];
  let text = raw.trim();
  for (const step of STEPS) {
    const next = text.replace(step.pattern, step.replacement).trim();
    if (next !== text) cleanups.push(step.note);
    text = next;
  }
  const upper = text.toUpperCase();
  if (upper !== text) cleanups.push("Changed to capital letters");
  return { text: upper, cleanups };
}

/** Characters that are easy to confuse with a digit, and the digit they are usually mistaken for. */
const DIGIT_LOOKALIKES: Readonly<Record<string, string>> = {
  O: "0",
  I: "1",
  L: "1",
  S: "5",
  B: "8",
};

/** Characters that are easy to confuse with a letter, and the letter they are usually mistaken for. */
const LETTER_LOOKALIKES: Readonly<Record<string, string>> = {
  "0": "O",
  "1": "I",
  "5": "S",
  "8": "B",
};

/** For a character that should be a digit, a hint like `"O" (letter) looks like it should be "0"`. */
export function digitHint(char: string): string | null {
  const digit = DIGIT_LOOKALIKES[char];
  return digit === undefined
    ? null
    : `the letter "${char}" should probably be the digit "${digit}"`;
}

/** For a character that should be a letter, a hint like `"0" (digit) looks like it should be "O"`. */
export function letterHint(char: string): string | null {
  const letter = LETTER_LOOKALIKES[char];
  return letter === undefined
    ? null
    : `the digit "${char}" should probably be the letter "${letter}"`;
}
