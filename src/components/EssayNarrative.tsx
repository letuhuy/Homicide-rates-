import { useState } from 'react';
import { JurisdictionDataset } from '../types/data';

interface EssayNarrativeProps {
  dataset: JurisdictionDataset;
}

const ARCHIVAL_IMAGES = {
  suburb: '/src/assets/images/editorial_postwar_suburb_1798681224425.jpg',
  urban1970s: '/src/assets/images/editorial_urban_1970s_1798681225271.jpg',
  civic1990s: '/src/assets/images/editorial_civic_memorial_1798681225070.jpg',
  empty2020: '/src/assets/images/editorial_empty_avenue_1798681225380.jpg',
};

export function EssayNarrative({ dataset }: EssayNarrativeProps) {
  return (
    <article id="essay" className="scroll-mt-20 border-t border-[#DDD7CB] pt-14 space-y-16">
      <header className="max-w-3xl space-y-3">
        <div className="text-xs text-[#787166]">Historical essay · Social Tectonics</div>
        <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917] leading-tight">
          Reading seven decades of American violence across demography and crisis
        </h2>
        <p className="text-sm text-[#5C564E] leading-relaxed">
          Active jurisdiction context: <strong className="font-medium text-[#1C1917]">{dataset.name}</strong>.{' '}
          {dataset.narrative.summary}
        </p>
      </header>

      {/* Section 1 */}
      <EssaySection
        number="01"
        title="Why age and sex composition matter"
        dropCap
      >
        <p>
          Across virtually every society with reliable mortality records, homicide is overwhelmingly
          concentrated among young adult men. Evolutionary psychologists Martin Daly and Margo Wilson,
          alongside generations of demographers and criminologists, documented that the age-crime curve
          rises sharply during adolescence, peaks between the late teens and late twenties, and declines
          steadily thereafter.
        </p>
        <p>
          Because of that steep concentration, even modest shifts in the fraction of a country’s
          population occupied by males aged 15 to 29 can produce large swings in the aggregate homicide
          rate per 100,000 residents. When a society ages, total violence tends to fall mechanically—and
          beyond simple accounting, larger youth cohorts may also intensify competition over employment,
          status, and social standing.
        </p>
      </EssaySection>

      {/* Section 2 + Image */}
      <EssaySection
        number="02"
        title="America’s postwar demographic transformation"
        media={
          <EditorialFigure
            src={ARCHIVAL_IMAGES.suburb}
            alt="Monochrome archival-style street scene depicting a quiet 1950s American postwar suburban neighborhood"
            caption="Fig. 2 — Archival-style editorial illustration evoking mid-century postwar suburban growth (generated visual, not a licensed historical photograph)."
          />
        }
      >
        <p>
          Between 1946 and 1964, U.S. birth rates surged across an unprecedented peacetime expansion.
          Yet during the 1950s itself, the country’s young adult male share actually stood near a
          generational low: the smaller cohorts born during the Great Depression were passing through
          ages 15 to 29. National homicide hovered near 4.0 to 4.9 per 100,000 residents.
        </p>
        <p>
          At the 1960 Census, males aged 15 to 29 accounted for just 9.6% of the resident population.
          Five years later, the leading edge of the baby boom crossed age 19, initiating a fifteen-year
          demographic wave that lifted the cohort share to 11.9% in 1970 and 13.7% by 1980.
        </p>
      </EssaySection>

      {/* Section 3 + Image */}
      <EssaySection
        number="03"
        title="The homicide surge of the 1960s and 1970s"
        media={
          <EditorialFigure
            src={ARCHIVAL_IMAGES.urban1970s}
            alt="Monochrome archival-style view of a 1970s American urban brick streetscape beneath elevated transit tracks"
            caption="Fig. 3 — Archival-style editorial illustration evoking 1970s American metropolitan infrastructure (generated visual, not a licensed historical photograph)."
          />
        }
      >
        <p>
          From 1962 (4.6 per 100,000) to 1980 (10.2), the national murder rate more than doubled.
          Demography captures the broad timing of that climb remarkably well—rising in step with the
          young male bulge—even as other major forces unfolded simultaneously, including rapid
          suburbanization, deindustrialization in Northern cities, civil unrest, and expanding access
          to higher-lethality firearms.
        </p>
        <p>
          State trajectories varied in peak magnitude. Texas reached 16.9 per 100,000 in 1980 and
          California reached 14.5—both markedly above the national average—while New York stood at
          12.7 before climbing even higher a decade later.
        </p>
      </EssaySection>

      {/* Pull Quote */}
      <blockquote className="max-w-3xl mx-auto border-y border-[#DDD7CB] py-8 my-6 text-center px-4">
        <p className="font-serif italic text-xl sm:text-2xl text-[#1C1917] leading-relaxed">
          “When young-male cohort share peaked in 1980 and began declining, a purely demographic model
          predicted a steady retreat. Instead, homicide stalled—and then surged again alongside a very
          different kind of shock.”
        </p>
        <footer className="text-xs text-[#787166] mt-3 font-sans">
          Analytical observation · Nested OLS residuals, 1987–1995
        </footer>
      </blockquote>

      {/* Section 4 */}
      <EssaySection
        number="04"
        title="The HIV/AIDS epidemic and the 1990s homicide peak"
      >
        <p>
          By 1990, the U.S. young male share had fallen nearly two full percentage points below its
          1980 peak, dropping to 11.9%. Yet national homicide climbed back to 9.8 per 100,000 in 1991
          and stayed elevated through 1993 (9.5). Over the same window, HIV/AIDS emerged as the
          leading cause of death among Americans aged 25 to 44, rising from 6.0 deaths per 100,000 in
          1987 (the first year of formal ICD-9 coding) to 17.0 in 1994 and 1995.
        </p>
        <p>
          Adding HIV/AIDS mortality to the demographic regression closes much of the early-1990s gap
          shown as the shaded band in Figure 1. Still, this correlation overlaps directly with the
          urban crack-cocaine epidemic, shifting policing strategies, and economic recessions—a
          reminder that mortality series may stand in for multiple intersecting disruptions rather than
          a single behavioral mechanism.
        </p>
      </EssaySection>

      {/* Section 5 + Image */}
      <EssaySection
        number="05"
        title="The long decline in American homicide"
        media={
          <EditorialFigure
            src={ARCHIVAL_IMAGES.civic1990s}
            alt="Monochrome archival-style photograph of quiet civic courthouse and library stone columns during the 1990s"
            caption="Fig. 4 — Archival-style editorial illustration evoking 1990s civic institutions (generated visual, not a licensed historical photograph)."
          />
        }
      >
        <p>
          In 1996, the widespread rollout of Highly Active Antiretroviral Therapy (HAART) transformed
          HIV/AIDS from an almost universally fatal diagnosis into a manageable chronic condition. Death
          rates fell from 17.0 per 100,000 in 1995 to 12.2 in 1996 and 6.7 in 1997—one of the sharpest
          mortality reversals in modern public-health history.
        </p>
        <p>
          Homicide plunged concurrently, falling from 9.5 per 100,000 in 1993 to 5.5 by 2000 and 4.4
          in 2014—a decline that persisted across nearly two decades of low young-male share (~10.5%)
          and receding infectious-disease threat. Criminologists have also credited improved trauma
          care, declining lead exposure, shifting urban economies, evolving drug markets, and changes
          in policing and incarceration.
        </p>
      </EssaySection>

      {/* Section 6 + Image */}
      <EssaySection
        number="06"
        title="COVID-19 and renewed social disruption"
        media={
          <EditorialFigure
            src={ARCHIVAL_IMAGES.empty2020}
            alt="Monochrome archival-style photograph of an empty wide American downtown avenue under morning fog in spring 2020"
            caption="Fig. 5 — Archival-style editorial illustration evoking spring 2020 urban stillness (generated visual, not a licensed historical photograph)."
          />
        }
      >
        <p>
          In 2020, the male 15–29 population share stood at 10.5%—essentially unchanged from 2010. Yet
          COVID-19 caused 350,831 underlying-cause deaths in 2020 (105.8 per 100,000) and 416,893 in
          2021 (125.6 per 100,000). Over those exact two years, the U.S. murder rate jumped from 4.9
          (2019) to 6.4 (2020) and 6.8 (2021)—the largest single-year percentage increase in modern
          FBI reporting.
        </p>
        <p>
          As population immunity accumulated and COVID-19 underlying-cause mortality dropped to 56.1 in
          2022, 14.9 in 2023, and a provisional 9.1 in 2024, homicide retreated in parallel—falling
          to 6.5 (2022), 5.8 (2023), and approximately 4.9 in provisional 2024 trend reports. The
          post-2021 reversal closely mirrors the directional pattern seen after 1996.
        </p>
      </EssaySection>

      {/* Section 7 */}
      <EssaySection
        number="07"
        title="Why California, New York, and Texas may respond differently"
      >
        <p>
          Treating the United States as a single unit obscures substantial variation across states
          with distinct histories, institutions, and population structures. In our verified benchmark
          record, New York peaked at 14.5 in 1990 before plunging 80% to 2.9 in 2019; California
          peaked earlier at 14.5 in 1980 and fell to 4.2 by 2019; Texas peaked highest at 16.9 in
          1980 and rose sharpest during the pandemic (7.6 in 2021 vs. 6.2 in California and 5.2 in
          New York).
        </p>
        <p>
          <em>Jurisdiction note for {dataset.name}:</em> {dataset.narrative.institutionalNote}{' '}
          {dataset.narrative.caveat}
        </p>
      </EssaySection>

      {/* Section 8 */}
      <EssaySection
        number="08"
        title="What these patterns might mean for policymakers"
      >
        <p>
          If large-scale health crises systematically correlate with spikes in lethal interpersonal
          violence, then public-health preparedness is also a violence-prevention concern. During
          periods of acute disruption, maintaining community anchor institutions, trusted conflict
          mediation, emergency trauma capacity, and transparent civic communication may dampen
          spillover effects far more reliably than reactive enforcement alone.
        </p>
        <p>
          Equally important, demography is slow-moving and observable decades in advance. Policymakers
          watching long-term fertility and migration trends should recognize that youth cohort bulges
          require proportional investment in education, employment pathways, and neighborhood stability
          before cohorts reach peak risk ages.
        </p>
      </EssaySection>

      {/* Section 9 */}
      <EssaySection
        number="09"
        title="What the model cannot explain"
      >
        <p>
          A parsimonious three-predictor linear model intentionally leaves out major determinants of
          American violence: firearm prevalence and lethality, illegal drug-market violence, economic
          inequality, residential segregation, lead exposure, trauma-medicine advances, incarceration
          policy, and local policing legitimacy. It also omits state-by-state spatial spillovers and
          serial autocorrelation inherent in annual time series.
        </p>
        <p>
          Most fundamentally, high historical R² in a small annual sample (n = 68 complete U.S.
          observations) reflects descriptive fit—<em>not</em> confirmed causality or guaranteed
          forecasting accuracy. Check the first-difference robustness test inside the Methodology
          panel above to see how much of the apparent explanatory power survives after removing
          shared long-run trends.
        </p>
      </EssaySection>
    </article>
  );
}

function EssaySection({
  number,
  title,
  children,
  media,
  dropCap = false,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
  media?: React.ReactNode;
  dropCap?: boolean;
}) {
  return (
    <section
      className={
        media
          ? 'grid lg:grid-cols-12 gap-8 lg:gap-12 items-start'
          : 'max-w-[68ch]'
      }
    >
      <div className={media ? 'lg:col-span-7 space-y-4' : 'space-y-4'}>
        <div className="space-y-1.5">
          <span className="font-mono text-xs text-[#787166]">{number}</span>
          <h3 className="font-serif text-2xl sm:text-[26px] font-medium text-[#1C1917] leading-snug">
            {title}
          </h3>
        </div>
        <div
          className={`space-y-4 text-[15.5px] leading-[1.78] text-[#292524] ${
            dropCap
              ? '[&>p:first-child]:first-letter:float-left [&>p:first-child]:first-letter:font-serif [&>p:first-child]:first-letter:text-5xl [&>p:first-child]:first-letter:font-medium [&>p:first-child]:first-letter:leading-[0.88] [&>p:first-child]:first-letter:mr-2.5 [&>p:first-child]:first-letter:mt-1 [&>p:first-child]:first-letter:text-[#1C1917]'
              : ''
          }`}
        >
          {children}
        </div>
      </div>
      {media && <div className="lg:col-span-5 lg:pt-7">{media}</div>}
    </section>
  );
}

function EditorialFigure({
  src,
  alt,
  caption,
}: {
  src: string;
  alt: string;
  caption: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="space-y-2.5">
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#EBE6DF] border border-[#DDD7CB]">
        {failed ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#EFECE6] to-[#DFD8CC]">
            <div className="font-serif text-base text-[#1C1917]">{alt}</div>
          </div>
        ) : (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover scale-[1.08] grayscale contrast-[0.95]"
          />
        )}
      </div>
      <figcaption className="text-[11.5px] font-serif italic text-[#625C54] leading-relaxed">
        {caption}
      </figcaption>
    </figure>
  );
}
