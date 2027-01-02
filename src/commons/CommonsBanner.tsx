import { ExternalLink } from 'lucide-react';
import { CommonsEssayConfig, GOVERNANCE_STATUS_META, GovernanceStatus } from './types';
import { getDiscussionsUrl, getRepoUrl } from './githubLinks';

interface CommonsBannerProps {
  config: CommonsEssayConfig;
  claimCount: number;
  atomCount: number;
}

const KEY_ORDER: GovernanceStatus[] = [
  'replicated',
  'supporting',
  'contradictory',
  'hypothesis',
  'unresolved',
];

/** Quiet orientation strip shown ONLY when Collaborate mode is active */
export function CommonsBanner({ config, claimCount, atomCount }: CommonsBannerProps) {
  return (
    <div className="mt-5 pt-4 border-t border-[#E5DEC9] space-y-2.5 text-[12px] text-[#5C6166]">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="leading-relaxed max-w-[58ch]">
          <strong className="font-medium text-[#246D78]">Collaborate mode active</strong> — tap any
          claim ID marker beside a section to inspect empirical atoms, competing hypotheses, or
          submit evidence via public GitHub Issues. No voting or popularity ranking.
        </p>
        <div className="flex items-center gap-x-3.5 text-[11.5px] shrink-0">
          <a
            href={getDiscussionsUrl(config)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#246D78] hover:underline underline-offset-2 whitespace-nowrap"
          >
            Discussions
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
          <a
            href={getRepoUrl(config)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#5C6166] hover:text-[#303438] hover:underline underline-offset-2 whitespace-nowrap"
          >
            GitHub
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-[#7E8387]">
        {KEY_ORDER.map((status) => {
          const meta = GOVERNANCE_STATUS_META[status];
          return (
            <span key={status} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="inline-block w-2 h-2 rounded-full"
                style={{ backgroundColor: meta.color }}
                aria-hidden="true"
              />
              {meta.label}
            </span>
          );
        })}
        <span className="font-mono tabular-nums sm:ml-auto">
          {claimCount} claims · {atomCount} atoms
        </span>
      </div>
    </div>
  );
}
