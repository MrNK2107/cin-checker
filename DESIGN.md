# Design

## Who it is for and what it must do

CAs, lawyers and business owners with a list of company numbers, often pasted from a spreadsheet, a PDF
or an email. They want to know, line by line, which numbers are wrong and why, and what the right ones
say. Many will be on a phone. None will read instructions.

## The one idea: character boxes

Indian government forms (PAN, MCA e-forms) give each character its own box. Every CA has filled in
hundreds. The page uses that familiar device as its signature:

- **On the empty page**, the brief's CIN `L17110MH1973PLC019786` is drawn as boxes, grouped into its six
  parts, each labelled and decoded underneath (Listing: Listed; State: Maharashtra (ROC Mumbai)…). This
  *is* the instructions: a first-time visitor learns the format before pasting anything.
- **On an invalid line**, "Show each part" draws the same boxes with **the wrong character boxed in
  red**. You see the mistake rather than counting characters to find "the 6th".

Everything else on the page is kept quiet so this one device carries the personality.

## Tokens

All in [`src/styles/tokens.css`](src/styles/tokens.css).

| Role | Light | Dark | Why |
| ---- | ----- | ---- | --- |
| Ink | `#172033` | `#E6E9F0` | Registry ink, not pure black |
| Paper | `#FBFBF9` | `#12161F` | Clean paper, neither cream nor grey |
| Accent | `#2340A8` | `#8EA6FF` | Carbon-copy blue; the primary action only |
| Valid | `#1A6B43` on `#E5F3EA` | `#6FD09B` on `#173326` | Stamp green |
| Check | `#8A5300` on `#FBF0DC` | `#F0B45A` on `#3A2B12` | Ochre: attention, not alarm |
| Invalid | `#A8221B` on `#FBE7E5` | `#FF8A80` on `#3D1A19` | Stamp red |

Each of the six CIN parts has its own hue (violet, teal, blue, brown, plum, slate), used for the
underline in the results list, the box rule in the breakdown and the part's label, so a part can be
recognised by colour alone wherever it appears. Colour is never the *only* signal: every verdict has a
word, every part has a label.

**Type.** Public Sans (a typeface designed for government services) for all interface text. IBM Plex
Mono for identifiers **only**, chosen because its `0` and `O`, and `1`, `I` and `l`, cannot be confused.
Those are the commonest CIN typos, so the typeface does part of the checking. Tabular figures
throughout, so years and line numbers align. Both fonts are self-hosted: no request leaves the page.

**Scale.** 13 / 14 / 16 / 20 / 28 px, 1.55 line height, spacing on a 4 px grid.

## Layout

```
Laptop                                         Phone
┌──────────────────────────────────────────┐   ┌──────────────────┐
│ CIN checker   For CAs, lawyers and…      │   │ CIN checker      │
├───────────────┬──────────────────────────┤   ├──────────────────┤
│ Check CINs…   │ [All 12][Valid 7]… [CSV] │   │ Check CINs…      │
│ ┌───────────┐ │ 1 ✓Valid L17110MH…       │   │ ┌──────────────┐ │
│ │ textarea  │ │   Entity Listing State…  │   │ │ textarea     │ │
│ │ (sticky)  │ │ 6 ✕Invalid L1711O…       │   │ └──────────────┘ │
│ └───────────┘ │   Characters 2–6 must…   │   │ Results          │
│ 12 lines      │   ▸ Show each part       │   │ [filters][CSV]   │
└───────────────┴──────────────────────────┘   │ 1 ✓Valid         │
                                               │ L17110MH…        │
                                               └──────────────────┘
```

- The input stays in view (sticky) on a laptop while a long result list scrolls.
- Results are a **ruled list, like a register**: line numbers in the margin, and a faint wash of red on
  invalid rows and ochre on to-check rows, so problems stand out when scanning 500 lines.
- **Errors appear without a click.** Only the box breakdown is behind "Show each part".
- **Counts are the filters.** "Invalid 4" both reports and filters, so there is no separate summary.
  Empty filters are disabled, not hidden, so the bar does not jump.

## Words

- Messages say exactly what is wrong, with positions counted from 1 as a person counts, and suggest the
  likely fix: *the letter "O" should probably be the digit "0"*.
- No apologies, no vague "invalid input".
- Nothing is changed silently: "Removed spaces. Changed to capital letters."
- Facts an LLPIN does not hold say "Not in an LLPIN", never a blank or a dash.
- Actions say what happens: "Download CSV", "Copy clean list", "Try an example".

## Considered and rejected

| Idea | Why not |
| ---- | ------- |
| A results table with one column per fact | Unreadable on a phone, and invalid rows have no facts to fill it |
| Auto-correcting `O` to `0` | Could turn a typo into a different real company's CIN |
| Translating the NIC code into an industry name | NIC 2004 and 2008 codes overlap with different meanings; a wrong label is worse than none |
| A "Check" button | Checking as you type is instant at 500 lines; a button is a step with no benefit |
| `content-visibility: auto` for long lists | Rows painted blank until scrolled to |
| Hiding empty filters | The bar jumped as you typed |
| A thick coloured left border on problem rows | A stock pattern of generated UIs; the faint row wash marks the same rows without it |
