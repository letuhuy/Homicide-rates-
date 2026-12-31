import { useEffect, useMemo, useState } from 'react';
import {
  BUNDLED_DATASETS,
  JURISDICTION_ORDER,
} from './data/datasets';
import {
  DataPoint,
  JurisdictionDataset,
  JurisdictionId,
  NestedModelComparison,
  PredictorKey,
} from './types/data';
import {
  computeMeanBaseline,
  computeNestedComparison,
  fitInteractiveModel,
  formatYearRanges,
} from './lib/statistics';
import { VarianceAndControls } from './components/VarianceAndControls';
import { HomicideCharts } from './components/HomicideCharts';
import { ExplanatoryMechanisms } from './components/ExplanatoryMechanisms';
import { EssayNarrative } from './components/EssayNarrative';
import { StateComparison } from './components/StateComparison';
import { DataImportModal } from './components/DataImportModal';

const STORAGE_KEY = 'social_tectonics_imported_datasets_v1';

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

export default function App() {
  const [datasets, setDatasets] = useState<Record<JurisdictionId, JurisdictionDataset>>(
    loadInitialDatasets
  );
  const [selectedId, setSelectedId] = useState<JurisdictionId>('us');
  const [activePredictors, setActivePredictors] = useState<Record<PredictorKey, boolean>>({
    youngMen: true,
    hiv: true,
    covid: true,
  });
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importTarget, setImportTarget] = useState<JurisdictionId>('ca');
  const [readingProgress, setReadingProgress] = useState(0);

  // Subtle reading progress bar along header hairline
  useEffect(() => {
    const onScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadingProgress(0);
        return;
      }
      setReadingProgress(Math.min(1, Math.max(0, window.scrollY / docHeight)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Recompute independent nested OLS models for every jurisdiction
  const comparisons = useMemo<Record<JurisdictionId, NestedModelComparison>>(
    () => ({
      us: computeNestedComparison(datasets.us.data),
      ca: computeNestedComparison(datasets.ca.data),
      ny: computeNestedComparison(datasets.ny.data),
      tx: computeNestedComparison(datasets.tx.data),
    }),
    [datasets]
  );

  const activeDataset = datasets[selectedId];
  const activeComparison = comparisons[selectedId];

  const activePredictorList = useMemo(() => {
    const list: PredictorKey[] = [];
    if (activePredictors.youngMen) list.push('youngMen');
    if (activePredictors.hiv) list.push('hiv');
    if (activePredictors.covid) list.push('covid');
    return list;
  }, [activePredictors]);

  const interactiveModel = useMemo(
    () =>
      fitInteractiveModel(
        activeDataset.data,
        activePredictorList,
        activeComparison.commonSampleYears
      ),
    [activeDataset.data, activePredictorList, activeComparison.commonSampleYears]
  );

  const meanBaseline = useMemo(
    () =>
      computeMeanBaseline(
        activeDataset.data,
        activeComparison.commonSampleYears
      ),
    [activeDataset.data, activeComparison.commonSampleYears]
  );

  const persistImports = (next: Record<JurisdictionId, JurisdictionDataset>) => {
    try {
      const toSave: Partial<Record<JurisdictionId, DataPoint[]>> = {};
      for (const id of JURISDICTION_ORDER) {
        if (next[id].isImported) {
          toSave[id] = next[id].data;
        }
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleImportDataset = (id: JurisdictionId, rows: DataPoint[]) => {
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

  const handleResetDataset = (id: JurisdictionId) => {
    setDatasets((prev) => {
      const next = {
        ...prev,
        [id]: BUNDLED_DATASETS[id],
      };
      persistImports(next);
      return next;
    });
  };

  const openImportFor = (id: JurisdictionId) => {
    setImportTarget(id);
    setImportModalOpen(true);
  };

  const togglePredictor = (key: PredictorKey) => {
    setActivePredictors((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col">
      {/* Top Bar — Strict 3-zone single-row contract */}
      <header className="sticky top-0 z-40 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#DDD7CB]">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <a
            href="#top"
            className="font-serif text-lg font-medium tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
          >
            Social Tectonics
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm text-[#5C564E]"
            aria-label="Primary sections"
          >
            <a
              href="#trends"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Trends
            </a>
            <a
              href="#mechanisms"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Mechanisms
            </a>
            <a
              href="#essay"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Essay
            </a>
            <a
              href="#compare"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Compare
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => openImportFor(selectedId)}
            className="px-3.5 py-2 text-xs font-medium text-[#FBF9F5] bg-[#1C1917] rounded-sm hover:bg-[#332E2A] transition-colors whitespace-nowrap shrink-0"
          >
            Import Data
          </button>
        </div>

        {/* Hairline reading progress indicator */}
        <div className="h-[2px] w-full bg-transparent overflow-hidden" aria-hidden="true">
          <div
            className="h-full bg-[#1C1917]/55 origin-left transition-transform duration-150"
            style={{ transform: `scaleX(${readingProgress})` }}
          />
        </div>
      </header>

      <main id="top" className="flex-1 max-w-[1180px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-12">
        {/* Compact Editorial Masthead prioritizing the main graph above the fold */}
        <section id="trends" className="scroll-mt-20 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="text-xs text-[#787166]">
                Generative Science Project
                <span className="mx-2 text-[#C2BAA9]" aria-hidden="true">·</span>
                Social Tectonics
                <span className="mx-2 text-[#C2BAA9]" aria-hidden="true">·</span>
                1950–2024
              </div>
              <h1 className="font-serif text-[clamp(2rem,4vw,3.1rem)] font-medium text-[#1C1917] leading-[1.08] tracking-tight">
                Understanding American Homicide
              </h1>
              <p className="text-[15px] sm:text-base text-[#5C564E] leading-relaxed">
                Demography, epidemics, and the changing social environment, 1950–present.
              </p>
            </div>

            {/* Geographic Navigation Tabs */}
            <div
              className="flex flex-wrap items-center gap-1 bg-[#F3EFE8] p-1 rounded-sm self-start lg:self-end shrink-0"
              role="tablist"
              aria-label="Select geographic jurisdiction"
            >
              {JURISDICTION_ORDER.map((id) => {
                const isActive = id === selectedId;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedId(id)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                      isActive
                        ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs'
                        : 'text-[#5C564E] hover:text-[#1C1917]'
                    }`}
                  >
                    {datasets[id].shortName}
                    {datasets[id].isImported ? '*' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Variance Explained + Interactive Predictor Switches + Expandable Methodology */}
          <VarianceAndControls
            dataset={activeDataset}
            comparison={activeComparison}
            activePredictors={activePredictors}
            onTogglePredictor={togglePredictor}
            interactiveModel={interactiveModel}
            onOpenImport={() => openImportFor(selectedId)}
          />

          {/* Dominant Main Homicide Graph + Three Synchronized Explanatory Graphs */}
          <HomicideCharts
            dataset={activeDataset}
            comparison={activeComparison}
            activePredictors={activePredictors}
            interactiveModel={interactiveModel}
            meanBaseline={meanBaseline}
            onOpenImport={() => openImportFor(selectedId)}
          />
        </section>

        {/* Conceptual Framework & Pathways */}
        <ExplanatoryMechanisms />

        {/* 9-Section Historical Visual Essay */}
        <EssayNarrative dataset={activeDataset} />

        {/* Side-by-Side State Comparison */}
        <StateComparison
          datasets={datasets}
          comparisons={comparisons}
          onSelectJurisdiction={setSelectedId}
          onOpenImport={openImportFor}
        />
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="mt-16 border-t border-[#DDD7CB] bg-[#F3EFE8]/60">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-[#5C564E]">
          <div className="space-y-1">
            <div className="font-serif text-sm font-medium text-[#1C1917]">
              Social Tectonics · Generative Science Project
            </div>
            <p className="max-w-xl leading-relaxed">
              Static client-side publication with zero paid APIs or recurring operating costs.
              Historical statistical fit does not establish causality or prospective predictive accuracy.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <a href="#trends" className="hover:text-[#1C1917] transition-colors">
              Trends
            </a>
            <a href="#mechanisms" className="hover:text-[#1C1917] transition-colors">
              Mechanisms
            </a>
            <a href="#essay" className="hover:text-[#1C1917] transition-colors">
              Essay
            </a>
            <a href="#compare" className="hover:text-[#1C1917] transition-colors">
              Compare
            </a>
            <button
              type="button"
              onClick={() => openImportFor(selectedId)}
              className="font-medium text-[#1C1917] underline underline-offset-4 decoration-[#C2BAA9] hover:decoration-[#1C1917]"
            >
              Data &amp; CSV
            </button>
          </div>
        </div>
      </footer>

      <DataImportModal
        key={`${importTarget}-${importModalOpen ? 'open' : 'closed'}`}
        open={importModalOpen}
        initialTarget={importTarget}
        datasets={datasets}
        comparisons={comparisons}
        onClose={() => setImportModalOpen(false)}
        onImport={handleImportDataset}
        onReset={handleResetDataset}
      />
    </div>
  );
}
