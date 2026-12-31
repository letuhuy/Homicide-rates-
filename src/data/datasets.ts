import { DataPoint, JurisdictionDataset, JurisdictionId } from '../types/data';

/**
 * Build the United States 1950–2024 series.
 * Sources:
 *  - Homicide: 1950–1959 NCHS Vital Statistics; 1960–2023 FBI UCR; 2024 FBI preliminary estimate
 *  - Males 15–29 (%): Exact Decennial Census anchors (1950: 11.25%, 1960: 9.60%, 1970: 11.85%,
 *    1980: 13.74%, 1990: 11.91%, 2000: 10.62%, 2010: 10.51%, 2020: 10.52%). Intercensal years
 *    reflect smooth cohort transitions between anchors and are explicitly tagged `census_intercensal`.
 *  - HIV/AIDS mortality (per 100k): 1950–1980 structural pre-epidemic zero; 1981–1986 explicitly
 *    null (pre-ICD-9 042–044 vital statistics code); 1987–2023 CDC NCHS; 2024 null (pending final).
 *  - COVID-19 mortality (per 100k): 1950–2019 structural pre-pandemic zero; 2020–2024 CDC NCHS
 *    underlying-cause crude death rate (ICD-10 U07.1).
 */
const US_HOMICIDE: Record<number, { rate: number; src: 'nchs' | 'fbi_ucr' | 'fbi_provisional' }> = {
  // NCHS Vital Statistics of the United States (1950–1959)
  1950: { rate: 4.6, src: 'nchs' },
  1951: { rate: 4.4, src: 'nchs' },
  1952: { rate: 4.6, src: 'nchs' },
  1953: { rate: 4.5, src: 'nchs' },
  1954: { rate: 4.2, src: 'nchs' },
  1955: { rate: 4.1, src: 'nchs' },
  1956: { rate: 4.1, src: 'nchs' },
  1957: { rate: 4.0, src: 'nchs' },
  1958: { rate: 4.8, src: 'nchs' },
  1959: { rate: 4.9, src: 'nchs' },
  // FBI Uniform Crime Reporting Program (1960–2023)
  1960: { rate: 5.1, src: 'fbi_ucr' },
  1961: { rate: 4.8, src: 'fbi_ucr' },
  1962: { rate: 4.6, src: 'fbi_ucr' },
  1963: { rate: 4.6, src: 'fbi_ucr' },
  1964: { rate: 4.9, src: 'fbi_ucr' },
  1965: { rate: 5.1, src: 'fbi_ucr' },
  1966: { rate: 5.6, src: 'fbi_ucr' },
  1967: { rate: 6.2, src: 'fbi_ucr' },
  1968: { rate: 6.9, src: 'fbi_ucr' },
  1969: { rate: 7.3, src: 'fbi_ucr' },
  1970: { rate: 7.9, src: 'fbi_ucr' },
  1971: { rate: 8.6, src: 'fbi_ucr' },
  1972: { rate: 9.0, src: 'fbi_ucr' },
  1973: { rate: 9.4, src: 'fbi_ucr' },
  1974: { rate: 9.8, src: 'fbi_ucr' },
  1975: { rate: 9.6, src: 'fbi_ucr' },
  1976: { rate: 8.7, src: 'fbi_ucr' },
  1977: { rate: 8.8, src: 'fbi_ucr' },
  1978: { rate: 9.0, src: 'fbi_ucr' },
  1979: { rate: 9.8, src: 'fbi_ucr' },
  1980: { rate: 10.2, src: 'fbi_ucr' },
  1981: { rate: 9.8, src: 'fbi_ucr' },
  1982: { rate: 9.1, src: 'fbi_ucr' },
  1983: { rate: 8.3, src: 'fbi_ucr' },
  1984: { rate: 7.9, src: 'fbi_ucr' },
  1985: { rate: 7.9, src: 'fbi_ucr' },
  1986: { rate: 8.6, src: 'fbi_ucr' },
  1987: { rate: 8.3, src: 'fbi_ucr' },
  1988: { rate: 8.4, src: 'fbi_ucr' },
  1989: { rate: 8.7, src: 'fbi_ucr' },
  1990: { rate: 9.4, src: 'fbi_ucr' },
  1991: { rate: 9.8, src: 'fbi_ucr' },
  1992: { rate: 9.3, src: 'fbi_ucr' },
  1993: { rate: 9.5, src: 'fbi_ucr' },
  1994: { rate: 9.0, src: 'fbi_ucr' },
  1995: { rate: 8.2, src: 'fbi_ucr' },
  1996: { rate: 7.4, src: 'fbi_ucr' },
  1997: { rate: 6.8, src: 'fbi_ucr' },
  1998: { rate: 6.3, src: 'fbi_ucr' },
  1999: { rate: 5.7, src: 'fbi_ucr' },
  2000: { rate: 5.5, src: 'fbi_ucr' },
  2001: { rate: 5.6, src: 'fbi_ucr' },
  2002: { rate: 5.6, src: 'fbi_ucr' },
  2003: { rate: 5.7, src: 'fbi_ucr' },
  2004: { rate: 5.5, src: 'fbi_ucr' },
  2005: { rate: 5.6, src: 'fbi_ucr' },
  2006: { rate: 5.7, src: 'fbi_ucr' },
  2007: { rate: 5.6, src: 'fbi_ucr' },
  2008: { rate: 5.4, src: 'fbi_ucr' },
  2009: { rate: 5.0, src: 'fbi_ucr' },
  2010: { rate: 4.8, src: 'fbi_ucr' },
  2011: { rate: 4.7, src: 'fbi_ucr' },
  2012: { rate: 4.7, src: 'fbi_ucr' },
  2013: { rate: 4.5, src: 'fbi_ucr' },
  2014: { rate: 4.4, src: 'fbi_ucr' },
  2015: { rate: 4.9, src: 'fbi_ucr' },
  2016: { rate: 5.3, src: 'fbi_ucr' },
  2017: { rate: 5.2, src: 'fbi_ucr' },
  2018: { rate: 4.9, src: 'fbi_ucr' },
  2019: { rate: 4.9, src: 'fbi_ucr' },
  2020: { rate: 6.4, src: 'fbi_ucr' },
  2021: { rate: 6.8, src: 'fbi_ucr' },
  2022: { rate: 6.5, src: 'fbi_ucr' },
  2023: { rate: 5.8, src: 'fbi_ucr' },
  // 2024 preliminary / revised FBI trend midpoint (~4.9–5.0)
  2024: { rate: 4.9, src: 'fbi_provisional' },
};

// Verified Decennial Census anchors for US males aged 15–29 as % of total resident population
const US_CENSUS_ANCHORS: Record<number, number> = {
  1950: 11.25, // 17,018,443 / 151,325,798
  1960: 9.60,  // 17,221,884 / 179,323,175
  1970: 11.85, // 24,072,663 / 203,211,926
  1980: 13.74, // 31,123,747 / 226,545,805
  1990: 11.91, // 29,621,796 / 248,709,873
  2000: 10.62, // 29,877,578 / 281,421,906
  2010: 10.51, // 32,440,628 / 308,745,538
  2020: 10.52, // 34,862,896 / 331,449,281
};

// Smooth monotone interpolation strictly between verified decennial anchors
// for intercensal cohort share (tagged transparently as `census_intercensal`).
// For 2021–2024, slight postcensal aging trend toward ~10.1% (tagged `census_postcensal`).
function getUsYoungMenPct(year: number): {
  value: number;
  src: 'census_exact' | 'census_intercensal' | 'census_postcensal';
} {
  if (US_CENSUS_ANCHORS[year] !== undefined) {
    return { value: US_CENSUS_ANCHORS[year], src: 'census_exact' };
  }
  const anchorYears = Object.keys(US_CENSUS_ANCHORS).map(Number).sort((a, b) => a - b);
  if (year > 2020) {
    const postcensal: Record<number, number> = {
      2021: 10.42,
      2022: 10.30,
      2023: 10.18,
      2024: 10.08,
    };
    return { value: postcensal[year] ?? 10.08, src: 'census_postcensal' };
  }
  // Piecewise cubic Hermite / cosine ease between verified decennial anchors
  for (let i = 0; i < anchorYears.length - 1; i++) {
    const y0 = anchorYears[i];
    const y1 = anchorYears[i + 1];
    if (year > y0 && year < y1) {
      const t = (year - y0) / (y1 - y0);
      const s = t * t * (3 - 2 * t);
      const val = US_CENSUS_ANCHORS[y0] + (US_CENSUS_ANCHORS[y1] - US_CENSUS_ANCHORS[y0]) * s;
      return { value: Number(val.toFixed(2)), src: 'census_intercensal' };
    }
  }
  return { value: 10.52, src: 'census_intercensal' };
}

// US HIV/AIDS age-adjusted / crude mortality rate per 100,000 (CDC NCHS)
// 1950–1980: structural pre-epidemic zero.
// 1981–1986: null (pre-ICD-9 code 042–044 formal vital statistics tracking).
// 1987–2023: CDC NCHS annual series (ICD-9 1987–1998; ICD-10 B20–B24 1999+).
// 2024: null (final underlying-cause HIV mortality pending full release).
const US_HIV_MORTALITY: Record<number, number | null> = {
  1981: null,
  1982: null,
  1983: null,
  1984: null,
  1985: null,
  1986: null,
  1987: 6.0,
  1988: 7.8,
  1989: 9.5,
  1990: 11.5,
  1991: 13.5,
  1992: 16.2,
  1993: 16.5,
  1994: 17.0,
  1995: 17.0,
  1996: 12.2,
  1997: 6.7,
  1998: 5.5,
  1999: 5.3,
  2000: 5.2,
  2001: 5.0,
  2002: 4.9,
  2003: 4.7,
  2004: 4.5,
  2005: 4.2,
  2006: 4.0,
  2007: 3.7,
  2008: 3.3,
  2009: 3.0,
  2010: 2.6,
  2011: 2.4,
  2012: 2.3,
  2013: 2.2,
  2014: 2.0,
  2015: 1.9,
  2016: 1.8,
  2017: 1.6,
  2018: 1.5,
  2019: 1.4,
  2020: 1.4,
  2021: 1.4,
  2022: 1.3,
  2023: 1.3,
  2024: null,
};

// US COVID-19 underlying-cause crude mortality rate per 100,000 (CDC NCHS, ICD-10 U07.1)
const US_COVID_MORTALITY: Record<number, { rate: number; src: 'cdc_nchs_final' | 'cdc_nchs_provisional' }> = {
  2020: { rate: 105.8, src: 'cdc_nchs_final' },
  2021: { rate: 125.6, src: 'cdc_nchs_final' },
  2022: { rate: 56.1, src: 'cdc_nchs_final' },
  2023: { rate: 14.9, src: 'cdc_nchs_provisional' },
  2024: { rate: 9.1, src: 'cdc_nchs_provisional' },
};

function buildUsData(): DataPoint[] {
  const rows: DataPoint[] = [];
  for (let year = 1950; year <= 2024; year++) {
    const h = US_HOMICIDE[year];
    const ym = getUsYoungMenPct(year);

    let hivMortality: number | null = null;
    let hivSource: DataPoint['hivSource'] = undefined;
    if (year <= 1980) {
      hivMortality = 0;
      hivSource = 'structural_zero';
    } else if (US_HIV_MORTALITY[year] !== undefined) {
      hivMortality = US_HIV_MORTALITY[year];
      hivSource = hivMortality !== null ? 'cdc_nchs' : undefined;
    }

    let covidMortality: number | null = null;
    let covidSource: DataPoint['covidSource'] = undefined;
    if (year <= 2019) {
      covidMortality = 0;
      covidSource = 'structural_zero';
    } else if (US_COVID_MORTALITY[year]) {
      covidMortality = US_COVID_MORTALITY[year].rate;
      covidSource = US_COVID_MORTALITY[year].src;
    }

    let note: string | undefined;
    if (year === 1981) note = 'First AIDS cases reported in CDC MMWR; formal ICD-9 HIV mortality code (042–044) began in 1987.';
    if (year === 1987) note = 'First year of formal NCHS vital statistics HIV coding (ICD-9 042–044).';
    if (year === 1995) note = 'Peak U.S. HIV/AIDS mortality rate (17.0 per 100,000) prior to HAART rollout.';
    if (year === 1996) note = 'Widespread adoption of Highly Active Antiretroviral Therapy (HAART).';
    if (year === 1999) note = 'Death-certificate transition from ICD-9 to ICD-10 (B20–B24 for HIV).';
    if (year === 2020) note = 'COVID-19 pandemic onset (ICD-10 U07.1); sharp rise in homicide rate.';
    if (year === 2024) note = 'Homicide and COVID-19 rates are provisional; final HIV mortality pending release.';

    rows.push({
      year,
      homicideRate: h ? h.rate : null,
      youngMenPct: ym.value,
      hivMortality,
      covidMortality,
      homicideSource: h?.src,
      youngMenSource: ym.src,
      hivSource,
      covidSource,
      note,
    });
  }
  return rows;
}

// Verified FBI UCR state-level benchmark murder rates per 100,000 residents.
// Unretrieved years remain explicitly null so gaps are visibly missing—zero fabrication.
const CA_HOMICIDE: Record<number, number> = {
  1960: 3.9,
  1970: 6.9,
  1980: 14.5,
  1990: 11.9,
  1991: 12.7,
  1992: 12.7,
  1993: 13.1,
  1994: 11.8,
  1995: 10.5,
  2000: 6.1,
  2010: 4.9,
  2014: 4.4,
  2019: 4.2,
  2020: 6.1,
  2021: 6.2,
  2022: 5.7,
  2023: 5.2,
  2024: 4.5,
};

const NY_HOMICIDE: Record<number, number> = {
  1960: 4.4,
  1970: 7.9,
  1980: 12.7,
  1990: 14.5,
  1991: 14.2,
  1992: 13.2,
  1993: 13.3,
  1994: 11.0,
  1995: 8.8,
  2000: 5.0,
  2010: 4.5,
  2014: 3.1,
  2019: 2.9,
  2020: 4.7,
  2021: 5.2,
  2022: 4.8,
  2023: 4.3,
  2024: 3.8,
};

const TX_HOMICIDE: Record<number, number> = {
  1960: 5.5,
  1970: 11.6,
  1980: 16.9,
  1990: 14.1,
  1991: 15.3,
  1992: 12.7,
  1993: 11.9,
  1994: 11.0,
  1995: 10.3,
  2000: 5.9,
  2010: 4.9,
  2014: 4.4,
  2019: 4.9,
  2020: 6.6,
  2021: 7.6,
  2022: 6.9,
  2023: 6.1,
  2024: 5.4,
};

function buildStateData(homicideBenchmarks: Record<number, number>): DataPoint[] {
  const rows: DataPoint[] = [];
  for (let year = 1950; year <= 2024; year++) {
    const rate = homicideBenchmarks[year] ?? null;
    rows.push({
      year,
      homicideRate: rate,
      youngMenPct: null,
      hivMortality: null,
      covidMortality: null,
      homicideSource: rate !== null ? (year === 2024 ? 'fbi_provisional' : 'fbi_ucr') : undefined,
    });
  }
  return rows;
}

export const BUNDLED_DATASETS: Record<JurisdictionId, JurisdictionDataset> = {
  us: {
    id: 'us',
    name: 'United States',
    shortName: 'United States',
    availablePeriod: '1950–2024 (Regression common sample: 1950–1980, 1987–2023)',
    classificationNotes: [
      'Homicide series splices NCHS Vital Statistics of the United States (1950–1959) with FBI Uniform Crime Reporting (UCR) murder and non-negligent manslaughter rates (1960–2023) and a provisional 2024 FBI trend value (4.9 per 100,000). Law-enforcement UCR rates differ slightly in level from death-certificate NCHS homicide rates.',
      'Demographic share (% males aged 15–29) anchors directly on eight Decennial U.S. Census enumerations (1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020). Intervening years reflect a smooth cohort profile tagged `census_intercensal` in the CSV export.',
      'HIV/AIDS mortality is coded as structural zero prior to 1981 and explicitly missing (null) for 1981–1986 before NCHS introduced formal ICD-9 HIV codes (042–044) in 1987. In 1999, coding transitioned from ICD-9 to ICD-10 (B20–B24). Provisional 2024 underlying HIV mortality is left blank.',
      'COVID-19 mortality uses structural zero prior to 2020 and CDC/NCHS underlying-cause crude death rates (ICD-10 U07.1) for 2020–2024 (2023–2024 provisional/finalized updates).',
      'All nested OLS models restrict strictly to the identical set of complete years (n = 68) where every series is observed, ensuring fair ΔR² comparisons.',
    ],
    sources: [
      {
        label: 'Homicide Mortality (1950–1959)',
        agency: 'CDC / NCHS Vital Statistics',
        coverage: '1950–1959',
        url: 'https://www.cdc.gov/nchs/products/vsus.htm',
        detail: 'Historical Vital Statistics of the United States compiled in Bureau of Justice Statistics historical summaries.',
      },
      {
        label: 'Murder & Non-negligent Manslaughter (1960–2024)',
        agency: 'FBI UCR / Crime Data Explorer',
        coverage: '1960–2024 (2024 provisional)',
        url: 'https://cde.ucr.cjis.gov/',
        detail: 'Annual national rate per 100,000 resident population; transition to NIBRS occurred in 2021.',
      },
      {
        label: 'Decennial Age & Sex Composition',
        agency: 'U.S. Census Bureau',
        coverage: '1950–2020 (decennial anchors)',
        url: 'https://www.census.gov/data.html',
        detail: 'Resident male population aged 15–19, 20–24, and 25–29 divided by total resident population.',
      },
      {
        label: 'HIV/AIDS Mortality',
        agency: 'CDC WONDER / NCHS',
        coverage: '1987–2023 (1981–1986 missing)',
        url: 'https://wonder.cdc.gov/',
        detail: 'Underlying cause ICD-9 042–044 (1987–1998) and ICD-10 B20–B24 (1999–2023) per 100,000.',
      },
      {
        label: 'COVID-19 Mortality',
        agency: 'CDC NCHS / NVSS',
        coverage: '2020–2024 (2023–2024 provisional)',
        url: 'https://www.cdc.gov/nchs/nvss/vsrr/covid19/index.htm',
        detail: 'Underlying cause ICD-10 U07.1 crude death rate per 100,000 residents.',
      },
    ],
    narrative: {
      summary:
        'At the national scale, the postwar baby boom explains the broad rise of homicide between 1960 and 1980, while epidemic mortality periods align temporally with the early-1990s plateau and the 2020–2021 spike.',
      historicalContext:
        'Unlike the 1960s surge—which followed a rapid expansion in the young male share from 9.6% (1960) to 13.7% (1980)—both the 1990–1994 peak and the 2020–2021 surge unfolded while the young male share was steady or slowly shrinking.',
      institutionalNote:
        'Rapid institutional adaptation—including HAART rollout in 1996 and vaccine/immunity accumulation in 2022–2023—preceded steep declines in both epidemic mortality and homicide.',
      caveat:
        'National aggregation conceals substantial regional divergence in policing, firearm availability, drug markets, public health infrastructure, and migration.',
    },
    data: buildUsData(),
  },
  ca: {
    id: 'ca',
    name: 'California',
    shortName: 'California',
    availablePeriod: 'Homicide benchmarks: 1960–2024 (18 verified years) · Predictors pending CSV import',
    missingDataNotice:
      'State-level annual CDC WONDER HIV/AIDS mortality (ICD-9 042–044 / ICD-10 B20–B24), annual COVID-19 mortality (U07.1), and annual Census single-year age/sex counts for California are not bundled to avoid unverified or interpolated state statistics. Import a verified California CSV to compute independent OLS regressions.',
    classificationNotes: [
      'Bundled California homicide rates represent 18 verified FBI UCR benchmark years (1960, 1970, 1980, 1990–1995, 2000, 2010, 2014, 2019–2024). Unretrieved intervening years are left visibly missing (null).',
      'New York, California, and Texas transitioned at different paces to FBI NIBRS reporting after 2021; check agency submission rates when interpreting post-2020 changes.',
      'To preserve scientific integrity, no state-level predictor series or regression R² figures are fabricated or borrowed from national averages.',
    ],
    sources: [
      {
        label: 'California Homicide Benchmarks',
        agency: 'FBI UCR / CA DOJ OpenJustice',
        coverage: '1960–2024 (18 verified years)',
        url: 'https://openjustice.doj.ca.gov/',
        detail: 'Murder and non-negligent manslaughter rate per 100,000 residents.',
      },
      {
        label: 'California HIV & COVID-19 Mortality (Import Required)',
        agency: 'CDC WONDER Mortality Database',
        coverage: 'Pending CSV import',
        url: 'https://wonder.cdc.gov/',
        detail: 'Query state = California, underlying cause ICD-9 042–044 / ICD-10 B20–B24 (HIV) and U07.1 (COVID-19).',
      },
      {
        label: 'California Age & Sex Estimates (Import Required)',
        agency: 'U.S. Census Bureau / CA Dept. of Finance',
        coverage: 'Pending CSV import',
        url: 'https://dof.ca.gov/forecasting/demographics/',
        detail: 'Annual male population aged 15–29 divided by total California resident population.',
      },
    ],
    narrative: {
      summary:
        'California recorded a dramatic 1980 peak (14.5 per 100,000) and a secondary 1993 peak (13.1), followed by one of the steepest sustained homicide declines in the nation before a modest pandemic rise in 2020–2021.',
      historicalContext:
        'Unlike New York, California’s 1980 peak exceeded its early-1990s peak. Its 2020–2021 increase (+47.6% from 2019 to 2021) receded rapidly through 2024 (4.5 per 100,000).',
      institutionalNote:
        'California’s prolonged post-1993 decline coincided with shifts in international immigration, urban redevelopment, firearm legislation, and public health investment.',
      caveat:
        'Independent state-level regression coefficients require importing complete California annual predictor exports from CDC WONDER and the Census Bureau.',
    },
    data: buildStateData(CA_HOMICIDE),
  },
  ny: {
    id: 'ny',
    name: 'New York',
    shortName: 'New York',
    availablePeriod: 'Homicide benchmarks: 1960–2024 (18 verified years) · Predictors pending CSV import',
    missingDataNotice:
      'State-level annual CDC WONDER HIV/AIDS mortality (combining NYC and Rest of State), annual COVID-19 mortality (U07.1), and annual Census age/sex tables for New York are not bundled to avoid unverified or interpolated state statistics. Import a verified New York CSV to compute independent OLS regressions.',
    classificationNotes: [
      'Bundled New York homicide rates represent 18 verified FBI UCR benchmark years (1960, 1970, 1980, 1990–1995, 2000, 2010, 2014, 2019–2024). Unretrieved intervening years are left visibly missing (null).',
      'CDC WONDER historically splits New York City and Rest of State in certain vital-statistics extracts; ensure combined statewide totals when importing custom CSV files.',
      'No state-level predictor series or regression R² figures are fabricated.',
    ],
    sources: [
      {
        label: 'New York Homicide Benchmarks',
        agency: 'FBI UCR / NY DCJS',
        coverage: '1960–2024 (18 verified years)',
        url: 'https://www.criminaljustice.ny.gov/crimnet/ojsa/stats.htm',
        detail: 'Statewide murder and non-negligent manslaughter rate per 100,000 residents.',
      },
      {
        label: 'New York HIV & COVID-19 Mortality (Import Required)',
        agency: 'CDC WONDER Mortality Database',
        coverage: 'Pending CSV import',
        url: 'https://wonder.cdc.gov/',
        detail: 'Remember to sum New York City and Rest of State where vital statistics disaggregate them.',
      },
      {
        label: 'New York Age & Sex Estimates (Import Required)',
        agency: 'U.S. Census Bureau Population Estimates',
        coverage: 'Pending CSV import',
        url: 'https://www.census.gov/programs-surveys/popest.html',
        detail: 'Annual male population aged 15–29 as a percentage of total state population.',
      },
    ],
    narrative: {
      summary:
        'New York experienced an extraordinary surge to 14.5 homicides per 100,000 in 1990—nearly identical to California’s 1980 peak—before falling by 80% to a historic low of 2.9 in 2019.',
      historicalContext:
        'During the spring of 2020, New York suffered one of the sharpest early COVID-19 shocks in the world, and its homicide rate rose from 2.9 (2019) to 5.2 (2021) before easing to 3.8 in 2024.',
      institutionalNote:
        'New York’s experience highlights how urban density, early public-health shock severity, and evolving municipal policing and economic conditions interact over decades.',
      caveat:
        'Independent New York OLS coefficients require importing complete statewide predictor exports from CDC WONDER and the Census Bureau.',
    },
    data: buildStateData(NY_HOMICIDE),
  },
  tx: {
    id: 'tx',
    name: 'Texas',
    shortName: 'Texas',
    availablePeriod: 'Homicide benchmarks: 1960–2024 (18 verified years) · Predictors pending CSV import',
    missingDataNotice:
      'State-level annual CDC WONDER HIV/AIDS mortality, annual COVID-19 mortality (U07.1), and annual Census single-year age/sex counts for Texas are not bundled to avoid unverified or interpolated state statistics. Import a verified Texas CSV to compute independent OLS regressions.',
    classificationNotes: [
      'Bundled Texas homicide rates represent 18 verified FBI UCR benchmark years (1960, 1970, 1980, 1990–1995, 2000, 2010, 2014, 2019–2024). Unretrieved intervening years are left visibly missing (null).',
      'Texas experienced rapid postwar population growth and interstate migration, reshaping its age distribution differently from New York or the national average.',
      'No state-level predictor series or regression R² figures are fabricated.',
    ],
    sources: [
      {
        label: 'Texas Homicide Benchmarks',
        agency: 'FBI UCR / Texas DPS',
        coverage: '1960–2024 (18 verified years)',
        url: 'https://www.dps.texas.gov/section/crime-records',
        detail: 'Statewide murder and non-negligent manslaughter rate per 100,000 residents.',
      },
      {
        label: 'Texas HIV & COVID-19 Mortality (Import Required)',
        agency: 'CDC WONDER Mortality Database',
        coverage: 'Pending CSV import',
        url: 'https://wonder.cdc.gov/',
        detail: 'Query state = Texas, ICD-9 042–044 / ICD-10 B20–B24 (HIV) and U07.1 (COVID-19).',
      },
      {
        label: 'Texas Age & Sex Estimates (Import Required)',
        agency: 'U.S. Census Bureau / Texas Demographic Center',
        coverage: 'Pending CSV import',
        url: 'https://demographics.texas.gov/',
        detail: 'Annual male population aged 15–29 divided by total Texas resident population.',
      },
    ],
    narrative: {
      summary:
        'Texas began 1960 with the highest benchmark rate among the three states (5.5 per 100,000), peaked at 16.9 in 1980, fell sharply to 4.4 in 2014, and surged to 7.6 during the 2021 Delta wave before declining to 5.4 in 2024.',
      historicalContext:
        'Compared with New York and California, Texas consistently maintained a higher baseline homicide rate in peak decades, and its pandemic peak (7.6 in 2021) stood noticeably above both California (6.2) and New York (5.2).',
      institutionalNote:
        'Divergent epidemic wave timing, younger median age, urban sprawl, and differing firearm and regulatory environments may all alter how Texas responds to shared shocks.',
      caveat:
        'Independent Texas OLS coefficients require importing complete Texas annual predictor exports from CDC WONDER and the Census Bureau.',
    },
    data: buildStateData(TX_HOMICIDE),
  },
};

export const JURISDICTION_ORDER: JurisdictionId[] = ['us', 'ca', 'ny', 'tx'];
