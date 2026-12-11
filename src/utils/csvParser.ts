import Papa from 'papaparse';
import type { CsvParseErrorItem, CsvParseResult } from '../types/catalog';

export const DEFAULT_MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export interface FileValidationCheck {
  valid: boolean;
  error?: string;
}

export function validateCsvFileMetadata(
  file: Pick<File, 'name' | 'size' | 'type'>,
  maxBytes: number = DEFAULT_MAX_FILE_SIZE_BYTES
): FileValidationCheck {
  const lowerName = file.name.trim().toLowerCase();
  const hasCsvExtension = lowerName.endsWith('.csv');

  if (!hasCsvExtension) {
    return {
      valid: false,
      error: `Unsupported file format "${file.name}". Please upload a .csv file.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: `The file "${file.name}" is empty (0 bytes).`,
    };
  }

  if (file.size > maxBytes) {
    const maxMb = (maxBytes / (1024 * 1024)).toFixed(0);
    const actualMb = (file.size / (1024 * 1024)).toFixed(2);
    return {
      valid: false,
      error: `File size (${actualMb} MB) exceeds the browser processing limit of ${maxMb} MB. Split the catalog into smaller batches before auditing.`,
    };
  }

  return { valid: true };
}

export function decodeUtf8Buffer(buffer: ArrayBuffer): { text: string; hadBom: boolean } {
  const bytes = new Uint8Array(buffer);
  if (bytes.length === 0) {
    throw new Error('The uploaded CSV file is empty.');
  }

  // Detect UTF-16 BOM which indicates non-UTF-8 encoding
  if (
    (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) ||
    (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff)
  ) {
    throw new Error(
      'This file appears to be encoded in UTF-16. Please re-save or export it as UTF-8 CSV before uploading.'
    );
  }

  const hasUtf8Bom =
    bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;

  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text: string;
  try {
    text = decoder.decode(bytes);
  } catch {
    throw new Error(
      'Encoding error: This file contains invalid UTF-8 byte sequences (for example Windows-1252 or Latin-1 characters). Save the spreadsheet as "CSV UTF-8" and try again.'
    );
  }

  if (hasUtf8Bom && text.startsWith('\uFEFF')) {
    text = text.slice(1);
  } else if (text.startsWith('\uFEFF')) {
    text = text.slice(1);
    return { text, hadBom: true };
  }

  return { text, hadBom: hasUtf8Bom };
}

export function parseCsvText(
  rawText: string,
  options: {
    fileName?: string;
    fileSize?: number;
    hadBom?: boolean;
  } = {}
): CsvParseResult {
  const fileName = options.fileName ?? 'catalog.csv';
  const fileSize = options.fileSize ?? rawText.length;
  let hadBom = options.hadBom ?? false;

  let text = rawText;
  if (text.startsWith('\uFEFF')) {
    text = text.slice(1);
    hadBom = true;
  }

  if (!text || text.trim().length === 0) {
    throw new Error('The CSV file contains no readable data.');
  }

  // Check for binary / null bytes
  if (text.includes('\u0000')) {
    throw new Error(
      'The file contains null bytes and does not appear to be a plain-text UTF-8 CSV file.'
    );
  }

  const parsed = Papa.parse<string[]>(text, {
    header: false,
    skipEmptyLines: 'greedy',
    delimiter: '', // auto-detect comma, semicolon, tab
  });

  const parseErrors: CsvParseErrorItem[] = (parsed.errors || []).map((err) => ({
    row: typeof err.row === 'number' ? err.row + 1 : undefined,
    code: err.code || err.type || 'ParseError',
    message: err.message,
  }));

  const rawRows = parsed.data;
  if (!rawRows || rawRows.length === 0) {
    throw new Error('No rows could be parsed from this CSV file.');
  }

  const rawHeaderRow = rawRows[0].map((cell) => (cell === undefined || cell === null ? '' : String(cell)));
  if (rawHeaderRow.length === 0 || rawHeaderRow.every((h) => h.trim() === '')) {
    throw new Error('The first row (header row) is empty or missing column names.');
  }

  // Track duplicate headers while keeping unique internal keys so columns are never silently dropped
  const seenCounts = new Map<string, number>();
  const duplicateHeadersSet = new Set<string>();
  const headers: string[] = rawHeaderRow.map((rawHeader, idx) => {
    const trimmed = rawHeader.trim();
    const baseName = trimmed === '' ? `__empty_header_${idx + 1}` : trimmed;
    const count = (seenCounts.get(baseName) ?? 0) + 1;
    seenCounts.set(baseName, count);

    if (count > 1 && trimmed !== '') {
      duplicateHeadersSet.add(trimmed);
      return `${trimmed} (duplicate ${count})`;
    }
    return rawHeader;
  });

  const expectedColumns = headers.length;
  const inconsistentRows: CsvParseResult['inconsistentRows'] = [];
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < rawRows.length; i++) {
    const rawCells = rawRows[i];
    const spreadsheetRowNumber = i + 1;

    if (rawCells.length !== expectedColumns) {
      inconsistentRows.push({
        rowNumber: spreadsheetRowNumber,
        expectedColumns,
        actualColumns: rawCells.length,
      });
    }

    const rowObj: Record<string, string> = {};
    for (let colIdx = 0; colIdx < expectedColumns; colIdx++) {
      const headerKey = headers[colIdx];
      const cellValue = rawCells[colIdx];
      rowObj[headerKey] = cellValue === undefined || cellValue === null ? '' : String(cellValue);
    }

    // Preserve extra cells beyond header length if a malformed row had trailing unquoted commas
    if (rawCells.length > expectedColumns) {
      for (let extraIdx = expectedColumns; extraIdx < rawCells.length; extraIdx++) {
        const extraKey = `__extra_col_${extraIdx + 1}`;
        if (!headers.includes(extraKey)) {
          headers.push(extraKey);
        }
        rowObj[extraKey] = String(rawCells[extraIdx] ?? '');
      }
    }

    rows.push(rowObj);
  }

  return {
    headers,
    duplicateHeaders: Array.from(duplicateHeadersSet),
    rows,
    inconsistentRows,
    parseErrors,
    delimiter: parsed.meta.delimiter || ',',
    hadBom,
    fileName,
    fileSize,
  };
}

export async function parseCsvFile(
  file: File,
  onProgress?: (percent: number, stage: string) => void
): Promise<CsvParseResult> {
  const metaCheck = validateCsvFileMetadata(file);
  if (!metaCheck.valid) {
    throw new Error(metaCheck.error || 'Invalid CSV file.');
  }

  onProgress?.(20, 'Reading file bytes...');
  const buffer = await file.arrayBuffer();

  onProgress?.(50, 'Validating UTF-8 encoding...');
  const { text, hadBom } = decodeUtf8Buffer(buffer);

  // Yield briefly so the UI thread stays responsive before parsing large CSVs
  await new Promise((resolve) => setTimeout(resolve, 0));

  onProgress?.(80, 'Parsing CSV rows and columns...');
  const result = parseCsvText(text, {
    fileName: file.name,
    fileSize: file.size,
    hadBom,
  });

  onProgress?.(100, 'Parse complete');
  return result;
}
