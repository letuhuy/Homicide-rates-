import { DataPoint, OlsResult } from '../types/data';
import { VIETNAM_ANNUAL_DATA } from '../data/vietnamData';
import { fitOls } from './statistics';

/**
 * U.S. Decennial Census total resident population anchors (millions converted to persons).
 * Used strictly as denominator to express verified DoD Vietnam troop counts as a % of
 * total U.S. males aged 15–29 (totalPop * youngMenPct / 100).
 */
const US_POP_ANCHORS: Record<number, number> = {
  1950: 151_325_798,
  1960: 179_323_175,
  1970: 203_211_926,
  1980: 226_545_805,
  1990: 248_709_873,
  2000: 281_421_906,
  2010: 308_745_538,
  2020: 331_449_281,
};

function estimateUsTotalPopulation(year: number): number {
  if (US_POP_ANCHORS[year] !== undefined) return US_POP_ANCHORS[year];
  const years = Object.keys(US_POP_ANCHORS).map(Number).sort((a, b) => a - b);
  if (year > 2020) {
    // Postcensal modest growth (~1.5M/yr)
    return 331_449_281 + (year - 2020) * 1_500_000;
  }
  for (let i = 0; i < years.length - 1; i++) {
    const y0 = years[i];
    const y1 = years[i + 1];
    if (year > y0 && year < y1) {
      const t = (year - y0) / (y1 - y0);
      return US_POP_ANCHORS[y0] + (US_POP_ANCHORS[y1] - US_POP_ANCHORS[y0]) * t;
    }
  }
  return 203_211_926;
}

export interface VietnamDerivedRow {
  year: number;
  homicideRate: number | null;
  youngMenPct: number | null;
  /** End-of-year DoD in-country deployed troops as % of U.S. males aged 15–29 */
  deployedPctOfYoungMen: number | null;
  /** Annual net drawdown of in-country troops (returning military personnel, NOT separated veterans) as % of U.S. males aged 15–29 */
  returningPctOfYoungMen: number | null;
  /** Gallup poll % calling Vietnam a mistake (1965–1971, 1973; 1972 null) */
  gallupMistakePct: number | null;
  deployedRaw: number | null;
  returningRaw: number | null;
  note?: string;
}

export interface VietnamModelSuite {
  rows: VietnamDerivedRow[];
  /** Identical full common sample used across main essay nested comparisons (n = 68: 1950–1980, 1987–2023) */
  fullSampleN: number;
  demoFull: OlsResult | null;
  demoPlusReturningFull: OlsResult | null;
  demoPlusDeployedFull: OlsResult | null;
  deltaReturningFull: number | null;
  /** Postwar sensitivity window (1950–1980, n = 31) */
  postwarN: number;
  demoPostwar: OlsResult | null;
  demoPlusReturningPostwar: OlsResult | null;
  deltaReturningPostwar: number | null;
  /** Number of years with verified Gallup "mistake" polling */
  gallupPollYearsCount: number;
}

export function computeVietnamModelSuite(
  usData: DataPoint[],
  commonSampleYears: number[]
): VietnamModelSuite {
  const vnByYear = new Map(VIETNAM_ANNUAL_DATA.map((v) => [v.year, v]));
  const commonSet = new Set(commonSampleYears);

  const rows: VietnamDerivedRow[] = usData.map((d) => {
    const vn = vnByYear.get(d.year);
    const totalPop = estimateUsTotalPopulation(d.year);
    const youngMenCount =
      d.youngMenPct !== null ? totalPop * (d.youngMenPct / 100) : null;

    const deployedPct =
      vn && vn.deployedInCountry !== null && youngMenCount && youngMenCount > 0
        ? (vn.deployedInCountry / youngMenCount) * 100
        : null;

    const returningPct =
      vn && vn.netReturningFromVietnam !== null && youngMenCount && youngMenCount > 0
        ? (vn.netReturningFromVietnam / youngMenCount) * 100
        : null;

    return {
      year: d.year,
      homicideRate: d.homicideRate,
      youngMenPct: d.youngMenPct,
      deployedPctOfYoungMen: deployedPct,
      returningPctOfYoungMen: returningPct,
      gallupMistakePct: vn?.gallupMistakePct ?? null,
      deployedRaw: vn?.deployedInCountry ?? null,
      returningRaw: vn?.netReturningFromVietnam ?? null,
      note: vn?.note,
    };
  });

  // Pack predictors into DataPoint slots so we reuse the verified OLS engine verbatim.
  // hivMortality slot => returningPctOfYoungMen; covidMortality slot => deployedPctOfYoungMen.
  const packedFull: DataPoint[] = rows
    .filter(
      (r) =>
        commonSet.has(r.year) &&
        r.homicideRate !== null &&
        r.youngMenPct !== null &&
        r.returningPctOfYoungMen !== null &&
        r.deployedPctOfYoungMen !== null
    )
    .map((r) => ({
      year: r.year,
      homicideRate: r.homicideRate,
      youngMenPct: r.youngMenPct,
      hivMortality: r.returningPctOfYoungMen,
      covidMortality: r.deployedPctOfYoungMen,
    }));

  const demoFull = fitOls(packedFull, ['youngMen']);
  const demoPlusReturningFull = fitOls(packedFull, ['youngMen', 'hiv']);
  const demoPlusDeployedFull = fitOls(packedFull, ['youngMen', 'covid']);

  const packedPostwar = packedFull.filter((r) => r.year >= 1950 && r.year <= 1980);
  const demoPostwar = fitOls(packedPostwar, ['youngMen']);
  const demoPlusReturningPostwar = fitOls(packedPostwar, ['youngMen', 'hiv']);

  const gallupPollYearsCount = rows.filter((r) => r.gallupMistakePct !== null).length;

  return {
    rows,
    fullSampleN: packedFull.length,
    demoFull,
    demoPlusReturningFull,
    demoPlusDeployedFull,
    deltaReturningFull:
      demoFull && demoPlusReturningFull
        ? demoPlusReturningFull.rSquared - demoFull.rSquared
        : null,
    postwarN: packedPostwar.length,
    demoPostwar,
    demoPlusReturningPostwar,
    deltaReturningPostwar:
      demoPostwar && demoPlusReturningPostwar
        ? demoPlusReturningPostwar.rSquared - demoPostwar.rSquared
        : null,
    gallupPollYearsCount,
  };
}
