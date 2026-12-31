import { useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Upload } from 'lucide-react';
import {
  JurisdictionDataset,
  NestedModelComparison,
  OlsResult,
  PredictorKey,
} from '../types/data';

interface HomicideChartsProps {
  dataset: JurisdictionDataset;
  comparison: NestedModelComparison;
  activePredictors: Record<PredictorKey, boolean>;
  interactiveModel: OlsResult | null;
  meanBaseline: Record<number, number>;
  onOpenImport: () => void;
}

type ZoomRange = 'all' | 'boom' | 'hiv' | 'recent';

const ZOOM_RANGES: Array<{ id: ZoomRange; label: string; start: number; end: number }> = [
  { id: 'all', label: '1950–2024', start: 1950, end: 2024 },
  { id: 'boom', label: '1960–1985', start: 1960, end: 1985 },
  { id: 'hiv', label: '1985–2005', start: 1985, end: 2005 },
  { id: 'recent', label: '2015–2024', start: 2015, end: 2024 },
];

interface ChartDatum {
  year: number;
  actual: number | null;
  demoFit: number | null;
  fullFit: number | null;
  customFit: number | null;
  epidemicShade: [number, number] | null;
  youngMenPct: number | null;
  hivMortality: number | null;
  covidMortality: number | null;
  note?: string;
  isIsolatedActual?: boolean;
}

export function HomicideCharts({
  dataset,
  comparison,
  activePredictors,
  interactiveModel,
  meanBaseline,
  onOpenImport,
}: HomicideChartsProps) {
  const [zoom, setZoom] = useState<ZoomRange>('all');
  const [showActual, setShowActual] = useState(true);
  const [showDemo, setShowDemo] = useState(true);
  const [showFull, setShowFull] = useState(true);
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);

  const activeZoom = ZOOM_RANGES.find((z) => z.id === zoom) ?? ZOOM_RANGES[0];

  const isCustomSubset = !(
    activePredictors.youngMen &&
    activePredictors.hiv &&
    activePredictors.covid
  );

  const hasPredictors =
    dataset.data.some((d) => d.youngMenPct !== null) ||
    dataset.data.some((d) => d.hivMortality !== null) ||
    dataset.data.some((d) => d.covidMortality !== null);

  const hasYoungMen = dataset.data.some((d) => d.youngMenPct !== null);
  const hasHiv = dataset.data.some((d) => d.hivMortality !== null);
  const hasCovid = dataset.data.some((d) => d.covidMortality !== null);
  const hasModels = comparison.demoOnly !== null && comparison.fullThree !== null;

  const chartData: ChartDatum[] = useMemo(() => {
    const filtered = dataset.data.filter(
      (d) => d.year >= activeZoom.start && d.year <= activeZoom.end
    );
    const nonNullActualYears = new Set(
      filtered.filter((d) => d.homicideRate !== null).map((d) => d.year)
    );

    return filtered.map((d) => {
      const demoFit = comparison.demoOnly?.fittedByYear[d.year] ?? null;
      const fullFit = comparison.fullThree?.fittedByYear[d.year] ?? null;
      const activeCount = Object.values(activePredictors).filter(Boolean).length;
      const customFit =
        activeCount === 0
          ? meanBaseline[d.year] ?? null
          : interactiveModel?.fittedByYear[d.year] ?? null;

      // Shade strictly between demographic-only and full three-predictor models during
      // the two major epidemic windows (1987–1997 HIV/AIDS peak, 2020–2023 COVID-19).
      const inEpidemicWindow =
        (d.year >= 1987 && d.year <= 1997) || (d.year >= 2020 && d.year <= 2023);
      const epidemicShade: [number, number] | null =
        inEpidemicWindow && demoFit !== null && fullFit !== null
          ? [Math.min(demoFit, fullFit), Math.max(demoFit, fullFit)]
          : null;

      const isIsolatedActual =
        d.homicideRate !== null &&
        !nonNullActualYears.has(d.year - 1) &&
        !nonNullActualYears.has(d.year + 1);

      return {
        year: d.year,
        actual: d.homicideRate,
        demoFit,
        fullFit,
        customFit,
        epidemicShade,
        youngMenPct: d.youngMenPct,
        hivMortality: d.hivMortality,
        covidMortality: d.covidMortality,
        note: d.note,
        isIsolatedActual,
      };
    });
  }, [dataset.data, activeZoom, comparison, activePredictors, interactiveModel, meanBaseline]);

  // Dynamic Y-domain for homicide chart
  const homMax = useMemo(() => {
    let max = 12;
    for (const row of chartData) {
      for (const v of [row.actual, row.demoFit, row.fullFit, row.customFit]) {
        if (v !== null && v > max) max = v;
      }
    }
    return Math.ceil((max + 1.5) / 2) * 2;
  }, [chartData]);

  // Active hovered datum for compact header readout
  const hoveredDatum = useMemo(
    () => (hoveredYear !== null ? chartData.find((d) => d.year === hoveredYear) ?? null : null),
    [chartData, hoveredYear]
  );

  const handleMouseMove = (state: { activeLabel?: string | number }) => {
    if (state?.activeLabel !== undefined) {
      const y = Number(state.activeLabel);
      if (Number.isFinite(y)) setHoveredYear(y);
    }
  };

  const handleMouseLeave = () => {
    setHoveredYear(null);
  };

  const tickValues = useMemo(() => {
    const span = activeZoom.end - activeZoom.start;
    const step = span > 50 ? 10 : span > 20 ? 5 : 2;
    const ticks: number[] = [];
    for (let y = activeZoom.start; y <= activeZoom.end; y++) {
      if (y % step === 0 || y === activeZoom.start || y === activeZoom.end) {
        ticks.push(y);
      }
    }
    return ticks;
  }, [activeZoom]);

  return (
    <div className="space-y-10">
      {/* MAIN HOMICIDE TREND GRAPH */}
      <figure className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
          <div>
            <div className="text-xs text-[#787166] mb-1">
              Figure 1 · Annual homicide rate per 100,000 residents ({activeZoom.start}–{activeZoom.end})
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#1C1917] leading-snug">
              {hasModels
                ? 'Actual homicide versus demographic and epidemic-adjusted models'
                : `${dataset.name}: Verified historical homicide benchmarks`}
            </h2>
          </div>

          {/* Period Zoom Controls */}
          <div className="flex items-center gap-1 bg-[#F3EFE8] p-1 rounded-sm shrink-0 self-start lg:self-auto" role="group" aria-label="Zoom historical period">
            {ZOOM_RANGES.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => setZoom(z.id)}
                className={`px-2.5 py-1.5 text-[11px] font-medium font-mono tabular-nums rounded-sm transition-colors whitespace-nowrap ${
                  zoom === z.id
                    ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs'
                    : 'text-[#5C564E] hover:text-[#1C1917]'
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Series Toggles + Synchronized Readout */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs border-b border-[#E8E3DA] pb-2.5">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <LegendToggle
              active={showActual}
              color="#141413"
              label="Actual homicide rate"
              onClick={() => setShowActual((s) => !s)}
            />
            {hasModels && (
              <>
                <LegendToggle
                  active={showDemo}
                  color="#1D4E89"
                  label="Fitted: young men alone"
                  onClick={() => setShowDemo((s) => !s)}
                />
                <LegendToggle
                  active={showFull}
                  color="#5B3782"
                  label={
                    isCustomSubset
                      ? 'Fitted: all 3 predictors (shaded Δ in epidemics)'
                      : 'Fitted: young men + HIV + COVID-19'
                  }
                  onClick={() => setShowFull((s) => !s)}
                />
                {isCustomSubset && (
                  <span className="inline-flex items-center gap-1.5 text-[#5B3782]">
                    <span
                      className="inline-block w-4 h-0 border-t-2 border-dashed border-[#5B3782]"
                      aria-hidden="true"
                    />
                    Active custom selection
                  </span>
                )}
              </>
            )}
          </div>

          <div className="font-mono text-[11px] text-[#5C564E] tabular-nums min-h-[18px]">
            {hoveredDatum ? (
              <span>
                <strong className="text-[#1C1917]">{hoveredDatum.year}</strong>
                {' · '}Actual:{' '}
                <strong className="text-[#1C1917]">
                  {hoveredDatum.actual !== null ? hoveredDatum.actual.toFixed(1) : 'missing'}
                </strong>
                {hoveredDatum.demoFit !== null && (
                  <> · Demo: {hoveredDatum.demoFit.toFixed(2)}</>
                )}
                {hoveredDatum.fullFit !== null && (
                  <> · 3-Pred: {hoveredDatum.fullFit.toFixed(2)}</>
                )}
              </span>
            ) : (
              <span>Hover any graph to inspect synchronized annual values</span>
            )}
          </div>
        </div>

        {/* Chart Canvas */}
        <div className="h-[360px] sm:h-[430px] w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              syncId="social-tectonics"
              margin={{ top: 18, right: 16, left: -12, bottom: 8 }}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
            >
              <CartesianGrid vertical={false} stroke="#E8E3DA" strokeDasharray="2 2" />

              {/* Subtle historical era bands */}
              <ReferenceArea x1={1964} x2={1979} fill="#1D4E89" fillOpacity={0.045} ifOverflow="hidden" />
              <ReferenceArea x1={1987} x2={1997} fill="#C2591A" fillOpacity={0.06} ifOverflow="hidden" />
              <ReferenceArea x1={2020} x2={2023} fill="#A6262C" fillOpacity={0.07} ifOverflow="hidden" />

              {/* Subtle period labels on wide view */}
              {zoom === 'all' && (
                <>
                  <ReferenceLine
                    x={1971}
                    stroke="transparent"
                    label={{
                      value: 'Baby boom surge',
                      position: 'insideTop',
                      fill: '#1D4E89',
                      fontSize: 10,
                      offset: 4,
                    }}
                  />
                  <ReferenceLine
                    x={1992}
                    stroke="transparent"
                    label={{
                      value: 'HIV/AIDS peak',
                      position: 'insideTop',
                      fill: '#C2591A',
                      fontSize: 10,
                      offset: 4,
                    }}
                  />
                  <ReferenceLine
                    x={2006}
                    stroke="transparent"
                    label={{
                      value: 'Long decline',
                      position: 'insideTop',
                      fill: '#787166',
                      fontSize: 10,
                      offset: 4,
                    }}
                  />
                  <ReferenceLine
                    x={2021}
                    stroke="transparent"
                    label={{
                      value: 'COVID-19',
                      position: 'insideTop',
                      fill: '#A6262C',
                      fontSize: 10,
                      offset: 4,
                    }}
                  />
                </>
              )}

              <XAxis
                dataKey="year"
                type="number"
                domain={[activeZoom.start, activeZoom.end]}
                ticks={tickValues}
                tick={{ fill: '#5C564E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                axisLine={{ stroke: '#C2BAA9' }}
                tickLine={{ stroke: '#C2BAA9' }}
              />
              <YAxis
                domain={[0, homMax]}
                tick={{ fill: '#5C564E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                axisLine={false}
                tickLine={false}
                width={46}
              />

              <Tooltip
                cursor={{ stroke: '#5C564E', strokeWidth: 1, strokeDasharray: '3 3' }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const row = payload[0].payload as ChartDatum;
                  return (
                    <div className="bg-[#FBF9F5] border border-[#C2BAA9] shadow-sm px-3.5 py-2.5 text-xs max-w-[260px]">
                      <div className="font-mono font-medium text-[#1C1917] border-b border-[#E8E3DA] pb-1 mb-1.5 tabular-nums">
                        Year {row.year}
                      </div>
                      <div className="space-y-1 font-mono tabular-nums">
                        <TooltipRow
                          color="#141413"
                          label="Actual homicide"
                          value={row.actual !== null ? `${row.actual.toFixed(1)} / 100k` : 'Missing'}
                        />
                        {hasModels && (
                          <>
                            <TooltipRow
                              color="#1D4E89"
                              label="Young men fit"
                              value={row.demoFit !== null ? `${row.demoFit.toFixed(2)}` : '—'}
                            />
                            <TooltipRow
                              color="#5B3782"
                              label="3-predictor fit"
                              value={row.fullFit !== null ? `${row.fullFit.toFixed(2)}` : '—'}
                            />
                            {isCustomSubset && row.customFit !== null && (
                              <TooltipRow
                                color="#5B3782"
                                label="Custom active fit"
                                value={`${row.customFit.toFixed(2)}`}
                                dashed
                              />
                            )}
                          </>
                        )}
                      </div>
                      {row.note && (
                        <p className="text-[11px] font-sans text-[#5C564E] mt-2 pt-1.5 border-t border-[#E8E3DA] leading-snug">
                          {row.note}
                        </p>
                      )}
                    </div>
                  );
                }}
              />

              {/* Synchronized hover crosshair */}
              {hoveredYear !== null && (
                <ReferenceLine x={hoveredYear} stroke="#5C564E" strokeOpacity={0.35} strokeDasharray="3 3" />
              )}

              {/* Shaded epidemic delta between demographic-only and full model */}
              {showDemo && showFull && hasModels && (
                <Area
                  type="monotone"
                  dataKey="epidemicShade"
                  fill="#5B3782"
                  fillOpacity={0.14}
                  stroke="none"
                  connectNulls={false}
                  isAnimationActive={false}
                />
              )}

              {showDemo && hasModels && (
                <Line
                  type="monotone"
                  dataKey="demoFit"
                  stroke="#1D4E89"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 3.5, fill: '#1D4E89', stroke: '#FBF9F5', strokeWidth: 1.5 }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              )}

              {showFull && hasModels && (
                <Line
                  type="monotone"
                  dataKey="fullFit"
                  stroke="#5B3782"
                  strokeWidth={isCustomSubset ? 1.5 : 2.25}
                  strokeOpacity={isCustomSubset ? 0.55 : 1}
                  dot={false}
                  activeDot={{ r: 3.5, fill: '#5B3782', stroke: '#FBF9F5', strokeWidth: 1.5 }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              )}

              {isCustomSubset && hasModels && (
                <Line
                  type="monotone"
                  dataKey="customFit"
                  stroke="#5B3782"
                  strokeWidth={2.25}
                  strokeDasharray="5 4"
                  dot={false}
                  activeDot={{ r: 3.5, fill: '#5B3782', stroke: '#FBF9F5', strokeWidth: 1.5 }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              )}

              {showActual && (
                <Line
                  type="monotone"
                  dataKey="actual"
                  stroke="#141413"
                  strokeWidth={2.25}
                  connectNulls={false}
                  isAnimationActive={false}
                  activeDot={{ r: 4, fill: '#141413', stroke: '#FBF9F5', strokeWidth: 1.5 }}
                  dot={(props) => {
                    const { cx, cy, payload } = props as {
                      cx?: number;
                      cy?: number;
                      payload?: ChartDatum;
                    };
                    if (!cx || !cy || !payload || payload.actual === null) return <g key={Math.random()} />;
                    // Always render visible dots for state benchmark series or isolated points
                    if (!hasPredictors || payload.isIsolatedActual) {
                      return (
                        <circle
                          key={`dot-${payload.year}`}
                          cx={cx}
                          cy={cy}
                          r={3.2}
                          fill="#141413"
                          stroke="#FBF9F5"
                          strokeWidth={1}
                        />
                      );
                    }
                    return <g key={`empty-${payload.year}`} />;
                  }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <figcaption className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#787166] pt-1">
          <span>
            {hasModels
              ? 'Shaded purple bands highlight the divergence between the demographic-only and three-predictor fitted models during the HIV/AIDS peak (1987–1997) and COVID-19 pandemic (2020–2023). Note: 1981–1986 and 2024 are excluded from the nested regression due to missing HIV vital-statistics codes.'
              : 'Isolated dots indicate verified FBI UCR benchmark years. Intervening unretrieved years are intentionally left blank rather than interpolated.'}
          </span>
          <span className="font-mono text-[11px] shrink-0">
            Source: {dataset.id === 'us' ? 'NCHS / FBI UCR / Census / CDC' : 'FBI UCR'}
          </span>
        </figcaption>
      </figure>

      {/* THREE SYNCHRONIZED EXPLANATORY GRAPHS */}
      <div className="space-y-7 border-t border-[#DDD7CB] pt-8">
        <div>
          <h3 className="font-serif text-lg sm:text-xl font-medium text-[#1C1917]">
            Explanatory series on synchronized time axes
          </h3>
          <p className="text-sm text-[#5C564E] mt-1 max-w-3xl leading-relaxed">
            Each predictor tracks a distinct macro-social force. Moving your cursor across any chart
            aligns the vertical reference marker across all four panels. Missing observations remain visibly blank.
          </p>
        </div>

        {/* Graph A: Demographic Composition */}
        <SubChartPanel
          figureLabel="Graph A · Demographic composition"
          title="Males aged 15–29 as a percentage of total population"
          color="#1D4E89"
          caption="Research by Martin Daly, Margo Wilson, and numerous criminologists has documented pronounced age and sex differences in homicide offending and victimization across societies, with young adult males accounting for a disproportionate share of lethal interpersonal conflict. Decennial Census anchors (1950–2020) are verified enumerations; intervening years reflect smooth cohort progression."
          hasData={hasYoungMen}
          missingLabel="Annual state-level U.S. Census age-by-sex population counts pending import."
          onOpenImport={onOpenImport}
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              syncId="social-tectonics"
              margin={{ top: 10, right: 16, left: -12, bottom: 2 }}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
            >
              <CartesianGrid vertical={false} stroke="#E8E3DA" strokeDasharray="2 2" />
              <ReferenceArea x1={1964} x2={1979} fill="#1D4E89" fillOpacity={0.055} ifOverflow="hidden" />
              <XAxis
                dataKey="year"
                type="number"
                domain={[activeZoom.start, activeZoom.end]}
                ticks={tickValues}
                tick={{ fill: '#5C564E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                axisLine={{ stroke: '#C2BAA9' }}
                tickLine={{ stroke: '#C2BAA9' }}
              />
              <YAxis
                domain={['auto', 'auto']}
                tickFormatter={(v: number) => `${v.toFixed(0)}%`}
                tick={{ fill: '#5C564E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                axisLine={false}
                tickLine={false}
                width={46}
              />
              <Tooltip
                cursor={{ stroke: '#5C564E', strokeWidth: 1, strokeDasharray: '3 3' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0].payload as ChartDatum;
                  return (
                    <SimpleTooltip
                      year={row.year}
                      color="#1D4E89"
                      label="Males aged 15–29"
                      value={row.youngMenPct !== null ? `${row.youngMenPct.toFixed(2)}%` : 'Missing'}
                    />
                  );
                }}
              />
              {hoveredYear !== null && (
                <ReferenceLine x={hoveredYear} stroke="#5C564E" strokeOpacity={0.35} strokeDasharray="3 3" />
              )}
              <Area
                type="monotone"
                dataKey="youngMenPct"
                stroke="#1D4E89"
                strokeWidth={2}
                fill="#1D4E89"
                fillOpacity={0.1}
                connectNulls={false}
                isAnimationActive={false}
                activeDot={{ r: 3.5, fill: '#1D4E89', stroke: '#FBF9F5', strokeWidth: 1.5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </SubChartPanel>

        {/* Graph B: HIV/AIDS Mortality */}
        <SubChartPanel
          figureLabel="Graph B · HIV/AIDS mortality"
          title="Annual HIV/AIDS-related deaths per 100,000 population"
          color="#C2591A"
          caption="Tracks the emergence, mid-1990s peak (17.0 per 100,000 in 1994–1995), and rapid decline following the 1996 introduction of Highly Active Antiretroviral Therapy (HAART). Years 1981–1986 remain visibly blank because formal NCHS ICD-9 HIV mortality coding (042–044) began in 1987; 1999 reflects the ICD-9 to ICD-10 (B20–B24) transition; 2024 awaits final release."
          hasData={hasHiv}
          missingLabel="State-level CDC WONDER HIV/AIDS mortality series (ICD-9 042–044 / ICD-10 B20–B24) pending import."
          onOpenImport={onOpenImport}
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              syncId="social-tectonics"
              margin={{ top: 10, right: 16, left: -12, bottom: 2 }}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
            >
              <CartesianGrid vertical={false} stroke="#E8E3DA" strokeDasharray="2 2" />
              <ReferenceArea x1={1987} x2={1997} fill="#C2591A" fillOpacity={0.07} ifOverflow="hidden" />
              <ReferenceArea x1={1981} x2={1986} fill="#787166" fillOpacity={0.08} ifOverflow="hidden" />
              {zoom === 'all' && (
                <ReferenceLine
                  x={1983.5}
                  stroke="transparent"
                  label={{
                    value: 'Pre-ICD-9 gap',
                    position: 'insideTop',
                    fill: '#787166',
                    fontSize: 9.5,
                  }}
                />
              )}
              <XAxis
                dataKey="year"
                type="number"
                domain={[activeZoom.start, activeZoom.end]}
                ticks={tickValues}
                tick={{ fill: '#5C564E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                axisLine={{ stroke: '#C2BAA9' }}
                tickLine={{ stroke: '#C2BAA9' }}
              />
              <YAxis
                domain={[0, 'auto']}
                tick={{ fill: '#5C564E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                axisLine={false}
                tickLine={false}
                width={46}
              />
              <Tooltip
                cursor={{ stroke: '#5C564E', strokeWidth: 1, strokeDasharray: '3 3' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0].payload as ChartDatum;
                  return (
                    <SimpleTooltip
                      year={row.year}
                      color="#C2591A"
                      label="HIV/AIDS mortality"
                      value={row.hivMortality !== null ? `${row.hivMortality.toFixed(1)} / 100k` : 'Missing (unreported)'}
                    />
                  );
                }}
              />
              {hoveredYear !== null && (
                <ReferenceLine x={hoveredYear} stroke="#5C564E" strokeOpacity={0.35} strokeDasharray="3 3" />
              )}
              <Area
                type="monotone"
                dataKey="hivMortality"
                stroke="#C2591A"
                strokeWidth={2}
                fill="#C2591A"
                fillOpacity={0.12}
                connectNulls={false}
                isAnimationActive={false}
                activeDot={{ r: 3.5, fill: '#C2591A', stroke: '#FBF9F5', strokeWidth: 1.5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </SubChartPanel>

        {/* Graph C: COVID-19 Mortality */}
        <SubChartPanel
          figureLabel="Graph C · COVID-19 mortality"
          title="Annual COVID-19-related deaths per 100,000 population"
          color="#A6262C"
          caption="Underlying-cause crude mortality rate (ICD-10 U07.1) from CDC/NCHS. Peaked at 125.6 deaths per 100,000 in 2021 during the Alpha and Delta waves before declining steeply to 14.9 (2023) and 9.1 (2024, provisional) as population immunity accumulated. Pre-2020 years are coded as structural zeros."
          hasData={hasCovid}
          missingLabel="State-level CDC WONDER COVID-19 mortality series (ICD-10 U07.1) pending import."
          onOpenImport={onOpenImport}
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              syncId="social-tectonics"
              margin={{ top: 10, right: 16, left: -12, bottom: 2 }}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
            >
              <CartesianGrid vertical={false} stroke="#E8E3DA" strokeDasharray="2 2" />
              <ReferenceArea x1={2020} x2={2023} fill="#A6262C" fillOpacity={0.07} ifOverflow="hidden" />
              <XAxis
                dataKey="year"
                type="number"
                domain={[activeZoom.start, activeZoom.end]}
                ticks={tickValues}
                tick={{ fill: '#5C564E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                axisLine={{ stroke: '#C2BAA9' }}
                tickLine={{ stroke: '#C2BAA9' }}
              />
              <YAxis
                domain={[0, 'auto']}
                tick={{ fill: '#5C564E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                axisLine={false}
                tickLine={false}
                width={46}
              />
              <Tooltip
                cursor={{ stroke: '#5C564E', strokeWidth: 1, strokeDasharray: '3 3' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0].payload as ChartDatum;
                  return (
                    <SimpleTooltip
                      year={row.year}
                      color="#A6262C"
                      label="COVID-19 mortality"
                      value={row.covidMortality !== null ? `${row.covidMortality.toFixed(1)} / 100k` : 'Missing'}
                    />
                  );
                }}
              />
              {hoveredYear !== null && (
                <ReferenceLine x={hoveredYear} stroke="#5C564E" strokeOpacity={0.35} strokeDasharray="3 3" />
              )}
              <Area
                type="monotone"
                dataKey="covidMortality"
                stroke="#A6262C"
                strokeWidth={2}
                fill="#A6262C"
                fillOpacity={0.14}
                connectNulls={false}
                isAnimationActive={false}
                activeDot={{ r: 3.5, fill: '#A6262C', stroke: '#FBF9F5', strokeWidth: 1.5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </SubChartPanel>
      </div>
    </div>
  );
}

function LegendToggle({
  active,
  color,
  label,
  onClick,
}: {
  active: boolean;
  color: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-2 transition-opacity whitespace-nowrap ${
        active ? 'opacity-100 text-[#1C1917]' : 'opacity-40 text-[#5C564E] line-through'
      }`}
    >
      <span
        className="inline-block w-4 h-[2.5px] shrink-0"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <span>{label}</span>
    </button>
  );
}

function TooltipRow({
  color,
  label,
  value,
  dashed = false,
}: {
  color: string;
  label: string;
  value: string;
  dashed?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="inline-flex items-center gap-1.5 font-sans text-[#5C564E]">
        <span
          className="inline-block w-3 shrink-0"
          style={
            dashed
              ? { borderTop: `2px dashed ${color}` }
              : { height: 2, backgroundColor: color }
          }
          aria-hidden="true"
        />
        {label}
      </span>
      <span className="text-[#1C1917] font-medium">{value}</span>
    </div>
  );
}

function SimpleTooltip({
  year,
  color,
  label,
  value,
}: {
  year: number;
  color: string;
  label: string;
  value: string;
}) {
  return (
    <div className="bg-[#FBF9F5] border border-[#C2BAA9] shadow-sm px-3 py-2 text-xs">
      <div className="font-mono font-medium text-[#1C1917] mb-1 tabular-nums">{year}</div>
      <TooltipRow color={color} label={label} value={value} />
    </div>
  );
}

function SubChartPanel({
  figureLabel,
  title,
  color,
  caption,
  hasData,
  missingLabel,
  onOpenImport,
  children,
}: {
  figureLabel: string;
  title: string;
  color: string;
  caption: string;
  hasData: boolean;
  missingLabel: string;
  onOpenImport: () => void;
  children: React.ReactNode;
}) {
  return (
    <figure className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#787166]">
            <span className="inline-block w-3 h-[2.5px]" style={{ backgroundColor: color }} aria-hidden="true" />
            <span>{figureLabel}</span>
          </div>
          <h4 className="font-serif text-base sm:text-lg font-medium text-[#1C1917] mt-0.5">
            {title}
          </h4>
        </div>
      </div>

      <div className="relative h-[185px] sm:h-[205px] w-full">
        {hasData ? (
          children
        ) : (
          <div className="h-full w-full border border-dashed border-[#C2BAA9] bg-[#F3EFE8]/50 flex flex-col items-center justify-center text-center px-6 gap-2.5">
            <p className="text-xs sm:text-sm text-[#5C564E] max-w-md leading-relaxed">
              {missingLabel}
            </p>
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] underline underline-offset-4 decoration-[#C2BAA9] hover:decoration-[#1C1917]"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Import validated CSV
            </button>
          </div>
        )}
      </div>

      <figcaption className="text-xs text-[#5C564E] leading-relaxed max-w-4xl">
        {caption}
      </figcaption>
    </figure>
  );
}
