/** Draws the results side of the page from the current batch and filter. Holds no state of its own. */
import { type Batch, MAX_ENTRIES } from "../core/batch";
import { checkOne } from "../core/check";
import { anatomy } from "./anatomy";
import { h } from "./dom";
import { SHOWCASE_CIN } from "./examples";
import { announce, type Filter, filterBar, matches } from "./filters";
import { resultRow } from "./result-row";

/** The page elements the view writes into. */
export interface ViewElements {
  readonly status: HTMLElement;
  readonly toolbar: HTMLElement;
  readonly notice: HTMLElement;
  readonly list: HTMLOListElement;
  readonly empty: HTMLElement;
}

/** The empty page: the brief's CIN decoded, which teaches the format without a paragraph of instructions. */
function intro(year: number): HTMLElement {
  const sample = checkOne(SHOWCASE_CIN, 1, { currentYear: year });
  return h("div", { class: "intro" }, [
    h("p", { class: "intro-lead" }, [
      "Every CIN has six parts. Paste your list and each line is read like this:",
    ]),
    h("p", { class: "intro-id" }, [SHOWCASE_CIN]),
    anatomy(sample.segments, `Parts of ${SHOWCASE_CIN}`),
    h("p", { class: "intro-foot" }, [
      "An LLPIN is shorter: three letters, a hyphen and four digits, like AAA-1234. It does not record a state or year.",
    ]),
  ]);
}

function actions(): HTMLElement {
  return h("div", { class: "actions" }, [
    h("button", { type: "button", class: "button", "data-action": "copy" }, ["Copy clean list"]),
    h("button", { type: "button", class: "button button-primary", "data-action": "csv" }, [
      "Download CSV",
    ]),
  ]);
}

function notice(skipped: number): HTMLElement | null {
  if (skipped === 0) return null;
  return h("p", { class: "notice", role: "status" }, [
    `Only the first ${MAX_ENTRIES.toLocaleString("en-IN")} entries are checked. ${skipped.toLocaleString("en-IN")} more were left out: split the list and check them in batches.`,
  ]);
}

/** Redraws everything on the results side. */
export function render(elements: ViewElements, batch: Batch, filter: Filter, year: number): void {
  const { summary, results } = batch;
  elements.status.textContent = announce(summary);
  const hasResults = summary.total > 0;
  elements.toolbar.replaceChildren(...(hasResults ? [filterBar(summary, filter), actions()] : []));
  const skipped = notice(batch.skipped);
  elements.notice.replaceChildren(...(skipped ? [skipped] : []));

  const shown = results.filter((result) => matches(filter, result));
  const fragment = document.createDocumentFragment();
  for (const result of shown) fragment.appendChild(resultRow(result));
  elements.list.replaceChildren(fragment);

  const empty = !hasResults
    ? intro(year)
    : shown.length === 0
      ? h("p", { class: "empty" }, ["No lines match this filter."])
      : null;
  elements.empty.replaceChildren(...(empty ? [empty] : []));
}
