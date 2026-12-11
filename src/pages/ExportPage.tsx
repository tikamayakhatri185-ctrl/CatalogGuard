import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import type { AppRoute, CatalogSession } from '../types/catalog';
import {
  exportCorrectedCsvContent,
  exportErrorReportCsvContent,
  exportOriginalCsvContent,
  exportValidationSummaryText,
  sanitizeFilename,
  triggerBrowserDownload,
} from '../utils/csvExporter';

interface ExportPageProps {
  session: CatalogSession | null;
  onNavigate: (route: AppRoute) => void;
}

export const ExportPage: React.FC<ExportPageProps> = ({ session, onNavigate }) => {
  const [preventFormulaInjection, setPreventFormulaInjection] = useState(true);
  const [shopifyAlignColumns, setShopifyAlignColumns] = useState(
    session?.profile === 'shopify'
  );
  const [lastExportMessage, setLastExportMessage] = useState<string | null>(null);

  if (!session) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
        <h1 className="font-display text-xl font-bold text-slate-900">Export Catalog Data</h1>
        <p className="text-sm text-slate-600 mt-2">
          Upload and audit a CSV file before exporting cleaned product records or error reports.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
        >
          Upload CSV
        </button>
      </div>
    );
  }

  const { summary, issues } = session.report;

  const handleDownloadCorrected = () => {
    const filename = sanitizeFilename(session.fileName, 'corrected', 'csv');
    const content = exportCorrectedCsvContent(session, {
      preventFormulaInjection,
      shopifyAlignColumns,
    });
    triggerBrowserDownload(content, filename);
    setLastExportMessage(`Downloaded ${filename} (${session.workingRows.length} rows).`);
  };

  const handleDownloadOriginal = () => {
    const filename = sanitizeFilename(session.fileName, 'original-backup', 'csv');
    const content = exportOriginalCsvContent(session);
    triggerBrowserDownload(content, filename);
    setLastExportMessage(`Downloaded original backup ${filename}.`);
  };

  const handleDownloadErrorReport = () => {
    const filename = sanitizeFilename(session.fileName, 'error-report', 'csv');
    const content = exportErrorReportCsvContent(issues, preventFormulaInjection);
    triggerBrowserDownload(content, filename);
    setLastExportMessage(`Downloaded ${filename} (${issues.length} logged issues).`);
  };

  const handleDownloadSummary = () => {
    const filename = sanitizeFilename(session.fileName, 'validation-summary', 'txt');
    const content = exportValidationSummaryText(session);
    triggerBrowserDownload(content, filename, 'text/plain;charset=utf-8;');
    setLastExportMessage(`Downloaded ${filename}.`);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Export Catalog &amp; Audit Reports
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          All exports preserve UTF-8 Unicode characters, quoted commas, and multiline descriptions.
        </p>
      </div>

      {/* Pre-export warning if errors remain */}
      {summary.totalErrors > 0 ? (
        <div
          role="alert"
          className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-amber-900">
                {summary.totalErrors} critical error{summary.totalErrors === 1 ? '' : 's'} still remain in this catalog
              </h2>
              <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                Importing this file into Shopify or an ecommerce store before resolving critical errors may cause failed rows or rejected variants.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('corrections')}
            className="self-start sm:self-center px-3.5 py-2 text-xs font-semibold text-amber-900 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            Fix Remaining Issues
          </button>
        </div>
      ) : (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
          <div className="text-sm text-emerald-900 font-medium">
            Zero critical errors remain. Your catalog is ready to export.
          </div>
        </div>
      )}

      {lastExportMessage && (
        <div
          role="status"
          className="px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900 font-medium"
        >
          {lastExportMessage}
        </div>
      )}

      {/* Export Safety & Formatting Options */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Export Options</h2>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={preventFormulaInjection}
            onChange={(e) => setPreventFormulaInjection(e.target.checked)}
            className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 shrink-0"
          />
          <div>
            <span className="text-sm font-medium text-slate-900 inline-flex items-start gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Enable Spreadsheet Formula Injection Protection (Recommended)</span>
            </span>
            <span className="text-xs text-slate-500 block mt-0.5">
              Neutralizes dangerous leading characters (=, +, @, tab, or non-numeric -) with a safe text prefix before opening in Excel or Google Sheets.
            </span>
          </div>
        </label>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={shopifyAlignColumns}
            onChange={(e) => setShopifyAlignColumns(e.target.checked)}
            className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
          />
          <div>
            <span className="text-sm font-medium text-slate-900">
              Order recognized columns using Shopify Product CSV schema
            </span>
            <span className="text-xs text-slate-500 block mt-0.5">
              Places standard Shopify columns (Handle, Title, Body (HTML), Variant SKU, Variant Price, Image Src, etc.) in Shopify&apos;s documented order while preserving extra columns. Note: Always verify custom column mappings against your store&apos;s Shopify sample import.
            </span>
          </div>
        </label>
      </div>

      {/* 4 Export Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Corrected CSV</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Includes all {session.changes.length} approved edits from your Correction Workspace with RFC 4180 quoting and UTF-8 BOM.
            </p>
            <div className="mt-2 text-xs font-mono text-slate-500">
              {sanitizeFilename(session.fileName, 'corrected', 'csv')}
            </div>
          </div>
          <button
            type="button"
            onClick={handleDownloadCorrected}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download Corrected CSV</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Original CSV Backup</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Downloads your unmodified original rows exactly as parsed before any session edits.
            </p>
            <div className="mt-2 text-xs font-mono text-slate-500">
              {sanitizeFilename(session.fileName, 'original-backup', 'csv')}
            </div>
          </div>
          <button
            type="button"
            onClick={handleDownloadOriginal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download Original CSV</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Error Report CSV</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Structured CSV listing every remaining error, warning, and notice ({issues.length} items) with row numbers and suggested values.
            </p>
            <div className="mt-2 text-xs font-mono text-slate-500">
              {sanitizeFilename(session.fileName, 'error-report', 'csv')}
            </div>
          </div>
          <button
            type="button"
            onClick={handleDownloadErrorReport}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download Error Report CSV</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Validation Summary</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Plain-text audit summary detailing row counts, pass/fail status, session edits, and top issues for team sign-off.
            </p>
            <div className="mt-2 text-xs font-mono text-slate-500">
              {sanitizeFilename(session.fileName, 'validation-summary', 'txt')}
            </div>
          </div>
          <button
            type="button"
            onClick={handleDownloadSummary}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>Download Validation Summary</span>
          </button>
        </div>
      </div>
    </div>
  );
};
