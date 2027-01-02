import { useEffect, useMemo, useRef, useState } from 'react';
import { BUNDLED_DATASETS } from './data/datasets';
import { DataPoint, JurisdictionDataset } from './types/data';
import { computeNestedComparison, formatYearRanges } from './lib/statistics';
import { computeVietnamModelSuite } from './lib/vietnamStats';
import {
  buildCumulativeSuite,
  CumulativeSuite,
  fitCumulativeOls,
  LayeredPredictorKey,
} from './lib/cumulativeModels';
import { PALETTE, TwoLineChart } from './components/TwoLineChart';
import { WhyAidsAndCovid } from './components/WhyAidsAndCovid';
import { DrawerId, ScientificDrawers } from './components/ScientificDrawers';
import {
  ClaimMarker,
  CommonsBanner,
  CommonsDrawer,
  EssayReadingMode,
  ModeToggle,
  ScientificClaim,
} from './commons';
import {
  HOMICIDE_ATOMS,
  HOMICIDE_CLAIMS,
  HOMICIDE_COMMONS_CONFIG,
  HOMICIDE_HISTORY,
  HOMICIDE_HYPOTHESES,
  HOMICIDE_MODELS,
} from './commons/homicideConfig';

const STORAGE_KEY = 'social_tectonics_imported_datasets_v1';

function computeSharedHomicideMax(data: DataPoint[]): number {
  let maxVal = 0;
  for (const row of data) {
    if (row.homicideRate !== null && Number.isFinite(row.homicideRate)) {
      if (row.homicideRate > maxVal) maxVal = row.homicideRate;
    }
  }
  if (maxVal <= 0) return 12;
  return Math.max(12, Math.ceil((maxVal * 1.15) / 2) * 2);
}

function loadInitialUsDataset(): JurisdictionDataset {
  const base = BUNDLED_DATASETS.us;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<Record<string, DataPoint[]>>;
    const rows = saved.us;
    if (Array.isArray(rows) && rows.length > 0) {
      const years = rows
        .filter(
          (r) =>
            r.homicideRate !== null &&
            r.youngMenPct !== null &&
            r.hivMortality !== null &&
            r.covidMortality !== null
        )
        .map((r) => r.year);
      return {
        ...base,
        isImported: true,
        missingDataNotice: undefined,
        availablePeriod: `Imported CSV (${rows.length} rows · complete: ${formatYearRanges(years)})`,
        data: rows,
      };
    }
  } catch {
    // Ignore malformed localStorage entries
  }
  return base;
}

/** Gentle viewport entrance reveal */
function RevealSection({
  children,
  immediate = false,
}: {
  children: React.ReactNode;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(immediate);

  useEffect(() => {
    if (immediate) return;
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate]);

  return (
    <div ref={ref} className={`essay-reveal ${visible ? 'is-visible' : ''}`}>
      {children}
    </div>
  );
}

/** Inline highlighted phrase that jumps the synchronized year cursor on tap/click */
function ProbeWord({
  year,
  color,
  onProbe,
  children,
}: {
  year: number;
  color: string;
  onProbe: (yr: number) => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => onProbe(year)}
      style={{ color }}
      className="inline-probe inline font-inherit leading-inherit align-baseline rounded-[2px] px-[2px] -mx-[2px]"
      title={`Jump all charts to ${year}`}
    >
      {children}
    </button>
  );
}

/** Tiny quiet superscript footnote link opening Data and sources */
function Footnote({
  num,
  onJump,
}: {
  num: number;
  onJump: (fnId: string) => void;
}) {
  return (
    <sup>
      <button
        type="button"
        onClick={() => onJump(`fn-${num}`)}
        className="text-[11px] font-mono text-[#7E8387] hover:text-[#246D78] ml-0.5 px-0.5 transition-colors"
        aria-label={`Read source footnote ${num}`}
      >
        {num}
      </button>
    </sup>
  );
}

/** Subtle minimalist palette ribbon near masthead */
function EditorialAccentRule() {
  return (
    <svg
      width="120"
      height="10"
      viewBox="0 0 120 10"
      fill="none"
      aria-hidden="true"
      className="block"
    >
      <circle cx="5" cy="5" r="3" fill={PALETTE.homicide} />
      <circle cx="24" cy="5" r="3" fill={PALETTE.youngMen} />
      <circle cx="43" cy="5" r="3" fill={PALETTE.vietnam} />
      <circle cx="62" cy="5" r="3" fill={PALETTE.hiv} />
      <circle cx="81" cy="5" r="3" fill={PALETTE.covid} />
      <line
        x1="95"
        y1="5"
        x2="118"
        y2="5"
        stroke={PALETTE.model}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="4 3"
      />
    </svg>
  );
}

export default function App() {
  const [usDataset, setUsDataset] = useState<JurisdictionDataset>(loadInitialUsDataset);
  const [selectedYear, setSelectedYear] = useState<number>(1995);

  // Generative Science Commons v0.1 reading mode (defaults to clean Read mode)
  const [readingMode, setReadingMode] = useState<EssayReadingMode>('read');
  const [activeClaim, setActiveClaim] = useState<ScientificClaim | null>(null);

  const claimByKey = useMemo(() => {
    const map = new Map<string, ScientificClaim>();
    for (const c of HOMICIDE_CLAIMS) map.set(c.sectionKey, c);
    return map;
  }, []);

  const renderClaimMarker = (sectionKey: string) => {
    if (readingMode !== 'collaborate') return null;
    const claim = claimByKey.get(sectionKey);
    if (!claim) return null;
    const atomCount = HOMICIDE_ATOMS.filter((a) => a.claimId === claim.id).length;
    const hypothesisCount = HOMICIDE_HYPOTHESES.filter((h) => h.claimId === claim.id).length;
    return (
      <ClaimMarker
        claim={claim}
        atomCount={atomCount}
        hypothesisCount={hypothesisCount}
        onSelect={setActiveClaim}
      />
    );
  };

  // Interactive checkboxes for Section 6 ("Putting it all together")
  const [activeVars, setActiveVars] = useState<Record<LayeredPredictorKey, boolean>>({
    youngMen: true,
    vietnamReturning: true,
    hiv: true,
    covid: true,
  });

  // Expandable bottom scientific drawers (all collapsed by default for clean narrative)
  const [drawers, setDrawers] = useState<Record<DrawerId, boolean>>({
    evidence: false,
    method: false,
    sources: false,
    limitations: false,
  });

  const usComparison = useMemo(
    () => computeNestedComparison(usDataset.data),
    [usDataset.data]
  );

  const vietnamSuite = useMemo(
    () => computeVietnamModelSuite(usDataset.data, usComparison.commonSampleYears),
    [usDataset.data, usComparison.commonSampleYears]
  );

  const activeSuite = useMemo<CumulativeSuite>(
    () => buildCumulativeSuite('us', usDataset.data, vietnamSuite.rows),
    [usDataset.data, vietnamSuite.rows]
  );

  const sharedHomDomainMax = useMemo(
    () => computeSharedHomicideMax(usDataset.data),
    [usDataset.data]
  );

  // Dynamic live OLS model for Section 6 on the EXACT common sample years
  const selectedPredictors = useMemo<LayeredPredictorKey[]>(() => {
    const list: LayeredPredictorKey[] = [];
    if (activeVars.youngMen) list.push('youngMen');
    if (activeSuite.hasVietnamSeries && activeVars.vietnamReturning) list.push('vietnamReturning');
    if (activeVars.hiv) list.push('hiv');
    if (activeVars.covid) list.push('covid');
    return list;
  }, [activeVars, activeSuite.hasVietnamSeries]);

  const liveModel = useMemo(() => {
    if (activeSuite.commonSampleYears.length === 0 || selectedPredictors.length === 0) {
      return null;
    }
    const commonSet = new Set(activeSuite.commonSampleYears);
    const commonRows = activeSuite.rows.filter((r) => commonSet.has(r.year));
    return fitCumulativeOls(commonRows, selectedPredictors);
  }, [activeSuite, selectedPredictors]);

  // Flat historical mean line if every checkbox is unchecked
  const meanLine = useMemo(() => {
    if (selectedPredictors.length > 0 || activeSuite.commonSampleYears.length === 0) return undefined;
    const commonSet = new Set(activeSuite.commonSampleYears);
    const subset = activeSuite.rows.filter(
      (r) => commonSet.has(r.year) && r.homicideRate !== null
    );
    if (subset.length === 0) return undefined;
    const mean = subset.reduce((s, r) => s + (r.homicideRate as number), 0) / subset.length;
    const map: Record<number, number> = {};
    for (const r of subset) map[r.year] = mean;
    return map;
  }, [selectedPredictors.length, activeSuite]);

  const persistUsImport = (next: JurisdictionDataset) => {
    try {
      const existingRaw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = existingRaw
        ? (JSON.parse(existingRaw) as Partial<Record<string, DataPoint[]>>)
        : {};
      if (next.isImported) {
        parsed.us = next.data;
      } else {
        delete parsed.us;
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    } catch {
      // Ignore quota errors
    }
  };

  const handleImportUs = (rows: DataPoint[]) => {
    const completeYears = rows
      .filter(
        (r) =>
          r.homicideRate !== null &&
          r.youngMenPct !== null &&
          r.hivMortality !== null &&
          r.covidMortality !== null
      )
      .map((r) => r.year);
    const next: JurisdictionDataset = {
      ...BUNDLED_DATASETS.us,
      isImported: true,
      missingDataNotice: undefined,
      availablePeriod: `Imported CSV (${rows.length} rows · complete: ${formatYearRanges(completeYears)})`,
      data: rows,
    };
    setUsDataset(next);
    persistUsImport(next);
  };

  const handleResetUs = () => {
    setUsDataset(BUNDLED_DATASETS.us);
    persistUsImport(BUNDLED_DATASETS.us);
  };

  const toggleDrawer = (id: DrawerId) => {
    setDrawers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openFootnote = (fnId: string) => {
    setDrawers((prev) => ({ ...prev, sources: true }));
    window.setTimeout(() => {
      document.getElementById(fnId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const openMethodImport = () => {
    setDrawers((prev) => ({ ...prev, method: true }));
    window.setTimeout(() => {
      document.getElementById('drawer-method')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const toggleVar = (key: LayeredPredictorKey) => {
    setActiveVars((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const checkboxItems: Array<{
    key: LayeredPredictorKey;
    label: string;
    color: string;
    disabled?: boolean;
  }> = [
    { key: 'youngMen', label: 'Young men', color: PALETTE.youngMen },
    {
      key: 'vietnamReturning',
      label: 'Vietnam returnees',
      color: PALETTE.vietnam,
      disabled: !activeSuite.hasVietnamSeries,
    },
    { key: 'hiv', label: 'HIV/AIDS', color: PALETTE.hiv },
    { key: 'covid', label: 'COVID-19', color: PALETTE.covid },
  ];

  const plainVarianceSentence = useMemo(() => {
    if (activeSuite.commonSampleN === 0) {
      return null;
    }
    if (!liveModel) {
      return 'Select at least one variable above to see how closely it traces the homicide curve.';
    }
    const pct = Math.round(liveModel.rSquared * 100);
    const count = selectedPredictors.length;
    return `With ${count} selected variable${count === 1 ? '' : 's'}, this simple model tracks about ${pct}% of the historical rise and fall.`;
  }, [activeSuite.commonSampleN, liveModel, selectedPredictors.length]);

  return (
    <div className="min-h-screen bg-[#FFFDF5] text-[#303438]">
      <main className="max-w-[700px] mx-auto px-4 sm:px-6 pt-11 sm:pt-16 pb-20">
        {/* Warm, minimal masthead */}
        <header className="space-y-5 pb-10 border-b border-[#E8E3D5]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="text-[12px] tracking-wide text-[#7E8387] whitespace-nowrap">
                Social Tectonics
              </span>
              <span className="hidden sm:inline-block">
                <EditorialAccentRule />
              </span>
            </div>
            <ModeToggle mode={readingMode} onChange={setReadingMode} />
          </div>

          <h1 className="font-serif text-[clamp(2.1rem,5.2vw,3rem)] font-medium text-[#303438] leading-[1.08] tracking-tight">
            Why Do Homicide Rates Rise and Fall?
          </h1>

          <p className="text-[16px] leading-[1.68] text-[#5C6166] max-w-[54ch]">
            Over seven decades, American homicide rates climbed sharply, fell dramatically, and
            jumped again. Slide a finger or mouse across any graph below to explore one clue at a
            time.
          </p>

          {readingMode === 'collaborate' && (
            <CommonsBanner
              config={HOMICIDE_COMMONS_CONFIG}
              claimCount={HOMICIDE_CLAIMS.length}
              atomCount={HOMICIDE_ATOMS.length}
            />
          )}
        </header>

        {/* Six short, exploratory, max-two-line visual sections */}
        <div className="divide-y divide-[#EFEAD9]">
          {/* Section 1 — American homicide trends */}
          <section className="py-12 sm:py-14 space-y-6">
            <RevealSection immediate>
              <div className="space-y-3 max-w-[60ch]">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="font-serif text-[clamp(1.45rem,3.4vw,1.75rem)] font-medium leading-[1.2] text-[#303438]">
                    Why did American homicide rates rise so dramatically?
                  </h2>
                  {renderClaimMarker('homicide')}
                </div>
                <p className="text-[15.5px] leading-[1.72] text-[#303438]">
                  In the 1950s and early 1960s, homicide was relatively low. Then it roughly doubled
                  toward{' '}
                  <ProbeWord year={1974} color={PALETTE.homicide} onProbe={setSelectedYear}>
                    1974
                  </ProbeWord>
                  , surged again to a sharp peak in{' '}
                  <ProbeWord year={1991} color={PALETTE.homicide} onProbe={setSelectedYear}>
                    1991
                  </ProbeWord>
                  , fell to a quiet trough by{' '}
                  <ProbeWord year={2014} color={PALETTE.homicide} onProbe={setSelectedYear}>
                    2014
                  </ProbeWord>
                  , and jumped back up in 2020.
                  <Footnote num={1} onJump={openFootnote} />
                </p>
                <p className="text-[15px] leading-[1.72] text-[#5C6166]">
                  Follow that single coral line. Every graph below keeps it right where it is while
                  testing one idea at a time.
                </p>
              </div>
              <div className="mt-7">
                <TwoLineChart
                  id="chart-homicide"
                  ariaLabel="United States observed homicide rate"
                  rows={activeSuite.rows}
                  secondLine="none"
                  homDomainMax={sharedHomDomainMax}
                  selectedYear={selectedYear}
                  onSelectYear={setSelectedYear}
                />
              </div>
            </RevealSection>
          </section>

          {/* Section 2 — The baby boom */}
          <section className="py-12 sm:py-14 space-y-6">
            <RevealSection>
              <div className="space-y-3 max-w-[60ch]">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="font-serif text-[clamp(1.45rem,3.4vw,1.75rem)] font-medium leading-[1.2] text-[#303438]">
                    What happens when a generation of young men comes of age?
                  </h2>
                  {renderClaimMarker('baby_boom')}
                </div>
                <p className="text-[15.5px] leading-[1.72] text-[#303438]">
                  Across cultures and centuries, young men commit a disproportionate share of
                  homicides. When the postwar baby boom grew up between{' '}
                  <ProbeWord year={1960} color={PALETTE.youngMen} onProbe={setSelectedYear}>
                    1960
                  </ProbeWord>{' '}
                  and{' '}
                  <ProbeWord year={1980} color={PALETTE.youngMen} onProbe={setSelectedYear}>
                    1980
                  </ProbeWord>
                  , the share of U.S. men aged 15–29 swelled from under 10% to nearly 14%.
                  <Footnote num={2} onJump={openFootnote} />
                </p>
                <p className="text-[15px] leading-[1.72] text-[#5C6166]">
                  Notice how closely the two shapes move across the 1960s and 1970s—and where they
                  part ways in the early 1990s.
                </p>
              </div>
              <div className="mt-7">
                <TwoLineChart
                  id="chart-baby-boom"
                  ariaLabel="United States homicide rate compared with young men aged 15 to 29"
                  rows={activeSuite.rows}
                  secondLine="youngMen"
                  secondBounds={activeSuite.bounds.youngMen}
                  homDomainMax={sharedHomDomainMax}
                  selectedYear={selectedYear}
                  onSelectYear={setSelectedYear}
                />
              </div>
            </RevealSection>
          </section>

          {/* Section 3 — The Vietnam War */}
          <section className="py-12 sm:py-14 space-y-6">
            <RevealSection>
              <div className="space-y-3 max-w-[60ch]">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="font-serif text-[clamp(1.45rem,3.4vw,1.75rem)] font-medium leading-[1.2] text-[#303438]">
                    What happened when soldiers returned from Vietnam?
                  </h2>
                  {renderClaimMarker('vietnam')}
                </div>
                <p className="text-[15.5px] leading-[1.72] text-[#303438]">
                  Even while the young-male wave was rising, homicide spiked extra sharply in the
                  early 1970s. That moment overlaps with the rapid return of American troops from
                  Vietnam—peaking at{' '}
                  <ProbeWord year={1971} color={PALETTE.vietnam} onProbe={setSelectedYear}>
                    177,800 returning personnel in 1971
                  </ProbeWord>
                  .<Footnote num={3} onJump={openFootnote} />
                </p>
                <p className="text-[15px] leading-[1.72] text-[#5C6166]">
                  The vast majority of veterans came home peacefully. One open hypothesis is that
                  abrupt transition out of unpredictable combat made everyday life harder for a
                  small minority—especially inside a deeply divided country.
                </p>
              </div>
              <div className="mt-7">
                <TwoLineChart
                  id="chart-vietnam"
                  ariaLabel="United States homicide rate compared with net returning Vietnam personnel"
                  rows={activeSuite.rows}
                  secondLine="vietnam"
                  secondBounds={activeSuite.bounds.vietnamReturning}
                  homDomainMax={sharedHomDomainMax}
                  selectedYear={selectedYear}
                  onSelectYear={setSelectedYear}
                  highlightSpan={{ start: 1969, end: 1974, label: 'Early 1970s', color: PALETTE.vietnam }}
                />
              </div>
            </RevealSection>
          </section>

          {/* Section 4 — The AIDS epidemic */}
          <section className="py-12 sm:py-14 space-y-6">
            <RevealSection>
              <div className="space-y-3 max-w-[60ch]">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="font-serif text-[clamp(1.45rem,3.4vw,1.75rem)] font-medium leading-[1.2] text-[#303438]">
                    Could fear of disease influence social trust?
                  </h2>
                  {renderClaimMarker('hiv')}
                </div>
                <p className="text-[15.5px] leading-[1.72] text-[#303438]">
                  By the early 1990s, the baby-boom share of young men was shrinking—yet homicide
                  climbed back near its all-time high. During those same years, HIV/AIDS mortality
                  soared to a peak in{' '}
                  <ProbeWord year={1995} color={PALETTE.hiv} onProbe={setSelectedYear}>
                    1994–1995
                  </ProbeWord>
                  , then collapsed once effective treatment arrived in{' '}
                  <ProbeWord year={1996} color={PALETTE.hiv} onProbe={setSelectedYear}>
                    1996
                  </ProbeWord>
                  .<Footnote num={4} onJump={openFootnote} />
                </p>
                <p className="text-[15px] leading-[1.72] text-[#5C6166]">
                  Look at the quiet gap from 1981 to 1986: formal national HIV death records did not
                  yet exist, so the curve stays honestly blank. Whether epidemic threat directly
                  eroded social trust remains a hypothesis, not a settled cause.
                </p>
              </div>
              <div className="mt-7">
                <TwoLineChart
                  id="chart-hiv"
                  ariaLabel="United States homicide rate compared with HIV/AIDS mortality"
                  rows={activeSuite.rows}
                  secondLine="hiv"
                  secondBounds={activeSuite.bounds.hiv}
                  homDomainMax={sharedHomDomainMax}
                  selectedYear={selectedYear}
                  onSelectYear={setSelectedYear}
                  showHivGap
                />
              </div>
            </RevealSection>
          </section>

          {/* Section 5 — The COVID pandemic */}
          <section className="py-12 sm:py-14 space-y-6">
            <RevealSection>
              <div className="space-y-3 max-w-[60ch]">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="font-serif text-[clamp(1.45rem,3.4vw,1.75rem)] font-medium leading-[1.2] text-[#303438]">
                    Why did homicide rise again in 2020?
                  </h2>
                  {renderClaimMarker('covid')}
                </div>
                <p className="text-[15.5px] leading-[1.72] text-[#303438]">
                  Nearly thirty years later, the young-male share was flat and HIV deaths were low.
                  Then COVID-19 arrived in{' '}
                  <ProbeWord year={2020} color={PALETTE.covid} onProbe={setSelectedYear}>
                    2020
                  </ProbeWord>
                  . Both pandemic deaths and homicide surged sharply—and both fell steeply through{' '}
                  <ProbeWord year={2024} color={PALETTE.covid} onProbe={setSelectedYear}>
                    2024
                  </ProbeWord>
                  .<Footnote num={5} onJump={openFootnote} />
                </p>
                <p className="text-[15px] leading-[1.72] text-[#5C6166]">
                  Seeing the HIV and COVID waves side by side invites a striking question: when
                  mortality suddenly feels close and unpredictable, does everyday social cohesion
                  weaken with it?
                </p>
              </div>
              <div className="mt-7">
                <TwoLineChart
                  id="chart-covid"
                  ariaLabel="United States homicide rate compared with COVID-19 mortality"
                  rows={activeSuite.rows}
                  secondLine="covid"
                  secondBounds={activeSuite.bounds.covid}
                  homDomainMax={sharedHomDomainMax}
                  selectedYear={selectedYear}
                  onSelectYear={setSelectedYear}
                />
              </div>
            </RevealSection>
          </section>

          {/* Subsection — Why AIDS and COVID-19? */}
          <section className="py-12 sm:py-14">
            <RevealSection>
              <WhyAidsAndCovid />
            </RevealSection>
          </section>

          {/* Section 6 — Putting it all together */}
          <section className="py-12 sm:py-14 space-y-6">
            <RevealSection>
              <div className="space-y-3 max-w-[60ch]">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="font-serif text-[clamp(1.45rem,3.4vw,1.75rem)] font-medium leading-[1.2] text-[#303438]">
                    How much can a few variables explain?
                  </h2>
                  {renderClaimMarker('combined')}
                </div>
                <p className="text-[15.5px] leading-[1.72] text-[#303438]">
                  Try checking and unchecking the ideas below. Even with every clue turned on, the
                  chart still draws just two lines: actual homicide rates and the combined estimate
                  on the exact same scale.
                </p>
              </div>

              {/* Simple interactive checkboxes — zero dashboard clutter */}
              <div
                className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[13.5px]"
                role="group"
                aria-label="Include or exclude variables in the combined model"
              >
                {checkboxItems.map((item) => {
                  const checked = !item.disabled && activeVars[item.key];
                  return (
                    <label
                      key={item.key}
                      className={`inline-flex items-center gap-2 select-none ${
                        item.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer text-[#303438]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={item.disabled}
                        onChange={() => toggleVar(item.key)}
                        className="w-4 h-4 rounded-sm accent-[#246D78] border-[#CCC6B5]"
                      />
                      <span
                        className="inline-block w-2 h-2 rounded-full"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </label>
                  );
                })}
              </div>

              <div className="mt-5">
                <TwoLineChart
                  id="chart-combined"
                  ariaLabel="United States observed homicide rate compared with the combined model"
                  rows={activeSuite.rows}
                  secondLine="fitted"
                  fittedByYear={liveModel?.fittedByYear ?? meanLine}
                  homDomainMax={sharedHomDomainMax}
                  selectedYear={selectedYear}
                  onSelectYear={setSelectedYear}
                />
              </div>

              {plainVarianceSentence ? (
                <p className="mt-4 text-[14.5px] leading-relaxed text-[#246D78]">
                  {plainVarianceSentence}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setDrawers((p) => ({ ...p, evidence: true }));
                      window.setTimeout(() => {
                        document
                          .getElementById('drawer-evidence')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }, 80);
                    }}
                    className="underline underline-offset-2 text-[#5C6166] hover:text-[#303438] text-[13.5px]"
                  >
                    See the exact numbers
                  </button>
                  .
                </p>
              ) : (
                <p className="mt-4 text-[14px] text-[#5C6166]">
                  Complete predictor rows are missing from the loaded CSV.{' '}
                  <button
                    type="button"
                    onClick={openMethodImport}
                    className="text-[#246D78] font-medium underline underline-offset-2"
                  >
                    Import or reset data
                  </button>
                  .
                </p>
              )}
            </RevealSection>
          </section>
        </div>

        {/* Four optional expandable scientific panels */}
        <ScientificDrawers
          openMap={drawers}
          onToggle={toggleDrawer}
          dataset={usDataset}
          comparison={usComparison}
          cumulativeSuite={activeSuite}
          onImport={handleImportUs}
          onReset={handleResetUs}
        />

        <footer className="mt-12 text-[11.5px] text-[#7E8387] flex flex-wrap items-center justify-between gap-2">
          <span>Social Tectonics · Generative Science Commons v0.1</span>
          <span>NCHS · FBI UCR · Census · DoD · CDC WONDER</span>
        </footer>
      </main>

      {/* Reusable claim-level collaboration panel (opens when a claim marker is clicked) */}
      <CommonsDrawer
        config={HOMICIDE_COMMONS_CONFIG}
        claim={activeClaim}
        atoms={HOMICIDE_ATOMS}
        hypotheses={HOMICIDE_HYPOTHESES}
        models={HOMICIDE_MODELS}
        history={HOMICIDE_HISTORY}
        onClose={() => setActiveClaim(null)}
      />
    </div>
  );
}
