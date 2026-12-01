/** The summary bar: counts per outcome that double as filters for the results list. */
import { type Summary } from "../core/batch";
import { type CheckResult } from "../core/types";
import { h } from "./dom";

/** The filters on offer, in display order. */
export const FILTERS = ["all", "valid", "warning", "invalid", "repeats"] as const;

/** One of {@link FILTERS}. */
export type Filter = (typeof FILTERS)[number];

const LABELS: Readonly<Record<Filter, string>> = {
  all: "All",
  valid: "Valid",
  warning: "To check",
  invalid: "Invalid",
  repeats: "Repeats",
};

/** How many results each filter would show. */
export function countFor(filter: Filter, summary: Summary): number {
  switch (filter) {
    case "all":
      return summary.total;
    case "repeats":
      return summary.duplicates;
    default:
      return summary[filter];
  }
}

/** True when a result belongs under a filter. */
export function matches(filter: Filter, result: CheckResult): boolean {
  if (filter === "all") return true;
  if (filter === "repeats") return result.duplicateOf !== null;
  return result.verdict === filter;
}

/** One sentence for screen readers, announced whenever the results change. */
export function announce(summary: Summary): string {
  if (summary.total === 0) return "Nothing to check yet.";
  const parts = [
    `${summary.valid} valid`,
    `${summary.warning} to check`,
    `${summary.invalid} invalid`,
  ];
  return `${summary.total} checked: ${parts.join(", ")}.`;
}

/** The filter buttons. Empty filters are disabled rather than hidden, so the bar never jumps around. */
export function filterBar(summary: Summary, active: Filter): HTMLElement {
  return h(
    "div",
    { class: "filters", role: "group", "aria-label": "Show results" },
    FILTERS.map((filter) => {
      const count = countFor(filter, summary);
      return h(
        "button",
        {
          type: "button",
          class: `filter filter-${filter}`,
          "data-filter": filter,
          "aria-pressed": filter === active ? "true" : "false",
          disabled: count === 0 && filter !== "all",
        },
        [LABELS[filter], h("span", { class: "filter-count" }, [count])],
      );
    }),
  );
}
