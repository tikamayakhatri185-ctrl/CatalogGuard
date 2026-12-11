import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  SlidersHorizontal,
  Table2,
  Upload,
  Wrench,
} from 'lucide-react';
import type { AppRoute, CatalogSession, IssueCategory, ValidationProfile } from '../types/catalog';
import { ACTIVE_RUNTIME_TIER } from '../config/tiers';
import { defaultDisabledAiAdvisor } from '../config/aiExtension';
import { countCustomValidationRules } from '../components/ValidationSettingsModal';

interface DashboardPageProps {
  session: CatalogSession | null;
  onNavigate: (route: AppRoute) => void;
  onSwitchProfile: (profile: ValidationProfile) => void;
  onLoadSample: (profile: ValidationProfile) => void;
  onOpenSettings: () => void;
}

const CATEGORY_LABELS: Record<IssueCategory, string> = {
  required: 'Required Fields',
  duplicates: 'Duplicate Records',
  pricing: 'Pricing & Compare-At',
  inventory: 'Inventory Quantities',
  images: 'Image URLs',
  content: 'Product Content',
  formatting: 'Formatting & Casing',
  structure: 'CSV Structure',
  shopify: 'Shopify Rules',
};

export const DashboardPage: React.FC<DashboardPageProps> = ({
  session,
  onNavigate,
  onSwitchProfile,
  onLoadSample,
  onOpenSettings,
}) => {
  if (!session) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Workspace Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            No CSV file is currently loaded in this browser session.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-4">
            <FileSpreadsheet className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Start a local CSV catalog audit
          </h2>
          <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
            Upload your product CSV to run deterministic validation checks, review suggested fixes, and export clean data. Files stay in browser memory and are never uploaded.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>Upload CSV File</span>
            </button>
            <button
              type="button"
              onClick={() => onLoadSample('shopify')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <span>Load Sample Shopify CSV</span>
            </button>
            <button
              type="button"
              onClick={() => onLoadSample('standard')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <span>Load Sample Standard CSV</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900">Active Runtime Limits</h3>
            <p className="text-xs text-slate-500 mt-1">
              {ACTIVE_RUNTIME_TIER.name} · Max {ACTIVE_RUNTIME_TIER.maxFileSizeMb} MB per CSV
            </p>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
              {ACTIVE_RUNTIME_TIER.limits.map((lim) => (
                <li key={lim}>· {lim}</li>
              ))}
            </ul>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900">Optional AI Extensions</h3>
            <p className="text-xs text-slate-500 mt-1">
              Status: {defaultDisabledAiAdvisor.isConfigured ? 'Configured' : 'Disabled in MVP v1 (no API key required)'}
            </p>
            <p className="text-xs text-slate-600 mt-3 leading-relaxed">
              The validation and correction engine runs 100% deterministically without AI APIs. Modular extension hooks are available for future optional explanations.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const { summary, issues } = session.report;

  const categoryCounts = issues.reduce<Record<string, number>>((acc, iss) => {
    acc[iss.category] = (acc[iss.category] ?? 0) + 1;
    return acc;
  }, {});

  const safeBulkCount = issues.filter(
    (iss) => iss.isSafeBulkFix && iss.suggestedValue !== undefined && !session.rejectedIssueIds[iss.id]
  ).length;

  return (
    <div className="space-y-6">
      {/* Header & Profile Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Catalog Audit Overview
          </h1>
          <p className="text-sm text-slate-600 mt-1 font-mono">
            {session.fileName} · {(session.fileSize / 1024).toFixed(1)} KB · {summary.totalRows} rows · {summary.totalColumns} columns
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
            <span>
              Rule Settings
              {countCustomValidationRules(session.settings) > 0
                ? ` (${countCustomValidationRules(session.settings)})`
                : ''}
            </span>
          </button>

          <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => onSwitchProfile('standard')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                session.profile === 'standard'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Standard Ecommerce
            </button>
            <button
              type="button"
              onClick={() => onSwitchProfile('shopify')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                session.profile === 'shopify'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Shopify CSV
            </button>
          </div>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Critical Errors</span>
            <AlertCircle className="w-4 h-4 text-red-600" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-red-700">
            {summary.totalErrors}
          </div>
          <div className="mt-1 text-xs text-slate-500">Must fix before store import</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Warnings</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-700">
            {summary.totalWarnings}
          </div>
          <div className="mt-1 text-xs text-slate-500">Recommended review items</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Clean Rows</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {summary.cleanRows} / {summary.totalRows}
          </div>
          <div className="mt-1 text-xs text-slate-500">Rows with zero detected issues</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Session Corrections</span>
            <Wrench className="w-4 h-4 text-blue-600" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {session.changes.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {safeBulkCount} safe auto-fixes ready
          </div>
        </div>
      </div>

      {/* Quick Actions & Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Issues by Validation Category
          </h2>
          {Object.keys(categoryCounts).length === 0 ? (
            <div className="py-8 text-center text-sm text-emerald-700 font-medium">
              All validation checks passed with zero issues detected.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {(Object.keys(CATEGORY_LABELS) as IssueCategory[]).map((cat) => {
                const count = categoryCounts[cat] ?? 0;
                if (count === 0) return null;
                return (
                  <div key={cat} className="py-3 flex items-center justify-between text-sm">
                    <span className="text-slate-700 font-medium">{CATEGORY_LABELS[cat]}</span>
                    <span className="font-mono tabular-nums text-slate-900 font-semibold">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Next Workflow Steps</h2>
            <p className="text-xs text-slate-500 mt-1">
              Original uploaded data stays preserved in memory while you review and fix issues.
            </p>
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => onNavigate('results')}
                className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-blue-700" aria-hidden="true" />
                  <span>Inspect Validation Results</span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('corrections')}
                className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Wrench className="w-4 h-4 text-blue-700" aria-hidden="true" />
                  <span>Open Correction Workspace</span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('preview')}
                className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Table2 className="w-4 h-4 text-blue-700" aria-hidden="true" />
                  <span>Preview Full Spreadsheet Data</span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('export')}
                className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Export Clean CSV &amp; Reports</span>
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
