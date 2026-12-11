import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  History,
  Loader2,
  RotateCcw,
  Sparkles,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import type { AppRoute, CatalogSession, ValidationIssue } from '../types/catalog';
import { SeverityIndicator } from '../components/SeverityIndicator';
import {
  requestAiProductEnhancement,
  type EnhanceProductResult,
} from '../utils/aiEnhancer';

interface CorrectionWorkspacePageProps {
  session: CatalogSession | null;
  focusedIssueId: string | null;
  onClearFocus: () => void;
  onAcceptSuggestion: (issue: ValidationIssue) => void;
  onRejectSuggestion: (issueId: string) => void;
  onUnrejectSuggestion: (issueId: string) => void;
  onManualEdit: (rowIndex: number, column: string, newValue: string, issueId?: string) => void;
  onApplyBulkSafeFixes: () => number;
  onUndo: () => void;
  onResetAll: () => void;
  onNavigate: (route: AppRoute) => void;
}

interface AiItemState {
  loading: boolean;
  error?: string;
  result?: EnhanceProductResult;
}

function findHeaderByAliases(headers: string[], candidates: string[]): string | undefined {
  for (const candidate of candidates) {
    const match = headers.find(
      (h) => h.trim().toLowerCase().replace(/[\s-]+/g, '_') === candidate
    );
    if (match) return match;
  }
  return undefined;
}

export const CorrectionWorkspacePage: React.FC<CorrectionWorkspacePageProps> = ({
  session,
  focusedIssueId,
  onClearFocus,
  onAcceptSuggestion,
  onRejectSuggestion,
  onUnrejectSuggestion,
  onManualEdit,
  onApplyBulkSafeFixes,
  onUndo,
  onResetAll,
  onNavigate,
}) => {
  const [filterMode, setFilterMode] = useState<'active' | 'suggestions' | 'rejected'>('active');
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);
  const [aiStates, setAiStates] = useState<Record<string, AiItemState>>({});

  useEffect(() => {
    if (focusedIssueId) {
      setFilterMode('active');
    }
  }, [focusedIssueId]);

  useEffect(() => {
    setAiStates({});
    setDraftValues({});
  }, [session?.id]);

  const resolvedColumns = useMemo(() => {
    const headers = session?.headers ?? [];
    return {
      title: findHeaderByAliases(headers, ['title', 'name', 'product_name', 'product_title']),
      description: findHeaderByAliases(headers, [
        'body_(html)',
        'description',
        'body',
        'body_html',
        'product_description',
      ]),
      vendor: findHeaderByAliases(headers, ['vendor', 'brand', 'manufacturer']),
      productType: findHeaderByAliases(headers, [
        'type',
        'product_type',
        'product_category',
        'category',
      ]),
      tags: findHeaderByAliases(headers, ['tags', 'keywords']),
      price: findHeaderByAliases(headers, [
        'variant_price',
        'price',
        'unit_price',
        'sale_price',
        'regular_price',
      ]),
      handle: findHeaderByAliases(headers, [
        'handle',
        'slug',
        'url_handle',
        'product_handle',
      ]),
      sku: findHeaderByAliases(headers, ['variant_sku', 'sku', 'product_sku', 'item_sku']),
    };
  }, [session?.headers]);

  const editableIssues = useMemo(() => {
    if (!session) return [];
    return session.report.issues.filter((iss) => iss.rowIndex >= 0);
  }, [session]);

  const safeBulkCount = useMemo(() => {
    if (!session) return 0;
    return editableIssues.filter(
      (iss) =>
        iss.isSafeBulkFix &&
        iss.suggestedValue !== undefined &&
        !session.rejectedIssueIds[iss.id]
    ).length;
  }, [editableIssues, session]);

  const visibleIssues = useMemo(() => {
    if (!session) return [];
    return editableIssues.filter((iss) => {
      const isRejected = Boolean(session.rejectedIssueIds[iss.id]);
      if (filterMode === 'rejected') return isRejected;
      if (filterMode === 'suggestions') return !isRejected && iss.suggestedValue !== undefined;
      return !isRejected;
    });
  }, [editableIssues, filterMode, session]);

  if (!session) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
        <h1 className="font-display text-xl font-bold text-slate-900">
          Correction Workspace
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          Upload a CSV catalog first to review suggested fixes, edit cells manually, and track undo history.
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

  const handleBulkClick = () => {
    const applied = onApplyBulkSafeFixes();
    setBulkNotice(
      applied > 0
        ? `Applied ${applied} safe deterministic formatting fix${applied === 1 ? '' : 'es'}. Use Undo to revert.`
        : 'No safe bulk fixes are currently pending.'
    );
  };

  const handleEnhanceWithAi = async (issue: ValidationIssue) => {
    const row = session.workingRows[issue.rowIndex];
    if (!row) return;

    setAiStates((prev) => ({
      ...prev,
      [issue.id]: { loading: true },
    }));

    try {
      const result = await requestAiProductEnhancement({
        productTitle: resolvedColumns.title ? row[resolvedColumns.title] ?? '' : '',
        currentDescription: resolvedColumns.description
          ? row[resolvedColumns.description] ?? ''
          : '',
        vendor: resolvedColumns.vendor ? row[resolvedColumns.vendor] ?? '' : '',
        productType: resolvedColumns.productType ? row[resolvedColumns.productType] ?? '' : '',
        tags: resolvedColumns.tags ? row[resolvedColumns.tags] ?? '' : '',
        price: resolvedColumns.price ? row[resolvedColumns.price] ?? '' : '',
        handle: resolvedColumns.handle ? row[resolvedColumns.handle] ?? '' : '',
        sku: resolvedColumns.sku ? row[resolvedColumns.sku] ?? '' : '',
        issueContext: `${issue.name} (${issue.column})`,
        minTitleLength: session.settings.minTitleLength,
        maxTitleLength: session.settings.maxTitleLength,
        preferHtmlDescription:
          session.profile === 'shopify' ||
          Boolean(resolvedColumns.description?.toLowerCase().includes('html')),
      });

      setAiStates((prev) => ({
        ...prev,
        [issue.id]: { loading: false, result },
      }));
    } catch (err) {
      setAiStates((prev) => ({
        ...prev,
        [issue.id]: {
          loading: false,
          error:
            err instanceof Error
              ? err.message
              : 'Unable to generate AI title and description.',
        },
      }));
    }
  };

  const dismissAiState = (issueId: string) => {
    setAiStates((prev) => {
      const next = { ...prev };
      delete next[issueId];
      return next;
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Bulk Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Correction Workspace
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Review every change before exporting. Original uploaded rows are preserved in memory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={safeBulkCount === 0}
            onClick={handleBulkClick}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Apply Safe Bulk Fixes ({safeBulkCount})</span>
          </button>

          <button
            type="button"
            disabled={session.changes.length === 0}
            onClick={onUndo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Undo ({session.changes.length})</span>
          </button>

          <button
            type="button"
            disabled={
              session.changes.length === 0 &&
              Object.keys(session.rejectedIssueIds).length === 0
            }
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restore Original</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('export')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {bulkNotice && (
        <div
          role="status"
          className="px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between text-xs text-blue-900"
        >
          <span>{bulkNotice}</span>
          <button
            type="button"
            onClick={() => setBulkNotice(null)}
            className="text-blue-700 font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {focusedIssueId && (
        <div className="px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-between text-xs text-slate-700">
          <span>Highlighted issue selected from Validation Results.</span>
          <button
            type="button"
            onClick={onClearFocus}
            className="font-semibold text-blue-700 hover:underline cursor-pointer"
          >
            Clear highlight
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Main: Issue Review Queue */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setFilterMode('active')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  filterMode === 'active'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Active Queue ({editableIssues.filter((i) => !session.rejectedIssueIds[i.id]).length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('suggestions')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  filterMode === 'suggestions'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                With Suggestions (
                {
                  editableIssues.filter(
                    (i) => !session.rejectedIssueIds[i.id] && i.suggestedValue !== undefined
                  ).length
                }
                )
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('rejected')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  filterMode === 'rejected'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Dismissed ({Object.keys(session.rejectedIssueIds).length})
              </button>
            </div>
            {(resolvedColumns.title || resolvedColumns.description) && (
              <span className="text-xs text-slate-500">
                AI title &amp; description optimizer only sends the selected item when clicked.
              </span>
            )}
          </div>

          {visibleIssues.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
              {filterMode === 'rejected'
                ? 'No dismissed suggestions in this session.'
                : 'No pending row issues in this view.'}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleIssues.map((issue) => {
                const currentCellValue =
                  session.workingRows[issue.rowIndex]?.[issue.column] ?? '';
                const originalUploadedValue =
                  session.originalRows[issue.rowIndex]?.[issue.column] ?? '';
                const draftKey = issue.id;
                const draftVal =
                  draftValues[draftKey] !== undefined ? draftValues[draftKey] : currentCellValue;
                const isRejected = Boolean(session.rejectedIssueIds[issue.id]);
                const isFocused = focusedIssueId === issue.id;
                const canManualEditCell =
                  issue.column !== 'Row Structure' && issue.column !== 'CSV Structure';
                const canAiEnhance =
                  canManualEditCell &&
                  Boolean(resolvedColumns.title || resolvedColumns.description);
                const aiState = aiStates[issue.id];

                return (
                  <div
                    key={issue.id}
                    className={`bg-white border rounded-xl p-5 space-y-4 ${
                      isFocused ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityIndicator severity={issue.severity} />
                        <span className="text-sm font-semibold text-slate-900">{issue.name}</span>
                        <span className="text-xs text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs font-mono tabular-nums text-slate-600">
                          Row {issue.rowNumber} · {issue.column}
                        </span>
                        {issue.productIdentifier && (
                          <>
                            <span className="text-xs text-slate-400" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-xs text-slate-500 truncate max-w-[180px]">
                              {issue.productIdentifier}
                            </span>
                          </>
                        )}
                      </div>
                      {canAiEnhance && (
                        <button
                          type="button"
                          disabled={Boolean(aiState?.loading)}
                          onClick={() => void handleEnhanceWithAi(issue)}
                          aria-label={`Enhance title and description with AI for Row ${issue.rowNumber}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 disabled:opacity-55 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
                        >
                          {aiState?.loading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {aiState?.loading ? 'Optimizing...' : 'AI Enhance Title & Description'}
                          </span>
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-slate-600">{issue.description}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                        <div className="text-slate-500 mb-1">Original Uploaded Value</div>
                        <code className="font-mono text-slate-800 break-all">
                          {originalUploadedValue === '' ? '(empty)' : originalUploadedValue}
                        </code>
                      </div>

                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                        <div className="text-slate-500 mb-1">Suggested Value</div>
                        {issue.suggestedValue !== undefined ? (
                          <code className="font-mono text-emerald-800 font-medium break-all">
                            {issue.suggestedValue === '' ? '(clear cell)' : issue.suggestedValue}
                          </code>
                        ) : (
                          <span className="text-slate-500 italic">
                            No automatic suggestion — manual edit or AI optimize available
                          </span>
                        )}
                      </div>
                    </div>

                    {/* AI Error State */}
                    {aiState?.error && (
                      <div
                        role="alert"
                        className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start justify-between gap-3 text-xs text-red-800"
                      >
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{aiState.error}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => dismissAiState(issue.id)}
                          className="text-red-700 font-semibold hover:underline shrink-0 cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}

                    {/* AI Optimization Result Preview */}
                    {aiState?.result && (
                      <div className="p-4 bg-blue-50/50 border border-blue-200 rounded-lg space-y-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-semibold text-blue-900">
                            <Wand2 className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                            <span>SEO Title &amp; Description Suggestion</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {resolvedColumns.title && resolvedColumns.description && (
                              <button
                                type="button"
                                onClick={() => {
                                  const res = aiState.result!;
                                  onManualEdit(
                                    issue.rowIndex,
                                    resolvedColumns.title!,
                                    res.optimizedTitle,
                                    issue.id
                                  );
                                  onManualEdit(
                                    issue.rowIndex,
                                    resolvedColumns.description!,
                                    res.optimizedDescription,
                                    issue.id
                                  );
                                  dismissAiState(issue.id);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Apply Both</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => dismissAiState(issue.id)}
                              className="px-2.5 py-1.5 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>

                        <p className="text-slate-600">{aiState.result.rationale}</p>

                        {resolvedColumns.title && (
                          <div className="p-3 bg-white border border-slate-200 rounded-md space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-800">
                                Optimized {resolvedColumns.title}{' '}
                                <span className="font-mono tabular-nums font-normal text-slate-500">
                                  ({[...aiState.result.optimizedTitle].length} chars)
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  onManualEdit(
                                    issue.rowIndex,
                                    resolvedColumns.title!,
                                    aiState.result!.optimizedTitle,
                                    issue.id
                                  );
                                }}
                                className="px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
                              >
                                Apply Title
                              </button>
                            </div>
                            <p className="font-medium text-slate-900 break-words">
                              {aiState.result.optimizedTitle}
                            </p>
                          </div>
                        )}

                        {resolvedColumns.description && (
                          <div className="p-3 bg-white border border-slate-200 rounded-md space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-800">
                                Optimized {resolvedColumns.description}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  onManualEdit(
                                    issue.rowIndex,
                                    resolvedColumns.description!,
                                    aiState.result!.optimizedDescription,
                                    issue.id
                                  );
                                }}
                                className="px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
                              >
                                Apply Description
                              </button>
                            </div>
                            <p className="text-slate-700 leading-relaxed break-words">
                              {aiState.result.optimizedDescription}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Manual Edit & Suggestion Controls */}
                    {canManualEditCell && (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                        <label htmlFor={`edit-${issue.id}`} className="sr-only">
                          Edit value for Row {issue.rowNumber} {issue.column}
                        </label>
                        <input
                          id={`edit-${issue.id}`}
                          type="text"
                          value={draftVal}
                          onChange={(e) =>
                            setDraftValues((prev) => ({ ...prev, [draftKey]: e.target.value }))
                          }
                          placeholder={`Enter ${issue.column} value...`}
                          className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                        <button
                          type="button"
                          disabled={draftVal === currentCellValue}
                          onClick={() => {
                            onManualEdit(issue.rowIndex, issue.column, draftVal, issue.id);
                            setDraftValues((prev) => {
                              const copy = { ...prev };
                              delete copy[draftKey];
                              return copy;
                            });
                          }}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 rounded-lg whitespace-nowrap cursor-pointer"
                        >
                          Save Edit
                        </button>

                        {!isRejected && issue.suggestedValue !== undefined && (
                          <button
                            type="button"
                            onClick={() => {
                              onAcceptSuggestion(issue);
                              setDraftValues((prev) => {
                                const copy = { ...prev };
                                delete copy[draftKey];
                                return copy;
                              });
                            }}
                            className="inline-flex items-center justify-center gap-1 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg whitespace-nowrap cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Accept Fix</span>
                          </button>
                        )}

                        {!isRejected ? (
                          <button
                            type="button"
                            onClick={() => onRejectSuggestion(issue.id)}
                            className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Reject</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onUnrejectSuggestion(issue.id)}
                            className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg whitespace-nowrap cursor-pointer"
                          >
                            <span>Restore to Queue</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Session Change History */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <span>Change History ({session.changes.length})</span>
            </h2>
          </div>

          {session.changes.length === 0 ? (
            <p className="text-xs text-slate-500 leading-relaxed">
              No edits have been applied yet. Accept a suggestion or save a manual cell edit to see tracked history here.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto pr-1">
              {[...session.changes].reverse().map((chg) => (
                <div key={chg.id} className="py-3 text-xs space-y-1">
                  <div className="flex items-center justify-between font-mono text-slate-700">
                    <span>
                      Row {chg.rowNumber} · {chg.column}
                    </span>
                    <span className="text-slate-400">{chg.source}</span>
                  </div>
                  <div className="text-slate-500 truncate">
                    From: <code className="font-mono">{chg.previousValue || '(empty)'}</code>
                  </div>
                  <div className="text-emerald-800 truncate">
                    To: <code className="font-mono">{chg.newValue || '(empty)'}</code>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
