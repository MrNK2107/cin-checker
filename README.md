# CIN checker

**Paste Indian CINs and LLPINs, one per line, and see what each one means.**

For every line: valid or not (and if not, exactly which character is wrong and how to fix it), company or
LLP, listed or unlisted, state, year of incorporation and company type.

**Live:** https://mrnk2107.github.io/cin-checker/

Built as the FileSure tech assignment: a page that could go live on filesure.in for CAs, lawyers and
business owners.

---

## What it does

| You paste | You see |
| --------- | ------- |
| `L17110MH1973PLC019786` | Valid. Company, listed, Maharashtra (ROC Mumbai), 1973, public limited company |
| `AAA-1234` | Valid. LLP. State and year: "Not in an LLPIN", because an LLPIN does not record them |
| `L1711OMH1973PLC019786` | Invalid. "Characters 2–6 (industry code) must be digits, but the 6th character is "O": the letter "O" should probably be the digit "0"." |
| `U72200CG2014PTC075612` | Invalid. "CINs write this state as "CT", not "CG"" |
| `U7220KA2014PTC075612` | Invalid. "This is 20 characters: 1 short… The part before the state code should be 6 characters but has 5." |
| `L72200KA2014PTC075612` | Check. Well formed, but a private company cannot be listed |
| `l17110 mh1973 plc019786` | Valid, with a note: "Removed spaces. Changed to capital letters." |

The design and behaviour choices for the four things the brief judges:

| The brief asks | How the page answers |
| -------------- | -------------------- |
| Clear the first time, with no instructions | The empty page decodes the brief's own CIN into its six labelled parts. The example *is* the instructions. "Try an example" fills in a list with one of every case. |
| Layout, typography, spacing, colour | Input left, results right. Public Sans for text; IBM Plex Mono for identifiers only, because it makes `0`/`O` and `1`/`I` unmistakable, which are the commonest CIN typos. Each of the six CIN parts has its own colour, used everywhere that part appears. See [DESIGN.md](DESIGN.md). |
| Phone as well as laptop | One column on a phone, with the facts in two columns. No sideways scrolling, checked by a test at 390 px wide. |
| Empty, wrong or 500 lines | Empty: the decoded example. Wrong: the exact character, why, and the likely fix, with the bad character boxed in red. 500 lines: checked in about 2 ms, with counts that double as filters (Valid / To check / Invalid / Repeats), a CSV download and "Copy clean list". Pastes over 5,000 lines are capped with a clear notice. |

It also handles what real pastes look like: `CIN:` labels, quotes, spaces inside the number, non-breaking
spaces and zero-width characters from PDFs, en dashes for hyphens, CINs grouped with hyphens, commas and
tabs from spreadsheets, and repeats (marked with the line they first appeared on). Every change it makes
is shown, never done silently.

**It checks the format, not the registry.** A well-formed CIN can still belong to no company. The page
says so in its footer. Everything runs in the browser; nothing pasted leaves the page.

## The CIN format

```
L  17110  MH  1973  PLC  019786
│  │      │   │     │    └─ Registration number
│  │      │   │     └────── Company type
│  │      │   └──────────── Year of incorporation
│  │      └──────────────── State (of the ROC that registered it)
│  └─────────────────────── Industry code (NIC)
└────────────────────────── L = listed, U = unlisted
```

The research, every code table, where sources disagree and how sure each rule is:
**[docs/CIN_FORMAT.md](docs/CIN_FORMAT.md)**. The most important finding: Maharashtra and Tamil Nadu
each have a second ROC with its own code (`PN` for Pune, `TZ` for Coimbatore). A checker built from
state abbreviations rejects real listed companies such as Bajaj Auto and LMW.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run check        # format, lint, typecheck, unit tests with coverage
npm run test:e2e     # builds, then runs browser tests on a laptop and a phone, incl. axe WCAG 2.2 AA
npm run build        # static site in dist/
```

Node 22 or later. No runtime dependencies besides two self-hosted font packages.

## How it is built

TypeScript, Vite, no framework: the page is one input and one list, and 18 KB of script is enough.

```
src/
  core/      Pure checking logic. No DOM, no browser: takes text, returns results.
    tables/  State and company-type codes (data, not code)
  ui/        Builds the page from results. All text set with textContent.
  styles/    Design tokens, layout, results
  quality/   Tests that enforce the code rules
e2e/         Playwright tests on the built site
docs/        Format research, architecture, deployment, AI workflow
```

| Document | What is in it |
| -------- | ------------- |
| [docs/CIN_FORMAT.md](docs/CIN_FORMAT.md) | The format research, sources and confidence |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How a paste becomes results, module by module |
| [DESIGN.md](DESIGN.md) | Design decisions, tokens, and what was rejected |
| [CODE_QUALITY.md](CODE_QUALITY.md) | Rules the code is held to and the tool that enforces each |
| [TESTING.md](TESTING.md) | What is tested, how, and the numbers |
| [ACCESSIBILITY.md](ACCESSIBILITY.md) | WCAG 2.2 AA approach and checks |
| [SECURITY.md](SECURITY.md) | Threat model: pasted text, CSV export, CSP |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | GitHub Pages via Actions |
| [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md) | How AI was used, and every place it was wrong and how that was caught |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Adding a state or type code, workflow |

## Licence

MIT. See [LICENSE](LICENSE).
