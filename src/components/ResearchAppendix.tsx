import { useRef, useState } from 'react';
import {
  DataPoint,
  JurisdictionDataset,
  JurisdictionId,
  NestedModelComparison,
} from '../types/data';
import { JURISDICTION_ORDER } from '../data/datasets';
import { formatNum, formatPct } from '../lib/statistics';
import { CumulativeSuite } from '../lib/cumulativeModels';
import {
  datasetToCsv,
  parseAndValidateCsv,
  templateCsv,
  triggerCsvDownload,
} from '../lib/csv';

interface ResearchAppendixProps {
  open: boolean;
  onToggleOpen: () => void;
  selectedId: JurisdictionId;
  datasets: Record<JurisdictionId, JurisdictionDataset>;
  comparisons: Record<JurisdictionId, NestedModelComparison>;
  usCumulativeSuite?: CumulativeSuite;
  onImport: (id: JurisdictionId, rows: DataPoint[]) => void;
  onReset: (id: JurisdictionId) => void;
}

type TabId = 'stats' | 'data' | 'sources' | 'import';

export function ResearchAppendix({
  open,
  onToggleOpen,
  selectedId,
  datasets,
  comparisons,
  usCumulativeSuite,
  onImport,
  onReset,
}: ResearchAppendixProps) {
  const [tab, setTab] = useState<TabId>('stats');
  const [importTarget, setImportTarget] = useState<JurisdictionId>(selectedId);
  const [pasteText, setPasteText] = useState('');
  const [status, setStatus] = useState<{
    type: 'ok' | 'error';
    messages: string[];
    warnings?: string[];
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const ds = datasets[selectedId];
  const comp = comparisons[selectedId];
  const targetDs = datasets[importTarget];

  const handleApplyCsv = (raw: string) => {
    const res = parseAndValidateCsv(raw);
    if (!res.ok) {
      setStatus({ type: 'error', messages: res.errors, warnings: res.warnings });
      return;
    }
    onImport(importTarget, res.data);
    setStatus({
      type: 'ok',
      messages: [
        `Loaded ${res.data.length} annual rows (${res.completeRows} complete) into ${targetDs.name}. Models recalculated.`,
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
      id="research-appendix"
      className="mt-16 sm:mt-20 pt-6 border-t border-[#DDD7CB]"
    >
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={open}
        className="w-full flex items-baseline justify-between gap-4 text-left py-2 group"
      >
        <span className="font-serif text-lg font-medium text-[#1C1917] group-hover:text-[#57524B] transition-colors">
          Research appendix
        </span>
        <span className="text-xs text-[#787166] whitespace-nowrap shrink-0">
          {open ? 'Hide details −' : 'Methodology, sources & CSV import +'}
        </span>
      </button>

      {open && (
        <div className="pt-5 pb-4 space-y-6 text-xs text-[#57524B]">
          {/* Subtle text tabs */}
          <div className="flex flex-wrap gap-x-5 gap-y-2 border-b border-[#E0DAD0]">
            {(
              [
                ['stats', 'Statistics & robustness'],
                ['data', 'Observed vs. fitted'],
                ['sources', 'Sources & coding notes'],
                ['import', 'Import / download CSV'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`pb-2.5 border-b -mb-px font-medium transition-colors whitespace-nowrap ${
                  tab === id
                    ? 'border-[#1C1917] text-[#1C1917]'
                    : 'border-transparent text-[#787166] hover:text-[#1C1917]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'stats' && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-x-6 gap-y-1 font-mono tabular-nums text-[#1C1917]">
                <span>Jurisdiction: {ds.name}</span>
                <span>n = {comp.commonSampleN} complete years</span>
                <span>Sample: {comp.commonSampleLabel}</span>
              </div>

              {comp.fullThree ? (
                <>
                  {/* Nested model table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[460px]">
                      <thead>
                        <tr className="border-b border-[#C9C1B2] text-[#787166]">
                          <th className="py-2 pr-4 font-medium">Nested model (identical years)</th>
                          <th className="py-2 px-3 font-medium text-right">R²</th>
                          <th className="py-2 px-3 font-medium text-right">Adj. R²</th>
                          <th className="py-2 px-3 font-medium text-right">RMSE</th>
                          <th className="py-2 pl-3 font-medium text-right">ΔR² vs. Young men</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EBE5DA] font-mono tabular-nums">
                        {[
                          { name: 'Young men alone', res: comp.demoOnly, d: null as number | null },
                          { name: 'Young men + HIV/AIDS', res: comp.demoAndHiv, d: comp.deltaHiv },
                          { name: 'Young men + COVID-19', res: comp.demoAndCovid, d: comp.deltaCovid },
                          { name: 'All three predictors', res: comp.fullThree, d: comp.deltaBoth },
                        ].map((row) => (
                          <tr key={row.name}>
                            <td className="py-2 pr-4 font-sans text-[#1C1917]">{row.name}</td>
                            <td className="py-2 px-3 text-right">{formatPct(row.res?.rSquared ?? null, 1)}</td>
                            <td className="py-2 px-3 text-right">{formatPct(row.res?.adjRSquared ?? null, 1)}</td>
                            <td className="py-2 px-3 text-right">{formatNum(row.res?.rmse ?? null, 3)}</td>
                            <td className="py-2 pl-3 text-right">
                              {row.d === null ? 'baseline' : `${row.d >= 0 ? '+' : ''}${(row.d * 100).toFixed(1)} pts`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Full 3-predictor OLS coefficients */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[520px]">
                      <thead>
                        <tr className="border-b border-[#C9C1B2] text-[#787166]">
                          <th className="py-2 pr-4 font-medium">Three-predictor term</th>
                          <th className="py-2 px-3 font-medium text-right">Estimate (β)</th>
                          <th className="py-2 px-3 font-medium text-right">SE</th>
                          <th className="py-2 px-3 font-medium text-right">95% CI</th>
                          <th className="py-2 px-3 font-medium text-right">t-stat</th>
                          <th className="py-2 pl-3 font-medium text-right">Approx. p</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EBE5DA] font-mono tabular-nums">
                        {comp.fullThree.coefficients.map((c) => (
                          <tr key={c.key}>
                            <td className="py-2 pr-4 font-sans text-[#1C1917]">{c.label}</td>
                            <td className="py-2 px-3 text-right">{c.estimate.toFixed(4)}</td>
                            <td className="py-2 px-3 text-right">{c.stdError.toFixed(4)}</td>
                            <td className="py-2 px-3 text-right">
                              [{c.ciLow.toFixed(3)}, {c.ciHigh.toFixed(3)}]
                            </td>
                            <td className="py-2 px-3 text-right">{c.tStat.toFixed(2)}</td>
                            <td className="py-2 pl-3 text-right">{c.pApprox}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Cumulative 4-predictor U.S. progression (matches Section 5) */}
                  {selectedId === 'us' && usCumulativeSuite?.models.covid && (
                    <div className="pt-3 border-t border-[#EBE5DA] space-y-3">
                      <div className="text-[#1C1917] font-medium">
                        Cumulative essay model including Vietnam returning personnel (n ={' '}
                        {usCumulativeSuite.commonSampleN} identical yrs)
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[520px]">
                          <thead>
                            <tr className="border-b border-[#C9C1B2] text-[#787166]">
                              <th className="py-2 pr-4 font-medium">Four-predictor term</th>
                              <th className="py-2 px-3 font-medium text-right">Estimate (β)</th>
                              <th className="py-2 px-3 font-medium text-right">SE</th>
                              <th className="py-2 px-3 font-medium text-right">95% CI</th>
                              <th className="py-2 pl-3 font-medium text-right">t-stat</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EBE5DA] font-mono tabular-nums">
                            {usCumulativeSuite.models.covid.coefficients.map((c) => (
                              <tr key={c.key}>
                                <td className="py-2 pr-4 font-sans text-[#1C1917]">{c.label}</td>
                                <td className="py-2 px-3 text-right">{c.estimate.toFixed(4)}</td>
                                <td className="py-2 px-3 text-right">{c.stdError.toFixed(4)}</td>
                                <td className="py-2 px-3 text-right">
                                  [{c.ciLow.toFixed(3)}, {c.ciHigh.toFixed(3)}]
                                </td>
                                <td className="py-2 pl-3 text-right">{c.tStat.toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="font-mono tabular-nums text-[11px] text-[#57524B]">
                        Cumulative R²: {formatPct(usCumulativeSuite.models.demo?.rSquared ?? null)} →{' '}
                        {formatPct(usCumulativeSuite.models.vietnam?.rSquared ?? null)} →{' '}
                        {formatPct(usCumulativeSuite.models.hiv?.rSquared ?? null)} →{' '}
                        <span className="text-[#5B3782] font-medium">
                          {formatPct(usCumulativeSuite.models.covid.rSquared)}
                        </span>{' '}
                        (adj. {formatPct(usCumulativeSuite.models.covid.adjRSquared)}, RMSE{' '}
                        {formatNum(usCumulativeSuite.models.covid.rmse, 3)}).
                      </div>
                    </div>
                  )}

                  {/* First-difference robustness check */}
                  {comp.firstDiffFull && (
                    <div className="pt-2 space-y-2">
                      <p className="leading-relaxed max-w-3xl">
                        <strong className="font-medium text-[#1C1917]">First-difference robustness check:</strong>{' '}
                        Regressing year-over-year changes (Δhomicide on Δyoung men, ΔHIV, and ΔCOVID) across{' '}
                        <span className="font-mono tabular-nums">{comp.firstDiffFull.n}</span> consecutive annual
                        pairs yields{' '}
                        <span className="font-mono tabular-nums text-[#1C1917]">
                          R² = {formatPct(comp.firstDiffFull.rSquared, 1)}
                        </span>{' '}
                        (adj. {formatPct(comp.firstDiffFull.adjRSquared, 1)}). Annual level regressions can be
                        inflated by shared multi-decade trends and serial autocorrelation; first differences
                        provide a stricter check on year-to-year co-movement.
                      </p>
                      <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] tabular-nums text-[#57524B]">
                        {comp.firstDiffFull.coefficients.map((c) => (
                          <span key={c.key}>
                            {c.key === 'intercept' ? 'α' : `Δ${c.key}`}: {c.estimate.toFixed(3)} (t={c.tStat.toFixed(2)})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-[13px] leading-relaxed max-w-2xl">
                  {ds.missingDataNotice ??
                    `Complete annual predictors are not yet bundled for ${ds.name}.`}
                  {' '}Use the <em>Import / download CSV</em> tab to load verified Census and CDC WONDER exports
                  for independent state OLS estimation.
                </p>
              )}

              <p className="leading-relaxed text-[#787166] max-w-3xl pt-2 border-t border-[#EBE5DA]">
                Historical statistical fit is descriptive only. It does not establish causality or
                prospective forecasting accuracy, and omits confounders such as firearm prevalence,
                drug-market shifts, economic conditions, lead exposure, trauma care, and policing.
              </p>
            </div>
          )}

          {tab === 'data' && (
            <div className="max-h-72 overflow-y-auto overflow-x-auto border-y border-[#E0DAD0]">
              <table className="w-full text-left border-collapse min-w-[560px]">
                <thead className="sticky top-0 bg-[#FBF9F5] border-b border-[#C9C1B2] text-[#787166]">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Year</th>
                    <th className="py-2 px-2 font-medium text-right">Actual</th>
                    <th className="py-2 px-2 font-medium text-right">Men 15–29</th>
                    <th className="py-2 px-2 font-medium text-right">HIV</th>
                    <th className="py-2 px-2 font-medium text-right">COVID</th>
                    <th className="py-2 px-2 font-medium text-right">Demo fit</th>
                    <th className="py-2 px-2 font-medium text-right">3-Pred fit</th>
                    <th className="py-2 pl-2 font-medium text-right">Resid.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE0] font-mono tabular-nums">
                  {ds.data.map((d) => {
                    const df = comp.demoOnly?.fittedByYear[d.year];
                    const ff = comp.fullThree?.fittedByYear[d.year];
                    const rr = comp.fullThree?.residualByYear[d.year];
                    return (
                      <tr key={d.year}>
                        <td className="py-1 pr-3 text-[#1C1917] font-medium">{d.year}</td>
                        <td className="py-1 px-2 text-right">{d.homicideRate !== null ? d.homicideRate.toFixed(1) : '—'}</td>
                        <td className="py-1 px-2 text-right text-[#1D4E89]">{d.youngMenPct !== null ? `${d.youngMenPct.toFixed(2)}%` : '—'}</td>
                        <td className="py-1 px-2 text-right text-[#C2591A]">{d.hivMortality !== null ? d.hivMortality.toFixed(1) : '—'}</td>
                        <td className="py-1 px-2 text-right text-[#A6262C]">{d.covidMortality !== null ? d.covidMortality.toFixed(1) : '—'}</td>
                        <td className="py-1 px-2 text-right">{df !== undefined ? df.toFixed(2) : '—'}</td>
                        <td className="py-1 px-2 text-right text-[#5B3782]">{ff !== undefined ? ff.toFixed(2) : '—'}</td>
                        <td className="py-1 pl-2 text-right">{rr !== undefined ? `${rr >= 0 ? '+' : ''}${rr.toFixed(2)}` : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'sources' && (
            <div className="space-y-5 max-w-3xl">
              <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                {ds.classificationNotes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
              <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4 pt-2 border-t border-[#EBE5DA]">
                {ds.sources.map((s) => (
                  <div key={s.label} className="space-y-0.5">
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#1C1917] underline underline-offset-2 decoration-[#C9C1B2] hover:decoration-[#1C1917]"
                    >
                      {s.label}
                    </a>
                    <div className="text-[11px] text-[#787166]">
                      {s.agency} · {s.coverage}
                    </div>
                    <p className="text-[11.5px] leading-relaxed">{s.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'import' && (
            <div className="space-y-4 max-w-2xl">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="text-[#787166]">Target:</span>
                {JURISDICTION_ORDER.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setImportTarget(id);
                      setStatus(null);
                    }}
                    className={`underline-offset-4 ${
                      importTarget === id
                        ? 'text-[#1C1917] font-medium underline'
                        : 'text-[#787166] hover:text-[#1C1917]'
                    }`}
                  >
                    {datasets[id].name}
                    {datasets[id].isImported ? '*' : ''}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <button
                  type="button"
                  onClick={() =>
                    triggerCsvDownload(
                      `social-tectonics-${importTarget}.csv`,
                      datasetToCsv(targetDs, comparisons[importTarget])
                    )
                  }
                  className="text-[#1C1917] font-medium underline underline-offset-4 decoration-[#C9C1B2] hover:decoration-[#1C1917]"
                >
                  Download {targetDs.shortName} CSV
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerCsvDownload('social-tectonics-template.csv', templateCsv())
                  }
                  className="text-[#57524B] underline underline-offset-4 decoration-[#DDD7CB] hover:text-[#1C1917]"
                >
                  Download template CSV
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
                  className="text-[#1D4E89] font-medium underline underline-offset-4"
                >
                  Choose .csv file
                </button>
                {targetDs.isImported && (
                  <button
                    type="button"
                    onClick={() => {
                      onReset(importTarget);
                      setStatus({
                        type: 'ok',
                        messages: [`Restored bundled data for ${targetDs.name}.`],
                      });
                    }}
                    className="text-[#A6262C] underline underline-offset-4"
                  >
                    Reset to bundled
                  </button>
                )}
              </div>

              <textarea
                rows={5}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={`year,homicide_rate_per_100k,young_men_15_29_pct,hiv_mortality_per_100k,covid_mortality_per_100k,note\n1980,14.5,14.1,0,0,\n1995,10.5,11.6,18.9,0,`}
                className="w-full font-mono text-[11px] bg-white border border-[#C9C1B2] p-2.5 text-[#1C1917] placeholder:text-[#A39B8D] focus:outline-none focus:border-[#1C1917]"
              />

              <div className="flex items-center justify-between gap-4">
                <span className="text-[11px] text-[#787166]">
                  Blank or NA cells stay visibly missing. Processed locally in your browser.
                </span>
                <button
                  type="button"
                  disabled={!pasteText.trim()}
                  onClick={() => handleApplyCsv(pasteText)}
                  className="px-3.5 py-1.5 bg-[#1C1917] text-[#FBF9F5] font-medium rounded-sm disabled:opacity-35 hover:bg-[#332E2A] transition-colors whitespace-nowrap shrink-0"
                >
                  Validate &amp; apply
                </button>
              </div>

              {status && (
                <div
                  className={`text-[11.5px] leading-relaxed ${
                    status.type === 'error' ? 'text-[#A6262C]' : 'text-[#1D4E89]'
                  }`}
                >
                  {status.messages.map((m, i) => (
                    <p key={i}>{m}</p>
                  ))}
                  {status.warnings?.map((w, i) => (
                    <p key={`w-${i}`} className="text-[#787166]">
                      Note: {w}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
