/** Reads each of the six CIN segments on its own: what it means, or exactly what is wrong with it. */
import { allOf, describeWrongCharacter } from "./characters";
import { COMPANY_TYPES } from "./tables/company-types";
import { STATE_CODES, STATE_LOOKALIKES } from "./tables/states";
import { type SegmentKey } from "./types";

/** Earliest believable year: the first Indian Joint Stock Companies Act was passed in 1850. */
export const EARLIEST_YEAR = 1850;

/** Where a segment sits in a 21-character CIN, and how to name it in a message. */
export interface SegmentSpec {
  readonly key: SegmentKey;
  readonly start: number;
  readonly end: number;
  /** How a person would refer to it: "characters 2–6 (industry code)". */
  readonly label: string;
}

/** The six CIN segments in order. Positions are 0-based and end-exclusive. */
export const CIN_LAYOUT: readonly SegmentSpec[] = [
  { key: "listing", start: 0, end: 1, label: "The 1st character (listing status)" },
  { key: "industry", start: 1, end: 6, label: "Characters 2–6 (industry code)" },
  { key: "state", start: 6, end: 8, label: "Characters 7–8 (state code)" },
  { key: "year", start: 8, end: 12, label: "Characters 9–12 (year of incorporation)" },
  { key: "type", start: 12, end: 15, label: "Characters 13–15 (company type)" },
  { key: "number", start: 15, end: 21, label: "Characters 16–21 (registration number)" },
];

/** The reading of one segment: its meaning when it is valid, its error when it is not. */
export type Reading =
  { readonly ok: true; readonly meaning: string } | { readonly ok: false; readonly error: string };

/** Context a segment reader may need. The clock is passed in so tests control "this year". */
export interface ReadContext {
  readonly currentYear: number;
}

const ok = (meaning: string): Reading => ({ ok: true, meaning });
const fail = (error: string): Reading => ({ ok: false, error });

/** Fails with a precise message when `text` has a character of the wrong kind; null when it is fine. */
function wrongKind(spec: SegmentSpec, text: string, kind: "digit" | "letter"): Reading | null {
  if (allOf(text, kind)) return null;
  const plural = kind === "digit" ? "digits" : "letters";
  return fail(
    `${spec.label} must be ${plural}, but ${describeWrongCharacter(text, kind, spec.start)}.`,
  );
}

function readListing(text: string): Reading {
  if (text === "L") return ok("Listed");
  if (text === "U") return ok("Unlisted");
  return fail(`The 1st character must be "L" (listed) or "U" (unlisted), not "${text}".`);
}

function readIndustry(spec: SegmentSpec, text: string): Reading {
  return wrongKind(spec, text, "digit") ?? ok(`NIC industry code ${text}`);
}

function readState(spec: SegmentSpec, text: string): Reading {
  const kindError = wrongKind(spec, text, "letter");
  if (kindError) return kindError;
  const entry = STATE_CODES[text];
  if (entry) return ok(entry.roc ? `${entry.name} (ROC ${entry.roc})` : entry.name);
  const fix = STATE_LOOKALIKES[text];
  if (fix)
    return fail(
      `CINs write this state as "${fix}", not "${text}" (that code is used elsewhere, e.g. ISO or GST).`,
    );
  return fail(`${spec.label} must be a state code such as MH, DL or TN; "${text}" is not one.`);
}

function readYear(spec: SegmentSpec, text: string, context: ReadContext): Reading {
  const kindError = wrongKind(spec, text, "digit");
  if (kindError) return kindError;
  const year = Number(text);
  if (year > context.currentYear) return fail(`The year ${year} is in the future.`);
  if (year < EARLIEST_YEAR)
    return fail(`The year ${year} is before Indian company law began (${EARLIEST_YEAR}).`);
  return ok(text);
}

function readType(spec: SegmentSpec, text: string): Reading {
  const kindError = wrongKind(spec, text, "letter");
  if (kindError) return kindError;
  const entry = COMPANY_TYPES[text];
  if (entry) return ok(entry.label);
  return fail(
    `${spec.label} must be a company type such as PLC, PTC or OPC; "${text}" is not one.`,
  );
}

function readNumber(spec: SegmentSpec, text: string): Reading {
  return wrongKind(spec, text, "digit") ?? ok(text);
}

/** Reads one segment of a 21-character CIN. */
export function readSegment(spec: SegmentSpec, text: string, context: ReadContext): Reading {
  switch (spec.key) {
    case "listing":
      return readListing(text);
    case "industry":
      return readIndustry(spec, text);
    case "state":
      return readState(spec, text);
    case "year":
      return readYear(spec, text, context);
    case "type":
      return readType(spec, text);
    default:
      return readNumber(spec, text);
  }
}
