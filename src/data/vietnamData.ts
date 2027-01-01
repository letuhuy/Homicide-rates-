/**
 * Verified public historical records for U.S. Vietnam War deployments,
 * total active-duty force strength, Gallup war-support polling, and
 * cross-conflict comparative benchmarks.
 *
 * Scientific integrity notes:
 *  - Annual separated Vietnam-theater veteran counts specifically aged 15–29
 *    require restricted-use Census PUMS / VA VetPop annual tables and are NOT
 *    fabricated or estimated with an arbitrary exponential decay function.
 *  - Verified DoD end-of-year in-country deployments (1964–1973) and net
 *    year-over-year drawdowns (returning military personnel, distinct from
 *    separated civilian veterans) are included directly from DoD/DMDC records.
 *  - Gallup "mistake" poll covers 1965–1971 and 1973; 1972 is explicitly null
 *    because Gallup did not run that exact tracking format in 1972.
 */

export interface VietnamAnnualRecord {
  year: number;
  /** End-of-year U.S. military personnel deployed in-country in Vietnam (DoD/DMDC). Null if unreported. */
  deployedInCountry: number | null;
  /** Total U.S. DoD active-duty strength (selected verified FY end-strength figures). */
  totalActiveDuty: number | null;
  /**
   * Net year-over-year drawdown of in-country deployed personnel (positive when troops
   * returned home from the prior year-end). Explicitly represents returning theater
   * personnel, NOT total separated civilian veterans.
   */
  netReturningFromVietnam: number | null;
  /** Gallup poll % responding "Yes, a mistake" to sending troops to Vietnam. Null when unpolled (incl. 1972). */
  gallupMistakePct: number | null;
  /**
   * Placeholder for verified annual separated young-male Vietnam veteran share (%)
   * aged 15–29 from Census PUMS / VA VetPop. Intentionally null unless imported.
   */
  separatedYoungVeteranPct: number | null;
  note?: string;
}

const IN_COUNTRY_DEPLOYED: Record<number, number> = {
  1964: 23300,
  1965: 184300,
  1966: 385300,
  1967: 485600,
  1968: 536100,
  1969: 475200,
  1970: 334600,
  1971: 156800,
  1972: 24200,
  1973: 50,
};

const TOTAL_ACTIVE_DUTY: Record<number, number> = {
  1965: 2655000,
  1968: 3548000,
  1969: 3460000,
  1970: 3065000,
  1971: 2714000,
  1972: 2323000,
  1973: 2252000,
  1974: 2162000,
  1975: 2128000,
};

// Annual mean of Gallup "mistake" tracking polls (rounded to nearest integer).
// 1972 explicitly omitted (null) because Gallup did not run this exact question in 1972.
const GALLUP_MISTAKE_PCT: Record<number, number> = {
  1965: 24,
  1966: 32, // mean of 25, 36, 35, 31
  1967: 40, // mean of 32, 37, 41, 46, 45
  1968: 50, // mean of 46, 49, 48, 53, 54
  1969: 55, // mean of 52, 58
  1970: 55, // mean of 57, 51, 56
  1971: 60, // mean of 59, 61
  1973: 60, // Jan 12–15, 1973
};

export const VIETNAM_ANNUAL_DATA: VietnamAnnualRecord[] = (() => {
  const rows: VietnamAnnualRecord[] = [];
  for (let year = 1950; year <= 2024; year++) {
    const deployed =
      year >= 1964 && year <= 1973
        ? IN_COUNTRY_DEPLOYED[year]
        : 0; // Structural zero outside the major 1964–1973 U.S. combat deployment window

    const prevDeployed =
      year - 1 >= 1964 && year - 1 <= 1973 ? IN_COUNTRY_DEPLOYED[year - 1] : 0;

    // Net returning personnel from Vietnam theater (drawdown only; 0 when building up or outside 1969–1973)
    const netReturn =
      year >= 1965 && year <= 1974 && prevDeployed > deployed
        ? prevDeployed - deployed
        : year < 1964 || year > 1974
        ? 0
        : 0;

    let note: string | undefined;
    if (year === 1968) note = 'Peak year-end in-country strength (536,100); Tet Offensive shifted public opinion.';
    if (year === 1969) note = 'Peak theater level (~543,400 in Apr 1969) followed by initial drawdown.';
    if (year === 1970) note = '140,600 net drop in year-end Vietnam troop strength (Vietnamization drawdown).';
    if (year === 1971) note = 'Largest single-year net troop drawdown (177,800 returning personnel).';
    if (year === 1972) note = 'Major ground withdrawal; Gallup did not run its standard "mistake" poll in 1972.';
    if (year === 1973) note = 'Paris Peace Accords signed; draft ended and transition to All-Volunteer Force began.';

    rows.push({
      year,
      deployedInCountry: deployed,
      totalActiveDuty: TOTAL_ACTIVE_DUTY[year] ?? null,
      netReturningFromVietnam: netReturn,
      gallupMistakePct: GALLUP_MISTAKE_PCT[year] ?? null,
      separatedYoungVeteranPct: null, // Explicitly missing unless user imports Census PUMS / VA VetPop CSV
      note,
    });
  }
  return rows;
})();

export const VIETNAM_COHORT_ANCHORS = {
  eraTotalServed: '8.7M–9.1M',
  southeastAsiaTheater: '3.4M',
  inCountryVietnam: '2.7M',
  shareOfMaleGeneration: '~9.7%',
  peakYearEndDeployed: '536,100 (1968)',
  peakSingleYearDrawdown: '177,800 (1971)',
  officialEraWindow: 'Aug 1964 – May 1975',
};

export interface WarComparisonEntry {
  id: string;
  conflict: string;
  years: string;
  combatExposure: string;
  environmentalUncertainty: string;
  publicLegitimacy: string;
  homecomingSupport: string;
  ptsdPastYear: string;
  ptsdLifetime: string;
  suicideEvidence: string;
  notes: string;
}

export const WAR_COMPARISONS: WarComparisonEntry[] = [
  {
    id: 'wwii',
    conflict: 'World War II',
    years: '1941–1945',
    combatExposure: 'High intensity; conventional fronts across Europe and Pacific.',
    environmentalUncertainty: 'Moderate–high, structured around clear front lines and unit cohesion.',
    publicLegitimacy: 'Very high; broad national mobilization and consensus.',
    homecomingSupport: 'Strong; GI Bill (1944), mass demobilization, broad civic recognition.',
    ptsdPastYear: '~2%*',
    ptsdLifetime: '~3%*',
    suicideEvidence: 'Comparable era-adjusted baseline data unavailable in modern VA annual reports.',
    notes: '*Modern NHRVS/VA living-sample estimates combine WWII & Korean War cohorts; heavily affected by survivor bias and age.',
  },
  {
    id: 'korea',
    conflict: 'Korean War',
    years: '1950–1953',
    combatExposure: 'High intensity; rapid shifts between mobile and trench warfare.',
    environmentalUncertainty: 'High; harsh climate and abrupt shifts from war to armistice.',
    publicLegitimacy: 'Moderate; declining public enthusiasm after stalemate began.',
    homecomingSupport: 'Muted; often termed the "Forgotten War," though GI Bill benefits remained.',
    ptsdPastYear: '~2%*',
    ptsdLifetime: '~3%*',
    suicideEvidence: 'No comparable modern VA era-specific transition-year mortality series.',
    notes: '*Combined with WWII in contemporary VA living-cohort summaries; survivor bias strongly lowers observed lifetime estimates.',
  },
  {
    id: 'vietnam',
    conflict: 'Vietnam War',
    years: '1964–1975',
    combatExposure: 'Asymmetric guerrilla combat; individual 12-month DEROS rotation reduced unit cohesion.',
    environmentalUncertainty: 'Very high; unfamiliar terrain/culture, indistinguishable combatants, prolonged ambiguity.',
    publicLegitimacy: 'Low & sharply declining (Gallup "mistake": 24% in 1965 to 60% in 1971 & 1973).',
    homecomingSupport: 'Contested and uneven; polarized civic climate, delayed VA PTSD recognition (1980).',
    ptsdPastYear: '~5%',
    ptsdLifetime: '~10% (VA current) · ~30% male (NVVRS 1988†)',
    suicideEvidence: 'Longitudinal studies (incl. VA/JAMA Open) find theater deployment per se was not independently linked to higher long-term suicide risk after adjustment; high counts reflect cohort size and age.',
    notes: '†The 1988 NVVRS estimated ~15.2% current (male) and ~30.9% lifetime full/partial PTSD shortly after the war—far higher than contemporary surviving-cohort estimates.',
  },
  {
    id: 'gulf',
    conflict: 'Gulf War',
    years: '1990–1991',
    combatExposure: 'Brief high-tempo conventional campaign; widespread environmental/chemical exposure concerns.',
    environmentalUncertainty: 'Moderate; short duration (43-day air/ground phase) followed by chronic symptom uncertainty.',
    publicLegitimacy: 'High; international coalition and rapid decisive victory.',
    homecomingSupport: 'Generally strong; rapid parades and visible institutional recognition.',
    ptsdPastYear: '~14%',
    ptsdLifetime: '~21%',
    suicideEvidence: 'Tracked within VA annual reports; risk correlates closely with chronic pain, sleep disruption, and social isolation rather than conflict era alone.',
    notes: 'Source: VA National Center for PTSD / NHRVS living-cohort estimates.',
  },
  {
    id: 'oef_oif',
    conflict: 'Afghanistan & Iraq (OEF/OIF)',
    years: '2001–2021',
    combatExposure: 'Prolonged asymmetric counterinsurgency; repeated multiple deployments, IED threats.',
    environmentalUncertainty: 'Very high; indistinct front lines, urban counterinsurgency, contested long-term goals.',
    publicLegitimacy: 'Initially high (2001–2003), eroding markedly over prolonged campaigns.',
    homecomingSupport: 'Strong verbal support ("support the troops") paired with uneven transition care; VA Solid Start added later.',
    ptsdPastYear: '~15%',
    ptsdLifetime: '~29%',
    suicideEvidence: 'VA annual reports consistently identify the first 12 months after military separation and younger ages (18–34) as elevated-risk transition windows; ~60%–62% of veterans who die by suicide had no recent VA care.',
    notes: 'Source: VA National Center for PTSD / NHRVS & VA National Veteran Suicide Prevention Annual Report. Higher younger-cohort rates partly reflect recency of deployment and DSM-5 measurement.',
  },
];

export const VIETNAM_SOURCES = [
  {
    label: 'Vietnam In-Country Troop Strength (1964–1973)',
    agency: 'U.S. Department of Defense / DMDC / National Archives',
    url: 'https://www.archives.gov/research/military/vietnam-war',
    detail: 'Year-end active-duty personnel deployed in South Vietnam (peak year-end 536,100 in 1968; peak monthly ~543,400 in April 1969).',
  },
  {
    label: 'Total Active Duty Strength (Selected Years)',
    agency: 'DoD Selected Manpower Statistics / RAND',
    url: 'https://dmdc.osd.mil/',
    detail: 'End-of-fiscal-year total DoD active-duty strength used for contextualizing force drawdown during Vietnamization.',
  },
  {
    label: 'Vietnam Era Veteran Totals',
    agency: 'U.S. Dept. of Veterans Affairs (VA)',
    url: 'https://www.va.gov/vetdata/',
    detail: '~8.7–9.1M global Vietnam-era active duty, ~3.4M Southeast Asia theater, ~2.7M in-country Vietnam (~9.7% of male generation).',
  },
  {
    label: 'Vietnam Public War-Support Polling',
    agency: 'Gallup Historical Archive',
    url: 'https://news.gallup.com/vault/191828/gallup-vault-hawks-doves-vietnam.aspx',
    detail: '"Mistake sending troops" tracking series (1965–1971, 1973). Calendar year 1972 is explicitly missing.',
  },
  {
    label: 'PTSD Prevalence Across Eras',
    agency: 'VA National Center for PTSD / NHRVS / NVVRS',
    url: 'https://www.ptsd.va.gov/understand/common/common_veterans.asp',
    detail: 'Living-cohort DSM-5 prevalence estimates by era alongside 1988 NVVRS historical Vietnam benchmarks.',
  },
  {
    label: 'Veteran Suicide Prevention Annual Report',
    agency: 'U.S. Dept. of Veterans Affairs',
    url: 'https://www.mentalhealth.va.gov/suicide_prevention/data.asp',
    detail: 'Annual suicide reporting emphasizing age, transition window (first 12 months post-separation), and VHA engagement.',
  },
];
