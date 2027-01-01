import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CumulativeOlsResult,
  CumulativeSuite,
  EssayStageId,
  SeriesMinMax,
} from '../lib/cumulativeModels';
import { formatPct } from '../lib/statistics';

type SeriesKey =
  | 'homicide'
  | 'fitted'
  | 'youngMen'
  | 'vietnamReturning'
  | 'hiv'
  | 'covid';

export const LAYER_COLORS: Record<SeriesKey, string> = {
  homicide: '#141413',
  fitted: '#5B3782',
  youngMen: '#1D4E89',
  vietnamReturning: '#2A6F62',
  hiv: '#C2591A',
  covid: '#A6262C',
};

interface ProgressiveLayeredChartProps {
  stage: EssayStageId;
  jurisdictionName: string;
  suite: CumulativeSuite;
  homDomainMax: number;
  selectedYear: number;
  onSelectYear: (year: number) => void;
  onOpenAppendixImport?: () => void;
}

function getStageSeries(stage: EssayStageId, hasVietnam: boolean): SeriesKey[] {
  switch (stage) {
    case 'actual':
      return ['homicide'];
    case 'demo':
      return ['homicide', 'fitted', 'youngMen'];
    case 'vietnam':
      return hasVietnam
        ? ['homicide', 'fitted', 'youngMen', 'vietnamReturning']
        : ['homicide', 'fitted', 'youngMen'];
    case 'hiv':
      return hasVietnam
        ? ['homicide', 'fitted', 'youngMen', 'vietnamReturning', 'hiv']
        : ['homicide', 'fitted', 'youngMen', 'hiv'];
    case 'covid':
      return hasVietnam
        ? ['homicide', 'fitted', 'youngMen', 'vietnamReturning', 'hiv', 'covid']
        : ['homicide', 'fitted', 'youngMen', 'hiv', 'covid'];
  }
}

function getNewestPredictorKey(stage: EssayStageId): SeriesKey | null {
  if (stage === 'demo') return 'youngMen';
  if (stage === 'vietnam') return 'vietnamReturning';
  if (stage === 'hiv') return 'hiv';
  if (stage === 'covid') return 'covid';
  return null;
}

function getStageModel(
  stage: EssayStageId,
  suite: CumulativeSuite
): CumulativeOlsResult | null {
  if (stage === 'demo') return suite.models.demo;
  if (stage === 'vietnam') return suite.hasVietnamSeries ? suite.models.vietnam : suite.models.demo;
  if (stage === 'hiv') return suite.models.hiv;
  if (stage === 'covid') return suite.models.covid;
  return null;
}

function buildSegments(
  rows: Array<{ year: number; value: number | null }>
): Array<Array<{ year: number; value: number }>> {
  const segs: Array<Array<{ year: number; value: number }>> = [];
  let curr: Array<{ year: number; value: number }> = [];
  let prevYear: number | null = null;
  for (const r of rows) {
    if (r.value === null || !Number.isFinite(r.value)) {
      if (curr.length > 0) {
        segs.push(curr);
        curr = [];
      }
      prevYear = null;
      continue;
    }
    if (prevYear !== null && r.year !== prevYear + 1) {
      if (curr.length > 0) {
        segs.push(curr);
        curr = [];
      }
    }
    curr.push({ year: r.year, value: r.value });
    prevYear = r.year;
  }
  if (curr.length > 0) segs.push(curr);
  return segs;
}

function toPath(
  segs: Array<Array<{ year: number; value: number }>>,
  xScale: (yr: number) => number,
  yScale: (v: number) => number
): string {
  const out: string[] = [];
  for (const seg of segs) {
    if (seg.length < 2) continue;
    seg.forEach((pt, idx) => {
      out.push(`${idx === 0 ? 'M' : 'L'}${xScale(pt.year).toFixed(2)},${yScale(pt.value).toFixed(2)}`);
    });
  }
  return out.join(' ');
}

function toAreaPath(
  seg: Array<{ year: number; value: number }>,
  xScale: (yr: number) => number,
  yScale: (v: number) => number,
  baseY: number
): string {
  if (seg.length < 2) return '';
  const startX = xScale(seg[0].year).toFixed(2);
  const endX = xScale(seg[seg.length - 1].year).toFixed(2);
  const pts = seg.map((pt) => `L${xScale(pt.year).toFixed(2)},${yScale(pt.value).toFixed(2)}`);
  return `M${startX},${baseY.toFixed(2)} ${pts.join(' ')} L${endX},${baseY.toFixed(2)} Z`;
}

function formatScaledBounds(key: SeriesKey, b: SeriesMinMax | null): string {
  if (!b) return '';
  if (key === 'youngMen') return `scaled ${b.min.toFixed(1)}%–${b.max.toFixed(1)}%`;
  if (key === 'vietnamReturning') return `scaled 0–${b.max.toFixed(2)}%`;
  if (key === 'hiv') return `scaled ${b.min.toFixed(0)}–${b.max.toFixed(1)}`;
  if (key === 'covid') return `scaled ${b.min.toFixed(0)}–${b.max.toFixed(1)}`;
  return '';
}

function getSeriesLabel(key: SeriesKey, stage: EssayStageId, hasVietnam: boolean): string {
  if (key === 'homicide') return 'Observed homicide';
  if (key === 'fitted') {
    if (stage === 'demo') return 'Fitted: demography';
    if (stage === 'vietnam') return hasVietnam ? 'Fitted: + Vietnam' : 'Fitted: demography';
    if (stage === 'hiv') return hasVietnam ? 'Fitted: + HIV/AIDS' : 'Fitted: demo + HIV';
    if (stage === 'covid') return hasVietnam ? 'Fitted: complete model' : 'Fitted: 3-predictor model';
    return 'Fitted model';
  }
  if (key === 'youngMen') return 'Men aged 15–29';
  if (key === 'vietnamReturning') return 'Vietnam drawdown';
  if (key === 'hiv') return 'HIV/AIDS mortality';
  return 'COVID-19 mortality';
}

export function ProgressiveLayeredChart({
  stage,
  jurisdictionName,
  suite,
  homDomainMax,
  selectedYear,
  onSelectYear,
  onOpenAppendixImport,
}: ProgressiveLayeredChartProps) {
  const availableSeries = useMemo(
    () => getStageSeries(stage, suite.hasVietnamSeries),
    [stage, suite.hasVietnamSeries]
  );

  // Per-section legend visibility state (defaults to every curve introduced up to this stage visible)
  const [hidden, setHidden] = useState<Partial<Record<SeriesKey, boolean>>>({});

  // Responsive SVG measurement
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(740);
  const draggingRef = useRef(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const w = Math.floor(el.getBoundingClientRect().width);
      if (w > 180) setWidth(w);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isCompact = width < 520;
  const padLeft = isCompact ? 28 : 34;
  const padRight = isCompact ? 10 : 14;
  const plotW = Math.max(140, width - padLeft - padRight);
  const chartH = isCompact ? 236 : 276;
  const padTop = 18;
  const padBottom = 26;
  const plotH = chartH - padTop - padBottom;

  const { minYear, maxYear } = useMemo(() => {
    if (suite.rows.length === 0) return { minYear: 1950, maxYear: 2024 };
    return {
      minYear: suite.rows[0].year,
      maxYear: suite.rows[suite.rows.length - 1].year,
    };
  }, [suite.rows]);

  const xScale = useCallback(
    (year: number) => {
      const span = Math.max(1, maxYear - minYear);
      return padLeft + ((year - minYear) / span) * plotW;
    },
    [padLeft, plotW, minYear, maxYear]
  );

  // Primary vertical axis: homicide rate per 100,000 (shared by observed + fitted curve)
  const yHom = useCallback(
    (val: number) => padTop + plotH - (val / homDomainMax) * plotH,
    [padTop, plotH, homDomainMax]
  );

  // Independent linear min–max scaling for explanatory variables (no overlapping Y-axes)
  const makeNormScale = useCallback(
    (bounds: SeriesMinMax | null) => {
      return (val: number) => {
        if (!bounds || bounds.max <= bounds.min) return padTop + plotH * 0.5;
        const norm = (val - bounds.min) / (bounds.max - bounds.min);
        const usableH = plotH * 0.86;
        const baseLine = padTop + plotH - 3;
        return baseLine - norm * usableH;
      };
    },
    [padTop, plotH]
  );

  const yYoungMen = useMemo(() => makeNormScale(suite.bounds.youngMen), [makeNormScale, suite.bounds.youngMen]);
  const yVietnam = useMemo(() => makeNormScale(suite.bounds.vietnamReturning), [makeNormScale, suite.bounds.vietnamReturning]);
  const yHiv = useMemo(() => makeNormScale(suite.bounds.hiv), [makeNormScale, suite.bounds.hiv]);
  const yCovid = useMemo(() => makeNormScale(suite.bounds.covid), [makeNormScale, suite.bounds.covid]);

  const activeModel = useMemo(() => getStageModel(stage, suite), [stage, suite]);
  const newestKey = getNewestPredictorKey(stage);

  const clampedYear = Math.max(minYear, Math.min(maxYear, selectedYear));
  const selectedRow = useMemo(() => {
    if (suite.rows.length === 0) return null;
    const exact = suite.rows.find((r) => r.year === clampedYear);
    if (exact) return exact;
    return suite.rows.reduce((best, r) =>
      Math.abs(r.year - clampedYear) < Math.abs(best.year - clampedYear) ? r : best
    );
  }, [suite.rows, clampedYear]);

  const cursorX = selectedRow ? xScale(selectedRow.year) : xScale(clampedYear);

  const clientXToYear = useCallback(
    (clientX: number, targetEl: Element) => {
      const rect = targetEl.getBoundingClientRect();
      const relX = clientX - rect.left - padLeft;
      const ratio = Math.max(0, Math.min(1, relX / plotW));
      const approx = Math.round(minYear + ratio * (maxYear - minYear));
      // Snap to nearest observed year row if dataset has gaps (e.g., state benchmarks)
      if (suite.rows.length === 0) return approx;
      return suite.rows.reduce((best, r) =>
        Math.abs(r.year - approx) < Math.abs(best.year - approx) ? r : best
      ).year;
    },
    [padLeft, plotW, minYear, maxYear, suite.rows]
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    onSelectYear(clientXToYear(e.clientX, e.currentTarget));
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingRef.current || e.pointerType === 'mouse') {
      onSelectYear(clientXToYear(e.clientX, e.currentTarget));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const segs = useMemo(
    () => ({
      homicide: buildSegments(suite.rows.map((r) => ({ year: r.year, value: r.homicideRate }))),
      fitted: activeModel
        ? buildSegments(
            suite.rows.map((r) => ({
              year: r.year,
              value: activeModel.fittedByYear[r.year] ?? null,
            }))
          )
        : [],
      youngMen: buildSegments(suite.rows.map((r) => ({ year: r.year, value: r.youngMenPct }))),
      vietnamReturning: buildSegments(
        suite.rows.map((r) => ({ year: r.year, value: r.vietnamReturningPct }))
      ),
      hiv: buildSegments(suite.rows.map((r) => ({ year: r.year, value: r.hivMortality }))),
      covid: buildSegments(suite.rows.map((r) => ({ year: r.year, value: r.covidMortality }))),
    }),
    [suite.rows, activeModel]
  );

  const hasAnyPredictors = suite.bounds.youngMen !== null;
  const isVisible = (k: SeriesKey) => availableSeries.includes(k) && !hidden[k];

  const yTicks = useMemo(() => {
    const step = homDomainMax <= 14 ? 4 : homDomainMax <= 22 ? 5 : 10;
    const out: number[] = [];
    for (let v = 0; v <= homDomainMax; v += step) out.push(v);
    return out;
  }, [homDomainMax]);

  const xTicks = useMemo(() => {
    const span = maxYear - minYear;
    if (span >= 60) {
      return isCompact
        ? [1950, 1970, 1990, 2010, maxYear]
        : [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020, maxYear];
    }
    const candidates = [minYear, Math.round(minYear + span * 0.5), maxYear];
    return Array.from(new Set(candidates));
  }, [minYear, maxYear, isCompact]);

  const toggleSeries = (key: SeriesKey) => {
    setHidden((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Format crisp R² annotation strictly OUTSIDE the graph
  const varianceAnnotation = useMemo(() => {
    if (stage === 'actual') return null;
    if (!activeModel) {
      return (
        <span>
          Statistical model pending complete state predictor CSV.{' '}
          {onOpenAppendixImport && (
            <button
              type="button"
              onClick={onOpenAppendixImport}
              className="text-[#1D4E89] underline underline-offset-2 hover:text-[#1C1917]"
            >
              Import CSV
            </button>
          )}
        </span>
      );
    }

    const nText = `n = ${suite.commonSampleN} identical yrs`;
    if (stage === 'demo') {
      return (
        <>
          Variance explained ({nText}):{' '}
          <span className="text-[#5B3782] font-medium">{formatPct(activeModel.rSquared)}</span>.
        </>
      );
    }
    if (stage === 'vietnam') {
      if (!suite.hasVietnamSeries) {
        return (
          <>
            Demography only ({nText}):{' '}
            <span className="text-[#5B3782] font-medium">{formatPct(activeModel.rSquared)}</span>{' '}
            (annual Vietnam drawdown series is U.S.-only).
          </>
        );
      }
      const d = suite.deltaR2.vietnamOverDemo ?? 0;
      const pw = suite.postwarDeltaVietnam;
      return (
        <>
          Variance explained ({nText}):{' '}
          <span className="text-[#5B3782] font-medium">{formatPct(activeModel.rSquared)}</span>{' '}
          ({d >= 0 ? '+' : ''}
          {(d * 100).toFixed(1)} pts vs. demography
          {pw !== null ? `; 1950–1980 window: ${pw >= 0 ? '+' : ''}${(pw * 100).toFixed(1)} pts` : ''}
          ).
        </>
      );
    }
    if (stage === 'hiv') {
      const d = suite.deltaR2.hivOverPrev ?? 0;
      const prevLabel = suite.hasVietnamSeries ? 'demography + Vietnam' : 'demography';
      return (
        <>
          Variance explained ({nText}):{' '}
          <span className="text-[#5B3782] font-medium">{formatPct(activeModel.rSquared)}</span>{' '}
          ({d >= 0 ? '+' : ''}
          {(d * 100).toFixed(1)} pts vs. {prevLabel}).
        </>
      );
    }
    const dPrev = suite.deltaR2.covidOverPrev ?? 0;
    const dTotal = suite.deltaR2.fullOverDemo ?? 0;
    return (
      <>
        Variance explained ({nText}):{' '}
        <span className="text-[#5B3782] font-medium">{formatPct(activeModel.rSquared)}</span>{' '}
        ({dPrev >= 0 ? '+' : ''}
        {(dPrev * 100).toFixed(1)} pts from COVID-19 · {dTotal >= 0 ? '+' : ''}
        {(dTotal * 100).toFixed(1)} pts total over demography).
      </>
    );
  }, [stage, activeModel, suite, onOpenAppendixImport]);

  const showEarly70sBand = stage === 'vietnam' && suite.hasVietnamSeries;
  const showHivGapLabel =
    availableSeries.includes('hiv') &&
    !hidden.hiv &&
    suite.jurisdictionId === 'us' &&
    !isCompact;

  return (
    <div ref={containerRef} className="w-full select-none space-y-2">
      {/* Synchronized Interactive Tooltip Readout (original unscaled values & units) */}
      <div
        className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[11px] font-mono tabular-nums text-[#57524B] border-b border-[#E8E2D7] pb-1.5 min-h-[24px]"
        aria-live="polite"
      >
        <span className="text-[#1C1917] font-medium">
          {selectedRow ? selectedRow.year : clampedYear}
        </span>

        {isVisible('homicide') && (
          <span className="text-[#141413]">
            Hom:{' '}
            <strong>
              {selectedRow?.homicideRate !== null && selectedRow?.homicideRate !== undefined
                ? `${selectedRow.homicideRate.toFixed(1)}`
                : 'missing'}
            </strong>
            <span className="hidden sm:inline text-[#787166]">/100k</span>
          </span>
        )}

        {isVisible('fitted') && activeModel && (
          <span style={{ color: LAYER_COLORS.fitted }}>
            Fit:{' '}
            <strong>
              {selectedRow && activeModel.fittedByYear[selectedRow.year] !== undefined
                ? activeModel.fittedByYear[selectedRow.year].toFixed(1)
                : '—'}
            </strong>
          </span>
        )}

        {isVisible('youngMen') && (
          <span style={{ color: LAYER_COLORS.youngMen }}>
            Men:{' '}
            <strong>
              {selectedRow?.youngMenPct !== null && selectedRow?.youngMenPct !== undefined
                ? `${selectedRow.youngMenPct.toFixed(1)}%`
                : '—'}
            </strong>
          </span>
        )}

        {isVisible('vietnamReturning') && (
          <span style={{ color: LAYER_COLORS.vietnamReturning }}>
            VN ret:{' '}
            <strong>
              {selectedRow?.vietnamReturningPct !== null &&
              selectedRow?.vietnamReturningPct !== undefined
                ? `${selectedRow.vietnamReturningPct.toFixed(2)}%`
                : '—'}
            </strong>
            {selectedRow?.vietnamReturningRaw && selectedRow.vietnamReturningRaw > 0 ? (
              <span className="hidden sm:inline text-[#787166]">
                {' '}({selectedRow.vietnamReturningRaw.toLocaleString()})
              </span>
            ) : null}
          </span>
        )}

        {isVisible('hiv') && (
          <span style={{ color: LAYER_COLORS.hiv }}>
            HIV:{' '}
            <strong>
              {selectedRow?.hivMortality !== null && selectedRow?.hivMortality !== undefined
                ? `${selectedRow.hivMortality.toFixed(1)}`
                : 'unreported'}
            </strong>
          </span>
        )}

        {isVisible('covid') && (
          <span style={{ color: LAYER_COLORS.covid }}>
            COVID:{' '}
            <strong>
              {selectedRow?.covidMortality !== null && selectedRow?.covidMortality !== undefined
                ? `${selectedRow.covidMortality.toFixed(1)}`
                : '—'}
            </strong>
            {selectedRow?.covidSource === 'cdc_nchs_provisional' && (
              <span className="text-[#787166]"> (prov.)</span>
            )}
          </span>
        )}
      </div>

      {/* Single Combined Progressive SVG Chart */}
      <svg
        width={width}
        height={chartH}
        viewBox={`0 0 ${width} ${chartH}`}
        className="block touch-pan-y cursor-ew-resize"
        role="img"
        aria-label={`${jurisdictionName} homicide trends — ${stage} layered view`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Subtle early-1970s disturbance band in Section 3 */}
        {showEarly70sBand && (
          <g>
            <rect
              x={xScale(1970)}
              y={padTop}
              width={Math.max(4, xScale(1975) - xScale(1970))}
              height={plotH}
              fill={LAYER_COLORS.vietnamReturning}
              fillOpacity={0.075}
            />
            {!isCompact && (
              <text
                x={(xScale(1970) + xScale(1975)) / 2}
                y={padTop + 10}
                textAnchor="middle"
                fill={LAYER_COLORS.vietnamReturning}
                fontSize={9}
                fontFamily="Public Sans, sans-serif"
              >
                Early 1970s
              </text>
            )}
          </g>
        )}

        {/* Single primary left vertical axis: homicide rate per 100,000 */}
        {yTicks.map((val) => (
          <g key={val}>
            <line
              x1={padLeft}
              x2={padLeft + plotW}
              y1={yHom(val)}
              y2={yHom(val)}
              stroke={val === 0 ? '#C2BAA9' : '#E8E2D7'}
              strokeWidth={val === 0 ? 1 : 0.75}
            />
            <text
              x={padLeft - 6}
              y={yHom(val) + 3.5}
              textAnchor="end"
              fill="#787166"
              fontSize={9.5}
              fontFamily="IBM Plex Mono, monospace"
            >
              {val}
            </text>
          </g>
        ))}

        {/* Small axis unit tag */}
        <text
          x={padLeft}
          y={padTop - 5}
          textAnchor="start"
          fill="#787166"
          fontSize={isCompact ? 8.5 : 9}
          fontFamily="Public Sans, sans-serif"
        >
          {availableSeries.length > 1 && hasAnyPredictors
            ? isCompact
              ? 'Homicide/100k · predictors scaled min–max'
              : 'Homicides per 100,000 · explanatory curves scaled to own min–max'
            : 'Homicides per 100,000'}
        </text>

        {/* Subtle Vietnam returning personnel translucent silhouette (behind lines) */}
        {isVisible('vietnamReturning') &&
          segs.vietnamReturning.map((seg, i) => (
            <path
              key={`vn-area-${i}`}
              d={toAreaPath(seg, xScale, yVietnam, padTop + plotH - 3)}
              fill={LAYER_COLORS.vietnamReturning}
              fillOpacity={0.14}
              className={newestKey === 'vietnamReturning' ? 'layer-fade' : undefined}
            />
          ))}

        {/* Explanatory Layer: Men aged 15–29 (scaled min–max) */}
        {isVisible('youngMen') && (
          <path
            d={toPath(segs.youngMen, xScale, yYoungMen)}
            fill="none"
            stroke={LAYER_COLORS.youngMen}
            strokeWidth={1.6}
            strokeOpacity={stage === 'demo' ? 0.92 : 0.68}
            strokeLinejoin="round"
            strokeLinecap="round"
            pathLength={newestKey === 'youngMen' ? 1 : undefined}
            className={newestKey === 'youngMen' ? 'layer-draw' : undefined}
          />
        )}

        {/* Explanatory Layer: Vietnam returning personnel drawdown (scaled min–max) */}
        {isVisible('vietnamReturning') && (
          <path
            d={toPath(segs.vietnamReturning, xScale, yVietnam)}
            fill="none"
            stroke={LAYER_COLORS.vietnamReturning}
            strokeWidth={1.65}
            strokeOpacity={stage === 'vietnam' ? 0.95 : 0.72}
            strokeLinejoin="round"
            strokeLinecap="round"
            pathLength={newestKey === 'vietnamReturning' ? 1 : undefined}
            className={newestKey === 'vietnamReturning' ? 'layer-draw' : undefined}
          />
        )}

        {/* Explanatory Layer: HIV/AIDS mortality (scaled min–max; visibly broken 1981–1986) */}
        {isVisible('hiv') && (
          <g>
            <path
              d={toPath(segs.hiv, xScale, yHiv)}
              fill="none"
              stroke={LAYER_COLORS.hiv}
              strokeWidth={1.65}
              strokeOpacity={stage === 'hiv' ? 0.95 : 0.74}
              strokeLinejoin="round"
              strokeLinecap="round"
              pathLength={newestKey === 'hiv' ? 1 : undefined}
              className={newestKey === 'hiv' ? 'layer-draw' : undefined}
            />
            {showHivGapLabel && (
              <text
                x={(xScale(1981) + xScale(1987)) / 2}
                y={padTop + plotH - 8}
                textAnchor="middle"
                fill="#A39B8D"
                fontSize={8.5}
                fontFamily="Public Sans, sans-serif"
              >
                no code ’81–’86
              </text>
            )}
          </g>
        )}

        {/* Explanatory Layer: COVID-19 mortality (scaled min–max) */}
        {isVisible('covid') && (
          <path
            d={toPath(segs.covid, xScale, yCovid)}
            fill="none"
            stroke={LAYER_COLORS.covid}
            strokeWidth={1.75}
            strokeOpacity={0.95}
            strokeLinejoin="round"
            strokeLinecap="round"
            pathLength={newestKey === 'covid' ? 1 : undefined}
            className={newestKey === 'covid' ? 'layer-draw' : undefined}
          />
        )}

        {/* Cumulative Fitted Homicide Model (primary Y-axis, dashed plum) */}
        {isVisible('fitted') && activeModel && (
          <path
            d={toPath(segs.fitted, xScale, yHom)}
            fill="none"
            stroke={LAYER_COLORS.fitted}
            strokeWidth={2}
            strokeDasharray="5 3.5"
            strokeOpacity={0.92}
            strokeLinejoin="round"
            strokeLinecap="round"
            className="layer-fade"
          />
        )}

        {/* Observed Homicide Rate — ALWAYS most prominent (thick dark line on top) */}
        {isVisible('homicide') && (
          <g>
            <path
              d={toPath(segs.homicide, xScale, yHom)}
              fill="none"
              stroke={LAYER_COLORS.homicide}
              strokeWidth={2.75}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {/* Render discrete markers when dataset is sparse (e.g., state benchmarks) */}
            {suite.rows.length <= 24 &&
              suite.rows.map((r) =>
                r.homicideRate !== null ? (
                  <circle
                    key={`pt-${r.year}`}
                    cx={xScale(r.year)}
                    cy={yHom(r.homicideRate)}
                    r={2.4}
                    fill={LAYER_COLORS.homicide}
                  />
                ) : null
              )}
          </g>
        )}

        {/* Shared X-axis ticks */}
        {xTicks.map((yr) => (
          <text
            key={yr}
            x={xScale(yr)}
            y={chartH - 7}
            textAnchor={yr === minYear ? 'start' : yr === maxYear ? 'end' : 'middle'}
            fill="#787166"
            fontSize={9.5}
            fontFamily="IBM Plex Mono, monospace"
          >
            {yr}
          </text>
        ))}

        {/* Synchronized vertical year cursor */}
        <line
          x1={cursorX}
          x2={cursorX}
          y1={padTop}
          y2={padTop + plotH}
          stroke="#1C1917"
          strokeOpacity={0.34}
          strokeWidth={1}
          strokeDasharray="2 3"
        />

        {/* Subtle active-year dots on visible curves */}
        {selectedRow && isVisible('youngMen') && selectedRow.youngMenPct !== null && (
          <circle
            cx={cursorX}
            cy={yYoungMen(selectedRow.youngMenPct)}
            r={2.8}
            fill={LAYER_COLORS.youngMen}
            stroke="#FBF9F5"
            strokeWidth={1}
          />
        )}
        {selectedRow &&
          isVisible('vietnamReturning') &&
          selectedRow.vietnamReturningPct !== null && (
            <circle
              cx={cursorX}
              cy={yVietnam(selectedRow.vietnamReturningPct)}
              r={2.8}
              fill={LAYER_COLORS.vietnamReturning}
              stroke="#FBF9F5"
              strokeWidth={1}
            />
          )}
        {selectedRow && isVisible('hiv') && selectedRow.hivMortality !== null && (
          <circle
            cx={cursorX}
            cy={yHiv(selectedRow.hivMortality)}
            r={2.8}
            fill={LAYER_COLORS.hiv}
            stroke="#FBF9F5"
            strokeWidth={1}
          />
        )}
        {selectedRow && isVisible('covid') && selectedRow.covidMortality !== null && (
          <circle
            cx={cursorX}
            cy={yCovid(selectedRow.covidMortality)}
            r={2.8}
            fill={LAYER_COLORS.covid}
            stroke="#FBF9F5"
            strokeWidth={1}
          />
        )}
        {selectedRow &&
          isVisible('fitted') &&
          activeModel &&
          activeModel.fittedByYear[selectedRow.year] !== undefined && (
            <circle
              cx={cursorX}
              cy={yHom(activeModel.fittedByYear[selectedRow.year])}
              r={3.2}
              fill={LAYER_COLORS.fitted}
              stroke="#FBF9F5"
              strokeWidth={1.1}
            />
          )}
        {selectedRow && isVisible('homicide') && selectedRow.homicideRate !== null && (
          <circle
            cx={cursorX}
            cy={yHom(selectedRow.homicideRate)}
            r={4}
            fill={LAYER_COLORS.homicide}
            stroke="#FBF9F5"
            strokeWidth={1.4}
          />
        )}
      </svg>

      {/* Interactive Legend Labels (toggle individual curves on/off) */}
      <div
        className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 pt-0.5 text-[11px]"
        role="group"
        aria-label="Toggle chart curves"
      >
        {availableSeries.map((key) => {
          // Hide fitted / predictor legend buttons if state lacks predictor data
          if (key !== 'homicide' && !hasAnyPredictors) return null;
          const active = !hidden[key];
          const isDashed = key === 'fitted';
          const isThick = key === 'homicide';
          const scaleNote =
            key === 'youngMen'
              ? formatScaledBounds(key, suite.bounds.youngMen)
              : key === 'vietnamReturning'
              ? formatScaledBounds(key, suite.bounds.vietnamReturning)
              : key === 'hiv'
              ? formatScaledBounds(key, suite.bounds.hiv)
              : key === 'covid'
              ? formatScaledBounds(key, suite.bounds.covid)
              : '';
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => toggleSeries(key)}
              className={`inline-flex items-center gap-1.5 transition-opacity whitespace-nowrap ${
                active
                  ? 'opacity-100 text-[#1C1917]'
                  : 'opacity-40 text-[#787166] line-through decoration-[#A39B8D]'
              }`}
            >
              {isDashed ? (
                <span
                  className="inline-block w-3.5 border-t-[2px] border-dashed shrink-0"
                  style={{ borderColor: LAYER_COLORS[key] }}
                  aria-hidden="true"
                />
              ) : (
                <span
                  className="inline-block w-3.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: LAYER_COLORS[key],
                    height: isThick ? '3px' : '1.75px',
                  }}
                  aria-hidden="true"
                />
              )}
              <span className={isThick ? 'font-medium' : undefined}>
                {getSeriesLabel(key, stage, suite.hasVietnamSeries)}
              </span>
              {scaleNote && (
                <span className="hidden md:inline text-[10px] font-mono text-[#787166]">
                  ({scaleNote})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Variance explained & incremental R² strictly OUTSIDE the graph */}
      {varianceAnnotation && (
        <p className="text-[12px] font-mono tabular-nums text-[#57524B] pt-1 leading-relaxed">
          {varianceAnnotation}
        </p>
      )}
    </div>
  );
}
