import Papa from 'papaparse';
import type { CatalogSession, ValidationIssue } from '../types/catalog';
import { SHOPIFY_KNOWN_COLUMNS } from './validationEngine';

export interface ExportCsvOptions {
  preventFormulaInjection?: boolean;
  shopifyAlignColumns?: boolean;
}

/**
 * Neutralizes spreadsheet formula injection (OWASP CSV Injection).
 * Prefixes cells beginning with =, +, @, tab, CR, or a non-numeric leading '-'
 * with a single quote so Excel / Google Sheets treat them strictly as text.
 */
export function sanitizeFormulaCell(value: string): string {
  if (!value) return value;
  const firstChar = value.charAt(0);
  if (
    firstChar === '=' ||
    firstChar === '+' ||
    firstChar === '@' ||
    firstChar === '\t' ||
    firstChar === '\r'
  ) {
    return `'${value}`;
  }
  if (firstChar === '-') {
    // Allow plain negative numbers like -19.99 or -4 to remain numeric,
    // while neutralizing formula expressions like -1+1 or -cmd|...
    if (!/^-\d+(\.\d+)?$/.test(value.trim())) {
      return `'${value}`;
    }
  }
  return value;
}

export function sanitizeFilename(name: string, suffix: string, ext: string): string {
  const base = name
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'catalog';
  return `${base}-${suffix}.${ext}`;
}

export function buildCsvString(
  headers: string[],
  rows: Record<string, string>[],
  options: ExportCsvOptions = {}
): string {
  const preventInjection = options.preventFormulaInjection ?? true;
  const cleanHeaders = headers.filter((h) => !h.startsWith('__extra_col_'));

  let exportHeaders = cleanHeaders;
  if (options.shopifyAlignColumns) {
    const knownInSheet = SHOPIFY_KNOWN_COLUMNS.filter((known) =>
      cleanHeaders.some((h) => h.trim().toLowerCase() === known.toLowerCase())
    );
    const mapped = knownInSheet.map(
      (known) => cleanHeaders.find((h) => h.trim().toLowerCase() === known.toLowerCase())!
    );
    const remaining = cleanHeaders.filter((h) => !mapped.includes(h));
    exportHeaders = [...mapped, ...remaining];
  }

  const matrix: string[][] = [exportHeaders];
  for (const row of rows) {
    const line = exportHeaders.map((header) => {
      const rawVal = row[header] ?? '';
      return preventInjection ? sanitizeFormulaCell(rawVal) : rawVal;
    });
    matrix.push(line);
  }

  return Papa.unparse(matrix, {
    quotes: false, // Papa Parse automatically quotes fields containing commas, quotes, or newlines per RFC 4180
    newline: '\r\n',
  });
}

export function exportOriginalCsvContent(session: CatalogSession): string {
  return buildCsvString(session.headers, session.originalRows, {
    preventFormulaInjection: true,
  });
}

export function exportCorrectedCsvContent(
  session: CatalogSession,
  options: ExportCsvOptions = {}
): string {
  return buildCsvString(session.headers, session.workingRows, {
    preventFormulaInjection: options.preventFormulaInjection ?? true,
    shopifyAlignColumns: options.shopifyAlignColumns ?? false,
  });
}

export function exportErrorReportCsvContent(
  issues: ValidationIssue[],
  preventFormulaInjection: boolean = true
): string {
  const headers = [
    'Row Number',
    'Severity',
    'Category',
    'Rule ID',
    'Issue Name',
    'Column',
    'Original Value',
    'Suggested Value',
    'Description',
    'Why It Matters',
  ];

  const matrix: string[][] = [headers];
  for (const iss of issues) {
    const row = [
      String(iss.rowNumber),
      iss.severity.toUpperCase(),
      iss.category,
      iss.ruleId,
      iss.name,
      iss.column,
      iss.originalValue,
      iss.suggestedValue ?? '',
      iss.description,
      iss.whyItMatters,
    ].map((cell) => (preventFormulaInjection ? sanitizeFormulaCell(cell) : cell));
    matrix.push(row);
  }

  return Papa.unparse(matrix, { newline: '\r\n' });
}

export function exportValidationSummaryText(session: CatalogSession): string {
  const { summary, issues } = session.report;
  const lines = [
    'CatalogGuard Validation Summary',
    '================================',
    `File: ${session.fileName}`,
    `Profile: ${summary.profile === 'shopify' ? 'Shopify Product CSV' : 'Standard Ecommerce CSV'}`,
    `Analyzed At: ${summary.analyzedAt}`,
    `Overall Status: ${summary.overallStatus.toUpperCase()}`,
    '',
    'Metrics',
    '-------',
    `Total Rows: ${summary.totalRows}`,
    `Total Columns: ${summary.totalColumns}`,
    `Clean Rows: ${summary.cleanRows}`,
    `Critical Errors: ${summary.totalErrors}`,
    `Warnings: ${summary.totalWarnings}`,
    `Informational Notices: ${summary.totalNotices}`,
    `Passed Check Groups: ${summary.passedChecks}`,
    `Session Corrections Applied: ${session.changes.length}`,
    '',
    `Top Issues (${Math.min(issues.length, 50)} of ${issues.length})`,
    '----------------------------------------',
  ];

  for (const iss of issues.slice(0, 50)) {
    lines.push(
      `[Row ${iss.rowNumber}] [${iss.severity.toUpperCase()}] ${iss.name} (${iss.column}): ${iss.description}`
    );
  }

  return lines.join('\n');
}

export function triggerBrowserDownload(
  content: string,
  filename: string,
  mimeType: string = 'text/csv;charset=utf-8;'
): void {
  const blob = new Blob(['\uFEFF' + content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
