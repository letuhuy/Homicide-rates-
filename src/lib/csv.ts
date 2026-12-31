import { DataPoint, JurisdictionDataset, NestedModelComparison } from '../types/data';

export function datasetToCsv(
  dataset: JurisdictionDataset,
  comparison: NestedModelComparison
): string {
  const headers = [
    'year',
    'homicide_rate_per_100k',
    'young_men_15_29_pct',
    'hiv_mortality_per_100k',
    'covid_mortality_per_100k',
    'fitted_demo_only',
    'fitted_three_predictor',
    'homicide_source',
    'young_men_source',
    'hiv_source',
    'covid_source',
    'note',
  ];

  const escapeCsv = (val: string | number | null | undefined): string => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = dataset.data.map((d) => {
    const fDemo = comparison.demoOnly?.fittedByYear[d.year];
    const fFull = comparison.fullThree?.fittedByYear[d.year];
    return [
      d.year,
      d.homicideRate,
      d.youngMenPct,
      d.hivMortality,
      d.covidMortality,
      fDemo !== undefined ? fDemo.toFixed(4) : '',
      fFull !== undefined ? fFull.toFixed(4) : '',
      d.homicideSource ?? '',
      d.youngMenSource ?? '',
      d.hivSource ?? '',
      d.covidSource ?? '',
      d.note ?? '',
    ]
      .map(escapeCsv)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function templateCsv(): string {
  return [
    'year,homicide_rate_per_100k,young_men_15_29_pct,hiv_mortality_per_100k,covid_mortality_per_100k,note',
    '1980,14.5,14.1,0,0,Replace with verified Census and CDC WONDER exports',
    '1990,11.9,12.8,14.2,0,Blank cells or NA stay visibly missing',
    '1995,10.5,11.6,18.9,0,Example schema row only',
    '2020,6.1,10.4,1.2,85.0,ICD-10 U07.1',
  ].join('\n');
}

export function triggerCsvDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface CsvImportValidation {
  ok: boolean;
  data: DataPoint[];
  errors: string[];
  warnings: string[];
  completeRows: number;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseOptionalNumber(raw: string | undefined): { value: number | null; invalid: boolean } {
  if (raw === undefined) return { value: null, invalid: false };
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === '' || cleaned === 'na' || cleaned === 'n/a' || cleaned === 'null' || cleaned === '.') {
    return { value: null, invalid: false };
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return { value: null, invalid: true };
  return { value: num, invalid: false };
}

/**
 * Strictly validates an uploaded CSV containing historical annual series.
 * Expected columns: year, homicide_rate_per_100k, young_men_15_29_pct,
 * hiv_mortality_per_100k, covid_mortality_per_100k (case-insensitive, flexible aliases).
 */
export function parseAndValidateCsv(text: string): CsvImportValidation {
  const errors: string[] = [];
  const warnings: string[] = [];

  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      ok: false,
      data: [],
      errors: ['CSV must include a header row and at least one data row.'],
      warnings: [],
      completeRows: 0,
    };
  }

  const rawHeaders = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  const findCol = (aliases: string[]): number =>
    rawHeaders.findIndex((h) => aliases.includes(h));

  const yearIdx = findCol(['year', 'yr']);
  const homIdx = findCol(['homicide_rate_per_100k', 'homicide_rate', 'homicide', 'murder_rate']);
  const ymIdx = findCol(['young_men_15_29_pct', 'young_men_pct', 'young_men', 'males_15_29_pct']);
  const hivIdx = findCol(['hiv_mortality_per_100k', 'hiv_mortality', 'hiv_rate', 'hiv', 'aids_rate']);
  const covIdx = findCol(['covid_mortality_per_100k', 'covid_mortality', 'covid_rate', 'covid', 'covid19']);
  const noteIdx = findCol(['note', 'notes']);

  if (yearIdx === -1) {
    errors.push('Missing required column: "year".');
  }
  if (homIdx === -1 && ymIdx === -1 && hivIdx === -1 && covIdx === -1) {
    errors.push(
      'CSV must contain at least one metric column (e.g., homicide_rate_per_100k, young_men_15_29_pct, hiv_mortality_per_100k, covid_mortality_per_100k).'
    );
  }
  if (errors.length > 0) {
    return { ok: false, data: [], errors, warnings, completeRows: 0 };
  }

  const byYear = new Map<number, DataPoint>();
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const yParsed = parseOptionalNumber(cells[yearIdx]);
    if (yParsed.value === null || !Number.isInteger(yParsed.value) || yParsed.value < 1900 || yParsed.value > 2100) {
      errors.push(`Row ${i + 1}: invalid year "${cells[yearIdx] ?? ''}". Expected integer 1900–2100.`);
      continue;
    }
    const year = yParsed.value;
    if (byYear.has(year)) {
      warnings.push(`Row ${i + 1}: duplicate year ${year}; later row replaced earlier entry.`);
    }

    const h = homIdx >= 0 ? parseOptionalNumber(cells[homIdx]) : { value: null, invalid: false };
    const ym = ymIdx >= 0 ? parseOptionalNumber(cells[ymIdx]) : { value: null, invalid: false };
    const hiv = hivIdx >= 0 ? parseOptionalNumber(cells[hivIdx]) : { value: null, invalid: false };
    const cov = covIdx >= 0 ? parseOptionalNumber(cells[covIdx]) : { value: null, invalid: false };

    if (h.invalid) errors.push(`Row ${i + 1}: invalid homicide rate "${cells[homIdx]}".`);
    if (ym.invalid) errors.push(`Row ${i + 1}: invalid young men percentage "${cells[ymIdx]}".`);
    if (hiv.invalid) errors.push(`Row ${i + 1}: invalid HIV mortality rate "${cells[hivIdx]}".`);
    if (cov.invalid) errors.push(`Row ${i + 1}: invalid COVID-19 mortality rate "${cells[covIdx]}".`);

    if (h.value !== null && (h.value < 0 || h.value > 200)) {
      warnings.push(`Row ${i + 1} (${year}): unusual homicide rate ${h.value} per 100k.`);
    }
    if (ym.value !== null && (ym.value < 0 || ym.value > 50)) {
      warnings.push(`Row ${i + 1} (${year}): unusual young men share ${ym.value}%.`);
    }
    if (hiv.value !== null && hiv.value < 0) {
      errors.push(`Row ${i + 1}: HIV mortality cannot be negative.`);
    }
    if (cov.value !== null && cov.value < 0) {
      errors.push(`Row ${i + 1}: COVID-19 mortality cannot be negative.`);
    }

    byYear.set(year, {
      year,
      homicideRate: h.value,
      youngMenPct: ym.value,
      hivMortality: hiv.value,
      covidMortality: cov.value,
      homicideSource: h.value !== null ? 'imported' : undefined,
      youngMenSource: ym.value !== null ? 'imported' : undefined,
      hivSource: hiv.value !== null ? 'imported' : undefined,
      covidSource: cov.value !== null ? 'imported' : undefined,
      note: noteIdx >= 0 && cells[noteIdx] ? cells[noteIdx] : undefined,
    });
  }

  const data = Array.from(byYear.values()).sort((a, b) => a.year - b.year);
  const completeRows = data.filter(
    (d) =>
      d.homicideRate !== null &&
      d.youngMenPct !== null &&
      d.hivMortality !== null &&
      d.covidMortality !== null
  ).length;

  if (errors.length > 0) {
    return { ok: false, data: [], errors: errors.slice(0, 12), warnings, completeRows };
  }
  if (completeRows === 0) {
    warnings.push('No rows have all four variables populated; nested regression comparison requires complete rows.');
  } else if (completeRows < 6) {
    warnings.push(`Only ${completeRows} complete rows found. Multiple OLS with 3 predictors needs at least 5 complete rows for standard errors.`);
  }

  return { ok: true, data, errors: [], warnings, completeRows };
}
