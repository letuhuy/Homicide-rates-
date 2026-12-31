import { useState } from 'react';
import { ChevronDown, ChevronUp, Download, Upload, ExternalLink } from 'lucide-react';
import {
  JurisdictionDataset,
  NestedModelComparison,
  OlsResult,
  PredictorKey,
} from '../types/data';
import { formatNum, formatPct } from '../lib/statistics';
import { datasetToCsv, triggerCsvDownload } from '../lib/csv';

interface VarianceAndControlsProps {
  dataset: JurisdictionDataset;
  comparison: NestedModelComparison;
  activePredictors: Record<PredictorKey, boolean>;
  onTogglePredictor: (key: PredictorKey) => void;
  interactiveModel: OlsResult | null;
  onOpenImport: () => void;
}

export function VarianceAndControls({
  dataset,
  comparison,
  activePredictors,
  onTogglePredictor,
  interactiveModel,
  onOpenImport,
}: VarianceAndControlsProps) {
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [diagTab, setDiagTab] = useState<'coefficients' | 'firstdiff' | 'table' | 'sources'>('coefficients');

  const hasModels = comparison.demoOnly !== null && comparison.fullThree !== null;
  const activeCount = Object.values(activePredictors).filter(Boolean).length;

  const isExactFull =
    activePredictors.youngMen && activePredictors.hiv && activePredictors.covid;
  const isExactDemo =
    activePredictors.youngMen && !activePredictors.hiv && !activePredictors.covid;

  const handleDownloadCsv = () => {
    const csv = datasetToCsv(dataset, comparison);
    triggerCsvDownload(`social-tectonics-${dataset.id}-data.csv`, csv);
  };

  // Summary metrics for homicide-only jurisdictions (CA, NY, TX before CSV import)
  const homPoints = dataset.data.filter((d) => d.homicideRate !== null);
  const peakHom = homPoints.reduce<{ year: number; rate: number } | null>(
    (best, d) =>
      best === null || (d.homicideRate as number) > best.rate
        ? { year: d.year, rate: d.homicideRate as number }
        : best,
    null
  );
  const low2014 = dataset.data.find((d) => d.year === 2014)?.homicideRate ?? null;
  const val2019 = dataset.data.find((d) => d.year === 2019)?.homicideRate ?? null;
  const val2021 = dataset.data.find((d) => d.year === 2021)?.homicideRate ?? null;
  const val2024 = dataset.data.find((d) => d.year === 2024)?.homicideRate ?? null;

  return (
    <div className="space-y-5">
      {/* Variance Explained Strip — 4 unboxed typographic indicators */}
      {hasModels ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#DDD7CB] divide-y lg:divide-y-0 lg:divide-x divide-[#DDD7CB]">
          <MetricCell
            label="Young men alone"
            value={formatPct(comparison.demoOnly!.rSquared)}
            sub={`Baseline · n = ${comparison.commonSampleN}`}
            accent="#1D4E89"
          />
          <MetricCell
            label="Young men + HIV/AIDS"
            value={formatPct(comparison.demoAndHiv!.rSquared)}
            sub={
              comparison.deltaHiv !== null
                ? `${comparison.deltaHiv >= 0 ? '+' : ''}${(comparison.deltaHiv * 100).toFixed(1)} pts vs. demographic`
                : '—'
            }
            accent="#C2591A"
          />
          <MetricCell
            label="Young men + COVID-19"
            value={formatPct(comparison.demoAndCovid!.rSquared)}
            sub={
              comparison.deltaCovid !== null
                ? `${comparison.deltaCovid >= 0 ? '+' : ''}${(comparison.deltaCovid * 100).toFixed(1)} pts vs. demographic`
                : '—'
            }
            accent="#A6262C"
          />
          <MetricCell
            label="All three predictors"
            value={formatPct(comparison.fullThree!.rSquared)}
            sub={
              comparison.deltaBoth !== null
                ? `${comparison.deltaBoth >= 0 ? '+' : ''}${(comparison.deltaBoth * 100).toFixed(1)} pts vs. demographic`
                : '—'
            }
            accent="#5B3782"
          />
        </div>
      ) : (
        <div className="border-y border-[#DDD7CB] py-4 px-1">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <MetricCell
              label="Historical peak"
              value={peakHom ? `${peakHom.rate.toFixed(1)}` : '—'}
              sub={peakHom ? `per 100k in ${peakHom.year}` : 'No observations'}
              accent="#141413"
              compact
            />
            <MetricCell
              label="2014–2019 low"
              value={val2019 !== null ? val2019.toFixed(1) : low2014 !== null ? low2014.toFixed(1) : '—'}
              sub={
                val2019 !== null
                  ? `per 100k in 2019 (2014: ${low2014?.toFixed(1) ?? '—'})`
                  : 'per 100k'
              }
              accent="#141413"
              compact
            />
            <MetricCell
              label="2021 pandemic rate"
              value={val2021 !== null ? val2021.toFixed(1) : '—'}
              sub={
                val2021 !== null && val2019 !== null
                  ? `${(((val2021 - val2019) / val2019) * 100).toFixed(0)}% above 2019`
                  : 'per 100k'
              }
              accent="#A6262C"
              compact
            />
            <MetricCell
              label="OLS variance explained"
              value="Pending"
              sub="State predictors not bundled"
              accent="#5C564E"
              compact
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E8E3DA] text-[13px] text-[#5C564E]">
            <p className="max-w-3xl leading-relaxed">
              {dataset.missingDataNotice ??
                `Complete predictor series are not bundled for ${dataset.name}. Import a validated CSV export to compute independent OLS regressions.`}
              {val2024 !== null ? ` Latest verified benchmark: ${val2024.toFixed(1)} per 100k (2024, provisional).` : ''}
            </p>
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#FBF9F5] bg-[#1C1917] rounded-md hover:bg-[#332E2A] transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Import state CSV
            </button>
          </div>
        </div>
      )}

      {/* Interactive Predictor Switches + Expandable Methodology Trigger */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 py-1">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="text-xs font-medium text-[#5C564E] mr-1 whitespace-nowrap">
            Explore model predictors:
          </span>
          <PredictorSwitch
            label="Young men"
            color="#1D4E89"
            active={activePredictors.youngMen}
            onClick={() => onTogglePredictor('youngMen')}
          />
          <PredictorSwitch
            label="HIV/AIDS mortality"
            color="#C2591A"
            active={activePredictors.hiv}
            onClick={() => onTogglePredictor('hiv')}
          />
          <PredictorSwitch
            label="COVID-19 mortality"
            color="#A6262C"
            active={activePredictors.covid}
            onClick={() => onTogglePredictor('covid')}
          />
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          {hasModels && (
            <div className="text-[#1C1917] tabular-nums whitespace-nowrap">
              {activeCount === 0 ? (
                <span className="text-[#5C564E]">Mean-only baseline · R² = 0.0%</span>
              ) : interactiveModel ? (
                <span>
                  {isExactFull
                    ? 'Active fit (full model)'
                    : isExactDemo
                    ? 'Active fit (demographic only)'
                    : 'Active custom fit'}
                  :{' '}
                  <strong className="font-mono font-medium">
                    R² = {formatPct(interactiveModel.rSquared)}
                  </strong>
                  <span className="text-[#787166] mx-1.5" aria-hidden="true">·</span>
                  <span className="text-[#5C564E] font-mono">
                    adj. {formatPct(interactiveModel.adjRSquared)}
                  </span>
                </span>
              ) : null}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMethodologyOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] underline underline-offset-4 decoration-[#C2BAA9] hover:decoration-[#1C1917] transition-colors whitespace-nowrap shrink-0"
          >
            Methodology &amp; diagnostics
            {methodologyOpen ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Methodology, Coefficients, Robustness, Observed vs Fitted & Sources */}
      {methodologyOpen && (
        <div className="border border-[#DDD7CB] bg-[#F3EFE8]/70 rounded-sm p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#DDD7CB] pb-4">
            <div>
              <h3 className="font-serif text-lg font-medium text-[#1C1917]">
                Regression methodology &amp; data provenance — {dataset.name}
              </h3>
              <p className="text-xs text-[#5C564E] mt-1 tabular-nums">
                Sample size: {comparison.commonSampleN > 0 ? `n = ${comparison.commonSampleN} complete years` : 'No complete predictor rows'} ·
                Regression period: {comparison.commonSampleLabel} ·
                Identical observations used across all nested models
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1C1917] border border-[#C2BAA9] bg-[#FBF9F5] rounded-sm hover:bg-white transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download CSV
              </button>
              <button
                type="button"
                onClick={onOpenImport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#FBF9F5] bg-[#1C1917] rounded-sm hover:bg-[#332E2A] transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Import CSV
              </button>
            </div>
          </div>

          {/* Diagnostic sub-tabs */}
          <div className="flex flex-wrap gap-1 border-b border-[#DDD7CB] text-xs">
            {(
              [
                ['coefficients', 'OLS coefficients & CIs'],
                ['firstdiff', 'First-difference test'],
                ['table', 'Observed vs. fitted'],
                ['sources', 'Sources & ICD notes'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setDiagTab(id)}
                className={`px-3 py-2 font-medium border-b-2 -mb-px transition-colors whitespace-nowrap ${
                  diagTab === id
                    ? 'border-[#1C1917] text-[#1C1917]'
                    : 'border-transparent text-[#5C564E] hover:text-[#1C1917]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {diagTab === 'coefficients' && (
            <div className="space-y-4">
              {comparison.fullThree ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs border-b border-[#DDD7CB] pb-4">
                    <div>
                      <div className="text-[#5C564E]">Full model R²</div>
                      <div className="font-mono text-sm font-medium mt-0.5 tabular-nums">
                        {formatPct(comparison.fullThree.rSquared, 2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#5C564E]">Adjusted R²</div>
                      <div className="font-mono text-sm font-medium mt-0.5 tabular-nums">
                        {formatPct(comparison.fullThree.adjRSquared, 2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#5C564E]">Residual SE (RMSE)</div>
                      <div className="font-mono text-sm font-medium mt-0.5 tabular-nums">
                        {formatNum(comparison.fullThree.rmse, 3)} / 100k
                      </div>
                    </div>
                    <div>
                      <div className="text-[#5C564E]">Degrees of freedom</div>
                      <div className="font-mono text-sm font-medium mt-0.5 tabular-nums">
                        df = {comparison.fullThree.dfResidual} (t₉₅ = {comparison.fullThree.tCrit95.toFixed(3)})
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse min-w-[560px]">
                      <thead>
                        <tr className="border-b border-[#C2BAA9] text-[#5C564E]">
                          <th className="py-2 pr-4 font-medium">Three-predictor model term</th>
                          <th className="py-2 px-3 font-medium text-right">Estimate (β)</th>
                          <th className="py-2 px-3 font-medium text-right">Std. Error</th>
                          <th className="py-2 px-3 font-medium text-right">95% CI</th>
                          <th className="py-2 px-3 font-medium text-right">t-stat</th>
                          <th className="py-2 pl-3 font-medium text-right">Approx. p</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DDD7CB] font-mono tabular-nums">
                        {comparison.fullThree.coefficients.map((c) => (
                          <tr key={c.key}>
                            <td className="py-2 pr-4 font-sans text-[#1C1917] font-medium">
                              {c.label}
                            </td>
                            <td className="py-2 px-3 text-right">{c.estimate.toFixed(4)}</td>
                            <td className="py-2 px-3 text-right text-[#5C564E]">{c.stdError.toFixed(4)}</td>
                            <td className="py-2 px-3 text-right text-[#5C564E]">
                              [{c.ciLow.toFixed(3)}, {c.ciHigh.toFixed(3)}]
                            </td>
                            <td className="py-2 px-3 text-right">{c.tStat.toFixed(2)}</td>
                            <td className="py-2 pl-3 text-right text-[#5C564E]">{c.pApprox}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="overflow-x-auto pt-2">
                    <div className="text-xs font-medium text-[#5C564E] mb-2">
                      Nested model comparison (identical sample: {comparison.commonSampleLabel}, n = {comparison.commonSampleN})
                    </div>
                    <table className="w-full text-left text-xs border-collapse min-w-[480px]">
                      <thead>
                        <tr className="border-b border-[#C2BAA9] text-[#5C564E]">
                          <th className="py-2 pr-4 font-medium">Model specification</th>
                          <th className="py-2 px-3 font-medium text-right">R²</th>
                          <th className="py-2 px-3 font-medium text-right">Adjusted R²</th>
                          <th className="py-2 px-3 font-medium text-right">RMSE</th>
                          <th className="py-2 pl-3 font-medium text-right">ΔR² vs. Young Men</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DDD7CB] font-mono tabular-nums">
                        {[
                          { name: 'Young men alone', res: comparison.demoOnly, delta: 0 },
                          { name: 'Young men + HIV/AIDS', res: comparison.demoAndHiv, delta: comparison.deltaHiv },
                          { name: 'Young men + COVID-19', res: comparison.demoAndCovid, delta: comparison.deltaCovid },
                          { name: 'All three predictors', res: comparison.fullThree, delta: comparison.deltaBoth },
                        ].map((m) => (
                          <tr key={m.name}>
                            <td className="py-2 pr-4 font-sans text-[#1C1917]">{m.name}</td>
                            <td className="py-2 px-3 text-right">{formatPct(m.res?.rSquared ?? null, 1)}</td>
                            <td className="py-2 px-3 text-right text-[#5C564E]">{formatPct(m.res?.adjRSquared ?? null, 1)}</td>
                            <td className="py-2 px-3 text-right text-[#5C564E]">{formatNum(m.res?.rmse ?? null, 3)}</td>
                            <td className="py-2 pl-3 text-right text-[#5C564E]">
                              {m.delta === 0 ? 'baseline' : m.delta !== null ? `+${(m.delta * 100).toFixed(1)} pts` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[#5C564E] leading-relaxed">
                  Ordinary least squares coefficients cannot yet be estimated for {dataset.name} because
                  complete predictor observations (young men share, HIV/AIDS mortality, and COVID-19 mortality)
                  are not bundled. Import a validated CSV file to compute independent coefficients and confidence intervals.
                </p>
              )}
              <p className="text-xs text-[#5C564E] leading-relaxed pt-2 border-t border-[#DDD7CB]">
                <strong className="font-medium text-[#1C1917]">Important statistical caution:</strong>{' '}
                Standard errors assume independent, homoscedastic residuals; annual time series typically exhibit serial
                autocorrelation, which can make conventional confidence intervals narrower than true uncertainty.
                Historical statistical fit never proves causality or guarantees prospective predictive accuracy.
              </p>
            </div>
          )}

          {diagTab === 'firstdiff' && (
            <div className="space-y-3">
              <p className="text-xs text-[#5C564E] leading-relaxed">
                Time-series regressions in levels can produce high R² solely from shared multi-decade trends.
                As a robustness check, this specification regresses <em>year-over-year changes</em>{' '}
                (ΔHomicide<sub>t</sub> = Homicide<sub>t</sub> − Homicide<sub>t−1</sub>) on year-over-year changes
                in each predictor using strictly consecutive observed calendar years.
              </p>
              {comparison.firstDiffFull ? (
                <>
                  <div className="flex flex-wrap gap-6 text-xs font-mono tabular-nums pt-1">
                    <span>n = {comparison.firstDiffFull.n} annual changes</span>
                    <span>R² = {formatPct(comparison.firstDiffFull.rSquared, 1)}</span>
                    <span>Adjusted R² = {formatPct(comparison.firstDiffFull.adjRSquared, 1)}</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse min-w-[520px]">
                      <thead>
                        <tr className="border-b border-[#C2BAA9] text-[#5C564E]">
                          <th className="py-2 pr-4 font-medium">First-difference term</th>
                          <th className="py-2 px-3 font-medium text-right">Estimate</th>
                          <th className="py-2 px-3 font-medium text-right">Std. Error</th>
                          <th className="py-2 px-3 font-medium text-right">95% CI</th>
                          <th className="py-2 pl-3 font-medium text-right">t-stat</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DDD7CB] font-mono tabular-nums">
                        {comparison.firstDiffFull.coefficients.map((c) => (
                          <tr key={c.key}>
                            <td className="py-2 pr-4 font-sans text-[#1C1917] font-medium">{c.label}</td>
                            <td className="py-2 px-3 text-right">{c.estimate.toFixed(4)}</td>
                            <td className="py-2 px-3 text-right text-[#5C564E]">{c.stdError.toFixed(4)}</td>
                            <td className="py-2 px-3 text-right text-[#5C564E]">
                              [{c.ciLow.toFixed(3)}, {c.ciHigh.toFixed(3)}]
                            </td>
                            <td className="py-2 pl-3 text-right">{c.tStat.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[#5C564E]">
                  Insufficient consecutive complete annual observations to run the first-difference robustness test for {dataset.name}.
                </p>
              )}
            </div>
          )}

          {diagTab === 'table' && (
            <div className="max-h-80 overflow-y-auto overflow-x-auto border border-[#DDD7CB] bg-[#FBF9F5]">
              <table className="w-full text-left text-xs border-collapse min-w-[600px]">
                <thead className="sticky top-0 bg-[#F3EFE8] border-b border-[#C2BAA9] text-[#5C564E]">
                  <tr>
                    <th className="py-2 px-3 font-medium">Year</th>
                    <th className="py-2 px-3 font-medium text-right">Actual</th>
                    <th className="py-2 px-3 font-medium text-right">Young men %</th>
                    <th className="py-2 px-3 font-medium text-right">HIV / 100k</th>
                    <th className="py-2 px-3 font-medium text-right">COVID / 100k</th>
                    <th className="py-2 px-3 font-medium text-right">Demo fit</th>
                    <th className="py-2 px-3 font-medium text-right">3-Pred fit</th>
                    <th className="py-2 px-3 font-medium text-right">Residual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E3DA] font-mono tabular-nums">
                  {dataset.data.map((d) => {
                    const demoFit = comparison.demoOnly?.fittedByYear[d.year];
                    const fullFit = comparison.fullThree?.fittedByYear[d.year];
                    const resid = comparison.fullThree?.residualByYear[d.year];
                    return (
                      <tr key={d.year} className="hover:bg-[#F3EFE8]/60">
                        <td className="py-1.5 px-3 font-medium text-[#1C1917]">{d.year}</td>
                        <td className="py-1.5 px-3 text-right">
                          {d.homicideRate !== null ? d.homicideRate.toFixed(1) : '—'}
                        </td>
                        <td className="py-1.5 px-3 text-right text-[#1D4E89]">
                          {d.youngMenPct !== null ? `${d.youngMenPct.toFixed(2)}%` : '—'}
                        </td>
                        <td className="py-1.5 px-3 text-right text-[#C2591A]">
                          {d.hivMortality !== null ? d.hivMortality.toFixed(1) : '—'}
                        </td>
                        <td className="py-1.5 px-3 text-right text-[#A6262C]">
                          {d.covidMortality !== null ? d.covidMortality.toFixed(1) : '—'}
                        </td>
                        <td className="py-1.5 px-3 text-right text-[#5C564E]">
                          {demoFit !== undefined ? demoFit.toFixed(2) : '—'}
                        </td>
                        <td className="py-1.5 px-3 text-right text-[#5B3782]">
                          {fullFit !== undefined ? fullFit.toFixed(2) : '—'}
                        </td>
                        <td className="py-1.5 px-3 text-right text-[#5C564E]">
                          {resid !== undefined ? `${resid >= 0 ? '+' : ''}${resid.toFixed(2)}` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {diagTab === 'sources' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-[#1C1917]">Classification &amp; comparability notes</h4>
                <ul className="space-y-1.5 text-xs text-[#5C564E] leading-relaxed list-disc pl-4">
                  {dataset.classificationNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#DDD7CB]">
                {dataset.sources.map((src) => (
                  <div key={src.label} className="space-y-1 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-[#1C1917]">{src.label}</span>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#1D4E89] hover:underline shrink-0"
                      >
                        Source
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                    <div className="text-[#787166]">
                      {src.agency} · {src.coverage}
                    </div>
                    <p className="text-[#5C564E] leading-relaxed">{src.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MetricCell({
  label,
  value,
  sub,
  accent,
  compact = false,
}: {
  label: string;
  value: string;
  sub: string;
  accent: string;
  compact?: boolean;
}) {
  return (
    <div className={compact ? 'py-1' : 'py-4 px-3 sm:px-5 first:pl-1'}>
      <div className="flex items-center gap-2 text-xs text-[#5C564E]">
        <span
          className="inline-block w-3 h-0.5 shrink-0"
          style={{ backgroundColor: accent }}
          aria-hidden="true"
        />
        <span className="truncate">{label}</span>
      </div>
      <div className="font-serif text-2xl sm:text-[28px] font-medium text-[#1C1917] mt-1 tabular-nums leading-tight">
        {value}
      </div>
      <div className="text-[11px] text-[#787166] mt-0.5 tabular-nums">{sub}</div>
    </div>
  );
}

function PredictorSwitch({
  label,
  color,
  active,
  onClick,
}: {
  label: string;
  color: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
        active
          ? 'bg-[#1C1917] text-[#FBF9F5] border-[#1C1917]'
          : 'bg-transparent text-[#5C564E] border-[#C2BAA9] hover:border-[#1C1917] hover:text-[#1C1917]'
      }`}
    >
      <span
        className="w-2.5 h-0.5 shrink-0"
        style={{ backgroundColor: active ? '#FBF9F5' : color }}
        aria-hidden="true"
      />
      <span>{label}</span>
      <span className="font-mono text-[10px] opacity-75">{active ? 'On' : 'Off'}</span>
    </button>
  );
}
