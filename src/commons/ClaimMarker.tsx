import { MessageSquarePlus } from 'lucide-react';
import { GOVERNANCE_STATUS_META, ScientificClaim } from './types';

interface ClaimMarkerProps {
  claim: ScientificClaim;
  atomCount: number;
  hypothesisCount: number;
  onSelect: (claim: ScientificClaim) => void;
  compact?: boolean;
}

/**
 * Unobtrusive claim-level marker shown ONLY in Collaborate mode.
 * Displays permanent claim ID and governance dot without popularity scores or votes.
 */
export function ClaimMarker({
  claim,
  atomCount,
  hypothesisCount,
  onSelect,
  compact = false,
}: ClaimMarkerProps) {
  const statusMeta = GOVERNANCE_STATUS_META[claim.governanceStatus];

  return (
    <button
      type="button"
      onClick={() => onSelect(claim)}
      aria-label={`Inspect and contribute to claim ${claim.id}: ${claim.shortLabel}`}
      className={`inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#5C6166] hover:text-[#246D78] border border-[#E5DEC9] hover:border-[#246D78]/50 bg-[#FFFDF5] rounded-full transition-colors whitespace-nowrap shrink-0 ${
        compact ? 'px-2 py-0.5' : 'px-2.5 py-1'
      }`}
    >
      <span
        className="inline-block w-2 h-2 rounded-full shrink-0"
        style={{ backgroundColor: statusMeta.color }}
        aria-hidden="true"
      />
      <span>{claim.id}</span>
      {!compact && (
        <>
          <span className="text-[#C8C1AE]" aria-hidden="true">·</span>
          <span className="font-sans text-[10.5px] text-[#7E8387]">
            {atomCount} {atomCount === 1 ? 'atom' : 'atoms'}
            {hypothesisCount > 0 ? ` · ${hypothesisCount} alt.` : ''}
          </span>
        </>
      )}
      <MessageSquarePlus className="w-3 h-3 text-[#246D78] shrink-0" aria-hidden="true" />
    </button>
  );
}
