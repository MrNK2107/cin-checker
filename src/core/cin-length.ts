/** Explains a CIN of the wrong length by finding which segment is too long or too short. */

/** A CIN is always exactly this many characters. */
export const CIN_LENGTH = 21;

/**
 * The middle of a CIN (state, year, type) is the easiest part to recognise, so it is used as an anchor:
 * whatever sits before it should be 6 characters and whatever sits after it 6 digits.
 */
const ANCHORED =
  /^(?<head>[A-Z0-9]*?)(?<state>[A-Z]{2})(?<year>(?:18|19|20)\d{2})(?<type>[A-Z]{3})(?<tail>\d*)$/;

function count(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}

/** Names the segment that is off, or null when the anchor cannot be found. */
function locate(text: string): string | null {
  const groups = ANCHORED.exec(text)?.groups;
  if (!groups) return null;
  const head = groups["head"] ?? "";
  const tail = groups["tail"] ?? "";
  if (head.length !== 6) {
    return `The part before the state code should be 6 characters (L or U, then a 5-digit industry code) but has ${head.length}.`;
  }
  if (tail.length !== 6) {
    return `The registration number at the end should be 6 digits but has ${tail.length}.`;
  }
  return null;
}

/** One sentence explaining a wrong-length CIN, pointing at the faulty part when it can be found. */
export function explainLength(text: string): string {
  const diff = text.length - CIN_LENGTH;
  const summary =
    diff < 0
      ? `This is ${count(text.length, "character")}: ${count(-diff, "character")} short of the 21 a CIN needs.`
      : `This is ${count(text.length, "character")}: ${count(diff, "character")} more than the 21 a CIN needs.`;
  const where = locate(text);
  return where === null ? summary : `${summary} ${where}`;
}
