export type JurisdictionId = 'us' | 'ca' | 'ny' | 'tx';

export type PredictorKey = 'youngMen' | 'hiv' | 'covid';

export interface DataPoint {
  year: number;
  /** Annual homicide rate per 100,000 residents (null = visibly missing) */
  homicideRate: number | null;
  /** Percentage of total population consisting of males aged 15–29 (null = visibly missing) */
  youngMenPct: number | null;
  /** Annual HIV/AIDS-related mortality rate per 100,000 (null = visibly missing) */
  hivMortality: number | null;
  /** Annual COVID-19-related mortality rate per 100,000 (null = visibly missing) */
  covidMortality: number | null;
  /** Short provenance tag for this row */
  homicideSource?: 'nchs' | 'fbi_ucr' | 'fbi_provisional' | 'imported';
  youngMenSource?: 'census_exact' | 'census_intercensal' | 'census_postcensal' | 'imported';
  hivSource?: 'structural_zero' | 'cdc_nchs' | 'imported';
  covidSource?: 'structural_zero' | 'cdc_nchs_final' | 'cdc_nchs_provisional' | 'imported';
  note?: string;
}

export interface JurisdictionSource {
  label: string;
  agency: string;
  coverage: string;
  url: string;
  detail: string;
}

export interface JurisdictionNarrative {
  summary: string;
  historicalContext: string;
  institutionalNote: string;
  caveat: string;
}

export interface JurisdictionDataset {
  id: JurisdictionId;
  name: string;
  shortName: string;
  isImported?: boolean;
  availablePeriod: string;
  classificationNotes: string[];
  missingDataNotice?: string;
  sources: JurisdictionSource[];
  narrative: JurisdictionNarrative;
  data: DataPoint[];
}

export interface CoefficientEstimate {
  key: 'intercept' | PredictorKey;
  label: string;
  estimate: number;
  stdError: number;
  tStat: number;
  ciLow: number;
  ciHigh: number;
  pApprox: string;
}

export interface OlsResult {
  predictors: PredictorKey[];
  n: number;
  years: number[];
  periodLabel: string;
  rSquared: number;
  adjRSquared: number;
  rmse: number;
  sse: number;
  sst: number;
  yMean: number;
  dfModel: number;
  dfResidual: number;
  coefficients: CoefficientEstimate[];
  fittedByYear: Record<number, number>;
  residualByYear: Record<number, number>;
  /** Exact 2-tailed 95% t critical value used for CIs */
  tCrit95: number;
}

export interface FirstDifferenceResult {
  n: number;
  rSquared: number;
  adjRSquared: number;
  coefficients: CoefficientEstimate[];
  consecutivePairsCount: number;
}

export interface NestedModelComparison {
  commonSampleYears: number[];
  commonSampleLabel: string;
  commonSampleN: number;
  demoOnly: OlsResult | null;
  demoAndHiv: OlsResult | null;
  demoAndCovid: OlsResult | null;
  fullThree: OlsResult | null;
  firstDiffFull: FirstDifferenceResult | null;
  /** Additional variance explained by HIV alone beyond Young Men */
  deltaHiv: number | null;
  /** Additional variance explained by COVID-19 alone beyond Young Men */
  deltaCovid: number | null;
  /** Additional variance explained by HIV + COVID beyond Young Men */
  deltaBoth: number | null;
  /** Additional variance explained by COVID given Young Men + HIV */
  deltaCovidGivenHiv: number | null;
  /** Additional variance explained by HIV given Young Men + COVID */
  deltaHivGivenCovid: number | null;
}
