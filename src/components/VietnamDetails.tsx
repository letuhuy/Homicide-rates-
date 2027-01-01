import { useState } from 'react';
import { ChevronDown, ChevronUp, ArrowRight } from 'lucide-react';
import {
  VIETNAM_COHORT_ANCHORS,
  VIETNAM_SOURCES,
  WAR_COMPARISONS,
} from '../data/vietnamData';
import { CumulativeSuite } from '../lib/cumulativeModels';
import { formatPct } from '../lib/statistics';

interface VietnamDetailsProps {
  suite: CumulativeSuite;
}

const EMCT_STAGES = [
  {
    id: 'uncertainty',
    title: 'Environmental uncertainty',
    detail:
      'Personnel deployed to Vietnam encountered unfamiliar terrain, language, and cultural cues, with indistinct front lines and prolonged ambiguity about friend versus threat.',
  },
  {
    id: 'rules',
    title: 'Failure of familiar rules',
    detail:
      'Predictable expectations learned in civilian life—and conventional military doctrine—frequently broke down under asymmetric guerrilla combat and individual 12-month rotations.',
  },
  {
    id: 'sensitivity',
    title: 'Persistent threat sensitivity',
    detail:
      'Sustained hypervigilance was adaptive inside a combat theater, yet some learned defensive responses can remain stubbornly calibrated after returning home.',
  },
  {
    id: 'reintegration',
    title: 'Reintegration difficulties',
    detail:
      'Returning into a polarized civic environment with contested war legitimacy, a minority of veterans experienced heightened stress, alienation, or conflict—distinct from the majority who adapted safely.',
  },
] as const;

const PROTECTIVE_FACTORS = [
  {
    id: 'support',
    label: 'Social support',
    note: 'Stable family, peer, and community networks anchor everyday predictability during transition.',
  },
  {
    id: 'trust',
    label: 'Trust & civic reception',
    note: 'Respectful, non-stigmatizing recognition reduces alienation regardless of debates over war policy.',
  },
  {
    id: 'flexibility',
    label: 'Psychological flexibility',
    note: 'Time, safety, and evidence-based care help recalibrate defensive threat responses to civilian norms.',
  },
  {
    id: 'institutions',
    label: 'Institutional assistance',
    note: 'Accessible healthcare, education, housing, and employment pathways cushion economic and social strain.',
  },
] as const;

type WarDimensionKey =
  | 'combatExposure'
  | 'environmentalUncertainty'
  | 'publicLegitimacy'
  | 'homecomingSupport'
  | 'ptsd'
  | 'suicideEvidence';

const WAR_DIMENSIONS: Array<{ id: WarDimensionKey; label: string }> = [
  { id: 'combatExposure', label: 'Combat exposure' },
  { id: 'environmentalUncertainty', label: 'Uncertainty' },
  { id: 'publicLegitimacy', label: 'Public legitimacy' },
  { id: 'homecomingSupport', label: 'Homecoming support' },
  { id: 'ptsd', label: 'PTSD prevalence' },
  { id: 'suicideEvidence', label: 'Suicide mortality' },
];

export function VietnamDetails({ suite }: VietnamDetailsProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [warCompareOpen, setWarCompareOpen] = useState(false);
  const [activeStageId, setActiveStageId] = useState<(typeof EMCT_STAGES)[number]['id']>('uncertainty');
  const [activeBufferIds, setActiveBufferIds] = useState<Record<string, boolean>>({});
  const [warDimension, setWarDimension] = useState<WarDimensionKey>('ptsd');

  const activeStage = EMCT_STAGES.find((s) => s.id === activeStageId) ?? EMCT_STAGES[0];
  const activeBuffersCount = Object.values(activeBufferIds).filter(Boolean).length;
  const activeFactorNote = PROTECTIVE_FACTORS.find((f) => activeBufferIds[f.id])?.note;
  const gallupCount = suite.rows.filter((r) => r.gallupMistakePct !== null).length;

  return (
    <div className="space-y-3 pt-2">
      {/* Compact single-line honesty note directly beneath the layered chart */}
      <p className="text-[11.5px] text-[#787166] leading-relaxed max-w-[66ch]">
        Plotted series uses verified DoD <strong className="font-medium text-[#57524B]">net returning military personnel</strong>{' '}
        (annual drawdown; peak 177,800 in 1971, equal to 0.73% of U.S. men 15–29). Annual counts of{' '}
        <em>separated civilian Vietnam veterans aged 15–29</em> require restricted-use Census PUMS /
        VA VetPop microdata and are not fabricated here. Exploring this hypothesis does not imply
        Vietnam veterans generally became violent.
      </p>

      {/* Collapsible mechanism + references */}
      <div className="border-t border-[#ECE7DE] pt-2 space-y-2">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px]">
          <button
            type="button"
            onClick={() => setDetailsOpen((o) => !o)}
            aria-expanded={detailsOpen}
            className="inline-flex items-center gap-1 text-[#57524B] hover:text-[#1C1917] transition-colors"
          >
            <span>Mechanism hypothesis, polling gap &amp; references</span>
            {detailsOpen ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setWarCompareOpen((o) => !o)}
            aria-expanded={warCompareOpen}
            className="inline-flex items-center gap-1 text-[#57524B] hover:text-[#1C1917] transition-colors"
          >
            <span>Compare 5 U.S. wars</span>
            {warCompareOpen ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {detailsOpen && (
          <div className="pt-3 pb-1 space-y-4 text-[12.5px] text-[#57524B]">
            {/* Minimal interactive EMCT pathway */}
            <div className="space-y-3">
              <div className="text-[12px] font-medium text-[#1C1917]">
                Proposed psychological mechanism (EMCT hypothesis — theoretical, not proven causation)
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-[12px]">
                {EMCT_STAGES.map((stage, idx) => {
                  const active = stage.id === activeStageId;
                  return (
                    <div key={stage.id} className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1">
                      <button
                        type="button"
                        onClick={() => setActiveStageId(stage.id)}
                        className={`text-left sm:text-center px-2.5 py-1.5 border-b-2 transition-colors flex-1 ${
                          active
                            ? 'border-[#2A6F62] text-[#1C1917] font-medium bg-[#2A6F62]/6'
                            : 'border-[#DDD7CB] text-[#57524B] hover:text-[#1C1917]'
                        } ${idx === EMCT_STAGES.length - 1 && activeBuffersCount > 0 ? 'opacity-70' : ''}`}
                      >
                        {stage.title}
                      </button>
                      {idx < EMCT_STAGES.length - 1 && (
                        <ArrowRight className="hidden sm:block w-3.5 h-3.5 text-[#A39B8D] shrink-0" aria-hidden="true" />
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="leading-relaxed text-[#292524] max-w-[64ch]">{activeStage.detail}</p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11.5px]">
                <span className="text-[#787166]">Readaptation buffers:</span>
                {PROTECTIVE_FACTORS.map((f) => {
                  const on = Boolean(activeBufferIds[f.id]);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        setActiveBufferIds((prev) => ({ ...prev, [f.id]: !prev[f.id] }))
                      }
                      className={`pb-0.5 border-b transition-colors whitespace-nowrap ${
                        on
                          ? 'border-[#1C1917] text-[#1C1917] font-medium'
                          : 'border-transparent text-[#787166] hover:text-[#1C1917]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
              {activeBuffersCount > 0 && (
                <p className="text-[11.5px] text-[#2A6F62] leading-relaxed max-w-[64ch]">
                  {activeBuffersCount} buffer{activeBuffersCount > 1 ? 's' : ''} active — supporting
                  civilian readaptation. {activeFactorNote}
                </p>
              )}
            </div>

            {/* Sensitivity, polling gap & cohort anchors */}
            <div className="pt-3 border-t border-[#ECE7DE] space-y-2 text-[11.5px] leading-relaxed">
              <p>
                <strong className="font-medium text-[#1C1917]">Postwar sensitivity (1950–1980, n = {suite.postwarDemo?.n ?? 0}):</strong>{' '}
                Demography alone explains{' '}
                <span className="font-mono tabular-nums text-[#1D4E89]">
                  {formatPct(suite.postwarDemo?.rSquared ?? null)}
                </span>
                ; adding net returning personnel raises R² to{' '}
                <span className="font-mono tabular-nums text-[#2A6F62]">
                  {formatPct(suite.postwarDemoPlusVietnam?.rSquared ?? null)}
                </span>{' '}
                ({suite.postwarDeltaVietnam !== null && suite.postwarDeltaVietnam >= 0 ? '+' : ''}
                {((suite.postwarDeltaVietnam ?? 0) * 100).toFixed(1)} pts). In the cumulative{' '}
                {suite.commonSampleN}-year model, returning personnel remains positively associated
                once HIV/AIDS and COVID-19 are included.
              </p>
              <p>
                <strong className="font-medium text-[#1C1917]">War-support polling gap:</strong>{' '}
                Gallup’s “mistake sending troops” series covers only{' '}
                <span className="font-mono tabular-nums">{gallupCount}</span> years (1965–1971 and
                1973; 1972 is missing) with no peacetime baseline, so no interaction regression is
                fabricated. VA era totals: {VIETNAM_COHORT_ANCHORS.inCountryVietnam} in-country,{' '}
                {VIETNAM_COHORT_ANCHORS.southeastAsiaTheater} theater,{' '}
                {VIETNAM_COHORT_ANCHORS.eraTotalServed} global era ({VIETNAM_COHORT_ANCHORS.shareOfMaleGeneration} of male generation).
              </p>
              <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2 pt-1">
                {VIETNAM_SOURCES.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#1C1917] underline underline-offset-2 decoration-[#C9C1B2] hover:decoration-[#1C1917]"
                    >
                      {s.label}
                    </a>
                    <span className="block text-[10.5px] text-[#787166]">
                      {s.agency} — {s.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {warCompareOpen && (
          <div className="pt-3 pb-1 space-y-3 border-t border-[#ECE7DE]">
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px] border-b border-[#E8E2D7] pb-2">
              {WAR_DIMENSIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setWarDimension(d.id)}
                  className={`pb-1 border-b sm:-mb-[9px] transition-colors whitespace-nowrap ${
                    warDimension === d.id
                      ? 'border-[#1C1917] text-[#1C1917] font-medium'
                      : 'border-transparent text-[#787166] hover:text-[#1C1917]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="divide-y divide-[#ECE7DE] text-[12px]">
              {WAR_COMPARISONS.map((w) => (
                <div
                  key={w.id}
                  className="py-2 grid sm:grid-cols-12 gap-0.5 sm:gap-4 items-baseline"
                >
                  <div className="sm:col-span-4">
                    <span className="font-medium text-[#1C1917]">{w.conflict}</span>
                    <span className="text-[10.5px] font-mono text-[#787166] ml-2">{w.years}</span>
                  </div>
                  <div className="sm:col-span-8 text-[#57524B] leading-relaxed">
                    {warDimension === 'ptsd' ? (
                      <span>
                        Past-year: <strong className="font-mono text-[#1C1917] font-medium">{w.ptsdPastYear}</strong>
                        {' · '}Lifetime: <strong className="font-mono text-[#1C1917] font-medium">{w.ptsdLifetime}</strong>
                      </span>
                    ) : (
                      w[warDimension]
                    )}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-[#787166] leading-relaxed max-w-[66ch]">
              Age differences, survivor bias, diagnostic shifts (DSM-III vs. DSM-5), study design,
              and time since deployment limit direct cross-war comparisons.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
