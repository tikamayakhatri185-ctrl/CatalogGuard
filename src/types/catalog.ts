export type ValidationProfile = 'standard' | 'shopify';

export type IssueSeverity = 'error' | 'warning' | 'notice';

export type IssueCategory =
  | 'required'
  | 'duplicates'
  | 'pricing'
  | 'inventory'
  | 'images'
  | 'content'
  | 'formatting'
  | 'structure'
  | 'shopify';

export interface ValidationIssue {
  id: string;
  ruleId: string;
  name: string;
  description: string;
  severity: IssueSeverity;
  category: IssueCategory;
  /** 1-based spreadsheet row number (1 = header row, 2+ = data rows) */
  rowNumber: number;
  /** 0-based data row index (-1 = header row) */
  rowIndex: number;
  column: string;
  originalValue: string;
  suggestedValue?: string;
  /** Whether this suggestion is deterministic and safe for one-click bulk cleanup */
  isSafeBulkFix?: boolean;
  whyItMatters: string;
  productIdentifier?: string;
}

export interface ValidationSummary {
  totalRows: number;
  totalColumns: number;
  totalErrors: number;
  totalWarnings: number;
  totalNotices: number;
  passedChecks: number;
  cleanRows: number;
  overallStatus: 'pass' | 'warnings' | 'fail';
  profile: ValidationProfile;
  analyzedAt: string;
}

export interface ValidationReport {
  summary: ValidationSummary;
  issues: ValidationIssue[];
  rowStatuses: Record<number, 'error' | 'warning' | 'notice' | 'clean'>;
}

export interface CsvParseErrorItem {
  row?: number;
  code: string;
  message: string;
}

export interface CsvParseResult {
  headers: string[];
  duplicateHeaders: string[];
  rows: Record<string, string>[];
  inconsistentRows: Array<{
    rowNumber: number;
    expectedColumns: number;
    actualColumns: number;
  }>;
  parseErrors: CsvParseErrorItem[];
  delimiter: string;
  hadBom: boolean;
  fileName: string;
  fileSize: number;
}

export interface CellChange {
  id: string;
  timestamp: string;
  rowIndex: number;
  rowNumber: number;
  column: string;
  previousValue: string;
  newValue: string;
  source: 'manual' | 'suggestion' | 'bulk';
  issueId?: string;
}

export interface ValidationSettings {
  requireTitle: boolean;
  requireHandle: boolean;
  requireSku: boolean;
  requirePrice: boolean;
  requireImageUrl: boolean;
  requireDescription: boolean;
  requireVendor: boolean;
  allowNegativeInventory: boolean;
  minTitleLength: number;
  maxTitleLength: number;
  allowZeroPrice: boolean;
  minPriceThreshold: number;
  highPriceWarningThreshold: number;
  enforceCompareAtHigher: boolean;
  checkDecimalPlaces: boolean;
}

export const DEFAULT_VALIDATION_SETTINGS: ValidationSettings = {
  requireTitle: true,
  requireHandle: true,
  requireSku: true,
  requirePrice: true,
  requireImageUrl: true,
  requireDescription: true,
  requireVendor: true,
  allowNegativeInventory: false,
  minTitleLength: 4,
  maxTitleLength: 90,
  allowZeroPrice: false,
  minPriceThreshold: 0,
  highPriceWarningThreshold: 50000,
  enforceCompareAtHigher: true,
  checkDecimalPlaces: true,
};

export interface CatalogSession {
  id: string;
  fileName: string;
  fileSize: number;
  profile: ValidationProfile;
  settings: ValidationSettings;
  headers: string[];
  duplicateHeaders: string[];
  originalRows: Record<string, string>[];
  workingRows: Record<string, string>[];
  parseErrors: CsvParseErrorItem[];
  inconsistentRows: Array<{
    rowNumber: number;
    expectedColumns: number;
    actualColumns: number;
  }>;
  changes: CellChange[];
  rejectedIssueIds: Record<string, boolean>;
  report: ValidationReport;
  loadedAt: string;
}

export type AppRoute =
  | 'landing'
  | 'dashboard'
  | 'upload'
  | 'results'
  | 'preview'
  | 'corrections'
  | 'export'
  | 'docs'
  | 'privacy'
  | 'terms'
  | 'about';
