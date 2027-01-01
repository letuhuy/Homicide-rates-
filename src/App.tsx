import { useEffect, useMemo, useRef, useState } from 'react';
import { BUNDLED_DATASETS, JURISDICTION_ORDER } from './data/datasets';
import {
  DataPoint,
  JurisdictionDataset,
  JurisdictionId,
  NestedModelComparison,
} from './types/data';
import { computeNestedComparison, formatYearRanges } from './lib/statistics';
import { computeVietnamModelSuite } from './lib/vietnamStats';
import { buildCumulativeSuite, CumulativeSuite } from './lib/cumulativeModels';
import { ProgressiveLayeredChart } from './components/ProgressiveLayeredChart';
import { VietnamDetails } from './components/VietnamDetails';
import { ResearchAppendix } from './components/ResearchAppendix';

const STORAGE_KEY = 'social_tectonics_imported_datasets_v1';

function computeSharedHomicideMax(data: DataPoint[]): number {
  let maxVal = 0;
  for (const row of data) {
    if (row.homicideRate !== null && Number.isFinite(row.homicideRate)) {
      if (row.homicideRate > maxVal) maxVal = row.homicideRate;
    }
  }
  if (maxVal <= 0) return 12;
  return Math.max(12, Math.ceil((maxVal * 1.16) / 2) * 2);
}

function loadInitialDatasets(): Record<JurisdictionId, JurisdictionDataset> {
  const base: Record<JurisdictionId, JurisdictionDataset> = {
    us: BUNDLED_DATASETS.us,
    ca: BUNDLED_DATASETS.ca,
    ny: BUNDLED_DATASETS.ny,
    tx: BUNDLED_DATASETS.tx,
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<Record<JurisdictionId, DataPoint[]>>;
    for (const id of JURISDICTION_ORDER) {
      const rows = saved[id];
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
        base[id] = {
          ...base[id],
          isImported: true,
          missingDataNotice: undefined,
          availablePeriod: `Imported CSV (${rows.length} rows · complete: ${formatYearRanges(years)})`,
          data: rows,
        };
      }
    }
  } catch {
    // Ignore malformed localStorage entries
  }
  return base;
}

/** Gentle viewport-based entrance animation for each progressive layer */
function RevealBlock({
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
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate]);

  return (
    <div ref={ref} className={`section-reveal ${visible ? 'is-visible' : ''}`}>
      {children}
    </div>
  );
}

export default function App() {
  const [datasets, setDatasets] = useState<Record<JurisdictionId, JurisdictionDataset>>(
    loadInitialDatasets
  );
  const [selectedId, setSelectedId] = useState<JurisdictionId>('us');
  const [selectedYear, setSelectedYear] = useState<number>(1995);
  const [appendixOpen, setAppendixOpen] = useState(false);

  const comparisons = useMemo<Record<JurisdictionId, NestedModelComparison>>(
    () => ({
      us: computeNestedComparison(datasets.us.data),
      ca: computeNestedComparison(datasets.ca.data),
      ny: computeNestedComparison(datasets.ny.data),
      tx: computeNestedComparison(datasets.tx.data),
    }),
    [datasets]
  );

  const vietnamSuite = useMemo(
    () => computeVietnamModelSuite(datasets.us.data, comparisons.us.commonSampleYears),
    [datasets.us.data, comparisons.us.commonSampleYears]
  );

  const cumulativeSuites = useMemo<Record<JurisdictionId, CumulativeSuite>>(
    () => ({
      us: buildCumulativeSuite('us', datasets.us.data, vietnamSuite.rows),
      ca: buildCumulativeSuite('ca', datasets.ca.data, []),
      ny: buildCumulativeSuite('ny', datasets.ny.data, []),
      tx: buildCumulativeSuite('tx', datasets.tx.data, []),
    }),
    [datasets, vietnamSuite.rows]
  );

  const activeDataset = datasets[selectedId];
  const activeSuite = cumulativeSuites[selectedId];

  // Shared primary homicide axis across all 5 progressive charts for visual continuity
  const sharedHomDomainMax = useMemo(
    () => computeSharedHomicideMax(activeDataset.data),
    [activeDataset.data]
  );

  const persistImports = (next: Record<JurisdictionId, JurisdictionDataset>) => {
    try {
      const toSave: Partial<Record<JurisdictionId, DataPoint[]>> = {};
      for (const id of JURISDICTION_ORDER) {
        if (next[id].isImported) toSave[id] = next[id].data;
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // Ignore quota errors
    }
  };

  const handleImport = (id: JurisdictionId, rows: DataPoint[]) => {
    setDatasets((prev) => {
      const completeYears = rows
        .filter(
          (r) =>
            r.homicideRate !== null &&
            r.youngMenPct !== null &&
            r.hivMortality !== null &&
            r.covidMortality !== null
        )
        .map((r) => r.year);
      const next = {
        ...prev,
        [id]: {
          ...BUNDLED_DATASETS[id],
          isImported: true,
          missingDataNotice: undefined,
          availablePeriod: `Imported CSV (${rows.length} rows · complete: ${formatYearRanges(completeYears)})`,
          data: rows,
        },
      };
      persistImports(next);
      return next;
    });
    setSelectedId(id);
  };

  const handleReset = (id: JurisdictionId) => {
    setDatasets((prev) => {
      const next = { ...prev, [id]: BUNDLED_DATASETS[id] };
      persistImports(next);
      return next;
    });
  };

  const openAppendixForImport = () => {
    setAppendixOpen(true);
    window.setTimeout(() => {
      document
        .getElementById('research-appendix')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917]">
      <main className="max-w-[780px] mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-16">
        {/* Minimal Masthead & Geographic Selector */}
        <header className="space-y-4 pb-8 border-b border-[#E5DFD5]">
          <div className="text-[11.5px] text-[#787166]">
            Social Tectonics · Generative Science Project
          </div>
          <h1 className="font-serif text-[clamp(1.95rem,4.4vw,2.7rem)] font-medium text-[#1C1917] leading-[1.1] tracking-tight">
            Why Do Homicide Rates Rise and Fall?
          </h1>
          <p className="text-[14.5px] leading-[1.6] text-[#57524B] max-w-[58ch]">
            One continuous chart, built layer by layer. Hover, tap, or drag any timeline to read
            exact values for every year across all five sections.
          </p>

          <div
            className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1 text-[13.5px]"
            role="tablist"
            aria-label="Select geographic location"
          >
            {JURISDICTION_ORDER.map((id, idx) => {
              const active = id === selectedId;
              return (
                <span key={id} className="inline-flex items-center gap-x-3">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedId(id)}
                    className={`pb-0.5 border-b-2 transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#1C1917] text-[#1C1917] font-medium'
                        : 'border-transparent text-[#787166] hover:text-[#1C1917]'
                    }`}
                  >
                    {datasets[id].shortName}
                    {datasets[id].isImported ? '*' : ''}
                  </button>
                  {idx < JURISDICTION_ORDER.length - 1 && (
                    <span className="text-[#D1C9BC]" aria-hidden="true">|</span>
                  )}
                </span>
              );
            })}
          </div>
        </header>

        {/* Five Progressively Layered Narrative Sections */}
        <div className="divide-y divide-[#ECE7DE]">
          {/* Section 1 — American homicide trends */}
          <section className="py-10 sm:py-12 space-y-5">
            <RevealBlock immediate>
              <div className="space-y-2 max-w-[62ch]">
                <h2 className="font-serif text-[1.45rem] font-medium text-[#1C1917]">
                  American homicide trends
                </h2>
                <p className="text-[15px] leading-[1.68] text-[#292524]">
                  Why have homicide rates surged and fallen so sharply since 1950? Below is the
                  observed annual rate per 100,000 residents—a curve that climbs through the 1960s
                  and 1970s, peaks again in the early 1990s, falls for two decades, and spikes after
                  2020.
                </p>
              </div>
              <div className="mt-5">
                <ProgressiveLayeredChart
                  stage="actual"
                  jurisdictionName={activeDataset.name}
                  suite={activeSuite}
                  homDomainMax={sharedHomDomainMax}
                  selectedYear={selectedYear}
                  onSelectYear={setSelectedYear}
                  onOpenAppendixImport={openAppendixForImport}
                />
              </div>
            </RevealBlock>
          </section>

          {/* Section 2 — Demographic composition */}
          <section className="py-10 sm:py-12 space-y-5">
            <RevealBlock>
              <div className="space-y-2 max-w-[62ch]">
                <h2 className="font-serif text-[1.45rem] font-medium text-[#1C1917]">
                  Demographic composition
                </h2>
                <p className="text-[15px] leading-[1.68] text-[#292524]">
                  How much of this trajectory follows the changing share of young men? As the
                  postwar baby boom came of age, men aged 15–29 rose from 9.6% of the U.S. population
                  in 1960 to 13.7% in 1980. Overlaying that curve—and fitting homicide to demography
                  alone—traces the broad postwar arch, yet leaves visible gaps in the early 1970s,
                  early 1990s, and after 2020.
                </p>
              </div>
              <div className="mt-5">
                <ProgressiveLayeredChart
                  stage="demo"
                  jurisdictionName={activeDataset.name}
                  suite={activeSuite}
                  homDomainMax={sharedHomDomainMax}
                  selectedYear={selectedYear}
                  onSelectYear={setSelectedYear}
                  onOpenAppendixImport={openAppendixForImport}
                />
              </div>
            </RevealBlock>
          </section>

          {/* Section 3 — Vietnam veterans */}
          <section className="py-10 sm:py-12 space-y-5">
            <RevealBlock>
              <div className="space-y-2 max-w-[62ch]">
                <h2 className="font-serif text-[1.45rem] font-medium text-[#1C1917]">
                  Vietnam veterans
                </h2>
                <p className="text-[15px] leading-[1.68] text-[#292524]">
                  Could the return of Vietnam War personnel help account for the early-1970s
                  elevation above the demographic curve? Adding annual net troop drawdowns (as a
                  share of young men) shifts the fitted curve upward during 1970–1973, modestly
                  lifting full-period fit and tightening the postwar window.
                </p>
                {!activeSuite.hasVietnamSeries && (
                  <p className="text-[13px] text-[#57524B]">
                    Annual Vietnam drawdown records are available for the United States only.{' '}
                    <button
                      type="button"
                      onClick={() => setSelectedId('us')}
                      className="text-[#1C1917] font-medium underline underline-offset-2 decoration-[#C9C1B2] hover:decoration-[#1C1917]"
                    >
                      Switch to United States
                    </button>
                    .
                  </p>
                )}
              </div>
              <div className="mt-5">
                <ProgressiveLayeredChart
                  stage="vietnam"
                  jurisdictionName={activeDataset.name}
                  suite={activeSuite}
                  homDomainMax={sharedHomDomainMax}
                  selectedYear={selectedYear}
                  onSelectYear={setSelectedYear}
                  onOpenAppendixImport={openAppendixForImport}
                />
              </div>
              {activeSuite.hasVietnamSeries && <VietnamDetails suite={activeSuite} />}
            </RevealBlock>
          </section>

          {/* Section 4 — HIV/AIDS */}
          <section className="py-10 sm:py-12 space-y-5">
            <RevealBlock>
              <div className="space-y-2 max-w-[62ch]">
                <h2 className="font-serif text-[1.45rem] font-medium text-[#1C1917]">
                  HIV/AIDS
                </h2>
                <p className="text-[15px] leading-[1.68] text-[#292524]">
                  Why did homicide remain high in the early 1990s while the young-male share was
                  already declining? Adding HIV/AIDS mortality—peaking at 17.0 per 100,000 in
                  1994–1995 before collapsing after antiretroviral therapy arrived in 1996—closes
                  most of that gap. Years 1981–1986 stay blank because national HIV death coding
                  began in 1987.
                </p>
              </div>
              <div className="mt-5">
                <ProgressiveLayeredChart
                  stage="hiv"
                  jurisdictionName={activeDataset.name}
                  suite={activeSuite}
                  homDomainMax={sharedHomDomainMax}
                  selectedYear={selectedYear}
                  onSelectYear={setSelectedYear}
                  onOpenAppendixImport={openAppendixForImport}
                />
              </div>
            </RevealBlock>
          </section>

          {/* Section 5 — COVID-19 */}
          <section className="py-10 sm:py-12 space-y-5">
            <RevealBlock>
              <div className="space-y-2 max-w-[62ch]">
                <h2 className="font-serif text-[1.45rem] font-medium text-[#1C1917]">
                  COVID-19
                </h2>
                <p className="text-[15px] leading-[1.68] text-[#292524]">
                  Can the same logic explain the sudden jump after 2020? With young-male share flat
                  and HIV mortality low, layering COVID-19 mortality captures the 2020–2021 spike
                  and subsequent decline through provisional 2024 data—bringing all four variables
                  together inside a single cumulative view. Historical fit remains descriptive, not
                  proof of causation.
                </p>
              </div>
              <div className="mt-5">
                <ProgressiveLayeredChart
                  stage="covid"
                  jurisdictionName={activeDataset.name}
                  suite={activeSuite}
                  homDomainMax={sharedHomDomainMax}
                  selectedYear={selectedYear}
                  onSelectYear={setSelectedYear}
                  onOpenAppendixImport={openAppendixForImport}
                />
              </div>
            </RevealBlock>
          </section>
        </div>

        {/* Quiet expandable research appendix */}
        <ResearchAppendix
          open={appendixOpen}
          onToggleOpen={() => setAppendixOpen((o) => !o)}
          selectedId={selectedId}
          datasets={datasets}
          comparisons={comparisons}
          usCumulativeSuite={cumulativeSuites.us}
          onImport={handleImport}
          onReset={handleReset}
        />

        <footer className="mt-8 text-[11.5px] text-[#787166] flex flex-wrap items-center justify-between gap-2">
          <span>Social Tectonics · Generative Science Project</span>
          <span>Data: NCHS · FBI UCR · U.S. Census · DoD/DMDC · CDC WONDER</span>
        </footer>
      </main>
    </div>
  );
}
