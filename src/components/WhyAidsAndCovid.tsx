import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface DiseaseProfile {
  id: string;
  label: string;
  contrastNote: string;
  threat: number;
  duration: number;
  disruption: number;
  highlight?: boolean;
}

/**
 * Qualitative conceptual presets used solely to illustrate the multiplicative
 * interaction hypothesis. Values are NOT empirically calibrated measurements.
 */
const DISEASE_PROFILES: DiseaseProfile[] = [
  {
    id: 'aids',
    label: 'AIDS',
    contrastNote: 'Unfamiliar, fatal, stigmatized, multi-year fear; overlapped early-1990s peak.',
    threat: 8,
    duration: 9,
    disruption: 7,
    highlight: true,
  },
  {
    id: 'covid',
    label: 'COVID-19',
    contrastNote: 'Global respiratory novelty, mass lockdowns, sustained disruption; overlapped 2020–21 surge.',
    threat: 7,
    duration: 6,
    disruption: 9,
    highlight: true,
  },
  {
    id: 'flu',
    label: 'Seasonal flu',
    contrastNote: 'Familiar, recurring annually, broadly expected; limited novelty or stigma.',
    threat: 2,
    duration: 3,
    disruption: 2,
  },
  {
    id: 'tb',
    label: 'Tuberculosis',
    contrastNote: 'Chronic and historically lethal, but gradually declining and normalized in postwar U.S.',
    threat: 3,
    duration: 6,
    disruption: 2,
  },
  {
    id: 'polio',
    label: 'Polio',
    contrastNote: 'Intense seasonal fear in the early 1950s before the 1955 Salk vaccine quickly eased dread.',
    threat: 6,
    duration: 4,
    disruption: 4,
  },
  {
    id: 'sars',
    label: 'SARS (2003)',
    contrastNote: 'High perceived lethality, yet rapidly contained abroad with minimal U.S. spread.',
    threat: 6,
    duration: 2,
    disruption: 2,
  },
  {
    id: 'ebola',
    label: 'Ebola (2014)',
    contrastNote: 'Dramatic headlines and brief anxiety, but very few U.S. cases and short news cycle.',
    threat: 5,
    duration: 1,
    disruption: 2,
  },
  {
    id: 'h1n1',
    label: '2009 H1N1',
    contrastNote: 'Widespread transmission, yet milder perceived severity and minimal behavioral disruption.',
    threat: 3,
    duration: 3,
    disruption: 2,
  },
];

function levelWord(v: number): string {
  if (v <= 2) return 'Very low';
  if (v <= 4) return 'Low';
  if (v <= 6) return 'Moderate';
  if (v <= 8) return 'High';
  return 'Very high';
}

export function WhyAidsAndCovid() {
  const [threat, setThreat] = useState(7);
  const [duration, setDuration] = useState(7);
  const [disruption, setDisruption] = useState(8);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);

  const productPct = Math.round(((threat * duration * disruption) / 1000) * 100);
  const activeProfile = DISEASE_PROFILES.find((d) => d.id === activePreset) ?? null;

  const applyPreset = (d: DiseaseProfile) => {
    setThreat(d.threat);
    setDuration(d.duration);
    setDisruption(d.disruption);
    setActivePreset(d.id);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3 max-w-[60ch]">
        <h2 className="font-serif text-[clamp(1.35rem,3vw,1.6rem)] font-medium leading-[1.22] text-[#303438]">
          Why AIDS and COVID-19?
        </h2>

        <p className="text-[15.5px] leading-[1.72] text-[#303438]">
          AIDS and COVID-19 were chosen as candidate predictors because they shared five
          historically distinctive features:
        </p>

        <ul className="space-y-1.5 pl-4 text-[14.5px] leading-[1.6] text-[#303438] list-disc marker:text-[#9271C4]">
          <li>Both emerged as unfamiliar, potentially fatal infectious diseases.</li>
          <li>Both sparked widespread fear and uncertainty about transmission, especially early on.</li>
          <li>Both caused major social disruption, stigma, and shifts in everyday behavior.</li>
          <li>Both held sustained public attention well beyond a single epidemic season.</li>
          <li>Both unfolded during periods of substantial increases in U.S. homicide rates.</li>
        </ul>

        <p className="text-[15px] leading-[1.72] text-[#5C6166]">
          Death tolls alone rarely capture how deeply an epidemic shakes a society. The underlying
          hypothesis involves an interaction between perceived threat, duration of exposure,
          uncertainty, and interpersonal mistrust—so AIDS and COVID-19 mortality act here as{' '}
          <strong className="font-medium text-[#303438]">measurable historical proxies</strong> for
          psychological and social processes that are far harder to measure directly.
        </p>

        <p className="text-[14.5px] leading-[1.68] text-[#5C6166]">
          Even so, AIDS and COVID-19 differed profoundly in how they spread, who they affected most,
          how long they lingered, and how society responded. They are not assumed to have influenced
          homicide through identical mechanisms.
        </p>
      </div>

      {/* Interactive Conceptual Illustration */}
      <div className="pt-5 pb-4 border-y border-[#E8E3D5] space-y-4">
        <div className="space-y-1">
          <div className="font-serif text-[1.05rem] text-[#303438]">
            Collective social stress{' '}
            <span className="font-mono text-[0.9rem] text-[#246D78]">
              = perceived threat × duration × social disruption
            </span>
          </div>
          <p className="text-[11.5px] text-[#7E8387] italic">
            Conceptual illustration only — not an empirically calibrated equation or measured score.
          </p>
        </div>

        {/* Contrast presets (AIDS & COVID vs. other infectious diseases) */}
        <div
          className="flex flex-wrap gap-x-3 gap-y-1.5 text-[12px]"
          role="group"
          aria-label="Illustrative disease presets"
        >
          {DISEASE_PROFILES.map((d) => {
            const isSelected = activePreset === d.id;
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => applyPreset(d)}
                className={`pb-0.5 border-b transition-colors whitespace-nowrap ${
                  isSelected
                    ? d.highlight
                      ? 'border-[#9271C4] text-[#303438] font-medium'
                      : 'border-[#518FC8] text-[#303438] font-medium'
                    : d.highlight
                    ? 'border-[#9271C4]/45 text-[#5C6166] hover:text-[#303438]'
                    : 'border-transparent text-[#7E8387] hover:text-[#303438]'
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>

        {activeProfile && (
          <p className="text-[12.5px] text-[#5C6166] leading-relaxed max-w-[60ch]">
            <strong className="font-medium text-[#303438]">{activeProfile.label}:</strong>{' '}
            {activeProfile.contrastNote}
          </p>
        )}

        {/* Three calm interactive sliders */}
        <div className="grid sm:grid-cols-3 gap-x-6 gap-y-3 pt-1">
          <ConceptualSlider
            id="slider-threat"
            label="Perceived threat"
            value={threat}
            color="#D95D55"
            onChange={(v) => {
              setThreat(v);
              setActivePreset(null);
            }}
          />
          <ConceptualSlider
            id="slider-duration"
            label="Duration of exposure"
            value={duration}
            color="#9271C4"
            onChange={(v) => {
              setDuration(v);
              setActivePreset(null);
            }}
          />
          <ConceptualSlider
            id="slider-disruption"
            label="Social disruption"
            value={disruption}
            color="#518FC8"
            onChange={(v) => {
              setDisruption(v);
              setActivePreset(null);
            }}
          />
        </div>

        {/* Qualitative multiplicative bar */}
        <div className="space-y-1 pt-1">
          <div className="flex items-baseline justify-between text-[11.5px]">
            <span className="text-[#5C6166]">Illustrative combined intensity</span>
            <span className="font-mono text-[#246D78] font-medium">
              {productPct >= 60
                ? 'Compounded'
                : productPct >= 28
                ? 'Elevated'
                : productPct >= 10
                ? 'Moderate'
                : 'Low'}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#EFEAD9] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-200 ease-out"
              style={{
                width: `${Math.max(2, productPct)}%`,
                background:
                  'linear-gradient(90deg, #39A99C 0%, #9271C4 52%, #246D78 100%)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Expandable Scientific Note */}
      <div>
        <button
          type="button"
          onClick={() => setNoteOpen((o) => !o)}
          aria-expanded={noteOpen}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#246D78] hover:text-[#1B5760] transition-colors"
        >
          <span>Scientific note: selection bias, alternatives &amp; timing</span>
          {noteOpen ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        {noteOpen && (
          <ul className="mt-3 space-y-2 list-disc pl-5 text-[13px] leading-[1.65] text-[#5C6166] max-w-[62ch]">
            <li>
              <strong className="font-medium text-[#303438]">Retrospective selection bias:</strong>{' '}
              Choosing two epidemics after observing that they coincided with homicide surges risks
              overfitting historical coincidence.
            </li>
            <li>
              <strong className="font-medium text-[#303438]">Alternative explanations:</strong>{' '}
              Other major forces—such as crack-cocaine markets, firearm availability, economic
              conditions, and changes in policing—overlap the same decades and are not included in
              this simple model.
            </li>
            <li>
              <strong className="font-medium text-[#303438]">Correlation vs. causation:</strong>{' '}
              Co-movement in national annual curves cannot establish that epidemic fear directly
              caused violent behavior.
            </li>
            <li>
              <strong className="font-medium text-[#303438]">Negative controls needed:</strong>{' '}
              A rigorous test must evaluate other epidemics—such as seasonal influenza,
              tuberculosis, polio, SARS, Ebola, and 2009 H1N1—as negative controls or competing
              predictors rather than focusing only on AIDS and COVID-19.
            </li>
            <li>
              <strong className="font-medium text-[#303438]">Timing &amp; lead effects:</strong>{' '}
              Public fear, stigma, and social disruption often peak <em>before</em> cumulative
              mortality does (for example, early in the 1980s AIDS crisis before formal coding began
              in 1987, or in spring 2020), so mortality curves may lag the underlying psychological
              shock.
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}

function ConceptualSlider({
  id,
  label,
  value,
  color,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  color: string;
  onChange: (val: number) => void;
}) {
  return (
    <label htmlFor={id} className="block space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-[12px]">
        <span className="font-medium text-[#303438]">{label}</span>
        <span className="text-[11px] text-[#7E8387]">{levelWord(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={1}
        max={10}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ accentColor: color }}
        className="w-full h-1.5 cursor-pointer"
      />
    </label>
  );
}
