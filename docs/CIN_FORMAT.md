# The CIN and LLPIN formats

What this page checks, where each rule comes from, and how sure we are of it. Every rule here is
implemented in [`src/core/`](../src/core) and pinned by a test.

## Corporate Identity Number (CIN)

A CIN is 21 characters, issued by the Registrar of Companies (ROC) under the Ministry of Corporate
Affairs (MCA). The brief's example, Reliance Industries:

```
L  17110  MH  1973  PLC  019786
│  │      │   │     │    └─ 16–21  Registration number (6 digits), assigned by the ROC
│  │      │   │     └────── 13–15  Company type (3 letters)
│  │      │   └──────────── 9–12   Year of incorporation (4 digits)
│  │      └──────────────── 7–8    State code (2 letters)
│  └─────────────────────── 2–6    Industry code (5 digits, NIC)
└────────────────────────── 1      L = listed, U = unlisted
```

### 1. Listing status (character 1)

| Code | Meaning |
| ---- | ------- |
| `L`  | Listed on a recognised stock exchange in India |
| `U`  | Unlisted |

Anything else is an error. Confidence: **high**, every source agrees.

### 2. Industry code (characters 2–6)

Five digits from the National Industrial Classification (NIC). The page shows the code but does **not**
translate it into an industry name, on purpose: older CINs use NIC 2004 codes and newer ones NIC 2008,
and the same digits mean different things in each (corpintel.io warns about exactly this). A wrong
translation would be worse than none. Only the "must be 5 digits" rule is enforced.

### 3. State code (characters 7–8)

The state of the registered office **when the CIN was issued**. It does not change when a company moves.

| Code | State / UT | Code | State / UT |
| ---- | ---------- | ---- | ---------- |
| AN | Andaman and Nicobar Islands | ML | Meghalaya |
| AP | Andhra Pradesh | MN | Manipur |
| AR | Arunachal Pradesh | MP | Madhya Pradesh |
| AS | Assam | MZ | Mizoram |
| BR | Bihar | NL | Nagaland |
| CH | Chandigarh | OR | Odisha |
| CT | Chhattisgarh | PB | Punjab |
| DD | Daman and Diu | **PN** | **Maharashtra (ROC Pune)** |
| DL | Delhi | PY | Puducherry |
| DN | Dadra and Nagar Haveli | RJ | Rajasthan |
| GA | Goa | SK | Sikkim |
| GJ | Gujarat | TG | Telangana |
| HP | Himachal Pradesh | TN | Tamil Nadu (ROC Chennai) |
| HR | Haryana | TR | Tripura |
| JH | Jharkhand | **TZ** | **Tamil Nadu (ROC Coimbatore)** |
| JK | Jammu and Kashmir | UP | Uttar Pradesh |
| KA | Karnataka | UR | Uttarakhand |
| KL | Kerala | WB | West Bengal |
| LD | Lakshadweep | MH | Maharashtra (ROC Mumbai) |

**Two codes are not state abbreviations at all.** Maharashtra and Tamil Nadu each have two ROCs, and the
second ROC has its own code:

- `PN` (Pune): Bajaj Auto Ltd, `L65993PN2007PLC130076`, confirmed in its NSE annual report and SEBI
  filings.
- `TZ` (Coimbatore): Lakshmi Machine Works Ltd, `L29269TZ1962PLC000463`, confirmed in its BSE filing.

A validator built from a list of state abbreviations rejects both of these real, listed companies. This
was the most important finding of the research (see [AI_WORKFLOW.md](AI_WORKFLOW.md)).

**Telangana:** in 2014 the MCA changed the state code of companies with a Telangana address from `AP` to
`TG`, including companies incorporated long before the state existed (taxguru.in, June 2014). So
`TG` with a year before 2014 is valid and is not flagged.

**Look-alike codes.** These are correct in other systems (ISO 3166-2, GST, vehicle plates) but are not
used in CINs. They are errors, and the message names the CIN code to use instead:

| Typed | CINs use | Why people type it |
| ----- | -------- | ------------------ |
| `CG`  | `CT` | ISO 3166-2 code for Chhattisgarh since 2023 |
| `TS`  | `TG` | Telangana vehicle plates and ISO code since 2023 |
| `UK`, `UT` | `UR` | ISO 3166-2 codes for Uttarakhand |
| `OD`  | `OR` | Odisha's vehicle plates and ISO code since the state was renamed |

Confidence: **high** for codes confirmed with real CINs (MH, PN, TZ, KA, TG, UR, DL, TN, RJ). **Medium**
for the remaining state codes, which follow the ROC pattern but were not each checked against a filing.
**Not included:** `LA` (Ladakh). Ladakh companies are registered by the ROC for Jammu and Kashmir, and
no CIN using `LA` was found. If one turns up, adding it is a one-line change to
[`states.ts`](../src/core/tables/states.ts).

### 4. Year of incorporation (characters 9–12)

Four digits. Errors: a year in the future (the current year comes from the clock, injected so tests can
fix it), or a year before **1850**, when the first Indian Joint Stock Companies Act was passed.

### 5. Company type (characters 13–15)

| Code  | Meaning | Private? | Confidence |
| ----- | ------- | -------- | ---------- |
| `PLC` | Public limited company | no | high |
| `PTC` | Private limited company | yes | high |
| `OPC` | One person company (allowed from 2014) | yes | high |
| `GOI` | Government company (Central Government) | no | high |
| `SGC` | Government company (State Government) | no | high |
| `NPL` | Not-for-profit company (Section 8) | no | high |
| `FTC` | Subsidiary of a foreign company (private) | yes | medium |
| `FLC` | Subsidiary of a foreign company (public) | no | medium |
| `GAP` | Company limited by guarantee (public) | no | medium |
| `GAT` | Company limited by guarantee (private) | yes | medium |
| `ULL` | Unlimited liability company (public) | no | medium |
| `ULT` | Unlimited liability company (private) | yes | medium |

**Where sources disagree:**

- `FTC`: corpintel.io calls it a "foreign subsidiary (Private)". caclubindia (2015) calls it a "branch
  office of foreign company", yet its own example, Coca-Cola India **Private Limited**
  (`U15549PN1992FTC065522`), is an Indian company, which a branch office is not. Foreign branch offices
  get an FCRN, not a CIN. The page follows corpintel.
- `ULL` / `ULT`: one blog expands them as "Unlimited Liability Limited" and "Unlimited Liability
  Trust". A trust is not a company and cannot have a CIN, so the page uses the public/private reading.
- `GAP` / `GAT`: not defined in any source checked. The page uses the common reading "guarantee and
  association, public / private".

### 6. Registration number (characters 16–21)

Six digits, assigned in sequence by each ROC. Only the format is checked.

### Rules that involve two parts (warnings, not errors)

The format is right but the combination should never have been issued, so the number is probably
mistyped. These lines are marked **Check**, not Invalid:

| Rule | Why |
| ---- | --- |
| Listed (`L`) with a private type (`PTC`, `OPC`, `FTC`, `GAT`, `ULT`) | A private company cannot offer shares to the public, so it cannot be listed |
| `OPC` with a year before 2014 | One person companies came in with the Companies Act 2013, in force from 1 April 2014 |

## LLP Identification Number (LLPIN)

Three letters, a hyphen and four digits: `AAA-1234`. Sources agree on this shape; the letters run in
series as numbers are used up.

An LLPIN does **not** encode a state, a year, a listing status or an industry. The page says
"Not in an LLPIN" for those, rather than leaving a blank that looks like missing data. LLPs cannot be
listed, so listing shows "LLPs can't list".

Accepted forms: `AAA-1234`, and `AAA1234` (the hyphen is added and a note says so).

One outlier source (paperli.ai) describes a 10-character `AAA-1234/LLP` form. No other source or real
LLPIN uses it, so it is not accepted.

## What the page deliberately does not do

- **It does not look numbers up.** It checks the format and decodes it. A well-formed CIN can still
  belong to no company, or to a struck-off one. The footer says so.
- **No check digit.** CINs have none, so a single changed digit in the registration number cannot be
  detected by format alone.
- **FCRNs** (foreign company registration numbers, like `F12345`) are recognised and named, but not
  decoded.

## Sources

| Source | Used for |
| ------ | -------- |
| [corpintel.io: What is a CIN?](https://corpintel.io/guides/what-is-cin-corporate-identification-number) | Segment layout, type codes incl. FLC/FTC, NIC version warning |
| [caclubindia: Corporate Identity Number](https://www.caclubindia.com/articles/corporate-identity-number-cin--25559.asp) | Segment layout, the `PN` code, real examples |
| [org-id.guide: IN-MCA](https://org-id.guide/list/IN-MCA) | `UR` examples, ROC count |
| [taxguru.in: AP to TG change](https://taxguru.in/?p=61316) | Telangana re-coding in 2014 |
| [Bajaj Auto annual report (NSE)](https://nsearchives.nseindia.com/annual_reports/AR_24163_BAJAJ-AUTO_2023_2024_2106202418557.pdf) | `PN` confirmed on a real listed company |
| [LMW on Tofler](https://tofler.in/lakshmi-machine-works-limited/company/L29269TZ1962PLC000463) and its BSE filing | `TZ` confirmed on a real listed company |
| [Razorpay: What is an LLPIN](https://razorpay.com/rize/blogs/what-is-llpin-meaning-importance) | LLPIN shape |
| [ISO 3166-2:IN](https://en.wikipedia.org/wiki/ISO_3166-2:IN) | Why CG, TS, UK and OD are look-alikes |
