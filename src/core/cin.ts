/** Checks a 21-character Corporate Identity Number and decodes what each part means. */
import { CIN_LAYOUT, type ReadContext, readSegment } from "./cin-segments";
import { CIN_LENGTH, explainLength } from "./cin-length";
import { COMPANY_TYPES } from "./tables/company-types";
import { type Details, type Issue, type Segment, type SegmentKey } from "./types";

/** What checking one identifier produced, before line bookkeeping is added. */
export interface Checked {
  readonly issues: readonly Issue[];
  readonly segments: readonly Segment[];
  readonly details: Details | null;
}

type Meanings = Partial<Record<SegmentKey, string>>;

/** Reads every segment, so a CIN with two mistakes reports both, not just the first. */
function readAll(
  text: string,
  context: ReadContext,
): { meanings: Meanings; issues: Issue[]; segments: Segment[] } {
  const meanings: Meanings = {};
  const issues: Issue[] = [];
  const segments: Segment[] = [];
  for (const spec of CIN_LAYOUT) {
    const part = text.slice(spec.start, spec.end);
    const reading = readSegment(spec, part, context);
    if (reading.ok) meanings[spec.key] = reading.meaning;
    else issues.push({ level: "error", segment: spec.key, message: reading.error });
    segments.push({
      key: spec.key,
      text: part,
      meaning: reading.ok ? reading.meaning : null,
      faulty: !reading.ok,
    });
  }
  return { meanings, issues, segments };
}

/**
 * Rules that involve two segments at once. They are warnings, not errors: the format is right, but the
 * combination is one MCA should never have issued, so the number is probably mistyped.
 */
function crossChecks(text: string): Issue[] {
  const type = COMPANY_TYPES[text.slice(12, 15)];
  const year = Number(text.slice(8, 12));
  const issues: Issue[] = [];
  if (!type) return issues;
  if (text.startsWith("L") && type.isPrivate) {
    issues.push({
      level: "warning",
      segment: "listing",
      message: `It starts with "L" (listed), but a ${type.label.toLowerCase()} cannot list its shares on a stock exchange. Check the first character.`,
    });
  }
  if (type.since !== undefined && year < type.since) {
    issues.push({
      level: "warning",
      segment: "year",
      message: `A ${type.label.toLowerCase()} could only be registered from ${type.since}, but this says ${year}.`,
    });
  }
  return issues;
}

function toDetails(text: string, meanings: Meanings): Details {
  return {
    entity: "Company",
    listing: meanings.listing ?? null,
    state: meanings.state ?? null,
    year: meanings.year ? Number(meanings.year) : null,
    companyType: meanings.type ?? null,
    industryCode: meanings.industry ? text.slice(1, 6) : null,
    registration: meanings.number ?? null,
  };
}

/** Checks a cleaned CIN. Every problem found is reported; details are filled in for the parts that read. */
export function checkCin(text: string, context: ReadContext): Checked {
  if (text.length !== CIN_LENGTH) {
    return {
      issues: [{ level: "error", segment: null, message: explainLength(text) }],
      segments: [],
      details: null,
    };
  }
  const { meanings, issues, segments } = readAll(text, context);
  const all = issues.length === 0 ? crossChecks(text) : issues;
  const flagged = new Set(all.map((issue) => issue.segment));
  const marked = segments.map((segment) => ({
    ...segment,
    faulty: segment.faulty || flagged.has(segment.key),
  }));
  return { issues: all, segments: marked, details: toDetails(text, meanings) };
}
