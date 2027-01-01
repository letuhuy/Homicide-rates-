import { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, ArrowRight } from 'lucide-react';
import {
  DataPoint,
  JurisdictionDataset,
  JurisdictionId,
  NestedModelComparison,
} from '../types/data';
import { JURISDICTION_ORDER } from '../data/datasets';
import {
  VIETNAM_COHORT_ANCHORS,
  VIETNAM_SOURCES,
  WAR_COMPARISONS,
} from '../data/vietnamData';
import { CumulativeSuite } from '../lib/cumulativeModels';
import { formatNum, formatPct } from '../lib/statistics';
import {
  datasetToCsv,
  parseAndValidateCsv,
  templateCsv,
  triggerCsvDownload,
} from '../lib/csv';

export type DrawerId = 'evidence' | 'method' | 'sources' | 'limitations';

interface ScientificDrawersProps {
  openMap: Record<DrawerId, boolean>;
  onToggle: (id: DrawerId) => void;
  selectedId: JurisdictionId;
  datasets: Record<JurisdictionId, JurisdictionDataset>;
  comparisons: Record<JurisdictionId, NestedModelComparison>;
  cumulativeSuite: CumulativeSuite;
  usCumulativeSuite: CumulativeSuite;
  onImport: (id: JurisdictionId, rows: DataPoint[]) => void;
  onReset: (id: JurisdictionId) => void;
}

const EMCT_STAGES = [
  {
    id: 'uncertainty',
    title: 'Environmental uncertainty',
    detail:
      'Personnel deployed to Vietnam faced unfamiliar terrain, language, and cultural cues, with indistinct front lines and prolonged ambiguity about everyday safety.',
  },
  {
    id: 'rules',
    title: 'Familiar rules break down',
    detail:
      'Predictable expectations learned in civilian life—and even conventional doctrine—often broke down under asymmetric guerrilla warfare and individual 12-month rotations.',
  },
  {
    id: 'sensitivity',
    title: 'Heightened threat sensitivity',
    detail:
      'Sustained vigilance was adaptive in a combat theater, yet learned defensive reflexes can remain stubbornly sensitive after returning home.',
  },
  {
    id: 'reintegration',
    title: 'Reintegration strain',
    detail:
      'Returning into a polarized society with contested war legitimacy, a minority of veterans experienced heightened stress or conflict—distinct from the majority who adapted safely.',
  },
] as const;

const BUFFERS = [
  { id: 'support', label: 'Social support', note: 'Family, peer, and community networks restore everyday predictability.' },
  { id: 'trust', label: 'Civic reception', note: 'Respectful recognition reduces alienation regardless of policy debates.' },
  { id: 'flexibility', label: 'Time & flexibility', note: 'Safety and evidence-based care help recalibrate defensive threat responses.' },
  { id: 'institutions', label: 'Institutional help', note: 'Healthcare, education, housing, and employment cushion transition strain.' },
] as const;

type WarDim =
  | 'combatExposure'
  | 'environmentalUncertainty'
  | 'publicLegitimacy'
  | 'homecomingSupport'
  | 'ptsd'
  | 'suicideEvidence';

const WAR_DIMS: Array<{ id: WarDim; label: string }> = [
  { id: 'combatExposure', label: 'Combat' },
  { id: 'environmentalUncertainty', label: 'Uncertainty' },
  { id: 'publicLegitimacy', label: 'Legitimacy' },
  { id: 'homecomingSupport', label: 'Homecoming' },
  { id: 'ptsd', label: 'PTSD' },
  { id: 'suicideEvidence', label: 'Suicide' },
];

export function ScientificDrawers({
  openMap,
  onToggle,
  selectedId,
  datasets,
  comparisons,
  cumulativeSuite,
  usCumulativeSuite,
  onImport,
  onReset,
}: ScientificDrawersProps) {
  const [emctStage, setEmctStage] = useState<(typeof EMCT_STAGES)[number]['id']>('uncertainty');
  const [activeBuffers, setActiveBuffers] = useState<Record<string, boolean>>({});
  const [warDim, setWarDim] = useState<WarDim>('ptsd');
  const [showTable, setShowTable] = useState(false);

  const [importTarget, setImportTarget] = useState<JurisdictionId>(selectedId);
  const [pasteText, setPasteText] = useState('');
  const [importStatus, setImportStatus] = useState<{
    type: 'ok' | 'error';
    messages: string[];
    warnings?: string[];
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const ds = datasets[selectedId];
  const comp = comparisons[selectedId];
  const targetDs = datasets[importTarget];
  const currentEmct = EMCT_STAGES.find((s) => s.id === emctStage) ?? EMCT_STAGES[0];
  const buffersOn = Object.values(activeBuffers).filter(Boolean).length;
  const firstActiveBufferNote = BUFFERS.find((b) => activeBuffers[b.id])?.note;
  const gallupCount = usCumulativeSuite.rows.filter((r) => r.gallupMistakePct !== null).length;

  const handleApplyCsv = (raw: string) => {
    const res = parseAndValidateCsv(raw);
    if (!res.ok) {
      setImportStatus({ type: 'error', messages: res.errors, warnings: res.warnings });
      return;
    }
    onImport(importTarget, res.data);
    setImportStatus({
      type: 'ok',
      messages: [
        `Loaded ${res.data.length} annual rows (${res.completeRows} complete) into ${targetDs.name}.`,
      ],
      warnings: res.warnings,
    });
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      setPasteText(text);
      handleApplyCsv(text);
    };
    reader.readAsText(f);
    e.target.value = '';
  };

  return (
    <section
      aria-label="Optional scientific details"
      className="mt-16 sm:mt-20 border-t border-[#E8E3D5] divide-y divide-[#E8E3D5]"
    >
      {/* 1. Explore the evidence */}
      <DrawerRow
        id="drawer-evidence"
        title="Explore the evidence"
        subtitle="Model results, war comparisons, and year-by-year table"
        open={openMap.evidence}
        onToggle={() => onToggle('evidence')}
      >
        <div className="space-y-6">
          <div className="text-[12.5px] leading-relaxed text-[#5C6166]">
            Showing <strong className="font-medium text-[#303438]">{ds.name}</strong>
            {cumulativeSuite.commonSampleN > 0 && (
              <>
                {' · '}identical sample of{' '}
                <span className="font-mono tabular-nums text-[#303438]">
                  n = {cumulativeSuite.commonSampleN}
                </span>{' '}
                complete years ({cumulativeSuite.commonSampleLabel})
              </>
            )}
            .
          </div>

          {cumulativeSuite.models.demo ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[440px] text-[12px]">
                <thead>
                  <tr className="border-b border-[#CCC6B5] text-[#7E8387]">
                    <th className="py-2 pr-3 font-medium">Model (same observation years)</th>
                    <th className="py-2 px-3 font-medium text-right">R²</th>
                    <th className="py-2 px-3 font-medium text-right">Adj. R²</th>
                    <th className="py-2 px-3 font-medium text-right">RMSE</th>
                    <th className="py-2 pl-3 font-medium text-right">ΔR² vs. Young men</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE8DB] font-mono tabular-nums">
                  {[
                    {
                      name: 'Young men alone',
                      m: cumulativeSuite.models.demo,
                      d: null as number | null,
                    },
                    ...(cumulativeSuite.hasVietnamSeries
                      ? [
                          {
                            name: 'Young men + Vietnam drawdown',
                            m: cumulativeSuite.models.vietnam,
                            d: cumulativeSuite.deltaR2.vietnamOverDemo,
                          },
                        ]
                      : []),
                    {
                      name: cumulativeSuite.hasVietnamSeries
                        ? 'Young men + Vietnam + HIV/AIDS'
                        : 'Young men + HIV/AIDS',
                      m: cumulativeSuite.models.hiv,
                      d:
                        cumulativeSuite.models.hiv && cumulativeSuite.models.demo
                          ? cumulativeSuite.models.hiv.rSquared -
                            cumulativeSuite.models.demo.rSquared
                          : null,
                    },
                    {
                      name: cumulativeSuite.hasVietnamSeries
                        ? 'All four predictors'
                        : 'All three predictors',
                      m: cumulativeSuite.models.covid,
                      d: cumulativeSuite.deltaR2.fullOverDemo,
                    },
                  ].map((r) => (
                    <tr key={r.name}>
                      <td className="py-2 pr-3 font-sans text-[#303438]">{r.name}</td>
                      <td className="py-2 px-3 text-right">{formatPct(r.m?.rSquared ?? null)}</td>
                      <td className="py-2 px-3 text-right">{formatPct(r.m?.adjRSquared ?? null)}</td>
                      <td className="py-2 px-3 text-right">{formatNum(r.m?.rmse ?? null, 3)}</td>
                      <td className="py-2 pl-3 text-right">
                        {r.d === null ? 'baseline' : `${r.d >= 0 ? '+' : ''}${(r.d * 100).toFixed(1)} pts`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-[12.5px] leading-relaxed text-[#5C6166]">
              {ds.missingDataNotice ??
                `Complete annual predictor series are not yet bundled for ${ds.name}.`}{' '}
              You can load verified Census and CDC exports locally under <em>How was this calculated?</em>
            </p>
          )}

          {/* Proposed EMCT hypothesis pathway */}
          <div className="pt-4 border-t border-[#EDE8DB] space-y-3">
            <div className="text-[12.5px] font-medium text-[#303438]">
              Hypothesized psychological pathway (EMCT — theoretical, not proven causation)
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-[12px]">
              {EMCT_STAGES.map((stage, idx) => {
                const active = stage.id === emctStage;
                return (
                  <div key={stage.id} className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1">
                    <button
                      type="button"
                      onClick={() => setEmctStage(stage.id)}
                      className={`text-left sm:text-center px-2.5 py-2 border-b-2 transition-colors flex-1 ${
                        active
                          ? 'border-[#D9A441] text-[#303438] font-medium bg-[#D9A441]/10'
                          : 'border-[#E8E3D5] text-[#5C6166] hover:text-[#303438]'
                      } ${idx === EMCT_STAGES.length - 1 && buffersOn > 0 ? 'opacity-65' : ''}`}
                    >
                      {stage.title}
                    </button>
                    {idx < EMCT_STAGES.length - 1 && (
                      <ArrowRight
                        className="hidden sm:block w-3.5 h-3.5 text-[#B5AEA0] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <p className="text-[12.5px] leading-relaxed text-[#303438] max-w-[64ch]">
              {currentEmct.detail}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11.5px]">
              <span className="text-[#7E8387]">Readaptation buffers:</span>
              {BUFFERS.map((b) => {
                const on = Boolean(activeBuffers[b.id]);
                return (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setActiveBuffers((p) => ({ ...p, [b.id]: !p[b.id] }))}
                    className={`pb-0.5 border-b transition-colors whitespace-nowrap ${
                      on
                        ? 'border-[#246D78] text-[#246D78] font-medium'
                        : 'border-transparent text-[#7E8387] hover:text-[#303438]'
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
            {buffersOn > 0 && (
              <p className="text-[12px] text-[#246D78] leading-relaxed">
                {buffersOn} buffer{buffersOn > 1 ? 's' : ''} active — easing civilian transition.{' '}
                {firstActiveBufferNote}
              </p>
            )}
          </div>

          {/* Five-war comparison */}
          <div className="pt-4 border-t border-[#EDE8DB] space-y-3">
            <div className="text-[12.5px] font-medium text-[#303438]">
              How does Vietnam compare with other U.S. wars?
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px] border-b border-[#EDE8DB] pb-2">
              {WAR_DIMS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setWarDim(d.id)}
                  className={`pb-1 border-b sm:-mb-[9px] transition-colors whitespace-nowrap ${
                    warDim === d.id
                      ? 'border-[#303438] text-[#303438] font-medium'
                      : 'border-transparent text-[#7E8387] hover:text-[#303438]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <div className="divide-y divide-[#EDE8DB] text-[12px]">
              {WAR_COMPARISONS.map((w) => (
                <div
                  key={w.id}
                  className="py-2 grid sm:grid-cols-12 gap-0.5 sm:gap-3 items-baseline"
                >
                  <div className="sm:col-span-4">
                    <span className="font-medium text-[#303438]">{w.conflict}</span>
                    <span className="text-[10.5px] font-mono text-[#7E8387] ml-2">{w.years}</span>
                  </div>
                  <div className="sm:col-span-8 text-[#5C6166] leading-relaxed">
                    {warDim === 'ptsd' ? (
                      <>
                        Past-year:{' '}
                        <strong className="font-mono text-[#303438] font-medium">
                          {w.ptsdPastYear}
                        </strong>{' '}
                        · Lifetime:{' '}
                        <strong className="font-mono text-[#303438] font-medium">
                          {w.ptsdLifetime}
                        </strong>
                      </>
                    ) : (
                      w[warDim]
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#7E8387] leading-relaxed">
              Veteran age, survivor bias, diagnostic shifts (DSM-III vs. DSM-5), study design, and
              time since deployment complicate direct cross-war comparisons.
            </p>
          </div>

          {/* Optional annual table toggle */}
          <div className="pt-3 border-t border-[#EDE8DB]">
            <button
              type="button"
              onClick={() => setShowTable((s) => !s)}
              className="text-[12px] text-[#246D78] font-medium hover:underline underline-offset-2"
            >
              {showTable ? 'Hide annual data table' : 'Show observed vs. fitted annual table'}
            </button>
            {showTable && (
              <div className="mt-3 max-h-64 overflow-auto border-y border-[#E8E3D5]">
                <table className="w-full text-left border-collapse min-w-[520px] text-[11.5px]">
                  <thead className="sticky top-0 bg-[#FFFDF5] border-b border-[#CCC6B5] text-[#7E8387]">
                    <tr>
                      <th className="py-1.5 pr-2 font-medium">Year</th>
                      <th className="py-1.5 px-2 font-medium text-right">Homicide</th>
                      <th className="py-1.5 px-2 font-medium text-right">Men 15–29</th>
                      {cumulativeSuite.hasVietnamSeries && (
                        <th className="py-1.5 px-2 font-medium text-right">VN ret.</th>
                      )}
                      <th className="py-1.5 px-2 font-medium text-right">HIV</th>
                      <th className="py-1.5 px-2 font-medium text-right">COVID</th>
                      <th className="py-1.5 pl-2 font-medium text-right">Model fit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1ECE0] font-mono tabular-nums">
                    {cumulativeSuite.rows.map((r) => {
                      const fit = cumulativeSuite.models.covid?.fittedByYear[r.year];
                      return (
                        <tr key={r.year}>
                          <td className="py-1 pr-2 text-[#303438]">{r.year}</td>
                          <td className="py-1 px-2 text-right text-[#D95D55]">
                            {r.homicideRate !== null ? r.homicideRate.toFixed(1) : '—'}
                          </td>
                          <td className="py-1 px-2 text-right text-[#39A99C]">
                            {r.youngMenPct !== null ? `${r.youngMenPct.toFixed(2)}%` : '—'}
                          </td>
                          {cumulativeSuite.hasVietnamSeries && (
                            <td className="py-1 px-2 text-right text-[#D9A441]">
                              {r.vietnamReturningPct !== null
                                ? `${r.vietnamReturningPct.toFixed(2)}%`
                                : '—'}
                            </td>
                          )}
                          <td className="py-1 px-2 text-right text-[#9271C4]">
                            {r.hivMortality !== null ? r.hivMortality.toFixed(1) : '—'}
                          </td>
                          <td className="py-1 px-2 text-right text-[#518FC8]">
                            {r.covidMortality !== null ? r.covidMortality.toFixed(1) : '—'}
                          </td>
                          <td className="py-1 pl-2 text-right text-[#246D78]">
                            {fit !== undefined ? fit.toFixed(2) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </DrawerRow>

      {/* 2. How was this calculated? */}
      <DrawerRow
        id="drawer-method"
        title="How was this calculated?"
        subtitle="Regression estimates, robustness checks, and CSV import"
        open={openMap.method}
        onToggle={() => onToggle('method')}
      >
        <div className="space-y-5 text-[12.5px] leading-relaxed text-[#5C6166]">
          <p className="max-w-[65ch]">
            Every fitted curve in this essay is computed directly in your browser using ordinary
            least squares (OLS) linear regression on the <strong className="font-medium text-[#303438]">exact same set of complete years</strong>,
            so adding or removing a variable always compares apples to apples. No numbers are
            pre-baked or smoothed over missing years.
          </p>

          {cumulativeSuite.models.covid && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[490px] text-[12px]">
                <thead>
                  <tr className="border-b border-[#CCC6B5] text-[#7E8387]">
                    <th className="py-2 pr-3 font-medium">Term ({ds.shortName})</th>
                    <th className="py-2 px-2.5 font-medium text-right">Estimate (β)</th>
                    <th className="py-2 px-2.5 font-medium text-right">SE</th>
                    <th className="py-2 px-2.5 font-medium text-right">95% CI</th>
                    <th className="py-2 pl-2.5 font-medium text-right">t-stat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE8DB] font-mono tabular-nums">
                  {cumulativeSuite.models.covid.coefficients.map((c) => (
                    <tr key={c.key}>
                      <td className="py-1.5 pr-3 font-sans text-[#303438]">{c.label}</td>
                      <td className="py-1.5 px-2.5 text-right">{c.estimate.toFixed(4)}</td>
                      <td className="py-1.5 px-2.5 text-right">{c.stdError.toFixed(4)}</td>
                      <td className="py-1.5 px-2.5 text-right">
                        [{c.ciLow.toFixed(3)}, {c.ciHigh.toFixed(3)}]
                      </td>
                      <td className="py-1.5 pl-2.5 text-right">{c.tStat.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {comp.firstDiffFull && (
            <p className="max-w-[65ch]">
              <strong className="font-medium text-[#303438]">Year-to-year check:</strong>{' '}
              Regressing annual <em>changes</em> (Δhomicide on Δyoung men, ΔHIV, and ΔCOVID) across{' '}
              <span className="font-mono tabular-nums">{comp.firstDiffFull.n}</span> consecutive
              pairs gives{' '}
              <span className="font-mono tabular-nums text-[#303438]">
                R² = {formatPct(comp.firstDiffFull.rSquared)}
              </span>{' '}
              (adj. {formatPct(comp.firstDiffFull.adjRSquared)}), a stricter check against shared
              long-term trends.
            </p>
          )}

          {selectedId === 'us' && usCumulativeSuite.postwarDemoPlusVietnam && (
            <p className="max-w-[65ch]">
              <strong className="font-medium text-[#303438]">Vietnam postwar window (1950–1980):</strong>{' '}
              Inside those {usCumulativeSuite.postwarDemo?.n} years, demography alone explains{' '}
              <span className="font-mono tabular-nums">
                {formatPct(usCumulativeSuite.postwarDemo?.rSquared ?? null)}
              </span>
              ; adding net returning troop drawdown raises fit to{' '}
              <span className="font-mono tabular-nums text-[#246D78]">
                {formatPct(usCumulativeSuite.postwarDemoPlusVietnam.rSquared)}
              </span>{' '}
              ({(usCumulativeSuite.postwarDeltaVietnam ?? 0) >= 0 ? '+' : ''}
              {((usCumulativeSuite.postwarDeltaVietnam ?? 0) * 100).toFixed(1)} pts).
            </p>
          )}

          {/* Local CSV import & download */}
          <div className="pt-4 border-t border-[#EDE8DB] space-y-3 max-w-2xl">
            <div className="text-[12px] font-medium text-[#303438]">
              Import or download CSV data (stays local in your browser)
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px]">
              <span className="text-[#7E8387]">Target:</span>
              {JURISDICTION_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setImportTarget(id);
                    setImportStatus(null);
                  }}
                  className={
                    importTarget === id
                      ? 'text-[#303438] font-medium underline underline-offset-4'
                      : 'text-[#7E8387] hover:text-[#303438]'
                  }
                >
                  {datasets[id].name}
                  {datasets[id].isImported ? '*' : ''}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px]">
              <button
                type="button"
                onClick={() =>
                  triggerCsvDownload(
                    `social-tectonics-${importTarget}.csv`,
                    datasetToCsv(targetDs, comparisons[importTarget])
                  )
                }
                className="text-[#303438] font-medium underline underline-offset-4 decoration-[#CCC6B5] hover:decoration-[#303438]"
              >
                Download {targetDs.shortName} CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerCsvDownload('social-tectonics-template.csv', templateCsv())
                }
                className="text-[#5C6166] underline underline-offset-4 decoration-[#E8E3D5] hover:text-[#303438]"
              >
                Template CSV
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="text-[#246D78] font-medium underline underline-offset-4"
              >
                Choose .csv file
              </button>
              {targetDs.isImported && (
                <button
                  type="button"
                  onClick={() => {
                    onReset(importTarget);
                    setImportStatus({
                      type: 'ok',
                      messages: [`Restored bundled data for ${targetDs.name}.`],
                    });
                  }}
                  className="text-[#D95D55] underline underline-offset-4"
                >
                  Reset
                </button>
              )}
            </div>
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`year,homicide_rate_per_100k,young_men_15_29_pct,hiv_mortality_per_100k,covid_mortality_per_100k,note\n1980,14.5,14.1,0,0,`}
              className="w-full font-mono text-[11px] bg-white border border-[#DDD7C7] p-2.5 text-[#303438] placeholder:text-[#A8A396] focus:outline-none focus:border-[#246D78]"
            />
            <div className="flex items-center justify-between gap-4">
              <span className="text-[11px] text-[#7E8387]">
                Blank or NA cells stay visibly missing.
              </span>
              <button
                type="button"
                disabled={!pasteText.trim()}
                onClick={() => handleApplyCsv(pasteText)}
                className="px-3.5 py-1.5 bg-[#246D78] text-[#FFFDF5] text-[12px] font-medium rounded-sm disabled:opacity-35 hover:bg-[#1B5760] transition-colors whitespace-nowrap shrink-0"
              >
                Validate &amp; apply
              </button>
            </div>
            {importStatus && (
              <div
                className={`text-[11.5px] ${
                  importStatus.type === 'error' ? 'text-[#D95D55]' : 'text-[#246D78]'
                }`}
              >
                {importStatus.messages.map((m, i) => (
                  <p key={i}>{m}</p>
                ))}
              </div>
            )}
          </div>
        </div>
      </DrawerRow>

      {/* 3. Data and sources */}
      <DrawerRow
        id="drawer-sources"
        title="Data and sources"
        subtitle="Footnotes, agencies, and verified public datasets"
        open={openMap.sources}
        onToggle={() => onToggle('sources')}
      >
        <div className="space-y-5 text-[12px] leading-relaxed text-[#5C6166]">
          <ol className="list-decimal pl-5 space-y-1.5 max-w-[65ch]">
            <li id="fn-1">
              National homicide rates combine NCHS Vital Statistics and FBI UCR records (1950–2024;
              2024 is provisional). State tabs display verified FBI UCR benchmark years.
            </li>
            <li id="fn-2">
              Age-and-sex share (males aged 15–29 as % of total population) draws from U.S. Census
              Bureau decennial enumerations and intercensal estimates; Daly &amp; Wilson document
              the cross-cultural concentration of violence among young men.
            </li>
            <li id="fn-3">
              Vietnam series uses verified DoD/DMDC annual net drawdowns of in-country deployed
              troops (peak 177,800 returning in 1971). VA era totals: {VIETNAM_COHORT_ANCHORS.inCountryVietnam}{' '}
              in-country, {VIETNAM_COHORT_ANCHORS.southeastAsiaTheater} theater,{' '}
              {VIETNAM_COHORT_ANCHORS.eraTotalServed} global era ({VIETNAM_COHORT_ANCHORS.shareOfMaleGeneration}{' '}
              of male generation).
            </li>
            <li id="fn-4">
              U.S. HIV/AIDS mortality comes from CDC/NCHS. Formal ICD death coding began in 1987,
              so 1981–1986 remain visibly blank.
            </li>
            <li id="fn-5">
              COVID-19 mortality comes from CDC/NCHS provisional and final mortality summaries
              (2020–2024; structural zero prior to 2020).
            </li>
          </ol>

          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-3 pt-3 border-t border-[#EDE8DB]">
            {[...ds.sources, ...VIETNAM_SOURCES.slice(0, 4)].map((s) => (
              <div key={s.label}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#303438] underline underline-offset-2 decoration-[#CCC6B5] hover:decoration-[#303438]"
                >
                  {s.label}
                </a>
                <div className="text-[11px] text-[#7E8387]">{s.agency}</div>
                <p className="text-[11px] text-[#5C6166] mt-0.5">{s.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </DrawerRow>

      {/* 4. Scientific limitations */}
      <DrawerRow
        id="drawer-limitations"
        title="Scientific limitations"
        subtitle="Correlation vs. causation, missing series, and caveats"
        open={openMap.limitations}
        onToggle={() => onToggle('limitations')}
      >
        <ul className="space-y-2.5 list-disc pl-5 text-[12.5px] leading-relaxed text-[#5C6166] max-w-[65ch]">
          <li>
            <strong className="font-medium text-[#303438]">Correlation is not causation:</strong>{' '}
            These curves describe historical co-movement across decades. They do not prove that
            demographic shifts, troop returns, or epidemic mortality directly caused homicide rates
            to rise or fall, nor do they substitute for forecasting models.
          </li>
          <li>
            <strong className="font-medium text-[#303438]">Hypotheses vs. observations:</strong>{' '}
            Links between epidemic fear, combat uncertainty (EMCT), and social trust are testable
            theoretical mechanisms—not settled empirical findings.
          </li>
          <li>
            <strong className="font-medium text-[#303438]">Veterans &amp; non-stigmatization:</strong>{' '}
            Examining wartime transition strain does not imply that Vietnam veterans generally became
            violent. The vast majority returned safely to civilian life.
          </li>
          <li>
            <strong className="font-medium text-[#303438]">Missing veteran &amp; polling records:</strong>{' '}
            Annual counts of <em>separated civilian Vietnam veterans aged 15–29</em> require
            restricted-use Census PUMS / VA VetPop microdata and are omitted rather than estimated
            with an arbitrary decay function. Gallup’s “mistake” poll covers only {gallupCount} years
            (1965–1971, 1973; 1972 unpolled), insufficient for a reliable interaction regression.
          </li>
          <li>
            <strong className="font-medium text-[#303438]">Omitted confounders:</strong> Key
            factors—firearm prevalence, drug markets, economic conditions, lead exposure, trauma
            medicine, policing, and incarceration—are not included in this parsimonious model.
          </li>
          <li>
            <strong className="font-medium text-[#303438]">Provisional &amp; state data:</strong>{' '}
            2024 figures are provisional. State tabs ship with verified FBI UCR homicide benchmarks
            and await complete Census/CDC state predictor CSV uploads for state-level regressions.
          </li>
        </ul>
      </DrawerRow>
    </section>
  );
}

function DrawerRow({
  id,
  title,
  subtitle,
  open,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  subtitle: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div id={id} className="py-1">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full py-4 flex items-center justify-between gap-4 text-left group"
      >
        <div>
          <div className="font-serif text-[1.15rem] font-medium text-[#303438] group-hover:text-[#246D78] transition-colors">
            {title}
          </div>
          <div className="text-[12px] text-[#7E8387] mt-0.5">{subtitle}</div>
        </div>
        <span className="text-[#7E8387] shrink-0">
          {open ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
      </button>
      {open && <div className="pb-6 pt-1">{children}</div>}
    </div>
  );
}
