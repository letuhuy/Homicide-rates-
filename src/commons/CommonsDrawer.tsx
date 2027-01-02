import { useEffect, useMemo, useState } from 'react';
import {
  X,
  ExternalLink,
  Copy,
  Check,
  Download,
  GitPullRequest,
  ShieldCheck,
} from 'lucide-react';
import {
  CommonsEssayConfig,
  CompetingHypothesis,
  CONTRIBUTION_TYPE_LABELS,
  ContributionType,
  EmpiricalAtom,
  GOVERNANCE_STATUS_META,
  GovernanceStatus,
  ProposedModel,
  REPRODUCIBILITY_LABELS,
  ReproducibilityStatus,
  ReviewHistoryEntry,
  ScientificClaim,
} from './types';
import {
  buildAtomJsonObject,
  buildPrefilledAtomIssueUrl,
  buildPrefilledModelIssueUrl,
  EmpiricalAtomDraft,
  getDiscussionsUrl,
  getIssuesListUrl,
  sanitizeExternalUrl,
  triggerJsonDownload,
} from './githubLinks';

interface CommonsDrawerProps {
  config: CommonsEssayConfig;
  claim: ScientificClaim | null;
  atoms: EmpiricalAtom[];
  hypotheses: CompetingHypothesis[];
  models: ProposedModel[];
  history: ReviewHistoryEntry[];
  onClose: () => void;
}

type DrawerTab = 'record' | 'contribute' | 'models' | 'governance';

const GOVERNANCE_ORDER: GovernanceStatus[] = [
  'replicated',
  'supporting',
  'contradictory',
  'hypothesis',
  'unresolved',
];

export function CommonsDrawer({
  config,
  claim,
  atoms,
  hypotheses,
  models,
  history,
  onClose,
}: CommonsDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('record');
  const [copied, setCopied] = useState(false);
  const [modelCopied, setModelCopied] = useState(false);

  // Empirical Atom draft form (only claimId + type + finding required to generate a valid PR snippet)
  const [draft, setDraft] = useState<EmpiricalAtomDraft>({
    claimId: claim?.id ?? '',
    type: 'supporting_evidence',
    contributorName: '',
    orcid: '',
    publicationOrDataset: '',
    doiOrUrl: '',
    populationAndContext: '',
    finding: '',
    effectSizeAndUncertainty: '',
    interpretation: '',
    reproducibilityStatus: 'not_yet_replicated',
  });

  // Alternative Model proposal draft form
  const [modelDraft, setModelDraft] = useState({
    title: '',
    submittedBy: '',
    predictors: '',
    dataSources: '',
    timePeriod: '1950–2024',
    specification: 'OLS / first-difference / AR(1)',
    goodnessOfFit: '',
    validationResults: '',
    codeOrNotebookUrl: '',
    notes: '',
  });

  useEffect(() => {
    if (!claim) return;
    setTab('record');
    setCopied(false);
    setModelCopied(false);
    setDraft((prev) => ({
      ...prev,
      claimId: claim.id,
      finding: '',
      effectSizeAndUncertainty: '',
      interpretation: '',
      publicationOrDataset: '',
      doiOrUrl: '',
      populationAndContext: '',
    }));
  }, [claim]);

  useEffect(() => {
    if (!claim) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [claim, onClose]);

  const claimAtoms = useMemo(
    () => (claim ? atoms.filter((a) => a.claimId === claim.id) : []),
    [claim, atoms]
  );
  const claimHypotheses = useMemo(
    () => (claim ? hypotheses.filter((h) => h.claimId === claim.id) : []),
    [claim, hypotheses]
  );
  const claimModels = useMemo(() => {
    if (!claim) return [];
    const direct = models.filter((m) => m.claimId === claim.id);
    return direct.length > 0 ? direct : models;
  }, [claim, models]);
  const claimHistory = useMemo(
    () => (claim ? history.filter((h) => h.targetId === claim.id) : []),
    [claim, history]
  );

  if (!claim) return null;

  const statusMeta = GOVERNANCE_STATUS_META[claim.governanceStatus];
  const atomJson = buildAtomJsonObject(draft);
  const issueUrl = buildPrefilledAtomIssueUrl(config, claim, atomJson);

  const builtModel: ProposedModel = {
    id: `model-prop-${claim.id.toLowerCase()}-${Date.now().toString(36)}`,
    claimId: claim.id,
    version: 'proposed-0.1',
    title: modelDraft.title.trim() || 'Untitled model variant',
    status: 'proposed_under_review',
    predictors: modelDraft.predictors
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    dataSources: modelDraft.dataSources
      .split(/[;,]/)
      .map((s) => s.trim())
      .filter(Boolean),
    timePeriod: modelDraft.timePeriod.trim() || 'Unspecified',
    specification: modelDraft.specification.trim() || 'Unspecified',
    goodnessOfFit: modelDraft.goodnessOfFit.trim() || 'Pending calculation',
    validationResults: modelDraft.validationResults.trim() || undefined,
    codeOrNotebookUrl: modelDraft.codeOrNotebookUrl.trim() || undefined,
    submittedBy: modelDraft.submittedBy.trim() || 'Anonymous contributor',
    notes: modelDraft.notes.trim() || undefined,
  };
  const modelIssueUrl = buildPrefilledModelIssueUrl(config, claim, builtModel);

  const handleCopyJson = async (payload: unknown, isModel = false) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      if (isModel) {
        setModelCopied(true);
        window.setTimeout(() => setModelCopied(false), 1800);
      } else {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      // Clipboard may be unavailable inside restricted iframes; user can download JSON instead
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#303438]/28 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="commons-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[540px] h-full bg-[#FFFDF5] text-[#303438] border-l border-[#E8E3D5] shadow-xl flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="px-5 pt-5 pb-4 border-b border-[#E8E3D5] flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono">
              <span className="text-[#246D78] font-medium">{claim.id}</span>
              <span className="text-[#CCC6B5]" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-sans text-[#5C6166]">
                <span
                  className="inline-block w-2 h-2 rounded-full"
                  style={{ backgroundColor: statusMeta.color }}
                  aria-hidden="true"
                />
                {statusMeta.label}
              </span>
            </div>
            <h2
              id="commons-drawer-title"
              className="font-serif text-[1.2rem] font-medium leading-[1.25] text-[#303438]"
            >
              {claim.shortLabel}
            </h2>
            <p className="text-[12.5px] leading-relaxed text-[#5C6166]">{claim.statement}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close collaboration panel"
            className="p-1.5 text-[#7E8387] hover:text-[#303438] transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Clean Tab Bar */}
        <div
          className="px-5 flex gap-x-5 border-b border-[#E8E3D5] text-[12px] overflow-x-auto shrink-0"
          role="tablist"
        >
          {(
            [
              ['record', `Record (${claimAtoms.length})`],
              ['contribute', 'Contribute'],
              ['models', `Models (${claimModels.length})`],
              ['governance', 'Governance'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`py-2.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                tab === id
                  ? 'border-[#246D78] text-[#246D78] font-medium'
                  : 'border-transparent text-[#7E8387] hover:text-[#303438]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Scrollable Panel Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 text-[13px] leading-relaxed">
          {tab === 'record' && (
            <>
              {/* Empirical Atoms */}
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-serif text-[1.02rem] font-medium text-[#303438]">
                    Empirical atoms
                  </h3>
                  <a
                    href={getIssuesListUrl(config, claim.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#246D78] hover:underline underline-offset-2"
                  >
                    Open GitHub issues
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>

                {claimAtoms.length === 0 ? (
                  <p className="text-[12.5px] text-[#7E8387] italic">
                    No empirical atoms recorded yet for this claim.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EDE8DB] border-y border-[#EDE8DB]">
                    {claimAtoms.map((atom) => {
                      const am = GOVERNANCE_STATUS_META[atom.governanceStatus];
                      const safeUrl = sanitizeExternalUrl(atom.doiOrUrl);
                      return (
                        <article key={atom.id} className="py-3.5 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                            <span
                              className="inline-block w-2 h-2 rounded-full"
                              style={{ backgroundColor: am.color }}
                              aria-hidden="true"
                            />
                            <span className="font-medium text-[#303438]">
                              {CONTRIBUTION_TYPE_LABELS[atom.type]}
                            </span>
                            <span className="text-[#CCC6B5]" aria-hidden="true">·</span>
                            <span className="text-[#7E8387]">
                              {REPRODUCIBILITY_LABELS[atom.reproducibilityStatus]}
                            </span>
                          </div>
                          <p className="text-[12.5px] text-[#303438]">{atom.finding}</p>
                          {atom.effectSizeAndUncertainty && (
                            <p className="text-[11.5px] font-mono tabular-nums text-[#246D78]">
                              {atom.effectSizeAndUncertainty}
                            </p>
                          )}
                          {atom.interpretation && (
                            <p className="text-[12px] text-[#5C6166]">{atom.interpretation}</p>
                          )}
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#7E8387] pt-0.5">
                            <span>{atom.publicationOrDataset ?? atom.contributorName}</span>
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#246D78] underline underline-offset-2"
                              >
                                Source
                              </a>
                            )}
                            <span className="font-mono">v{atom.version}</span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Competing Hypotheses (coexist without replacing the essay) */}
              {claimHypotheses.length > 0 && (
                <div className="space-y-3">
                  <div>
                    <h3 className="font-serif text-[1.02rem] font-medium text-[#303438]">
                      Competing hypotheses
                    </h3>
                    <p className="text-[11.5px] text-[#7E8387]">
                      Alternative explanations coexist here without automatically replacing existing
                      models.
                    </p>
                  </div>
                  <div className="space-y-3 divide-y divide-[#EDE8DB]">
                    {claimHypotheses.map((h) => {
                      const hm = GOVERNANCE_STATUS_META[h.governanceStatus];
                      return (
                        <div key={h.id} className="pt-3 first:pt-0 space-y-1">
                          <div className="flex items-center gap-1.5 text-[12px]">
                            <span
                              className="inline-block w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: hm.color }}
                              aria-hidden="true"
                            />
                            <span className="font-medium text-[#303438]">{h.title}</span>
                            <span className="text-[10.5px] text-[#7E8387]">({hm.label})</span>
                          </div>
                          <p className="text-[12px] text-[#5C6166]">{h.summary}</p>
                          <p className="text-[11px] text-[#7E8387] italic">
                            {h.currentEvidenceNote}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Version & Review History */}
              <div className="space-y-2 pt-2 border-t border-[#E8E3D5]">
                <h3 className="font-serif text-[0.98rem] font-medium text-[#303438]">
                  Version &amp; review history
                </h3>
                {(claimHistory.length > 0 ? claimHistory : history.slice(0, 2)).map((entry) => (
                  <div key={entry.id} className="text-[11.5px] text-[#5C6166] flex gap-2.5">
                    <span className="font-mono text-[#7E8387] shrink-0">{entry.date}</span>
                    <span>
                      <strong className="font-mono text-[#303438] font-medium">
                        {entry.version}
                      </strong>{' '}
                      — {entry.summary}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'contribute' && (
            <div className="space-y-4">
              <p className="text-[12px] text-[#5C6166] leading-relaxed bg-[#F5F1E4]/70 px-3 py-2.5 border border-[#E8E3D5] rounded-sm">
                <strong className="font-medium text-[#303438]">Public visibility notice:</strong>{' '}
                Submissions open a prefilled <strong>GitHub Issue</strong> on the public repository.
                No account token or database is stored in this app. Leave any optional field blank
                if unavailable.
              </p>

              <div className="space-y-3 text-[12px]">
                <Field label="Contribution type">
                  <select
                    value={draft.type}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, type: e.target.value as ContributionType }))
                    }
                    className="w-full bg-white border border-[#D9D2C0] px-2.5 py-2 text-[#303438] rounded-sm focus:outline-none focus:border-[#246D78]"
                  >
                    {(Object.entries(CONTRIBUTION_TYPE_LABELS) as Array<[ContributionType, string]>).map(
                      ([val, lbl]) => (
                        <option key={val} value={val}>
                          {lbl}
                        </option>
                      )
                    )}
                  </select>
                </Field>

                <Field label="Empirical finding (required)">
                  <textarea
                    rows={3}
                    value={draft.finding}
                    onChange={(e) => setDraft((d) => ({ ...d, finding: e.target.value }))}
                    placeholder="Concise summary of the observed result, null finding, or methodological critique…"
                    className="w-full bg-white border border-[#D9D2C0] px-2.5 py-2 text-[#303438] rounded-sm focus:outline-none focus:border-[#246D78]"
                  />
                </Field>

                <div className="grid sm:grid-cols-2 gap-3">
                  <Field label="Contributor name (optional)">
                    <input
                      type="text"
                      value={draft.contributorName}
                      onChange={(e) => setDraft((d) => ({ ...d, contributorName: e.target.value }))}
                      placeholder="Name or affiliation"
                      className="w-full bg-white border border-[#D9D2C0] px-2.5 py-1.5 text-[#303438] rounded-sm focus:outline-none focus:border-[#246D78]"
                    />
                  </Field>
                  <Field label="ORCID (optional)">
                    <input
                      type="text"
                      value={draft.orcid}
                      onChange={(e) => setDraft((d) => ({ ...d, orcid: e.target.value }))}
                      placeholder="0000-0000-0000-0000"
                      className="w-full bg-white border border-[#D9D2C0] px-2.5 py-1.5 font-mono text-[11.5px] text-[#303438] rounded-sm focus:outline-none focus:border-[#246D78]"
                    />
                  </Field>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <Field label="Publication or dataset (optional)">
                    <input
                      type="text"
                      value={draft.publicationOrDataset}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, publicationOrDataset: e.target.value }))
                      }
                      placeholder="Author (Year), Journal / Agency"
                      className="w-full bg-white border border-[#D9D2C0] px-2.5 py-1.5 text-[#303438] rounded-sm focus:outline-none focus:border-[#246D78]"
                    />
                  </Field>
                  <Field label="DOI or source URL (optional)">
                    <input
                      type="text"
                      value={draft.doiOrUrl}
                      onChange={(e) => setDraft((d) => ({ ...d, doiOrUrl: e.target.value }))}
                      placeholder="10.xxxx/... or https://..."
                      className="w-full bg-white border border-[#D9D2C0] px-2.5 py-1.5 text-[#303438] rounded-sm focus:outline-none focus:border-[#246D78]"
                    />
                  </Field>
                </div>

                <Field label="Population & historical context (optional)">
                  <input
                    type="text"
                    value={draft.populationAndContext}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, populationAndContext: e.target.value }))
                    }
                    placeholder="e.g., United States, ages 18–34, 1968–1982"
                    className="w-full bg-white border border-[#D9D2C0] px-2.5 py-1.5 text-[#303438] rounded-sm focus:outline-none focus:border-[#246D78]"
                  />
                </Field>

                <Field label="Effect size & uncertainty (optional)">
                  <input
                    type="text"
                    value={draft.effectSizeAndUncertainty}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, effectSizeAndUncertainty: e.target.value }))
                    }
                    placeholder="e.g., β = 0.14 (95% CI: 0.02–0.26), p = 0.03"
                    className="w-full bg-white border border-[#D9D2C0] px-2.5 py-1.5 font-mono text-[11.5px] text-[#303438] rounded-sm focus:outline-none focus:border-[#246D78]"
                  />
                </Field>

                <Field label="Interpretation (optional)">
                  <textarea
                    rows={2}
                    value={draft.interpretation}
                    onChange={(e) => setDraft((d) => ({ ...d, interpretation: e.target.value }))}
                    placeholder="How does this relate to existing hypotheses?"
                    className="w-full bg-white border border-[#D9D2C0] px-2.5 py-1.5 text-[#303438] rounded-sm focus:outline-none focus:border-[#246D78]"
                  />
                </Field>

                <Field label="Reproducibility status">
                  <select
                    value={draft.reproducibilityStatus}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        reproducibilityStatus: e.target.value as ReproducibilityStatus,
                      }))
                    }
                    className="w-full bg-white border border-[#D9D2C0] px-2.5 py-2 text-[#303438] rounded-sm focus:outline-none focus:border-[#246D78]"
                  >
                    {(Object.entries(REPRODUCIBILITY_LABELS) as Array<[ReproducibilityStatus, string]>).map(
                      ([val, lbl]) => (
                        <option key={val} value={val}>
                          {lbl}
                        </option>
                      )
                    )}
                  </select>
                </Field>
              </div>

              {/* Action bar */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <a
                  href={draft.finding.trim() ? issueUrl : undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-disabled={!draft.finding.trim()}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm text-[12px] font-medium transition-colors ${
                    draft.finding.trim()
                      ? 'bg-[#246D78] text-[#FFFDF5] hover:bg-[#1B5760]'
                      : 'bg-[#D9D2C0] text-[#7E8387] pointer-events-none'
                  }`}
                >
                  <GitPullRequest className="w-3.5 h-3.5" aria-hidden="true" />
                  Submit via GitHub Issue
                </a>

                <button
                  type="button"
                  onClick={() => handleCopyJson(atomJson, false)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D9D2C0] text-[#303438] rounded-sm text-[12px] hover:border-[#246D78] transition-colors"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[#39A99C]" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {copied ? 'Copied JSON' : 'Copy JSON'}
                </button>

                <button
                  type="button"
                  onClick={() => triggerJsonDownload(`${atomJson.id}.json`, atomJson)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D9D2C0] text-[#303438] rounded-sm text-[12px] hover:border-[#246D78] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  JSON for PR
                </button>
              </div>

              <div className="pt-1 text-[11px] text-[#7E8387]">
                Prefer open conversation first?{' '}
                <a
                  href={getDiscussionsUrl(config)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#246D78] underline underline-offset-2"
                >
                  Open GitHub Discussions
                </a>
                .
              </div>
            </div>
          )}

          {tab === 'models' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <div>
                  <h3 className="font-serif text-[1.02rem] font-medium text-[#303438]">
                    Preserved model versions
                  </h3>
                  <p className="text-[11.5px] text-[#7E8387]">
                    Competing specifications remain separate until reviewed and merged via pull
                    request.
                  </p>
                </div>

                <div className="divide-y divide-[#EDE8DB] border-y border-[#EDE8DB]">
                  {claimModels.map((m) => (
                    <div key={m.id} className="py-3.5 space-y-1.5 text-[12px]">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-medium text-[#303438]">{m.title}</span>
                        <span className="font-mono text-[10.5px] text-[#246D78]">
                          v{m.version} · {m.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-[#5C6166]">{m.specification}</p>
                      <div className="text-[11.5px] text-[#5C6166]">
                        <strong>Predictors:</strong> {m.predictors.join(', ')}
                      </div>
                      <div className="text-[11.5px] text-[#5C6166]">
                        <strong>Window:</strong> {m.timePeriod} · <strong>Fit:</strong>{' '}
                        {m.goodnessOfFit}
                      </div>
                      {m.notes && <p className="text-[11px] italic text-[#7E8387]">{m.notes}</p>}
                    </div>
                  ))}
                </div>
              </div>

              {/* Propose alternative model */}
              <div className="space-y-3 pt-1">
                <h3 className="font-serif text-[1rem] font-medium text-[#303438]">
                  Propose an alternative model
                </h3>
                <div className="space-y-2.5 text-[12px]">
                  <Field label="Model title (required)">
                    <input
                      type="text"
                      value={modelDraft.title}
                      onChange={(e) => setModelDraft((m) => ({ ...m, title: e.target.value }))}
                      placeholder="e.g., AR(1) with lagged lead exposure"
                      className="w-full bg-white border border-[#D9D2C0] px-2.5 py-1.5 rounded-sm focus:outline-none focus:border-[#246D78]"
                    />
                  </Field>
                  <Field label="Predictors (comma-separated)">
                    <input
                      type="text"
                      value={modelDraft.predictors}
                      onChange={(e) => setModelDraft((m) => ({ ...m, predictors: e.target.value }))}
                      placeholder="Young men %, Gini index, lagged lead"
                      className="w-full bg-white border border-[#D9D2C0] px-2.5 py-1.5 rounded-sm focus:outline-none focus:border-[#246D78]"
                    />
                  </Field>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <Field label="Data sources">
                      <input
                        type="text"
                        value={modelDraft.dataSources}
                        onChange={(e) => setModelDraft((m) => ({ ...m, dataSources: e.target.value }))}
                        placeholder="NCHS, EPA, Census"
                        className="w-full bg-white border border-[#D9D2C0] px-2.5 py-1.5 rounded-sm focus:outline-none focus:border-[#246D78]"
                      />
                    </Field>
                    <Field label="Time period">
                      <input
                        type="text"
                        value={modelDraft.timePeriod}
                        onChange={(e) => setModelDraft((m) => ({ ...m, timePeriod: e.target.value }))}
                        className="w-full bg-white border border-[#D9D2C0] px-2.5 py-1.5 rounded-sm focus:outline-none focus:border-[#246D78]"
                      />
                    </Field>
                  </div>
                  <Field label="Specification & goodness of fit">
                    <input
                      type="text"
                      value={modelDraft.goodnessOfFit}
                      onChange={(e) =>
                        setModelDraft((m) => ({ ...m, goodnessOfFit: e.target.value }))
                      }
                      placeholder="e.g., Adj. R² = 0.74, RMSE = 0.88"
                      className="w-full bg-white border border-[#D9D2C0] px-2.5 py-1.5 rounded-sm focus:outline-none focus:border-[#246D78]"
                    />
                  </Field>
                  <Field label="Reproducible code / notebook URL (optional)">
                    <input
                      type="text"
                      value={modelDraft.codeOrNotebookUrl}
                      onChange={(e) =>
                        setModelDraft((m) => ({ ...m, codeOrNotebookUrl: e.target.value }))
                      }
                      placeholder="https://github.com/..."
                      className="w-full bg-white border border-[#D9D2C0] px-2.5 py-1.5 rounded-sm focus:outline-none focus:border-[#246D78]"
                    />
                  </Field>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <a
                    href={modelDraft.title.trim() ? modelIssueUrl : undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-disabled={!modelDraft.title.trim()}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm text-[12px] font-medium transition-colors ${
                      modelDraft.title.trim()
                        ? 'bg-[#246D78] text-[#FFFDF5] hover:bg-[#1B5760]'
                        : 'bg-[#D9D2C0] text-[#7E8387] pointer-events-none'
                    }`}
                  >
                    <GitPullRequest className="w-3.5 h-3.5" aria-hidden="true" />
                    Propose via GitHub Issue
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyJson(builtModel, true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D9D2C0] text-[#303438] rounded-sm text-[12px] hover:border-[#246D78]"
                  >
                    {modelCopied ? (
                      <Check className="w-3.5 h-3.5 text-[#39A99C]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {modelCopied ? 'Copied' : 'Copy JSON'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'governance' && (
            <div className="space-y-5 text-[12.5px]">
              <div className="flex items-start gap-2.5 text-[#303438]">
                <ShieldCheck className="w-4 h-4 text-[#246D78] shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  <strong>Evidence, not popularity.</strong> Generative Science Commons never uses
                  upvotes, likes, or follower counts to judge scientific validity. Claims carry
                  explicit epistemic labels reviewed transparently through version-controlled pull
                  requests.
                </p>
              </div>

              <div className="divide-y divide-[#EDE8DB] border-y border-[#EDE8DB]">
                {GOVERNANCE_ORDER.map((key) => {
                  const meta = GOVERNANCE_STATUS_META[key];
                  return (
                    <div key={key} className="py-2.5 flex items-start gap-2.5">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full shrink-0 mt-1.5"
                        style={{ backgroundColor: meta.color }}
                        aria-hidden="true"
                      />
                      <div>
                        <div className="font-medium text-[#303438]">{meta.label}</div>
                        <div className="text-[12px] text-[#5C6166]">{meta.description}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[12px] text-[#5C6166]">
                <strong>Zero-cost architecture:</strong> Contributions submit through public
                GitHub Issues and Discussions and are merged as JSON files under{' '}
                <code className="font-mono text-[11px] bg-[#F5F1E4] px-1 py-0.5">
                  {config.dataDirectoryPath}
                </code>
                . The same reusable module can power future essays on suicide, scoliosis, hip
                fractures, and keloids by swapping in a new claim configuration.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] font-medium text-[#5C6166]">{label}</span>
      {children}
    </label>
  );
}
