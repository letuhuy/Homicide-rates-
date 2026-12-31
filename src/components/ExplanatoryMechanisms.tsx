import { ArrowRight } from 'lucide-react';

export function ExplanatoryMechanisms() {
  return (
    <section id="mechanisms" className="scroll-mt-20 border-t border-[#DDD7CB] pt-14 pb-6 space-y-8">
      <div className="max-w-3xl space-y-2.5">
        <div className="text-xs text-[#787166]">Conceptual framework</div>
        <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917] leading-tight">
          Three proposed pathways linking demography, epidemics, and homicide
        </h2>
        <p className="text-[15px] text-[#5C564E] leading-relaxed">
          Aggregate regression fits reveal temporal alignment, not causal proof. The diagram below
          separates observed empirical patterns from hypothesized behavioral and institutional mechanisms
          that researchers continue to evaluate.
        </p>
      </div>

      {/* Pathway Diagram */}
      <div className="space-y-6">
        {/* Pathway 1: Demographic */}
        <PathwayRow
          index="01"
          title="Demographic pathway"
          epistemicStatus="Empirical correlation well documented; cohort mechanisms debated"
          color="#1D4E89"
          linkedGraph="Graph A · Males aged 15–29 (%)"
          steps={[
            { label: 'Larger young male cohorts', sub: 'Postwar baby boom bulge' },
            { label: 'Heightened status competition', sub: 'Labor, housing & peer rivalry' },
            { label: 'Potentially higher homicide', sub: 'Elevated rate per 100k' },
          ]}
        />

        {/* Pathway 2: Infectious disease */}
        <PathwayRow
          index="02"
          title="Infectious disease pathway"
          epistemicStatus="Hypothesized mechanism; mortality is an indirect proxy"
          color="#C2591A"
          secondaryColor="#A6262C"
          linkedGraph="Graphs B & C · HIV/AIDS & COVID-19 mortality"
          steps={[
            { label: 'Severe epidemic threat', sub: 'Mortality salience & loss' },
            { label: 'Perceived vulnerability', sub: 'Collective fear & uncertainty' },
            { label: 'Mistrust & weaker coordination', sub: 'Disrupted informal social control' },
            { label: 'Potentially higher homicide', sub: 'Elevated interpersonal conflict' },
          ]}
        />

        {/* Pathway 3: Institutional moderator */}
        <div className="border border-[#C2BAA9] bg-[#F3EFE8]/75 p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5 max-w-md">
              <div className="flex items-center gap-2 text-xs text-[#5C564E]">
                <span className="font-mono text-[#1C1917]">03</span>
                <span aria-hidden="true">·</span>
                <span>Institutional pathway (moderator)</span>
              </div>
              <h3 className="font-serif text-xl font-medium text-[#1C1917]">
                Institutional capacity, community conditions, and social trust
              </h3>
              <p className="text-xs text-[#5C564E]">
                Hypothesized buffering layer · Not directly measured in this 3-variable model
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 lg:max-w-xl flex-1 text-xs">
              <div className="border-t border-[#C2BAA9] pt-2.5">
                <div className="font-medium text-[#1C1917]">Public health &amp; medical response</div>
                <p className="text-[#5C564E] mt-1 leading-relaxed">
                  Antiretroviral therapy (1996) and vaccines (2021–2022) rapidly reduced acute threat exposure.
                </p>
              </div>
              <div className="border-t border-[#C2BAA9] pt-2.5">
                <div className="font-medium text-[#1C1917]">Civic &amp; policing legitimacy</div>
                <p className="text-[#5C564E] mt-1 leading-relaxed">
                  Community norms, clearance rates, and local trust shape whether shocks escalate into violence.
                </p>
              </div>
              <div className="border-t border-[#C2BAA9] pt-2.5">
                <div className="font-medium text-[#1C1917]">Economic &amp; firearm context</div>
                <p className="text-[#5C564E] mt-1 leading-relaxed">
                  Labor markets, drug economies, and weapon lethality modify the stakes of interpersonal disputes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Explicit Epistemic Boundary Table */}
      <div className="grid md:grid-cols-2 gap-8 pt-4 border-t border-[#E8E3DA] text-sm">
        <div className="space-y-2">
          <h4 className="font-medium text-[#1C1917] text-xs tracking-wide">
            Established empirical findings
          </h4>
          <ul className="space-y-2 text-[#5C564E] leading-relaxed list-disc pl-4">
            <li>
              Across virtually all documented societies, young adult men commit and experience a
              disproportionate share of homicides (Daly &amp; Wilson, 1988).
            </li>
            <li>
              The U.S. baby boom markedly expanded the male 15–29 population share from 9.6% (1960)
              to 13.7% (1980), coinciding with the steepest peacetime homicide climb on record.
            </li>
            <li>
              Major epidemic mortality peaks in the early 1990s (HIV/AIDS) and 2020–2021 (COVID-19)
              aligned temporally with sharp national homicide increases and reversals once mortality fell.
            </li>
          </ul>
        </div>
        <div className="space-y-2">
          <h4 className="font-medium text-[#1C1917] text-xs tracking-wide">
            Hypothesized mechanisms &amp; proxy caveat
          </h4>
          <ul className="space-y-2 text-[#5C564E] leading-relaxed list-disc pl-4">
            <li>
              <strong className="font-medium text-[#1C1917]">Measurement limitation:</strong> Annual
              HIV/AIDS and COVID-19 death rates are indirect indicators of public threat exposure—they
              do <em>not</em> directly measure fear, hysteria, psychological stress, or interpersonal mistrust.
            </li>
            <li>
              Whether epidemic shocks affect homicide primarily through psychological threat, disrupted
              routines and policing, economic displacement, or substance-market shocks remains an open
              empirical question.
            </li>
            <li>
              Cross-state comparisons with independent coefficients are essential before generalizing
              any national relationship to local policy.
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function PathwayRow({
  index,
  title,
  epistemicStatus,
  color,
  secondaryColor,
  linkedGraph,
  steps,
}: {
  index: string;
  title: string;
  epistemicStatus: string;
  color: string;
  secondaryColor?: string;
  linkedGraph: string;
  steps: Array<{ label: string; sub: string }>;
}) {
  return (
    <div className="border-t border-[#DDD7CB] pt-5 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="inline-block w-4 h-[3px] shrink-0"
            style={{
              background: secondaryColor
                ? `linear-gradient(90deg, ${color} 50%, ${secondaryColor} 50%)`
                : color,
            }}
            aria-hidden="true"
          />
          <span className="font-mono text-xs text-[#787166]">{index}</span>
          <h3 className="font-serif text-xl font-medium text-[#1C1917]">{title}</h3>
        </div>
        <div className="text-xs text-[#5C564E]">
          <span>{linkedGraph}</span>
          <span className="mx-2 text-[#C2BAA9]" aria-hidden="true">·</span>
          <span className="italic">{epistemicStatus}</span>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-stretch gap-2.5">
        {steps.map((step, i) => (
          <div key={step.label} className="flex flex-col md:flex-row md:items-center gap-2.5 flex-1">
            <div
              className="flex-1 bg-[#FBF9F5] border border-[#DDD7CB] px-4 py-3.5 rounded-sm"
              style={
                i === steps.length - 1
                  ? { borderColor: '#141413' }
                  : i === 0
                  ? { borderColor: color }
                  : undefined
              }
            >
              <div className="text-sm font-medium text-[#1C1917]">{step.label}</div>
              <div className="text-xs text-[#5C564E] mt-0.5">{step.sub}</div>
            </div>
            {i < steps.length - 1 && (
              <div className="flex justify-center md:justify-start shrink-0 text-[#787166]">
                <ArrowRight className="w-4 h-4 rotate-90 md:rotate-0" aria-hidden="true" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
