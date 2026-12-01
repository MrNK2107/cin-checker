# Accessibility

Target: **WCAG 2.2 AA**. Checked automatically with axe-core in Playwright on a laptop and a phone, in
light and dark mode, both on the empty page and with results and an open breakdown: zero violations.
Automated checks find perhaps a third of real issues, so the points below were also designed in.

## Structure

- One `h1` ("Check CINs and LLPINs") and an `h2` for Results; landmarks `header`, `main`, `footer`.
- A "Skip to results" link is the first focusable element.
- The textarea has a real `<label>` and is described by the line count and the privacy note.
- Results are an ordered list; each row's facts are a definition list (`dt`/`dd`), so a screen reader
  reads "State, Maharashtra (ROC Mumbai)".
- The character-box breakdown is an ordered list. Each part has an `aria-label` that reads the
  characters one by one and the meaning ("State: M H, Maharashtra (ROC Mumbai)"); the visual boxes are
  `aria-hidden` so nothing is read twice.
- "Show each part" is a native `<details>`/`<summary>`: keyboard and screen-reader support with no
  script.

## Announcements

A visually hidden `aria-live="polite"` paragraph announces the outcome after each check: "12 checked:
7 valid, 1 to check, 4 invalid." Only the summary is live, not the list, so a 500-line paste does not
read 500 rows aloud.

## Not relying on colour

- Every verdict has a word (Valid, Check, Invalid) and a mark (✓ ! ✕); colour is the third signal.
- Faulty segments are underlined with a wavy line, not only coloured red.
- Segment colours are backed by text labels under every box group.

## Contrast

Text colours were chosen against their own backgrounds: verdict text on its tint, ink on paper, muted
labels on surface, all at least 4.5:1 in both themes (axe `color-contrast` passes). Dark mode has its
own values chosen for contrast on a dark surface, not an inversion.

## Keyboard

- Everything is reachable with Tab in visual order: input, Try an example, Clear, filters, Copy,
  Download, then each "Show each part".
- Focus is always visible: a 3 px accent ring (`:focus-visible`).
- Clear returns focus to the input.
- Disabled filters are real `disabled` buttons, skipped by Tab and announced as unavailable.
- Filter buttons use `aria-pressed` to announce which one is active.

A Playwright test types, tabs and activates Clear using only the keyboard. That test caught a real
bug: Clear was briefly still disabled after typing, so Tab skipped it.

## Motion and zoom

- No animation. `prefers-reduced-motion` is respected regardless.
- Layout uses `rem` and wraps rather than truncating. No horizontal scroll at phone width, checked by a
  test at 412 px (Pixel 7) and in screenshots at 390 px.
- Touch targets are at least 36 px high (filters) and 40 px (buttons).

## Language

`lang="en-IN"`; numbers are formatted with the Indian grouping (`5,000`, `1,00,000`).
