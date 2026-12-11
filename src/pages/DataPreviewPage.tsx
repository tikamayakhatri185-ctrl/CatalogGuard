import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type { AppRoute, CatalogSession, ValidationIssue } from '../types/catalog';
import { SeverityIndicator } from '../components/SeverityIndicator';

interface DataPreviewPageProps {
  session: CatalogSession | null;
  onNavigate: (route: AppRoute) => void;
}

const PAGE_SIZE = 25;

export const DataPreviewPage: React.FC<DataPreviewPageProps> = ({ session, onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'error' | 'warning' | 'clean'>('all');
  const [page, setPage] = useState(1);
  const [selectedCell, setSelectedCell] = useState<{
    rowIndex: number;
    column: string;
  } | null>(null);

  const cellIssueMap = useMemo(() => {
    const map = new Map<string, ValidationIssue[]>();
    if (!session) return map;
    for (const iss of session.report.issues) {
      if (iss.rowIndex >= 0) {
        const key = `${iss.rowIndex}::${iss.column}`;
        const list = map.get(key) ?? [];
        list.push(iss);
        map.set(key, list);
      }
    }
    return map;
  }, [session]);

  const modifiedCellSet = useMemo(() => {
    const set = new Set<string>();
    if (!session) return set;
    for (let i = 0; i < session.workingRows.length; i++) {
      for (const h of session.headers) {
        if ((session.workingRows[i][h] ?? '') !== (session.originalRows[i]?.[h] ?? '')) {
          set.add(`${i}::${h}`);
        }
      }
    }
    return set;
  }, [session]);

  const filteredRowIndices = useMemo(() => {
    if (!session) return [];
    const q = searchQuery.trim().toLowerCase();
    const indices: number[] = [];
    for (let i = 0; i < session.workingRows.length; i++) {
      const rowStatus = session.report.rowStatuses[i] ?? 'clean';
      if (statusFilter !== 'all' && rowStatus !== statusFilter) {
        continue;
      }
      if (q) {
        const match =
          Object.values(session.workingRows[i]).some((v) => v.toLowerCase().includes(q)) ||
          `row ${i + 2}`.includes(q);
        if (!match) continue;
      }
      indices.push(i);
    }
    return indices;
  }, [session, searchQuery, statusFilter]);

  if (!session) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
        <h1 className="font-display text-xl font-bold text-slate-900">No CSV Data Loaded</h1>
        <p className="text-sm text-slate-600 mt-2">
          Upload a CSV file or load a sample catalog to inspect spreadsheet rows and cell flags.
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

  const totalPages = Math.max(1, Math.ceil(filteredRowIndices.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filteredRowIndices.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const visibleHeaders = session.headers.filter((h) => !h.startsWith('__extra_col_'));

  const selectedIssues = selectedCell
    ? cellIssueMap.get(`${selectedCell.rowIndex}::${selectedCell.column}`) ?? []
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Data Preview
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Click any cell to inspect validation status or original vs. edited value.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter rows by validation status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | 'error' | 'warning' | 'clean');
              setPage(1);
            }}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="all">All Rows ({session.workingRows.length})</option>
            <option value="error">Rows with Errors</option>
            <option value="warning">Rows with Warnings</option>
            <option value="clean">Clean Rows</option>
          </select>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Filter rows..."
              aria-label="Filter data preview rows"
              className="pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg w-52 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Selected Cell Inspector */}
      {selectedCell && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-4">
            <div className="text-xs font-semibold text-slate-900 font-mono">
              Row {selectedCell.rowIndex + 2} · {selectedCell.column}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('corrections')}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Edit in Correction Workspace →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-500">Current Value: </span>
              <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-900 break-all">
                {session.workingRows[selectedCell.rowIndex]?.[selectedCell.column] || '(empty)'}
              </code>
            </div>
            <div>
              <span className="text-slate-500">Original Value: </span>
              <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 break-all">
                {session.originalRows[selectedCell.rowIndex]?.[selectedCell.column] || '(empty)'}
              </code>
            </div>
          </div>
          {selectedIssues.length > 0 && (
            <div className="pt-2 border-t border-slate-100 space-y-1">
              {selectedIssues.map((iss) => (
                <div key={iss.id} className="flex items-center gap-2 text-xs text-slate-700">
                  <SeverityIndicator severity={iss.severity} />
                  <span className="font-medium">{iss.name}:</span>
                  <span>{iss.description}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Spreadsheet Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="py-3 px-3 font-semibold sticky left-0 bg-slate-50 border-r border-slate-200 z-10 w-16">
                  Row
                </th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap border-r border-slate-200">
                  Status
                </th>
                {visibleHeaders.map((header) => (
                  <th key={header} className="py-3 px-3 font-semibold whitespace-nowrap">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageSlice.map((rowIndex) => {
                const row = session.workingRows[rowIndex];
                const rowStatus = session.report.rowStatuses[rowIndex] ?? 'clean';
                return (
                  <tr key={rowIndex} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500 sticky left-0 bg-white border-r border-slate-200">
                      {rowIndex + 2}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-200">
                      <SeverityIndicator severity={rowStatus} />
                    </td>
                    {visibleHeaders.map((col) => {
                      const val = row[col] ?? '';
                      const cellIssues = cellIssueMap.get(`${rowIndex}::${col}`) ?? [];
                      const hasErr = cellIssues.some((i) => i.severity === 'error');
                      const hasWarn = cellIssues.some((i) => i.severity === 'warning');
                      const isEdited = modifiedCellSet.has(`${rowIndex}::${col}`);

                      let cellBg = '';
                      if (hasErr) cellBg = 'bg-red-50/80 text-red-900';
                      else if (hasWarn) cellBg = 'bg-amber-50/70 text-amber-900';
                      else if (isEdited) cellBg = 'bg-blue-50/70 text-blue-900';

                      return (
                        <td key={col} className={`p-0 max-w-[220px] ${cellBg}`}>
                          <button
                            type="button"
                            onClick={() => setSelectedCell({ rowIndex, column: col })}
                            className="w-full text-left py-2.5 px-3 truncate block hover:bg-slate-100/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 cursor-pointer"
                            title={val || '(empty)'}
                          >
                            {val === '' ? (
                              <span className="text-slate-300 italic">empty</span>
                            ) : (
                              val
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
              {pageSlice.length === 0 && (
                <tr>
                  <td
                    colSpan={visibleHeaders.length + 2}
                    className="py-10 text-center text-slate-500"
                  >
                    No rows match your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
          <span className="font-mono tabular-nums">
            Showing {pageSlice.length} of {filteredRowIndices.length} rows (Page {safePage} of {totalPages})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-md disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-md disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
