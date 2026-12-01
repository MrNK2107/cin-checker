/** Getting results out of the page: a CSV download and a copy of the cleaned identifiers. */
import { toCsv } from "../core/csv";
import { type CheckResult } from "../core/types";

/** Name of the downloaded file, dated so repeated downloads do not overwrite each other. */
export function csvFileName(now: Date): string {
  return `cin-check-${now.toISOString().slice(0, 10)}.csv`;
}

/** Starts a download of the given results as CSV. */
export function downloadCsv(results: readonly CheckResult[], now: Date): void {
  const url = URL.createObjectURL(new Blob([toCsv(results)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = csvFileName(now);
  link.click();
  // Revoking at once can cancel the download in some browsers, so wait until it has started.
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS);
}

/** How long the download URL stays valid after the click. */
const REVOKE_AFTER_MS = 10_000;

/** The cleaned identifiers, one per line, without repeats: ready to paste into a sheet or an MCA search. */
export function cleanedList(results: readonly CheckResult[]): string {
  return results
    .filter((result) => result.duplicateOf === null)
    .map((result) => result.cleaned)
    .join("\n");
}

/** Copies text to the clipboard. Resolves to false when the browser refuses (e.g. no permission). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
