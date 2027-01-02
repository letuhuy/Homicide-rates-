import {
  CommonsEssayConfig,
  CONTRIBUTION_TYPE_LABELS,
  ContributionType,
  EmpiricalAtom,
  ProposedModel,
  REPRODUCIBILITY_LABELS,
  ScientificClaim,
} from './types';

/** Allow only http(s) URLs to prevent unsafe href schemes */
export function sanitizeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const normalized = /^10\.\d{4,9}\//i.test(trimmed)
    ? `https://doi.org/${trimmed}`
    : trimmed;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getRepoUrl(config: CommonsEssayConfig): string {
  return `https://github.com/${config.repoOwner}/${config.repoName}`;
}

export function getDiscussionsUrl(config: CommonsEssayConfig): string {
  const path = config.discussionsPath ?? 'discussions';
  return `${getRepoUrl(config)}/${path}`;
}

export function getIssuesListUrl(config: CommonsEssayConfig, claimId?: string): string {
  const base = `${getRepoUrl(config)}/issues`;
  if (!claimId) return base;
  const q = encodeURIComponent(`is:issue "${claimId}"`);
  return `${base}?q=${q}`;
}

export interface EmpiricalAtomDraft {
  claimId: string;
  type: ContributionType;
  contributorName: string;
  orcid: string;
  publicationOrDataset: string;
  doiOrUrl: string;
  populationAndContext: string;
  finding: string;
  effectSizeAndUncertainty: string;
  interpretation: string;
  reproducibilityStatus: EmpiricalAtom['reproducibilityStatus'];
}

export function buildAtomJsonObject(draft: EmpiricalAtomDraft): EmpiricalAtom {
  const slug = draft.claimId.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const today = new Date().toISOString().slice(0, 10);
  const atom: EmpiricalAtom = {
    id: `atom-${slug}-${Date.now().toString(36)}`,
    claimId: draft.claimId,
    type: draft.type,
    contributorName: draft.contributorName.trim() || 'Anonymous contributor',
    finding: draft.finding.trim(),
    reproducibilityStatus: draft.reproducibilityStatus,
    governanceStatus:
      draft.type === 'contradictory_evidence' || draft.type === 'methodology_challenge'
        ? 'contradictory'
        : draft.type === 'supporting_evidence'
        ? 'supporting'
        : draft.type === 'alternative_explanation' || draft.type === 'proposed_experiment'
        ? 'hypothesis'
        : 'unresolved',
    submittedAt: today,
    reviewStatus: 'open_for_review',
    version: '0.1',
  };
  if (draft.orcid.trim()) atom.orcid = draft.orcid.trim();
  if (draft.publicationOrDataset.trim()) atom.publicationOrDataset = draft.publicationOrDataset.trim();
  if (draft.doiOrUrl.trim()) atom.doiOrUrl = draft.doiOrUrl.trim();
  if (draft.populationAndContext.trim()) atom.populationAndContext = draft.populationAndContext.trim();
  if (draft.effectSizeAndUncertainty.trim()) {
    atom.effectSizeAndUncertainty = draft.effectSizeAndUncertainty.trim();
  }
  if (draft.interpretation.trim()) atom.interpretation = draft.interpretation.trim();
  return atom;
}

export function buildPrefilledAtomIssueUrl(
  config: CommonsEssayConfig,
  claim: ScientificClaim,
  atom: EmpiricalAtom
): string {
  const typeLabel = CONTRIBUTION_TYPE_LABELS[atom.type];
  const title = `[${claim.id}] ${typeLabel}: ${atom.finding.slice(0, 64)}${atom.finding.length > 64 ? '…' : ''}`;
  const body = [
    `### Generative Science Commons — Empirical Contribution`,
    ``,
    `- **Essay:** ${config.essayTitle} (\`${config.essayId}\`)`,
    `- **Claim ID:** \`${claim.id}\` — ${claim.shortLabel}`,
    `- **Contribution type:** ${typeLabel}`,
    `- **Contributor:** ${atom.contributorName}${atom.orcid ? ` (ORCID: ${atom.orcid})` : ''}`,
    `- **Reproducibility:** ${REPRODUCIBILITY_LABELS[atom.reproducibilityStatus]}`,
    atom.publicationOrDataset ? `- **Source / dataset:** ${atom.publicationOrDataset}` : '',
    atom.doiOrUrl ? `- **DOI / URL:** ${atom.doiOrUrl}` : '',
    atom.populationAndContext ? `- **Population & context:** ${atom.populationAndContext}` : '',
    atom.effectSizeAndUncertainty ? `- **Effect size & uncertainty:** ${atom.effectSizeAndUncertainty}` : '',
    ``,
    `#### Empirical finding`,
    atom.finding || '_Pending summary_',
    ``,
    atom.interpretation ? `#### Interpretation\n${atom.interpretation}\n` : '',
    `#### Structured Empirical Atom JSON (for maintainer PR merge into \`${config.dataDirectoryPath}\`)`,
    '```json',
    JSON.stringify(atom, null, 2),
    '```',
    ``,
    `_Note: GitHub issues are publicly visible. Maintainers review and merge accepted atoms via pull request._`,
  ]
    .filter((line) => line !== undefined && line !== '')
    .join('\n');

  const params = new URLSearchParams({
    title,
    labels: `commons-atom,${claim.id}`,
    body,
  });
  return `${getRepoUrl(config)}/issues/new?${params.toString()}`;
}

export function buildPrefilledModelIssueUrl(
  config: CommonsEssayConfig,
  claim: ScientificClaim,
  model: ProposedModel
): string {
  const title = `[${claim.id}] Model proposal: ${model.title}`;
  const body = [
    `### Generative Science Commons — Proposed Statistical Model`,
    ``,
    `- **Essay:** ${config.essayTitle} (\`${config.essayId}\`)`,
    `- **Target Claim ID:** \`${claim.id}\` — ${claim.shortLabel}`,
    `- **Proposed by:** ${model.submittedBy}`,
    `- **Time period:** ${model.timePeriod}`,
    `- **Predictors:** ${model.predictors.join(', ')}`,
    `- **Data sources:** ${model.dataSources.join('; ')}`,
    `- **Specification:** ${model.specification}`,
    `- **Goodness of fit:** ${model.goodnessOfFit}`,
    model.validationResults ? `- **Validation results:** ${model.validationResults}` : '',
    model.codeOrNotebookUrl ? `- **Code / notebook:** ${model.codeOrNotebookUrl}` : '',
    ``,
    model.notes ? `#### Notes\n${model.notes}\n` : '',
    `#### Model JSON (kept separate until reviewed via PR)`,
    '```json',
    JSON.stringify(model, null, 2),
    '```',
  ]
    .filter((line) => line !== '')
    .join('\n');

  const params = new URLSearchParams({
    title,
    labels: `commons-model,${claim.id}`,
    body,
  });
  return `${getRepoUrl(config)}/issues/new?${params.toString()}`;
}

export function triggerJsonDownload(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
