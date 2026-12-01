/** Checks an LLP Identification Number: three letters, a hyphen and four digits, e.g. AAA-1234. */
import { allOf, describeWrongCharacter } from "./characters";
import { type Checked } from "./cin";
import { type Details, type Issue, type Segment } from "./types";

/** The shape every LLPIN has, used in messages so people can compare. */
export const LLPIN_EXAMPLE = "AAA-1234";

/** True for the compact form without the hyphen (AAA1234), which is accepted and rewritten. */
export function isCompactLlpin(text: string): boolean {
  return /^[A-Z]{3}\d{4}$/.test(text);
}

/** Inserts the hyphen into the compact form. */
export function withHyphen(text: string): string {
  return `${text.slice(0, 3)}-${text.slice(3)}`;
}

function error(segment: "series" | "sequence" | null, message: string): Issue {
  return { level: "error", segment, message };
}

/** Problems with the overall shape: hyphen count and the length of each side. */
function shapeIssues(series: string, sequence: string | undefined, parts: number): Issue[] {
  if (parts !== 2 || sequence === undefined) {
    return [
      error(
        null,
        `An LLPIN has exactly one hyphen (like ${LLPIN_EXAMPLE}); this has ${parts - 1}.`,
      ),
    ];
  }
  const issues: Issue[] = [];
  if (series.length !== 3) {
    issues.push(
      error(
        "series",
        `Before the hyphen there should be 3 letters, but there are ${series.length} characters.`,
      ),
    );
  }
  if (sequence.length !== 4) {
    issues.push(
      error(
        "sequence",
        `After the hyphen there should be 4 digits, but there are ${sequence.length} characters.`,
      ),
    );
  }
  return issues;
}

/** Problems with the kind of character on each side. */
function characterIssues(series: string, sequence: string): Issue[] {
  const issues: Issue[] = [];
  if (!allOf(series, "letter")) {
    issues.push(
      error(
        "series",
        `The first 3 characters must be letters, but ${describeWrongCharacter(series, "letter", 0)}.`,
      ),
    );
  }
  if (!allOf(sequence, "digit")) {
    issues.push(
      error(
        "sequence",
        `The last 4 characters must be digits, but ${describeWrongCharacter(sequence, "digit", 4)}.`,
      ),
    );
  }
  return issues;
}

function toDetails(text: string): Details {
  return {
    entity: "LLP",
    listing: null,
    state: null,
    year: null,
    companyType: "Limited liability partnership",
    industryCode: null,
    registration: text,
  };
}

/**
 * Checks a cleaned LLPIN (with its hyphen). An LLPIN carries no state, year or listing status, so those
 * details stay null and the page says so rather than guessing.
 */
export function checkLlpin(text: string): Checked {
  const parts = text.split("-");
  const series = parts[0] ?? "";
  const sequence = parts[1];
  const shape = shapeIssues(series, sequence, parts.length);
  const issues =
    shape.length > 0 || sequence === undefined ? shape : characterIssues(series, sequence);
  const faulty = new Set(issues.map((issue) => issue.segment));
  const segments: Segment[] =
    parts.length === 2 && sequence !== undefined
      ? [
          { key: "series", text: series, meaning: "Series", faulty: faulty.has("series") },
          {
            key: "sequence",
            text: sequence,
            meaning: "Sequence number",
            faulty: faulty.has("sequence"),
          },
        ]
      : [];
  return { issues, segments, details: issues.length === 0 ? toDetails(text) : null };
}
