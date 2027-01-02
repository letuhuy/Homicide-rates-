export type EssayReadingMode = 'read' | 'collaborate';

export type GovernanceStatus =
  | 'hypothesis'
  | 'supporting'
  | 'contradictory'
  | 'replicated'
  | 'unresolved';

export type ContributionType =
  | 'supporting_evidence'
  | 'contradictory_evidence'
  | 'alternative_explanation'
  | 'methodology_challenge'
  | 'additional_variable'
  | 'alternative_model'
  | 'proposed_experiment';

export type ReproducibilityStatus =
  | 'not_yet_replicated'
  | 'replicated'
  | 'failed_to_replicate'
  | 'code_available'
  | 'data_restricted'
  | 'theoretical_only';

export interface CommonsEssayConfig {
  essayId: string;
  essayTitle: string;
  domain: string;
  repoOwner: string;
  repoName: string;
  discussionsPath?: string;
  dataDirectoryPath: string;
}

export interface ScientificClaim {
  id: string; // Permanent unique identifier (e.g., ST-HOM-001)
  sectionKey: string;
  shortLabel: string;
  title: string;
  statement: string;
  governanceStatus: GovernanceStatus;
  kind: 'empirical_series' | 'claim' | 'hypothesis' | 'model';
}

export interface EmpiricalAtom {
  id: string;
  claimId: string;
  type: ContributionType;
  contributorName: string;
  orcid?: string;
  publicationOrDataset?: string;
  doiOrUrl?: string;
  populationAndContext?: string;
  finding: string;
  effectSizeAndUncertainty?: string;
  interpretation?: string;
  reproducibilityStatus: ReproducibilityStatus;
  governanceStatus: GovernanceStatus;
  submittedAt: string;
  reviewStatus: 'baseline_verified' | 'reviewed_merged' | 'open_for_review';
  reviewNote?: string;
  version: string;
}

export interface CompetingHypothesis {
  id: string;
  claimId: string;
  title: string;
  summary: string;
  governanceStatus: GovernanceStatus;
  keyVariables: string[];
  currentEvidenceNote: string;
  sourceLabel?: string;
  sourceUrl?: string;
}

export interface ProposedModel {
  id: string;
  claimId: string;
  version: string;
  title: string;
  status: 'baseline' | 'variant_verified' | 'proposed_under_review';
  parentModelId?: string;
  predictors: string[];
  dataSources: string[];
  timePeriod: string;
  specification: string;
  goodnessOfFit: string;
  validationResults?: string;
  codeOrNotebookUrl?: string;
  submittedBy: string;
  notes?: string;
}

export interface ReviewHistoryEntry {
  id: string;
  date: string;
  version: string;
  action: 'published' | 'data_verified' | 'robustness_added' | 'gap_documented' | 'pr_merged';
  targetId: string;
  summary: string;
  actor: string;
  referenceUrl?: string;
}

export const CONTRIBUTION_TYPE_LABELS: Record<ContributionType, string> = {
  supporting_evidence: 'Supporting evidence',
  contradictory_evidence: 'Contradictory / null finding',
  alternative_explanation: 'Alternative explanation',
  methodology_challenge: 'Challenge methodology',
  additional_variable: 'Propose explanatory variable',
  alternative_model: 'Alternative statistical model',
  proposed_experiment: 'Proposed experiment',
};

export const GOVERNANCE_STATUS_META: Record<
  GovernanceStatus,
  { label: string; description: string; color: string }
> = {
  hypothesis: {
    label: 'Hypothesis',
    description: 'A testable mechanism or proposition that is not yet established as causal.',
    color: '#D9A441',
  },
  supporting: {
    label: 'Supporting evidence',
    description: 'Empirical data consistent with the claim under the stated sample and method.',
    color: '#39A99C',
  },
  contradictory: {
    label: 'Contradictory evidence',
    description: 'Empirical findings, null results, or sensitivity checks that challenge the claim.',
    color: '#D95D55',
  },
  replicated: {
    label: 'Replicated finding',
    description: 'Independently reproduced across cohorts, periods, or alternative research designs.',
    color: '#246D78',
  },
  unresolved: {
    label: 'Unresolved question',
    description: 'Open scientific question with competing explanations or missing primary data.',
    color: '#9271C4',
  },
};

export const REPRODUCIBILITY_LABELS: Record<ReproducibilityStatus, string> = {
  replicated: 'Independently replicated',
  code_available: 'Reproducible code / public data',
  not_yet_replicated: 'Not yet replicated',
  failed_to_replicate: 'Failed to replicate',
  data_restricted: 'Requires restricted microdata',
  theoretical_only: 'Theoretical / conceptual only',
};
