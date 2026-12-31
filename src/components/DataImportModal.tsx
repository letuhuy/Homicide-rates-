import { useState, useRef } from 'react';
import { X, Download, Upload, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  DataPoint,
  JurisdictionDataset,
  JurisdictionId,
  NestedModelComparison,
} from '../types/data';
import { JURISDICTION_ORDER } from '../data/datasets';
import {
  datasetToCsv,
  parseAndValidateCsv,
  templateCsv,
  triggerCsvDownload,
} from '../lib/csv';

interface DataImportModalProps {
  open: boolean;
  initialTarget: JurisdictionId;
  datasets: Record<JurisdictionId, JurisdictionDataset>;
  comparisons: Record<JurisdictionId, NestedModelComparison>;
  onClose: () => void;
  onImport: (id: JurisdictionId, rows: DataPoint[]) => void;
  onReset: (id: JurisdictionId) => void;
}

export function DataImportModal({
  open,
  initialTarget,
  datasets,
  comparisons,
  onClose,
  onImport,
  onReset,
}: DataImportModalProps) {
  const [targetId, setTargetId] = useState<JurisdictionId>(initialTarget);
  const [pasteText, setPasteText] = useState('');
  const [status, setStatus] = useState<{
    type: 'error' | 'success';
    messages: string[];
    warnings?: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const currentDs = datasets[targetId];

  const handleValidateAndApply = (raw: string) => {
    const result = parseAndValidateCsv(raw);
    if (!result.ok) {
      setStatus({ type: 'error', messages: result.errors, warnings: result.warnings });
      return;
    }
    onImport(targetId, result.data);
    setStatus({
      type: 'success',
      messages: [
        `Loaded ${result.data.length} annual rows (${result.completeRows} complete across all four variables) into ${currentDs.name}. OLS models recalculated.`,
      ],
      warnings: result.warnings,
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      setPasteText(content);
      handleValidateAndApply(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FBF9F5] border border-[#C2BAA9] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-lg">
        <div className="flex items-start justify-between gap-4 border-b border-[#DDD7CB] pb-4">
          <div>
            <h2 id="data-modal-title" className="font-serif text-2xl font-medium text-[#1C1917]">
              Import &amp; download research data
            </h2>
            <p className="text-xs text-[#5C564E] mt-1 leading-relaxed">
              Client-side only. Uploaded CSV files are validated in your browser and saved locally—no
              server uploads, API keys, or external services are required.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#5C564E] hover:text-[#1C1917] transition-colors shrink-0"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Target Jurisdiction Selector */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-[#5C564E]">Select jurisdiction</div>
          <div className="flex flex-wrap gap-1.5">
            {JURISDICTION_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTargetId(id);
                  setStatus(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap ${
                  targetId === id
                    ? 'bg-[#1C1917] text-[#FBF9F5] border-[#1C1917]'
                    : 'bg-transparent text-[#5C564E] border-[#C2BAA9] hover:text-[#1C1917]'
                }`}
              >
                {datasets[id].name}
                {datasets[id].isImported ? ' (Imported)' : ''}
              </button>
            ))}
          </div>
        </div>

        {/* Export actions */}
        <div className="flex flex-wrap items-center gap-3 border-y border-[#E8E3DA] py-4">
          <button
            type="button"
            onClick={() =>
              triggerCsvDownload(
                `social-tectonics-${targetId}-data.csv`,
                datasetToCsv(currentDs, comparisons[targetId])
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1C1917] border border-[#C2BAA9] rounded-sm hover:bg-[#F3EFE8] transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download {currentDs.shortName} CSV
          </button>
          <button
            type="button"
            onClick={() =>
              triggerCsvDownload('social-tectonics-template.csv', templateCsv())
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#5C564E] border border-[#DDD7CB] rounded-sm hover:bg-[#F3EFE8] hover:text-[#1C1917] transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download schema template
          </button>
          {currentDs.isImported && (
            <button
              type="button"
              onClick={() => {
                onReset(targetId);
                setStatus({
                  type: 'success',
                  messages: [`Reset ${currentDs.name} to bundled verified public dataset.`],
                });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#A6262C] hover:underline ml-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset bundled data
            </button>
          )}
        </div>

        {/* File upload / Paste CSV */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="csv-textarea" className="text-xs font-medium text-[#1C1917]">
              Upload or paste validated CSV rows for {currentDs.name}
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4E89] border border-[#1D4E89]/30 rounded-sm hover:bg-[#1D4E89]/5 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Choose .csv file
            </button>
          </div>

          <textarea
            id="csv-textarea"
            rows={7}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={`year,homicide_rate_per_100k,young_men_15_29_pct,hiv_mortality_per_100k,covid_mortality_per_100k,note\n1980,14.5,14.1,0,0,Census + CDC WONDER\n1990,11.9,12.8,14.2,0,\n2020,6.1,10.4,1.2,85.0,ICD-10 U07.1`}
            className="w-full font-mono text-[11.5px] bg-white border border-[#C2BAA9] p-3 text-[#1C1917] placeholder:text-[#A39B8D] focus:outline-none focus:border-[#1C1917]"
          />

          <p className="text-[11px] text-[#787166] leading-relaxed">
            Required column: <code className="font-mono text-[#1C1917]">year</code>. Supported metric
            columns: <code className="font-mono text-[#1C1917]">homicide_rate_per_100k</code>,{' '}
            <code className="font-mono text-[#1C1917]">young_men_15_29_pct</code>,{' '}
            <code className="font-mono text-[#1C1917]">hiv_mortality_per_100k</code>,{' '}
            <code className="font-mono text-[#1C1917]">covid_mortality_per_100k</code>. Leave
            missing years blank or <code className="font-mono">NA</code> so they stay visibly missing.
          </p>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#5C564E] hover:text-[#1C1917]"
            >
              Close
            </button>
            <button
              type="button"
              disabled={pasteText.trim().length === 0}
              onClick={() => handleValidateAndApply(pasteText)}
              className="px-4 py-2 text-xs font-medium text-[#FBF9F5] bg-[#1C1917] rounded-sm hover:bg-[#332E2A] disabled:opacity-40 transition-colors"
            >
              Validate &amp; apply CSV
            </button>
          </div>
        </div>

        {/* Validation feedback */}
        {status && (
          <div
            className={`p-3.5 text-xs border space-y-1.5 ${
              status.type === 'error'
                ? 'bg-[#A6262C]/5 border-[#A6262C]/40 text-[#7F1D1D]'
                : 'bg-[#1D4E89]/5 border-[#1D4E89]/35 text-[#1C1917]'
            }`}
          >
            <div className="flex items-start gap-2 font-medium">
              {status.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#A6262C]" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#1D4E89]" aria-hidden="true" />
              )}
              <ul className="space-y-1">
                {status.messages.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
            {status.warnings && status.warnings.length > 0 && (
              <ul className="pl-6 list-disc text-[11px] text-[#5C564E] space-y-0.5">
                {status.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
