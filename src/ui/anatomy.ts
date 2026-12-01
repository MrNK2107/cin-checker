/**
 * Draws an identifier as character boxes grouped by segment, the way Indian government forms give each
 * character its own box. The faulty character is boxed in red so a mistake can be seen, not just read.
 */
import { type Segment, type SegmentKey } from "../core/types";
import { h } from "./dom";

/** Short names shown under each segment. */
export const SEGMENT_NAMES: Readonly<Record<SegmentKey, string>> = {
  listing: "Listing",
  industry: "Industry (NIC)",
  state: "State",
  year: "Year",
  type: "Type",
  number: "Registration no.",
  series: "Series",
  sequence: "Number",
};

/** Index of the first character in a faulty segment that does not fit, so it alone can be marked. */
function badIndex(segment: Segment): number {
  if (!segment.faulty) return -1;
  const wantsDigits = ["industry", "year", "number", "sequence"].includes(segment.key);
  const wrong = [...segment.text].findIndex((char) =>
    wantsDigits ? !/\d/.test(char) : !/[A-Z]/.test(char),
  );
  return wrong;
}

function boxes(segment: Segment): HTMLElement {
  const bad = badIndex(segment);
  return h(
    "span",
    { class: "boxes", "aria-hidden": "true" },
    [...segment.text].map((char, index) =>
      h("span", { class: index === bad ? "box box-bad" : "box" }, [char]),
    ),
  );
}

function group(segment: Segment): HTMLElement {
  const name = SEGMENT_NAMES[segment.key];
  const spoken = `${name}: ${segment.text.split("").join(" ")}${segment.meaning ? `, ${segment.meaning}` : ""}`;
  return h(
    "li",
    { class: `seg seg-${segment.key}${segment.faulty ? " seg-faulty" : ""}`, "aria-label": spoken },
    [
      boxes(segment),
      h("span", { class: "seg-name" }, [name]),
      h("span", { class: "seg-meaning" }, [segment.meaning ?? "Not readable"]),
    ],
  );
}

/** The full breakdown of one identifier. `caption` names it for screen readers. */
export function anatomy(segments: readonly Segment[], caption: string): HTMLElement {
  return h("ol", { class: "anatomy", "aria-label": caption }, segments.map(group));
}
