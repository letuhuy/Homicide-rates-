import { useMemo } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Upload } from 'lucide-react';
import {
  JurisdictionDataset,
  JurisdictionId,
  NestedModelComparison,
} from '../types/data';
import { JURISDICTION_ORDER } from '../data/datasets';
import { formatPct } from '../lib/statistics';

interface StateComparisonProps {
  datasets: Record<JurisdictionId, JurisdictionDataset>;
  comparisons: Record<JurisdictionId, NestedModelComparison>;
  onSelectJurisdiction: (id: JurisdictionId) => void;
  onOpenImport: (targetId: JurisdictionId) => void;
}

const LINE_COLORS: Record<JurisdictionId, string> = {
  us: '#141413',
  ca: '#1D4E89',
  ny: '#5B3782',
  tx: '#A6262C',
};

export function StateComparison({
  datasets,
  comparisons,
  onSelectJurisdiction,
  onOpenImport,
}: StateComparisonProps) {
  const combinedSeries = useMemo(() => {
    const rows: Array<Record<string, number | null>> = [];
    for (let year = 1950; year <= 2024; year++) {
      const entry: Record<string, number | null> = { year };
      for (const id of JURISDICTION_ORDER) {
        const pt = datasets[id].data.find((d) => d.year === year);
        entry[id] = pt ? pt.homicideRate : null;
      }
      rows.push(entry);
    }
    return rows;
  }, [datasets]);

  return (
    <section id="compare" className="scroll-mt-20 border-t border-[#DDD7CB] pt-14 space-y-8">
      <div className="max-w-3xl space-y-2.5">
        <div className="text-xs text-[#787166]">Cross-jurisdiction comparison</div>
        <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917] leading-tight">
          United States, California, New York, and Texas side by side
        </h2>
        <p className="text-[15px] text-[#5C564E] leading-relaxed">
          Each jurisdiction is modeled independently—no shared regression slopes are imposed across
          states. Where state-level annual predictor exports have not yet been imported, missing
          metrics remain explicitly uncomputed rather than borrowed from national averages.
        </p>
      </div>

      {/* Overlaid Homicide Comparison Chart */}
      <figure className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs border-b border-[#E8E3DA] pb-2.5">
          <span className="font-medium text-[#1C1917]">
            Verified homicide rates per 100,000 residents (1950–2024)
          </span>
          <div className="flex flex-wrap items-center gap-4">
            {JURISDICTION_ORDER.map((id) => (
              <span key={id} className="inline-flex items-center gap-1.5 text-[#5C564E]">
                <span
                  className="inline-block w-3.5 h-[2.5px]"
                  style={{ backgroundColor: LINE_COLORS[id] }}
                  aria-hidden="true"
                />
                {datasets[id].shortName}
              </span>
            ))}
          </div>
        </div>

        <div className="h-[320px] sm:h-[360px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={combinedSeries} margin={{ top: 14, right: 16, left: -12, bottom: 8 }}>
              <CartesianGrid vertical={false} stroke="#E8E3DA" strokeDasharray="2 2" />
              <XAxis
                dataKey="year"
                type="number"
                domain={[1950, 2024]}
                ticks={[1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020, 2024]}
                tick={{ fill: '#5C564E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                axisLine={{ stroke: '#C2BAA9' }}
                tickLine={{ stroke: '#C2BAA9' }}
              />
              <YAxis
                domain={[0, 19]}
                tick={{ fill: '#5C564E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              <Tooltip
                cursor={{ stroke: '#5C564E', strokeWidth: 1, strokeDasharray: '3 3' }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="bg-[#FBF9F5] border border-[#C2BAA9] shadow-sm px-3.5 py-2.5 text-xs">
                      <div className="font-mono font-medium text-[#1C1917] border-b border-[#E8E3DA] pb-1 mb-1.5 tabular-nums">
                        Year {label}
                      </div>
                      <div className="space-y-1 font-mono tabular-nums">
                        {JURISDICTION_ORDER.map((id) => {
                          const val = (payload[0].payload as Record<string, number | null>)[id];
                          return (
                            <div key={id} className="flex items-center justify-between gap-5">
                              <span className="inline-flex items-center gap-1.5 font-sans text-[#5C564E]">
                                <span
                                  className="inline-block w-2.5 h-[2px]"
                                  style={{ backgroundColor: LINE_COLORS[id] }}
                                  aria-hidden="true"
                                />
                                {datasets[id].shortName}
                              </span>
                              <span className="text-[#1C1917] font-medium">
                                {val !== null && val !== undefined ? val.toFixed(1) : '—'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }}
              />
              {JURISDICTION_ORDER.map((id) => (
                <Line
                  key={id}
                  type="monotone"
                  dataKey={id}
                  stroke={LINE_COLORS[id]}
                  strokeWidth={id === 'us' ? 2.25 : 1.75}
                  connectNulls={false}
                  isAnimationActive={false}
                  dot={
                    id === 'us'
                      ? false
                      : { r: 2.6, fill: LINE_COLORS[id], stroke: '#FBF9F5', strokeWidth: 0.75 }
                  }
                  activeDot={{ r: 4, fill: LINE_COLORS[id], stroke: '#FBF9F5', strokeWidth: 1.5 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>

        <figcaption className="text-xs text-[#787166]">
          State lines display verified FBI UCR benchmark years (1960, 1970, 1980, 1990–1995, 2000,
          2010, 2014, 2019–2024) with missing intervening years visibly unplotted. Importing annual
          state CSV exports immediately updates this overlay and computes independent regressions below.
        </figcaption>
      </figure>

      {/* Side-by-side Comparative Matrix */}
      <div className="overflow-x-auto border border-[#DDD7CB] bg-[#FBF9F5]">
        <table className="w-full text-left text-xs border-collapse min-w-[780px]">
          <thead>
            <tr className="bg-[#F3EFE8] border-b border-[#C2BAA9] text-[#5C564E]">
              <th className="py-3 px-4 font-medium">Jurisdiction</th>
              <th className="py-3 px-3 font-medium text-right">Peak rate (yr)</th>
              <th className="py-3 px-3 font-medium text-right">2019 → 2021 → 2024</th>
              <th className="py-3 px-3 font-medium text-right">Young men range</th>
              <th className="py-3 px-3 font-medium text-right">Peak HIV / COVID</th>
              <th className="py-3 px-3 font-medium text-right">Demo R²</th>
              <th className="py-3 px-3 font-medium text-right">3-Pred R²</th>
              <th className="py-3 px-3 font-medium text-right">Unexplained</th>
              <th className="py-3 px-4 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E3DA] font-mono tabular-nums">
            {JURISDICTION_ORDER.map((id) => {
              const ds = datasets[id];
              const comp = comparisons[id];
              const homs = ds.data.filter((d) => d.homicideRate !== null);
              const peak = homs.reduce<{ year: number; rate: number } | null>(
                (best, d) =>
                  best === null || (d.homicideRate as number) > best.rate
                    ? { year: d.year, rate: d.homicideRate as number }
                    : best,
                null
              );
              const r19 = ds.data.find((d) => d.year === 2019)?.homicideRate;
              const r21 = ds.data.find((d) => d.year === 2021)?.homicideRate;
              const r24 = ds.data.find((d) => d.year === 2024)?.homicideRate;

              const ymVals = ds.data.map((d) => d.youngMenPct).filter((v): v is number => v !== null);
              const hivVals = ds.data.map((d) => d.hivMortality).filter((v): v is number => v !== null);
              const covVals = ds.data.map((d) => d.covidMortality).filter((v): v is number => v !== null);

              const unexplained = comp.fullThree ? 1 - comp.fullThree.rSquared : null;

              return (
                <tr key={id} className="hover:bg-[#F3EFE8]/50">
                  <td className="py-3.5 px-4 font-sans">
                    <div className="flex items-center gap-2 font-medium text-[#1C1917]">
                      <span
                        className="inline-block w-2.5 h-[2.5px] shrink-0"
                        style={{ backgroundColor: LINE_COLORS[id] }}
                        aria-hidden="true"
                      />
                      {ds.name}
                    </div>
                    <div className="text-[11px] text-[#787166] mt-0.5 font-mono">
                      {comp.commonSampleN > 0
                        ? `n = ${comp.commonSampleN} complete yrs`
                        : `${homs.length} homicide yrs only`}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    {peak ? `${peak.rate.toFixed(1)} (${peak.year})` : '—'}
                  </td>
                  <td className="py-3.5 px-3 text-right text-[#5C564E]">
                    {r19 != null ? r19.toFixed(1) : '—'} → {r21 != null ? r21.toFixed(1) : '—'} → {r24 != null ? r24.toFixed(1) : '—'}
                  </td>
                  <td className="py-3.5 px-3 text-right text-[#1D4E89]">
                    {ymVals.length > 0
                      ? `${Math.min(...ymVals).toFixed(1)}–${Math.max(...ymVals).toFixed(1)}%`
                      : 'Pending'}
                  </td>
                  <td className="py-3.5 px-3 text-right text-[#5C564E]">
                    {hivVals.length > 0 || covVals.length > 0
                      ? `${hivVals.length > 0 ? Math.max(...hivVals).toFixed(1) : '—'} / ${covVals.length > 0 ? Math.max(...covVals).toFixed(1) : '—'}`
                      : 'Pending'}
                  </td>
                  <td className="py-3.5 px-3 text-right text-[#1D4E89]">
                    {formatPct(comp.demoOnly?.rSquared ?? null, 1)}
                  </td>
                  <td className="py-3.5 px-3 text-right text-[#5B3782] font-medium">
                    {formatPct(comp.fullThree?.rSquared ?? null, 1)}
                  </td>
                  <td className="py-3.5 px-3 text-right text-[#5C564E]">
                    {formatPct(unexplained, 1)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-sans whitespace-nowrap">
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectJurisdiction(id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-xs font-medium text-[#1C1917] underline underline-offset-4 decoration-[#C2BAA9] hover:decoration-[#1C1917]"
                      >
                        Inspect
                      </button>
                      {comp.commonSampleN === 0 && (
                        <button
                          type="button"
                          onClick={() => onOpenImport(id)}
                          className="inline-flex items-center gap-1 text-xs text-[#1D4E89] hover:underline"
                        >
                          <Upload className="w-3 h-3" aria-hidden="true" />
                          CSV
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
