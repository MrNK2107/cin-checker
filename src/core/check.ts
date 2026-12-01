/** Checks one pasted token: cleans it, decides whether it is a CIN or an LLPIN, and returns the verdict. */
import { type ReadContext } from "./cin-segments";
import { type Checked, checkCin } from "./cin";
import { isCompactLlpin, checkLlpin, LLPIN_EXAMPLE, withHyphen } from "./llpin";
import { clean } from "./normalize";
import { type CheckResult, type Issue, type Kind, type Verdict } from "./types";

/** Foreign company registration numbers look like F12345. They are real, but not what this page reads. */
const FCRN = /^F\d{5}$/;

/** Decides which checker to use from the shape alone. Length is the strongest signal. */
export function classify(text: string): Kind {
  if (FCRN.test(text)) return "unknown";
  if (text.includes("-") || (text.length >= 6 && text.length <= 9)) return "llp";
  if (text.length >= 15 && text.length <= 27) return "company";
  if (/^[LU]\d/.test(text)) return "company";
  return "unknown";
}

function unknown(text: string): Checked {
  const message = FCRN.test(text)
    ? "This looks like a foreign company registration number (FCRN). This page reads CINs and LLPINs."
    : `This is neither a CIN (21 characters, like L17110MH1973PLC019786) nor an LLPIN (like ${LLPIN_EXAMPLE}).`;
  const issue: Issue = { level: "error", segment: null, message };
  return { issues: [issue], segments: [], details: null };
}

/** Errors make a line invalid; warnings alone leave it valid but flagged. */
export function verdictOf(issues: readonly Issue[]): Verdict {
  if (issues.some((issue) => issue.level === "error")) return "invalid";
  return issues.length > 0 ? "warning" : "valid";
}

/** A CIN never has hyphens, but people group it like U72200-KA-2014-PTC-075612. */
const MIN_HYPHENATED_CIN = 15;

/** Puts the identifier into its standard written form and notes what changed. */
function standardForm(text: string, cleanups: string[]): string {
  if (isCompactLlpin(text)) {
    cleanups.push("Added the hyphen an LLPIN needs");
    return withHyphen(text);
  }
  const unhyphenated = text.replaceAll("-", "");
  if (unhyphenated !== text && unhyphenated.length >= MIN_HYPHENATED_CIN) {
    cleanups.push("Removed hyphens (a CIN has none)");
    return unhyphenated;
  }
  return text;
}

/** Checks one token. `line` is its 1-based line number in the pasted text. */
export function checkOne(raw: string, line: number, context: ReadContext): CheckResult {
  const cleaned = clean(raw);
  const cleanups = [...cleaned.cleanups];
  const text = standardForm(cleaned.text, cleanups);
  const kind = classify(text);
  const checked =
    kind === "company"
      ? checkCin(text, context)
      : kind === "llp"
        ? checkLlpin(text)
        : unknown(text);
  return {
    line,
    input: raw,
    cleaned: text,
    cleanups,
    kind,
    verdict: verdictOf(checked.issues),
    issues: checked.issues,
    segments: checked.segments,
    details: checked.details,
    duplicateOf: null,
  };
}
