/** Checks a whole pasted list: splits it, checks each entry, marks repeats and counts the outcomes. */
import { type ReadContext } from "./cin-segments";
import { checkOne } from "./check";
import { type CheckResult } from "./types";

/**
 * The most entries checked at once. Far above any real paste (the brief tests 500) but low enough that
 * a whole spreadsheet pasted by mistake cannot freeze the page.
 */
export const MAX_ENTRIES = 5000;

/** Entries on one line may be separated by commas, semicolons, tabs or pipes (as pasted from a sheet). */
const SEPARATORS = /[,;\t|]/;

/** Counts shown in the summary bar. */
export interface Summary {
  readonly total: number;
  readonly valid: number;
  readonly warning: number;
  readonly invalid: number;
  readonly duplicates: number;
  readonly companies: number;
  readonly llps: number;
}

/** The outcome of checking a paste. `skipped` counts entries beyond {@link MAX_ENTRIES}. */
export interface Batch {
  readonly results: readonly CheckResult[];
  readonly summary: Summary;
  readonly skipped: number;
}

/** One non-empty entry and the line it came from. */
interface Entry {
  readonly raw: string;
  readonly line: number;
}

/** Splits the paste into entries, keeping the original line number of each. Blank entries are dropped. */
export function split(input: string): Entry[] {
  return input
    .split(/\r\n|\r|\n/)
    .flatMap((text, index) => text.split(SEPARATORS).map((raw) => ({ raw, line: index + 1 })))
    .filter((entry) => entry.raw.trim() !== "");
}

/** Marks every repeat of an identifier with the line where it first appeared. */
function markDuplicates(results: readonly CheckResult[]): CheckResult[] {
  const first = new Map<string, number>();
  return results.map((result) => {
    const seen = first.get(result.cleaned);
    if (seen === undefined) {
      first.set(result.cleaned, result.line);
      return result;
    }
    return { ...result, duplicateOf: seen };
  });
}

/** Counts outcomes. */
export function summarise(results: readonly CheckResult[]): Summary {
  const count = (test: (result: CheckResult) => boolean): number => results.filter(test).length;
  return {
    total: results.length,
    valid: count((result) => result.verdict === "valid"),
    warning: count((result) => result.verdict === "warning"),
    invalid: count((result) => result.verdict === "invalid"),
    duplicates: count((result) => result.duplicateOf !== null),
    companies: count((result) => result.kind === "company"),
    llps: count((result) => result.kind === "llp"),
  };
}

/** Checks everything that was pasted. */
export function checkAll(input: string, context: ReadContext): Batch {
  const entries = split(input);
  const kept = entries.slice(0, MAX_ENTRIES);
  const results = markDuplicates(kept.map((entry) => checkOne(entry.raw, entry.line, context)));
  return { results, summary: summarise(results), skipped: entries.length - kept.length };
}
