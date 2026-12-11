import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Search,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import type {
  AppRoute,
  CatalogSession,
  IssueCategory,
  ValidationIssue,
} from '../types/catalog';
import { SeverityIndicator } from '../components/SeverityIndicator';
import { countCustomValidationRules } from '../components/ValidationSettingsModal';

interface ResultsPageProps {
  session: CatalogSession | null;
  onNavigate: (route: AppRoute) => void;
  onJumpToIssueFix: (issue: ValidationIssue) => void;
  onOpenSettings: () => void;
}

type ViewTab = 'all' | 'error' | 'warning' | 'notice' | 'clean';

export const ResultsPage: React.FC<ResultsPageProps> = ({
  session,
  onNavigate,
  onJumpToIssueFix,
  onOpenSettings,
}) => {
  const [severityTab, setSeverityTab] = useState<ViewTab>('all');
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredIssues = useMemo(() => {
    if (!session) return [];
    const q = searchQuery.trim().toLowerCase();
    return session.report.issues.filter((iss) => {
      if (severityTab !== 'all' && severityTab !== 'clean' && iss.severity !== severityTab) {
        return false;
      }
      if (categoryFilter !== 'all' && iss.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay = `${iss.name} ${iss.description} ${iss.column} ${iss.originalValue} ${iss.productIdentifier ?? ''} row ${iss.rowNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [session, severityTab, categoryFilter, searchQuery]);

  const cleanRowEntries = useMemo(() => {
    if (!session) return [];
    const q = searchQuery.trim().toLowerCase();
    return session.workingRows
      .map((row, idx) => ({ row, rowIndex: idx, rowNumber: idx + 2 }))
      .filter(({ row, rowIndex, rowNumber }) => {
        if (session.report.rowStatuses[rowIndex] !== 'clean') return false;
        if (!q) return true;
        return Object.values(row).some((val) => val.toLowerCase().includes(q)) || `row ${rowNumber}`.includes(q);
      });
  }, [session, searchQuery]);

  if (!session) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
        <h1 className="font-display text-xl font-bold text-slate-900">No Validation Results Yet</h1>
        <p className="text-sm text-slate-600 mt-2">
          Upload a CSV file or load a sample catalog to inspect errors, warnings, and clean records.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
        >
          Go to CSV Upload
        </button>
      </div>
    );
  }

  const { summary } = session.report;
  const customRulesCount = countCustomValidationRules(session.settings);

  const statusText =
    summary.overallStatus === 'pass'
      ? 'Passed — Ready for Export'
      : summary.overallStatus === 'warnings'
      ? 'Passed with Warnings'
      : 'Action Required — Critical Errors Found';

  const statusColor =
    summary.overallStatus === 'pass'
      ? 'text-emerald-700'
      : summary.overallStatus === 'warnings'
      ? 'text-amber-700'
      : 'text-red-700';

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Validation Results
          </h1>
          <p className={`text-sm font-semibold mt-1 ${statusColor}`}>
            {statusText}
            {customRulesCount > 0 && (
              <span className="text-slate-500 font-normal ml-2">
                · {customRulesCount} custom rule{customRulesCount === 1 ? '' : 's'} active
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
            <span>Configure Rules</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('corrections')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Fix Issues in Workspace</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('export')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Total Rows</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {summary.totalRows}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Total Columns</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {summary.totalColumns}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Critical Errors</div>
          <div className="text-xl font-bold font-mono tabular-nums text-red-700 mt-1">
            {summary.totalErrors}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Warnings</div>
          <div className="text-xl font-bold font-mono tabular-nums text-amber-700 mt-1">
            {summary.totalWarnings}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Notices</div>
          <div className="text-xl font-bold font-mono tabular-nums text-blue-700 mt-1">
            {summary.totalNotices}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Passed Checks</div>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {summary.passedChecks}
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'all', label: `All Issues (${session.report.issues.length})` },
              { id: 'error', label: `Errors (${summary.totalErrors})` },
              { id: 'warning', label: `Warnings (${summary.totalWarnings})` },
              { id: 'notice', label: `Notices (${summary.totalNotices})` },
              { id: 'clean', label: `Clean Rows (${summary.cleanRows})` },
            ] as Array<{ id: ViewTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSeverityTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                severityTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {severityTab !== 'clean' && (
            <select
              aria-label="Filter by issue category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as IssueCategory | 'all')}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Categories</option>
              <option value="required">Required Fields</option>
              <option value="duplicates">Duplicates</option>
              <option value="pricing">Pricing</option>
              <option value="inventory">Inventory</option>
              <option value="images">Images</option>
              <option value="content">Product Content</option>
              <option value="formatting">Formatting</option>
              <option value="structure">CSV Structure</option>
              <option value="shopify">Shopify Rules</option>
            </select>
          )}

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search SKU, title, row..."
              aria-label="Search affected products or issues"
              className="pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Results List */}
      {severityTab === 'clean' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Clean Records</h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {cleanRowEntries.length} rows
            </span>
          </div>
          {cleanRowEntries.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No clean rows match your current search filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Row #</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    {session.headers.slice(0, 5).map((h) => (
                      <th key={h} className="py-3 px-4 font-semibold whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cleanRowEntries.slice(0, 100).map(({ row, rowNumber }) => (
                    <tr key={rowNumber} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">{rowNumber}</td>
                      <td className="py-2.5 px-4">
                        <SeverityIndicator severity="clean" />
                      </td>
                      {session.headers.slice(0, 5).map((h) => (
                        <td key={h} className="py-2.5 px-4 text-slate-700 max-w-[220px] truncate">
                          {row[h] || '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : filteredIssues.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto mb-2" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">No matching issues</h2>
          <p className="text-xs text-slate-500 mt-1">
            {session.report.issues.length === 0
              ? 'Your catalog passed every check cleanly.'
              : 'Try adjusting your severity, category, or search filters.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredIssues.map((issue) => (
            <div
              key={issue.id}
              className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SeverityIndicator severity={issue.severity} />
                    <h3 className="text-sm font-semibold text-slate-900">{issue.name}</h3>
                    <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                    <span className="text-xs font-mono tabular-nums text-slate-600">
                      Row {issue.rowNumber} · {issue.column}
                    </span>
                    {issue.productIdentifier && (
                      <>
                        <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                        <span className="text-xs text-slate-500 truncate max-w-[240px]">
                          {issue.productIdentifier}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-slate-700">{issue.description}</p>
                </div>

                {issue.rowIndex >= 0 && (
                  <button
                    type="button"
                    onClick={() => onJumpToIssueFix(issue)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Review &amp; Fix</span>
                  </button>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block mb-0.5">Original Value</span>
                  <code className="font-mono text-slate-800 bg-slate-100 px-2 py-1 rounded inline-block max-w-full break-all">
                    {issue.originalValue === '' ? '(empty)' : issue.originalValue}
                  </code>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Suggested Correction</span>
                  {issue.suggestedValue !== undefined ? (
                    <code className="font-mono text-emerald-800 bg-emerald-50 px-2 py-1 rounded inline-block max-w-full break-all">
                      {issue.suggestedValue === '' ? '(clear cell)' : issue.suggestedValue}
                    </code>
                  ) : (
                    <span className="text-slate-500 italic">Manual review required (no invented value)</span>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Why It Matters</span>
                  <p className="text-slate-600 leading-relaxed">{issue.whyItMatters}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
