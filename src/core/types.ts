/** The shapes every checker returns, shared by the core and the UI. */

/** What kind of identifier a line was read as. */
export const KINDS = ["company", "llp", "unknown"] as const;

/** One of {@link KINDS}. */
export type Kind = (typeof KINDS)[number];

/**
 * Overall verdict for one line.
 * - `valid`: well formed and internally consistent.
 * - `warning`: well formed, but something about it is unusual and worth a second look.
 * - `invalid`: not a well-formed CIN or LLPIN.
 */
export const VERDICTS = ["valid", "warning", "invalid"] as const;

/** One of {@link VERDICTS}. */
export type Verdict = (typeof VERDICTS)[number];

/** Names of the six CIN segments, plus the two LLPIN parts, in reading order. */
export const SEGMENT_KEYS = [
  "listing",
  "industry",
  "state",
  "year",
  "type",
  "number",
  "series",
  "sequence",
] as const;

/** One of {@link SEGMENT_KEYS}. */
export type SegmentKey = (typeof SEGMENT_KEYS)[number];

/** A slice of the identifier with its meaning, used to draw the colour-coded breakdown. */
export interface Segment {
  /** Which part of the identifier this is. */
  readonly key: SegmentKey;
  /** The characters exactly as they appear in the cleaned identifier. */
  readonly text: string;
  /** Plain-language reading of the characters, or null when they cannot be read. */
  readonly meaning: string | null;
  /** True when this segment is the cause of an error. */
  readonly faulty: boolean;
}

/** A problem found in one line, written for a person, not a developer. */
export interface Issue {
  /** `error` makes the line invalid; `warning` keeps it valid but flags it. */
  readonly level: "error" | "warning";
  /** The segment the problem is in, when it can be pinned to one. */
  readonly segment: SegmentKey | null;
  /** One sentence saying exactly what is wrong and, where possible, how to fix it. */
  readonly message: string;
}

/** The decoded facts the brief asks for. Each is null when the identifier does not encode it. */
export interface Details {
  /** "Company" or "LLP". */
  readonly entity: string;
  /** "Listed" / "Unlisted" for companies; null for LLPs, which cannot list shares. */
  readonly listing: string | null;
  /** Full state or union territory name, with the ROC when a state has more than one code. */
  readonly state: string | null;
  /** Year of incorporation. */
  readonly year: number | null;
  /** Company type in words, e.g. "Private limited company". */
  readonly companyType: string | null;
  /** The 5-digit NIC industry code, shown as-is (its version varies with the year). */
  readonly industryCode: string | null;
  /** The ROC registration number or LLP sequence. */
  readonly registration: string | null;
}

/** Everything known about one input line after checking. */
export interface CheckResult {
  /** 1-based line number in the pasted text. */
  readonly line: number;
  /** The text as pasted, before cleaning. */
  readonly input: string;
  /** The identifier after cleaning (upper case, spaces and stray characters removed). */
  readonly cleaned: string;
  /** Notes about what cleaning changed, so nothing happens silently. */
  readonly cleanups: readonly string[];
  readonly kind: Kind;
  readonly verdict: Verdict;
  readonly issues: readonly Issue[];
  readonly segments: readonly Segment[];
  readonly details: Details | null;
  /** Line number of the first identical identifier, when this one repeats it. */
  readonly duplicateOf: number | null;
}
