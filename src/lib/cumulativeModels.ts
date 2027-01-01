import { DataPoint, JurisdictionId } from '../types/data';
import { formatYearRanges, getTCritical95 } from './statistics';
import { VietnamDerivedRow } from './vietnamStats';

export type LayeredPredictorKey = 'youngMen' | 'vietnamReturning' | 'hiv' | 'covid';

export type EssayStageId = 'actual' | 'demo' | 'vietnam' | 'hiv' | 'covid';

export interface UnifiedDataRow {
  year: number;
  homicideRate: number | null;
  youngMenPct: number | null;
  /** DoD net returning personnel (drawdown) as % of U.S. males aged 15–29 (U.S. only) */
  vietnamReturningPct: number | null;
  vietnamReturningRaw: number | null;
  vietnamDeployedRaw: number | null;
  hivMortality: number | null;
  covidMortality: number | null;
  gallupMistakePct: number | null;
  homicideSource?: DataPoint['homicideSource'];
  covidSource?: DataPoint['covidSource'];
  note?: string;
}

export interface GenericCoefficient {
  key: 'intercept' | LayeredPredictorKey;
  label: string;
  estimate: number;
  stdError: number;
  tStat: number;
  ciLow: number;
  ciHigh: number;
}

export interface CumulativeOlsResult {
  predictors: LayeredPredictorKey[];
  n: number;
  years: number[];
  periodLabel: string;
  rSquared: number;
  adjRSquared: number;
  rmse: number;
  coefficients: GenericCoefficient[];
  fittedByYear: Record<number, number>;
  residualByYear: Record<number, number>;
}

export interface SeriesMinMax {
  min: number;
  max: number;
}

export interface CumulativeSuite {
  jurisdictionId: JurisdictionId;
  hasVietnamSeries: boolean;
  rows: UnifiedDataRow[];
  commonSampleYears: number[];
  commonSampleLabel: string;
  commonSampleN: number;
  bounds: {
    homicide: SeriesMinMax | null;
    youngMen: SeriesMinMax | null;
    vietnamReturning: SeriesMinMax | null;
    hiv: SeriesMinMax | null;
    covid: SeriesMinMax | null;
  };
  models: {
    demo: CumulativeOlsResult | null;
    vietnam: CumulativeOlsResult | null;
    hiv: CumulativeOlsResult | null;
    covid: CumulativeOlsResult | null;
  };
  /** Incremental R² relative to the immediately preceding stage on identical observation years */
  deltaR2: {
    vietnamOverDemo: number | null;
    hivOverPrev: number | null;
    covidOverPrev: number | null;
    fullOverDemo: number | null;
  };
  /** Postwar sensitivity regression (1950–1980, U.S. only) */
  postwarDemo: CumulativeOlsResult | null;
  postwarDemoPlusVietnam: CumulativeOlsResult | null;
  postwarDeltaVietnam: number | null;
}

const PREDICTOR_LABELS: Record<LayeredPredictorKey, string> = {
  youngMen: 'Men aged 15–29 (%)',
  vietnamReturning: 'Vietnam returning personnel (% of men 15–29)',
  hiv: 'HIV/AIDS mortality (per 100k)',
  covid: 'COVID-19 mortality (per 100k)',
};

function getVal(row: UnifiedDataRow, key: LayeredPredictorKey): number | null {
  switch (key) {
    case 'youngMen':
      return row.youngMenPct;
    case 'vietnamReturning':
      return row.vietnamReturningPct;
    case 'hiv':
      return row.hivMortality;
    case 'covid':
      return row.covidMortality;
  }
}

function invertMatrix(matrix: number[][]): number[][] | null {
  const n = matrix.length;
  const aug = matrix.map((row, i) => {
    const id = Array(n).fill(0);
    id[i] = 1;
    return [...row, ...id];
  });

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(aug[col][col]);
    for (let row = col + 1; row < n; row++) {
      const val = Math.abs(aug[row][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = row;
      }
    }
    if (maxAbs < 1e-12) return null;
    if (pivotRow !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = tmp;
    }

    const pivot = aug[col][col];
    for (let j = 0; j < 2 * n; j++) {
      aug[col][j] /= pivot;
    }

    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = aug[row][col];
      for (let j = 0; j < 2 * n; j++) {
        aug[row][j] -= factor * aug[col][j];
      }
    }
  }

  return aug.map((row) => row.slice(n));
}

export function fitCumulativeOls(
  rows: UnifiedDataRow[],
  predictors: LayeredPredictorKey[]
): CumulativeOlsResult | null {
  const valid = rows.filter((r) => {
    if (r.homicideRate === null || !Number.isFinite(r.homicideRate)) return false;
    return predictors.every((p) => {
      const v = getVal(r, p);
      return v !== null && Number.isFinite(v);
    });
  });

  const n = valid.length;
  const k = predictors.length;
  const pCols = k + 1;
  if (n <= pCols) return null;

  const y = valid.map((r) => r.homicideRate as number);
  const X = valid.map((r) => [1, ...predictors.map((p) => getVal(r, p) as number)]);

  const xtx: number[][] = Array.from({ length: pCols }, () => Array(pCols).fill(0));
  const xty: number[] = Array(pCols).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < pCols; j++) {
      xty[j] += X[i][j] * y[i];
      for (let m = 0; m < pCols; m++) {
        xtx[j][m] += X[i][j] * X[i][m];
      }
    }
  }

  const xtxInv = invertMatrix(xtx);
  if (!xtxInv) return null;

  const beta = Array(pCols).fill(0);
  for (let j = 0; j < pCols; j++) {
    for (let m = 0; m < pCols; m++) {
      beta[j] += xtxInv[j][m] * xty[m];
    }
  }

  const yMean = y.reduce((s, v) => s + v, 0) / n;
  let sse = 0;
  let sst = 0;
  const fittedByYear: Record<number, number> = {};
  const residualByYear: Record<number, number> = {};

  for (let i = 0; i < n; i++) {
    let yHat = 0;
    for (let j = 0; j < pCols; j++) {
      yHat += X[i][j] * beta[j];
    }
    const err = y[i] - yHat;
    sse += err * err;
    sst += (y[i] - yMean) * (y[i] - yMean);
    fittedByYear[valid[i].year] = yHat;
    residualByYear[valid[i].year] = err;
  }

  const dfResidual = n - pCols;
  const s2 = sse / dfResidual;
  const rmse = Math.sqrt(s2);
  const rSquared = sst > 0 ? Math.max(0, 1 - sse / sst) : 0;
  const adjRSquared = sst > 0 ? 1 - (sse / dfResidual) / (sst / (n - 1)) : 0;
  const tCrit95 = getTCritical95(dfResidual);

  const coefficients: GenericCoefficient[] = [
    {
      key: 'intercept',
      label: 'Intercept',
      estimate: beta[0],
      stdError: Math.sqrt(Math.max(0, s2 * xtxInv[0][0])),
      tStat: s2 * xtxInv[0][0] > 0 ? beta[0] / Math.sqrt(s2 * xtxInv[0][0]) : 0,
      ciLow: beta[0] - tCrit95 * Math.sqrt(Math.max(0, s2 * xtxInv[0][0])),
      ciHigh: beta[0] + tCrit95 * Math.sqrt(Math.max(0, s2 * xtxInv[0][0])),
    },
    ...predictors.map((pred, idx) => {
      const col = idx + 1;
      const se = Math.sqrt(Math.max(0, s2 * xtxInv[col][col]));
      const tStat = se > 0 ? beta[col] / se : 0;
      return {
        key: pred,
        label: PREDICTOR_LABELS[pred],
        estimate: beta[col],
        stdError: se,
        tStat,
        ciLow: beta[col] - tCrit95 * se,
        ciHigh: beta[col] + tCrit95 * se,
      };
    }),
  ];

  const years = valid.map((r) => r.year);

  return {
    predictors,
    n,
    years,
    periodLabel: formatYearRanges(years),
    rSquared,
    adjRSquared,
    rmse,
    coefficients,
    fittedByYear,
    residualByYear,
  };
}

function computeMinMax(values: Array<number | null>): SeriesMinMax | null {
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v === null || !Number.isFinite(v)) continue;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) return null;
  return { min, max };
}

export function buildCumulativeSuite(
  jurisdictionId: JurisdictionId,
  data: DataPoint[],
  vietnamRows: VietnamDerivedRow[]
): CumulativeSuite {
  const hasVietnamSeries = jurisdictionId === 'us';
  const vnMap = new Map(vietnamRows.map((v) => [v.year, v]));

  const rows: UnifiedDataRow[] = [...data]
    .sort((a, b) => a.year - b.year)
    .map((d) => {
      const vn = hasVietnamSeries ? vnMap.get(d.year) : undefined;
      return {
        year: d.year,
        homicideRate: d.homicideRate,
        youngMenPct: d.youngMenPct,
        vietnamReturningPct: vn?.returningPctOfYoungMen ?? null,
        vietnamReturningRaw: vn?.returningRaw ?? null,
        vietnamDeployedRaw: vn?.deployedRaw ?? null,
        hivMortality: d.hivMortality,
        covidMortality: d.covidMortality,
        gallupMistakePct: vn?.gallupMistakePct ?? null,
        homicideSource: d.homicideSource,
        covidSource: d.covidSource,
        note: d.note ?? vn?.note,
      };
    });

  // Strict common sample where homicide and EVERY active predictor for this jurisdiction are non-null
  const commonRows = rows.filter((r) => {
    if (
      r.homicideRate === null ||
      r.youngMenPct === null ||
      r.hivMortality === null ||
      r.covidMortality === null
    ) {
      return false;
    }
    if (hasVietnamSeries && r.vietnamReturningPct === null) {
      return false;
    }
    return true;
  });

  const commonSampleYears = commonRows.map((r) => r.year);

  const demo = fitCumulativeOls(commonRows, ['youngMen']);
  const vietnam = hasVietnamSeries
    ? fitCumulativeOls(commonRows, ['youngMen', 'vietnamReturning'])
    : null;
  const hiv = hasVietnamSeries
    ? fitCumulativeOls(commonRows, ['youngMen', 'vietnamReturning', 'hiv'])
    : fitCumulativeOls(commonRows, ['youngMen', 'hiv']);
  const covid = hasVietnamSeries
    ? fitCumulativeOls(commonRows, ['youngMen', 'vietnamReturning', 'hiv', 'covid'])
    : fitCumulativeOls(commonRows, ['youngMen', 'hiv', 'covid']);

  const postwarRows = hasVietnamSeries
    ? commonRows.filter((r) => r.year >= 1950 && r.year <= 1980)
    : [];
  const postwarDemo = hasVietnamSeries ? fitCumulativeOls(postwarRows, ['youngMen']) : null;
  const postwarDemoPlusVietnam = hasVietnamSeries
    ? fitCumulativeOls(postwarRows, ['youngMen', 'vietnamReturning'])
    : null;

  const prevBeforeHiv = hasVietnamSeries ? vietnam : demo;

  return {
    jurisdictionId,
    hasVietnamSeries,
    rows,
    commonSampleYears,
    commonSampleLabel: formatYearRanges(commonSampleYears),
    commonSampleN: commonRows.length,
    bounds: {
      homicide: computeMinMax(rows.map((r) => r.homicideRate)),
      youngMen: computeMinMax(rows.map((r) => r.youngMenPct)),
      vietnamReturning: hasVietnamSeries
        ? computeMinMax(rows.map((r) => r.vietnamReturningPct))
        : null,
      hiv: computeMinMax(rows.map((r) => r.hivMortality)),
      covid: computeMinMax(rows.map((r) => r.covidMortality)),
    },
    models: {
      demo,
      vietnam,
      hiv,
      covid,
    },
    deltaR2: {
      vietnamOverDemo: demo && vietnam ? vietnam.rSquared - demo.rSquared : null,
      hivOverPrev: prevBeforeHiv && hiv ? hiv.rSquared - prevBeforeHiv.rSquared : null,
      covidOverPrev: hiv && covid ? covid.rSquared - hiv.rSquared : null,
      fullOverDemo: demo && covid ? covid.rSquared - demo.rSquared : null,
    },
    postwarDemo,
    postwarDemoPlusVietnam,
    postwarDeltaVietnam:
      postwarDemo && postwarDemoPlusVietnam
        ? postwarDemoPlusVietnam.rSquared - postwarDemo.rSquared
        : null,
  };
}
