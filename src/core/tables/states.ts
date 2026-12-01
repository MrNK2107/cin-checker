/**
 * The two-letter state codes used in CINs (characters 7–8), and look-alike codes people type by mistake.
 * Sources and confidence for every entry are in docs/CIN_FORMAT.md.
 */

/** Where a CIN state code points. `roc` is set when a state has more than one CIN code. */
export interface StateEntry {
  /** State or union territory name. */
  readonly name: string;
  /** The Registrar of Companies city, for states that use more than one code. */
  readonly roc?: string;
}

/**
 * Every state code accepted as valid. The code reflects the registered office when the CIN was issued
 * (or reissued: Telangana companies moved from AP to TG in 2014), not where the company is today.
 */
export const STATE_CODES: Readonly<Record<string, StateEntry>> = {
  AN: { name: "Andaman and Nicobar Islands" },
  AP: { name: "Andhra Pradesh" },
  AR: { name: "Arunachal Pradesh" },
  AS: { name: "Assam" },
  BR: { name: "Bihar" },
  CH: { name: "Chandigarh" },
  CT: { name: "Chhattisgarh" },
  DD: { name: "Daman and Diu" },
  DL: { name: "Delhi" },
  DN: { name: "Dadra and Nagar Haveli" },
  GA: { name: "Goa" },
  GJ: { name: "Gujarat" },
  HP: { name: "Himachal Pradesh" },
  HR: { name: "Haryana" },
  JH: { name: "Jharkhand" },
  JK: { name: "Jammu and Kashmir" },
  KA: { name: "Karnataka" },
  KL: { name: "Kerala" },
  LD: { name: "Lakshadweep" },
  MH: { name: "Maharashtra", roc: "Mumbai" },
  ML: { name: "Meghalaya" },
  MN: { name: "Manipur" },
  MP: { name: "Madhya Pradesh" },
  MZ: { name: "Mizoram" },
  NL: { name: "Nagaland" },
  OR: { name: "Odisha" },
  PB: { name: "Punjab" },
  PN: { name: "Maharashtra", roc: "Pune" },
  PY: { name: "Puducherry" },
  RJ: { name: "Rajasthan" },
  SK: { name: "Sikkim" },
  TG: { name: "Telangana" },
  TN: { name: "Tamil Nadu", roc: "Chennai" },
  TR: { name: "Tripura" },
  TZ: { name: "Tamil Nadu", roc: "Coimbatore" },
  UP: { name: "Uttar Pradesh" },
  UR: { name: "Uttarakhand" },
  WB: { name: "West Bengal" },
};

/**
 * Codes that are right in other systems (ISO 3166-2, vehicle plates, GST) but are not used in CINs.
 * Each maps to the code a CIN would use, so the error message can name the fix.
 */
export const STATE_LOOKALIKES: Readonly<Record<string, string>> = {
  CG: "CT",
  OD: "OR",
  TS: "TG",
  UK: "UR",
  UT: "UR",
};
