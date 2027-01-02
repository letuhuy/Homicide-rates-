import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SeriesMinMax, UnifiedDataRow } from '../lib/cumulativeModels';

export const PALETTE = {
  ivory: '#FFFDF5',
  charcoal: '#303438',
  muted: '#5C6166',
  subtle: '#7E8387',
  grid: '#EDE8DB',
  axis: '#CCC6B5',
  homicide: '#D95D55',
  youngMen: '#39A99C',
  vietnam: '#D9A441',
  hiv: '#9271C4',
  covid: '#518FC8',
  model: '#246D78',
} as const;

export type SecondLineKind =
  | 'none'
  | 'youngMen'
  | 'vietnam'
  | 'hiv'
  | 'covid'
  | 'fitted';

interface HistoricalMilestone {
  year: number;
  label: string;
  section?: SecondLineKind | 'all';
}

const MILESTONES: HistoricalMilestone[] = [
  { year: 1960, label: 'Baby boom rising', section: 'youngMen' },
  { year: 1968, label: 'Peak deployment', section: 'vietnam' },
  { year: 1971, label: 'Peak troop return', section: 'vietnam' },
  { year: 1974, label: '1970s peak', section: 'all' },
  { year: 1980, label: 'Peak young-male share', section: 'youngMen' },
  { year: 1987, label: 'HIV coding begins', section: 'hiv' },
  { year: 1991, label: 'Early-90s peak', section: 'all' },
  { year: 1995, label: 'Peak HIV deaths', section: 'hiv' },
  { year: 1996, label: 'ART therapy arrives', section: 'hiv' },
  { year: 2014, label: 'Multi-decade low', section: 'all' },
  { year: 2020, label: 'Pandemic begins', section: 'covid' },
  { year: 2021, label: 'Peak COVID deaths', section: 'covid' },
  { year: 2024, label: 'Provisional decline', section: 'all' },
];

interface TwoLineChartProps {
  id: string;
  ariaLabel: string;
  rows: UnifiedDataRow[];
  secondLine: SecondLineKind;
  homDomainMax: number;
  selectedYear: number;
  onSelectYear: (year: number) => void;
  /** Optional fitted values per year (only used when secondLine === 'fitted') */
  fittedByYear?: Record<number, number>;
  /** Exact min–max bounds for independently scaled explanatory variable */
  secondBounds?: SeriesMinMax | null;
  /** Optional calm soft highlight window (e.g., 1969–1974) */
  highlightSpan?: { start: number; end: number; label: string; color: string };
  /** Show subtle gap marker for 1981–1986 HIV coding gap on U.S. */
  showHivGap?: boolean;
  /** Optional message when second series is unavailable (e.g., state benchmarks) */
  missingSecondMessage?: string;
}

function buildSegments(
  pts: Array<{ year: number; value: number | null }>
): Array<Array<{ year: number; value: number }>> {
  const segs: Array<Array<{ year: number; value: number }>> = [];
  let curr: Array<{ year: number; value: number }> = [];
  let prevYear: number | null = null;
  for (const p of pts) {
    if (p.value === null || !Number.isFinite(p.value)) {
      if (curr.length > 0) {
        segs.push(curr);
        curr = [];
      }
      prevYear = null;
      continue;
    }
    if (prevYear !== null && p.year !== prevYear + 1) {
      if (curr.length > 0) {
        segs.push(curr);
        curr = [];
      }
    }
    curr.push({ year: p.year, value: p.value });
    prevYear = p.year;
  }
  if (curr.length > 0) segs.push(curr);
  return segs;
}

function toLinePath(
  segs: Array<Array<{ year: number; value: number }>>,
  xScale: (yr: number) => number,
  yScale: (v: number) => number
): string {
  const parts: string[] = [];
  for (const seg of segs) {
    if (seg.length < 2) continue;
    seg.forEach((pt, i) => {
      parts.push(
        `${i === 0 ? 'M' : 'L'}${xScale(pt.year).toFixed(2)},${yScale(pt.value).toFixed(2)}`
      );
    });
  }
  return parts.join(' ');
}

function getSecondMeta(kind: SecondLineKind): {
  label: string;
  color: string;
  unitLabel: string;
  sameScaleAsHomicide: boolean;
} {
  switch (kind) {
    case 'youngMen':
      return {
        label: 'Men aged 15–29',
        color: PALETTE.youngMen,
        unitLabel: '% of population',
        sameScaleAsHomicide: false,
      };
    case 'vietnam':
      return {
        label: 'Returning Vietnam personnel',
        color: PALETTE.vietnam,
        unitLabel: '% of men 15–29',
        sameScaleAsHomicide: false,
      };
    case 'hiv':
      return {
        label: 'HIV/AIDS mortality',
        color: PALETTE.hiv,
        unitLabel: 'per 100,000',
        sameScaleAsHomicide: false,
      };
    case 'covid':
      return {
        label: 'COVID-19 mortality',
        color: PALETTE.covid,
        unitLabel: 'per 100,000',
        sameScaleAsHomicide: false,
      };
    case 'fitted':
      return {
        label: 'Combined model',
        color: PALETTE.model,
        unitLabel: 'per 100,000',
        sameScaleAsHomicide: true,
      };
    default:
      return { label: '', color: PALETTE.charcoal, unitLabel: '', sameScaleAsHomicide: true };
  }
}

export function TwoLineChart({
  id,
  ariaLabel,
  rows,
  secondLine,
  homDomainMax,
  selectedYear,
  onSelectYear,
  fittedByYear,
  secondBounds,
  highlightSpan,
  showHivGap,
  missingSecondMessage,
}: TwoLineChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(660);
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

  // Section 6 (fitted model comparison) keeps a common original homicide-rate scale;
  // Sections 1–5 normalize every plotted series independently to exact [0, 1] with zero padding.
  const isNormalized = secondLine !== 'fitted';

  const isCompact = width < 480;
  const padLeft = isNormalized ? 10 : isCompact ? 28 : 34;
  const padRight = isNormalized ? 10 : isCompact ? 10 : 14;
  const padTop = 18;
  const padBottom = 26;
  const chartH = isCompact ? 228 : 262;
  const plotW = Math.max(140, width - padLeft - padRight);
  const plotH = chartH - padTop - padBottom;

  const { minYear, maxYear } = useMemo(() => {
    if (rows.length === 0) return { minYear: 1950, maxYear: 2024 };
    return { minYear: rows[0].year, maxYear: rows[rows.length - 1].year };
  }, [rows]);

  const xScale = useCallback(
    (year: number) => {
      const span = Math.max(1, maxYear - minYear);
      return padLeft + ((year - minYear) / span) * plotW;
    },
    [padLeft, plotW, minYear, maxYear]
  );

  const meta = getSecondMeta(secondLine);

  const getSecondValue = useCallback(
    (row: UnifiedDataRow): number | null => {
      if (secondLine === 'youngMen') return row.youngMenPct;
      if (secondLine === 'vietnam') return row.vietnamReturningPct;
      if (secondLine === 'hiv') return row.hivMortality;
      if (secondLine === 'covid') return row.covidMortality;
      if (secondLine === 'fitted') return fittedByYear?.[row.year] ?? null;
      return null;
    },
    [secondLine, fittedByYear]
  );

  // Compute min and max strictly over the displayed historical period
  const homBounds = useMemo<SeriesMinMax | null>(() => {
    let min = Infinity;
    let max = -Infinity;
    for (const r of rows) {
      if (r.homicideRate === null || !Number.isFinite(r.homicideRate)) continue;
      if (r.homicideRate < min) min = r.homicideRate;
      if (r.homicideRate > max) max = r.homicideRate;
    }
    return Number.isFinite(min) && Number.isFinite(max) ? { min, max } : null;
  }, [rows]);

  const displayedSecondBounds = useMemo<SeriesMinMax | null>(() => {
    if (secondLine === 'none' || secondLine === 'fitted') return null;
    let min = Infinity;
    let max = -Infinity;
    for (const r of rows) {
      const v = getSecondValue(r);
      if (v === null || !Number.isFinite(v)) continue;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    if (Number.isFinite(min) && Number.isFinite(max)) return { min, max };
    return secondBounds ?? null;
  }, [rows, secondLine, getSecondValue, secondBounds]);

  // Common original homicide-rate vertical scale (used exclusively for Section 6)
  const yHomOriginal = useCallback(
    (val: number) => padTop + plotH - (val / homDomainMax) * plotH,
    [padTop, plotH, homDomainMax]
  );

  // Exact [0, 1] mapping with NO padding: min touches bottom, max touches top
  const mapNormalized = useCallback(
    (val: number, bounds: SeriesMinMax | null) => {
      if (!bounds || bounds.max <= bounds.min) return padTop + plotH * 0.5;
      const norm = (val - bounds.min) / (bounds.max - bounds.min);
      return padTop + plotH - norm * plotH;
    },
    [padTop, plotH]
  );

  const yHom = useCallback(
    (val: number) => (isNormalized ? mapNormalized(val, homBounds) : yHomOriginal(val)),
    [isNormalized, mapNormalized, homBounds, yHomOriginal]
  );

  const ySecond = useCallback(
    (val: number) =>
      secondLine === 'fitted'
        ? yHomOriginal(val)
        : mapNormalized(val, displayedSecondBounds),
    [secondLine, yHomOriginal, mapNormalized, displayedSecondBounds]
  );


  const homSegs = useMemo(
    () => buildSegments(rows.map((r) => ({ year: r.year, value: r.homicideRate }))),
    [rows]
  );
  const secondSegs = useMemo(
    () =>
      secondLine === 'none'
        ? []
        : buildSegments(rows.map((r) => ({ year: r.year, value: getSecondValue(r) }))),
    [rows, secondLine, getSecondValue]
  );

  const hasSecondData = secondSegs.length > 0;

  const selectedRow = useMemo(() => {
    if (rows.length === 0) return null;
    const clamped = Math.max(minYear, Math.min(maxYear, selectedYear));
    return rows.reduce((best, r) =>
      Math.abs(r.year - clamped) < Math.abs(best.year - clamped) ? r : best
    );
  }, [rows, minYear, maxYear, selectedYear]);

  const activeMilestone = useMemo(() => {
    if (!selectedRow) return null;
    return (
      MILESTONES.find(
        (m) =>
          Math.abs(m.year - selectedRow.year) <= 1 &&
          (m.section === 'all' || m.section === secondLine)
      ) ??
      MILESTONES.find((m) => m.year === selectedRow.year) ??
      null
    );
  }, [selectedRow, secondLine]);

  const clientXToYear = useCallback(
    (clientX: number, targetEl: Element) => {
      const rect = targetEl.getBoundingClientRect();
      const relX = clientX - rect.left - padLeft;
      const ratio = Math.max(0, Math.min(1, relX / plotW));
      const approx = Math.round(minYear + ratio * (maxYear - minYear));
      if (rows.length === 0) return approx;
      return rows.reduce((best, r) =>
        Math.abs(r.year - approx) < Math.abs(best.year - approx) ? r : best
      ).year;
    },
    [padLeft, plotW, minYear, maxYear, rows]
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
    return Array.from(new Set([minYear, Math.round(minYear + span * 0.5), maxYear]));
  }, [minYear, maxYear, isCompact]);

  const formatSecondValue = (row: UnifiedDataRow | null): string => {
    if (!row) return '—';
    const val = getSecondValue(row);
    if (val === null || !Number.isFinite(val)) {
      return secondLine === 'hiv' ? 'unreported' : '—';
    }
    if (secondLine === 'youngMen') return `${val.toFixed(1)}%`;
    if (secondLine === 'vietnam') {
      const raw = row.vietnamReturningRaw;
      return raw && raw > 0
        ? `${val.toFixed(2)}% (${raw.toLocaleString()} troops)`
        : `${val.toFixed(2)}%`;
    }
    if (secondLine === 'hiv') return `${val.toFixed(1)} per 100k`;
    if (secondLine === 'covid') {
      const prov = row.covidSource === 'cdc_nchs_provisional' ? ' prov.' : '';
      return `${val.toFixed(1)} per 100k${prov}`;
    }
    if (secondLine === 'fitted') return `${val.toFixed(1)} per 100k`;
    return `${val.toFixed(1)}`;
  };

  const cursorX = selectedRow ? xScale(selectedRow.year) : xScale(selectedYear);
  const secondCursorVal = selectedRow ? getSecondValue(selectedRow) : null;

  return (
    <div id={id} ref={containerRef} className="w-full select-none space-y-1.5">
      {/* Friendly, docked single-line interactive tooltip (zero phone clipping) */}
      <div
        className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pb-1.5 border-b border-[#E8E3D5] text-[12px] font-mono tabular-nums"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-0.5">
          <span className="text-[#303438] font-medium">{selectedRow?.year ?? selectedYear}</span>

          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-[3px] rounded-full"
              style={{ backgroundColor: PALETTE.homicide }}
              aria-hidden="true"
            />
            <span style={{ color: PALETTE.homicide }} className="font-medium">
              {selectedRow?.homicideRate !== null && selectedRow?.homicideRate !== undefined
                ? `${selectedRow.homicideRate.toFixed(1)} per 100k`
                : 'missing'}
            </span>
          </span>

          {secondLine !== 'none' && hasSecondData && (
            <span className="inline-flex items-center gap-1.5">
              {secondLine === 'fitted' ? (
                <span
                  className="inline-block w-3 border-t-[2px] border-dashed"
                  style={{ borderColor: meta.color }}
                  aria-hidden="true"
                />
              ) : (
                <span
                  className="inline-block w-2.5 h-[2px] rounded-full"
                  style={{ backgroundColor: meta.color }}
                  aria-hidden="true"
                />
              )}
              <span style={{ color: meta.color }} className="font-medium">
                {formatSecondValue(selectedRow)}
              </span>
            </span>
          )}
        </div>

        {activeMilestone && (
          <span className="font-sans text-[11px] text-[#7E8387] italic">
            {activeMilestone.label}
          </span>
        )}
      </div>

      {/* Crisp SVG Chart — STRICT max 2 plotted lines */}
      <svg
        width={width}
        height={chartH}
        viewBox={`0 0 ${width} ${chartH}`}
        className="block touch-pan-y cursor-ew-resize"
        role="img"
        aria-label={ariaLabel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Subtle optional historical highlight window */}
        {highlightSpan && (
          <rect
            x={xScale(Math.max(minYear, highlightSpan.start))}
            y={padTop}
            width={Math.max(
              4,
              xScale(Math.min(maxYear, highlightSpan.end)) -
                xScale(Math.max(minYear, highlightSpan.start))
            )}
            height={plotH}
            fill={highlightSpan.color}
            fillOpacity={0.09}
            rx={3}
          />
        )}

        {/* Reference gridlines: hidden Y numbers on normalized 0–1 graphs; original units on Section 6 */}
        {isNormalized ? (
          <g>
            {[0, 0.5, 1].map((frac) => {
              const y = padTop + plotH - frac * plotH;
              return (
                <line
                  key={frac}
                  x1={padLeft}
                  x2={padLeft + plotW}
                  y1={y}
                  y2={y}
                  stroke={frac === 0 ? PALETTE.axis : PALETTE.grid}
                  strokeWidth={frac === 0 ? 1 : 0.75}
                />
              );
            })}
          </g>
        ) : (
          <g>
            {yTicks.map((val) => (
              <g key={val}>
                <line
                  x1={padLeft}
                  x2={padLeft + plotW}
                  y1={yHomOriginal(val)}
                  y2={yHomOriginal(val)}
                  stroke={val === 0 ? PALETTE.axis : PALETTE.grid}
                  strokeWidth={val === 0 ? 1 : 0.8}
                />
                <text
                  x={padLeft - 6}
                  y={yHomOriginal(val) + 3.5}
                  textAnchor="end"
                  fill={PALETTE.subtle}
                  fontSize={9.5}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {val}
                </text>
              </g>
            ))}
            <text
              x={padLeft}
              y={padTop - 6}
              textAnchor="start"
              fill={PALETTE.subtle}
              fontSize={9.5}
              fontFamily="Public Sans, sans-serif"
            >
              Homicides per 100,000{hasSecondData ? ' · common scale' : ''}
            </text>
          </g>
        )}

        {/* Subtle gap label for uncoded HIV years 1981–1986 */}
        {showHivGap && hasSecondData && (
          <text
            x={(xScale(1981) + xScale(1987)) / 2}
            y={padTop + plotH - 8}
            textAnchor="middle"
            fill={PALETTE.subtle}
            fontSize={8.5}
            fontFamily="Public Sans, sans-serif"
          >
            {isCompact ? 'no ’81–’86' : 'no coding ’81–’86'}
          </text>
        )}

        {/* Optional highlight window label */}
        {highlightSpan && !isCompact && (
          <text
            x={
              (xScale(Math.max(minYear, highlightSpan.start)) +
                xScale(Math.min(maxYear, highlightSpan.end))) /
              2
            }
            y={padTop + 12}
            textAnchor="middle"
            fill={highlightSpan.color}
            fontSize={9.5}
            fontWeight={500}
            fontFamily="Public Sans, sans-serif"
          >
            {highlightSpan.label}
          </text>
        )}

        {/* LINE 2 (optional single explanatory variable OR final fitted model) */}
        {secondLine !== 'none' && hasSecondData && (
          <path
            d={toLinePath(secondSegs, xScale, ySecond)}
            fill="none"
            stroke={meta.color}
            strokeWidth={secondLine === 'fitted' ? 2.4 : 2.15}
            strokeDasharray={secondLine === 'fitted' ? '6 4' : undefined}
            strokeLinejoin="round"
            strokeLinecap="round"
            pathLength={secondLine === 'fitted' ? undefined : 1}
            className={secondLine === 'fitted' ? 'transition-all duration-300 ease-out' : 'ink-draw'}
          />
        )}

        {/* LINE 1 — Observed homicide rate (always prominent, coral red) */}
        <path
          d={toLinePath(homSegs, xScale, yHom)}
          fill="none"
          stroke={PALETTE.homicide}
          strokeWidth={2.75}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Sparse markers for state benchmarks */}
        {rows.length <= 24 &&
          rows.map((r) =>
            r.homicideRate !== null ? (
              <circle
                key={`hom-pt-${r.year}`}
                cx={xScale(r.year)}
                cy={yHom(r.homicideRate)}
                r={2.8}
                fill={PALETTE.homicide}
                stroke={PALETTE.ivory}
                strokeWidth={1}
              />
            ) : null
          )}

        {/* X-axis year ticks */}
        {xTicks.map((yr) => (
          <text
            key={yr}
            x={xScale(yr)}
            y={chartH - 7}
            textAnchor={yr === minYear ? 'start' : yr === maxYear ? 'end' : 'middle'}
            fill={PALETTE.subtle}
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
          stroke={PALETTE.charcoal}
          strokeOpacity={0.28}
          strokeWidth={1.1}
          strokeDasharray="2 3"
        />

        {/* Dots at selected year */}
        {selectedRow && secondLine !== 'none' && hasSecondData && secondCursorVal !== null && (
          <circle
            cx={cursorX}
            cy={ySecond(secondCursorVal)}
            r={4}
            fill={meta.color}
            stroke={PALETTE.ivory}
            strokeWidth={1.5}
          />
        )}
        {selectedRow && selectedRow.homicideRate !== null && (
          <circle
            cx={cursorX}
            cy={yHom(selectedRow.homicideRate)}
            r={4.5}
            fill={PALETTE.homicide}
            stroke={PALETTE.ivory}
            strokeWidth={1.6}
          />
        )}
      </svg>

      {/* Minimal inline caption key (no redundant legend boxes) */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-[#7E8387]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
            <span className="inline-flex items-center gap-1.5 text-[#303438]">
              <span
                className="inline-block w-3 h-[2.5px] rounded-full"
                style={{ backgroundColor: PALETTE.homicide }}
                aria-hidden="true"
              />
              Observed homicide rate
            </span>
            {secondLine !== 'none' && hasSecondData && (
              <span className="inline-flex items-center gap-1.5" style={{ color: meta.color }}>
                {secondLine === 'fitted' ? (
                  <span
                    className="inline-block w-3.5 border-t-[2px] border-dashed"
                    style={{ borderColor: meta.color }}
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    className="inline-block w-3 h-[2px] rounded-full"
                    style={{ backgroundColor: meta.color }}
                    aria-hidden="true"
                  />
                )}
                {meta.label}
              </span>
            )}
          </div>
          {!hasSecondData && missingSecondMessage && (
            <span className="italic">{missingSecondMessage}</span>
          )}
        </div>
        {isNormalized && (
          <p className="text-[11px] text-[#7E8387] italic">
            Each series is scaled independently to emphasize historical patterns rather than
            absolute magnitudes.
          </p>
        )}
      </div>
    </div>
  );
}
