/** Turns results into a CSV that opens cleanly in Excel and Google Sheets. */
import { type CheckResult, type Details } from "./types";

/** Column headings, in order. */
export const CSV_HEADERS = [
  "Line",
  "As pasted",
  "Identifier",
  "Result",
  "Entity",
  "Listed",
  "State",
  "Year",
  "Company type",
  "Industry code (NIC)",
  "Problems",
] as const;

/** Spreadsheet apps run a cell that starts with one of these as a formula. */
const FORMULA_START = /^[=+\-@\t\r]/;

/** Quotes a cell when needed, and defuses formula injection by prefixing an apostrophe. */
export function cell(value: string | number | null): string {
  if (value === null) return "";
  const text = String(value);
  const safe = FORMULA_START.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

const RESULT_WORDS = { valid: "Valid", warning: "Valid, check", invalid: "Invalid" } as const;

/** The decoded columns, all empty when nothing could be decoded. */
function detailCells(details: Details | null): (string | number | null)[] {
  if (details === null) return [null, null, null, null, null, null];
  return [
    details.entity,
    details.listing,
    details.state,
    details.year,
    details.companyType,
    details.industryCode,
  ];
}

function row(result: CheckResult): string {
  const problems = result.issues.map((issue) => issue.message);
  if (result.duplicateOf !== null) problems.push(`Repeat of line ${result.duplicateOf}`);
  return [
    result.line,
    result.input.trim(),
    result.cleaned,
    RESULT_WORDS[result.verdict],
    ...detailCells(result.details),
    problems.join(" "),
  ]
    .map(cell)
    .join(",");
}

/**
 * The full CSV text. It starts with a byte-order mark so Excel reads it as UTF-8 and the en dashes in
 * messages survive, and uses CRLF line endings as RFC 4180 specifies.
 */
export function toCsv(results: readonly CheckResult[]): string {
  const lines = [CSV_HEADERS.join(","), ...results.map(row)];
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
