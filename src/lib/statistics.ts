import {
  CoefficientEstimate,
  DataPoint,
  FirstDifferenceResult,
  NestedModelComparison,
  OlsResult,
  PredictorKey,
} from '../types/data';

const PREDICTOR_LABELS: Record<PredictorKey, string> = {
  youngMen: 'Males aged 15–29 (%)',
  hiv: 'HIV/AIDS mortality (per 100k)',
  covid: 'COVID-19 mortality (per 100k)',
};

function getPredictorValue(point: DataPoint, key: PredictorKey): number | null {
  if (key === 'youngMen') return point.youngMenPct;
  if (key === 'hiv') return point.hivMortality;
  return point.covidMortality;
}

/**
 * Invert an n×n matrix via Gauss-Jordan elimination with partial pivoting.
 * Returns null if the matrix is singular or ill-conditioned.
 */
function invertMatrix(matrix: number[][]): number[][] | null {
  const n = matrix.length;
  const aug = matrix.map((row, i) => {
    const id = Array(n).fill(0);
    id[i] = 1;
    return [...row.map((v) => v), ...id];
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
    if (maxAbs < 1e-12) {
      return null;
    }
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

/**
 * Accurate two-tailed 95% Student-t critical value lookup with interpolation
 * for standard academic degrees of freedom.
 */
export function getTCritical95(df: number): number {
  if (df <= 0) return 12.706;
  const table: Array<[number, number]> = [
    [1, 12.706],
    [2, 4.303],
    [3, 3.182],
    [4, 2.776],
    [5, 2.571],
    [6, 2.447],
    [7, 2.365],
    [8, 2.306],
    [9, 2.262],
    [10, 2.228],
    [12, 2.179],
    [15, 2.131],
    [20, 2.086],
    [25, 2.060],
    [30, 2.042],
    [40, 2.021],
    [50, 2.009],
    [60, 2.000],
    [80, 1.990],
    [100, 1.984],
    [120, 1.980],
    [1000, 1.962],
  ];
  if (df >= 1000) return 1.96;
  for (let i = 0; i < table.length - 1; i++) {
    const [df1, t1] = table[i];
    const [df2, t2] = table[i + 1];
    if (df === df1) return t1;
    if (df === df2) return t2;
    if (df > df1 && df < df2) {
      const ratio = (df - df1) / (df2 - df1);
      return t1 + ratio * (t2 - t1);
    }
  }
  return 1.96;
}

/**
 * Rough two-tailed p-value band from |t| and df using standard critical thresholds.
 */
function approxPValueLabel(absT: number, df: number): string {
  if (!Number.isFinite(absT)) return '—';
  // Asymptotic normal tail thresholds slightly inflated for small df
  const smallDfScale = df > 0 && df < 30 ? getTCritical95(df) / 1.96 : 1;
  if (absT >= 3.291 * smallDfScale) return '< 0.001';
  if (absT >= 2.576 * smallDfScale) return '< 0.01';
  if (absT >= 1.96 * smallDfScale) return '< 0.05';
  if (absT >= 1.645 * smallDfScale) return '< 0.10';
  return '≥ 0.10';
}

/**
 * Formats contiguous spans of years (e.g., "1950–1980, 1987–2023").
 */
export function formatYearRanges(years: number[]): string {
  if (years.length === 0) return 'No complete years';
  const sorted = [...years].sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === prev + 1) {
      prev = sorted[i];
    } else {
      ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
      start = sorted[i];
      prev = sorted[i];
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
  return ranges.join(', ');
}

/**
 * Fit an ordinary least squares (OLS) regression with intercept on the provided
 * sample rows. Requires at least p + 2 observations for inference.
 */
export function fitOls(
  rows: DataPoint[],
  predictors: PredictorKey[]
): OlsResult | null {
  const validRows = rows.filter((r) => {
    if (r.homicideRate === null || !Number.isFinite(r.homicideRate)) return false;
    return predictors.every((p) => {
      const v = getPredictorValue(r, p);
      return v !== null && Number.isFinite(v);
    });
  });

  const n = validRows.length;
  const k = predictors.length; // number of slopes
  const pCols = k + 1; // including intercept

  if (n <= pCols) return null;

  const y = validRows.map((r) => r.homicideRate as number);
  const X = validRows.map((r) => [
    1,
    ...predictors.map((p) => getPredictorValue(r, p) as number),
  ]);

  // Build X'X and X'y
  const xtx: number[][] = Array.from({ length: pCols }, () =>
    Array(pCols).fill(0)
  );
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

  const yMean = y.reduce((sum, val) => sum + val, 0) / n;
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
    fittedByYear[validRows[i].year] = yHat;
    residualByYear[validRows[i].year] = err;
  }

  const dfResidual = n - pCols;
  const s2 = sse / dfResidual;
  const rmse = Math.sqrt(s2);
  const rSquared = sst > 0 ? Math.max(0, 1 - sse / sst) : 0;
  const adjRSquared =
    sst > 0 ? 1 - (sse / dfResidual) / (sst / (n - 1)) : 0;

  const tCrit95 = getTCritical95(dfResidual);

  const coefficients: CoefficientEstimate[] = [
    {
      key: 'intercept',
      label: 'Intercept',
      estimate: beta[0],
      stdError: Math.sqrt(Math.max(0, s2 * xtxInv[0][0])),
      tStat:
        s2 * xtxInv[0][0] > 0
          ? beta[0] / Math.sqrt(s2 * xtxInv[0][0])
          : 0,
      ciLow: beta[0] - tCrit95 * Math.sqrt(Math.max(0, s2 * xtxInv[0][0])),
      ciHigh: beta[0] + tCrit95 * Math.sqrt(Math.max(0, s2 * xtxInv[0][0])),
      pApprox: approxPValueLabel(
        s2 * xtxInv[0][0] > 0
          ? Math.abs(beta[0] / Math.sqrt(s2 * xtxInv[0][0]))
          : 0,
        dfResidual
      ),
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
        pApprox: approxPValueLabel(Math.abs(tStat), dfResidual),
      };
    }),
  ];

  const years = validRows.map((r) => r.year);

  return {
    predictors,
    n,
    years,
    periodLabel: formatYearRanges(years),
    rSquared,
    adjRSquared,
    rmse,
    sse,
    sst,
    yMean,
    dfModel: k,
    dfResidual,
    coefficients,
    fittedByYear,
    residualByYear,
    tCrit95,
  };
}

/**
 * First-difference robustness regression:
 * Δ(homicide_t) = α + β₁ Δ(youngMen_t) + β₂ Δ(hiv_t) + β₃ Δ(covid_t) + ε_t
 * Computed strictly on consecutive observed calendar years (year_t - year_{t-1} === 1).
 */
export function fitFirstDifference(
  rows: DataPoint[],
  predictors: PredictorKey[]
): FirstDifferenceResult | null {
  if (predictors.length === 0) return null;

  const sorted = [...rows]
    .filter(
      (r) =>
        r.homicideRate !== null &&
        Number.isFinite(r.homicideRate) &&
        predictors.every((p) => {
          const v = getPredictorValue(r, p);
          return v !== null && Number.isFinite(v);
        })
    )
    .sort((a, b) => a.year - b.year);

  const diffRows: DataPoint[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (curr.year !== prev.year + 1) continue;
    diffRows.push({
      year: curr.year,
      homicideRate: (curr.homicideRate as number) - (prev.homicideRate as number),
      youngMenPct:
        curr.youngMenPct !== null && prev.youngMenPct !== null
          ? curr.youngMenPct - prev.youngMenPct
          : null,
      hivMortality:
        curr.hivMortality !== null && prev.hivMortality !== null
          ? curr.hivMortality - prev.hivMortality
          : null,
      covidMortality:
        curr.covidMortality !== null && prev.covidMortality !== null
          ? curr.covidMortality - prev.covidMortality
          : null,
    });
  }

  const res = fitOls(diffRows, predictors);
  if (!res) return null;

  return {
    n: res.n,
    rSquared: res.rSquared,
    adjRSquared: res.adjRSquared,
    coefficients: res.coefficients.map((c) => ({
      ...c,
      label: c.key === 'intercept' ? 'Intercept (drift)' : `Δ ${c.label}`,
    })),
    consecutivePairsCount: diffRows.length,
  };
}

/**
 * Computes all nested OLS models strictly on the IDENTICAL set of complete
 * observation years where homicide, young men %, HIV mortality, and COVID-19
 * mortality are all present (non-null).
 */
export function computeNestedComparison(data: DataPoint[]): NestedModelComparison {
  const commonRows = data
    .filter(
      (r) =>
        r.homicideRate !== null &&
        r.youngMenPct !== null &&
        r.hivMortality !== null &&
        r.covidMortality !== null &&
        Number.isFinite(r.homicideRate) &&
        Number.isFinite(r.youngMenPct) &&
        Number.isFinite(r.hivMortality) &&
        Number.isFinite(r.covidMortality)
    )
    .sort((a, b) => a.year - b.year);

  const years = commonRows.map((r) => r.year);
  const demoOnly = fitOls(commonRows, ['youngMen']);
  const demoAndHiv = fitOls(commonRows, ['youngMen', 'hiv']);
  const demoAndCovid = fitOls(commonRows, ['youngMen', 'covid']);
  const fullThree = fitOls(commonRows, ['youngMen', 'hiv', 'covid']);
  const firstDiffFull = fitFirstDifference(commonRows, ['youngMen', 'hiv', 'covid']);

  return {
    commonSampleYears: years,
    commonSampleLabel: formatYearRanges(years),
    commonSampleN: commonRows.length,
    demoOnly,
    demoAndHiv,
    demoAndCovid,
    fullThree,
    firstDiffFull,
    deltaHiv:
      demoOnly && demoAndHiv ? demoAndHiv.rSquared - demoOnly.rSquared : null,
    deltaCovid:
      demoOnly && demoAndCovid ? demoAndCovid.rSquared - demoOnly.rSquared : null,
    deltaBoth:
      demoOnly && fullThree ? fullThree.rSquared - demoOnly.rSquared : null,
    deltaCovidGivenHiv:
      demoAndHiv && fullThree ? fullThree.rSquared - demoAndHiv.rSquared : null,
    deltaHivGivenCovid:
      demoAndCovid && fullThree ? fullThree.rSquared - demoAndCovid.rSquared : null,
  };
}

/**
 * Fits an interactive custom model based on whichever predictor switches are active.
 * Always evaluates on the common sample if available so nested comparisons remain fair;
 * falls back to all available observations for that subset only if full common sample is empty.
 */
export function fitInteractiveModel(
  data: DataPoint[],
  activePredictors: PredictorKey[],
  commonSampleYears: number[]
): OlsResult | null {
  if (activePredictors.length === 0) return null;
  const commonSet = new Set(commonSampleYears);
  const restricted =
    commonSampleYears.length >= activePredictors.length + 2
      ? data.filter((d) => commonSet.has(d.year))
      : data;
  return fitOls(restricted, activePredictors);
}

/**
 * Simple mean-only baseline when no predictors are toggled on.
 */
export function computeMeanBaseline(data: DataPoint[], commonSampleYears: number[]): Record<number, number> {
  const commonSet = new Set(commonSampleYears);
  const subset = data.filter(
    (d) =>
      d.homicideRate !== null &&
      (commonSampleYears.length === 0 || commonSet.has(d.year))
  );
  if (subset.length === 0) return {};
  const mean =
    subset.reduce((s, d) => s + (d.homicideRate as number), 0) / subset.length;
  const map: Record<number, number> = {};
  for (const row of subset) {
    map[row.year] = mean;
  }
  return map;
}

export function formatPct(val: number | null, digits = 1): string {
  if (val === null || !Number.isFinite(val)) return '—';
  return `${(val * 100).toFixed(digits)}%`;
}

export function formatNum(val: number | null, digits = 2): string {
  if (val === null || !Number.isFinite(val)) return '—';
  return val.toFixed(digits);
}
