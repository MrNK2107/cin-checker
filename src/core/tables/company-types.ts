/**
 * The three-letter company type codes used in CINs (characters 13–15).
 * Sources and confidence for every entry are in docs/CIN_FORMAT.md.
 */

/** What a company type code means and the rules that come with it. */
export interface CompanyTypeEntry {
  /** The type in plain words, as a CA or business owner would say it. */
  readonly label: string;
  /** Private companies cannot offer shares to the public, so a listed (L) one is a contradiction. */
  readonly isPrivate: boolean;
  /** First year this type could be registered, when it is newer than the oldest CINs. */
  readonly since?: number;
}

/** Every company type code accepted as valid. */
export const COMPANY_TYPES: Readonly<Record<string, CompanyTypeEntry>> = {
  PLC: { label: "Public limited company", isPrivate: false },
  PTC: { label: "Private limited company", isPrivate: true },
  OPC: { label: "One person company", isPrivate: true, since: 2014 },
  GOI: { label: "Government company (Central Government)", isPrivate: false },
  SGC: { label: "Government company (State Government)", isPrivate: false },
  NPL: { label: "Not-for-profit company (Section 8)", isPrivate: false },
  FLC: { label: "Subsidiary of a foreign company (public)", isPrivate: false },
  FTC: { label: "Subsidiary of a foreign company (private)", isPrivate: true },
  GAP: { label: "Company limited by guarantee (public)", isPrivate: false },
  GAT: { label: "Company limited by guarantee (private)", isPrivate: true },
  ULL: { label: "Unlimited liability company (public)", isPrivate: false },
  ULT: { label: "Unlimited liability company (private)", isPrivate: true },
};
