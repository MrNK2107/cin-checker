/** Renders one checked line: verdict, the identifier with its segments marked, the facts and any problems. */
import { type CheckResult, type Details, type Verdict } from "../core/types";
import { anatomy } from "./anatomy";
import { h } from "./dom";

/** The word and mark for each verdict. The mark is never the only signal: the word is always shown. */
export const VERDICT_LABELS: Readonly<Record<Verdict, { word: string; mark: string }>> = {
  valid: { word: "Valid", mark: "✓" },
  warning: { word: "Check", mark: "!" },
  invalid: { word: "Invalid", mark: "✕" },
};

/** What to show for a fact an LLPIN does not carry, so a blank never looks like missing data. */
const NOT_IN_LLPIN = "Not in an LLPIN";

/** The identifier in monospace, each segment underlined in its colour. */
function identifier(result: CheckResult): HTMLElement {
  if (result.segments.length === 0) return h("span", { class: "row-id" }, [result.cleaned]);
  const parts = result.segments.flatMap((segment, index) => [
    result.kind === "llp" && index === 1 ? "-" : null,
    h("span", { class: `id-seg id-${segment.key}${segment.faulty ? " id-faulty" : ""}` }, [
      segment.text,
    ]),
  ]);
  return h("span", { class: "row-id" }, parts);
}

/** One label and value, wrapped together (allowed inside a dl) so they stay paired in the grid. */
function fact(term: string, value: string): HTMLElement[] {
  return [h("div", { class: "fact" }, [h("dt", {}, [term]), h("dd", {}, [value])])];
}

/** The facts the brief asks for, as a definition list. */
function facts(details: Details): HTMLElement {
  const isLlp = details.entity === "LLP";
  return h("dl", { class: "facts" }, [
    ...fact("Entity", details.entity),
    ...fact("Listing", details.listing ?? (isLlp ? "LLPs can't list" : "Unreadable")),
    ...fact("State", details.state ?? (isLlp ? NOT_IN_LLPIN : "Not recognised")),
    ...fact(
      "Incorporated",
      details.year === null ? (isLlp ? NOT_IN_LLPIN : "Unreadable") : String(details.year),
    ),
    ...fact("Type", details.companyType ?? "Unreadable"),
  ]);
}

/** Problems first, then quieter notes about cleaning and repeats. */
function messages(result: CheckResult): HTMLElement | null {
  const items = result.issues.map((issue) =>
    h("li", { class: `msg msg-${issue.level}` }, [issue.message]),
  );
  if (result.duplicateOf !== null)
    items.push(h("li", { class: "msg msg-note" }, [`Repeat of line ${result.duplicateOf}.`]));
  if (result.cleanups.length > 0)
    items.push(h("li", { class: "msg msg-note" }, [`${result.cleanups.join(". ")}.`]));
  return items.length > 0 ? h("ul", { class: "msgs" }, items) : null;
}

function breakdown(result: CheckResult): HTMLElement | null {
  if (result.segments.length === 0) return null;
  return h("details", { class: "breakdown" }, [
    h("summary", {}, ["Show each part"]),
    anatomy(result.segments, `Parts of ${result.cleaned}`),
  ]);
}

/** One row of the results list. */
export function resultRow(result: CheckResult): HTMLElement {
  const label = VERDICT_LABELS[result.verdict];
  return h("li", { class: `row row-${result.verdict}`, "data-verdict": result.verdict }, [
    h("div", { class: "row-head" }, [
      h("span", { class: "row-line", title: "Line number in your list" }, [result.line]),
      h("span", { class: `verdict verdict-${result.verdict}` }, [
        h("span", { class: "verdict-mark", "aria-hidden": "true" }, [label.mark]),
        label.word,
      ]),
      identifier(result),
    ]),
    result.details ? facts(result.details) : null,
    messages(result),
    breakdown(result),
  ]);
}
