/** Finds characters of the wrong kind in a segment and describes the first one in plain words. */
import { digitHint, letterHint } from "./normalize";

/** Which kind of character a segment must contain. */
export type CharClass = "digit" | "letter";

const IS: Readonly<Record<CharClass, RegExp>> = { digit: /^[0-9]$/, letter: /^[A-Z]$/ };

/** True when every character of `text` is of the given class. */
export function allOf(text: string, kind: CharClass): boolean {
  return [...text].every((char) => IS[kind].test(char));
}

/** Ordinal for a 1-based position: 1st, 2nd, 3rd, 4th, 11th, 21st... */
export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  const suffix = ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${suffix}`;
}

/** Shows a character so that a space or a symbol is still visible inside a sentence. */
function show(char: string): string {
  return char === " " ? "a space" : `"${char}"`;
}

/**
 * Describes the first character in `text` that is not of `kind`, e.g.
 * `the 4th character is "O": the letter "O" should probably be the digit "0"`.
 * `offset` is the 0-based position of `text` in the whole identifier, so positions match what people see.
 */
export function describeWrongCharacter(text: string, kind: CharClass, offset: number): string {
  const index = [...text].findIndex((char) => !IS[kind].test(char));
  const char = text.charAt(index);
  const where = `the ${ordinal(offset + index + 1)} character is ${show(char)}`;
  const hint = kind === "digit" ? digitHint(char) : letterHint(char);
  return hint === null ? where : `${where}: ${hint}`;
}
