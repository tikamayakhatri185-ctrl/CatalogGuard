import React from 'react';
import type { AppRoute } from '../types/catalog';

interface DocumentationPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const DocumentationPage: React.FC<DocumentationPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <div className="space-y-3 border-b border-slate-200 pb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
          CatalogGuard Documentation
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Reference guide for CSV upload requirements, deterministic validation rules, Shopify variant handling, and safe spreadsheet exports.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-slate-900">1. Supported CSV Format &amp; Encoding</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          CatalogGuard accepts comma-, semicolon-, or tab-delimited UTF-8 CSV files up to 15 MB per session. Files encoded in UTF-16 or legacy Windows-1252 with invalid byte sequences are flagged immediately so characters like accents or currency symbols are never silently corrupted.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-slate-900">2. Validation Engine Rules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/50">
            <h3 className="font-semibold text-slate-900">Required &amp; Duplicate Checks</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Detects missing titles, handles, SKUs, and prices, plus duplicate SKUs, duplicate identifiers, repeated identical rows, and duplicate handles (in Standard mode).
            </p>
          </div>
          <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/50">
            <h3 className="font-semibold text-slate-900">Pricing &amp; Inventory</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Flags non-numeric prices, negative values, currency symbols, compare-at prices lower than selling price, zero prices, and non-integer or negative stock counts.
            </p>
          </div>
          <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/50">
            <h3 className="font-semibold text-slate-900">Image URLs &amp; Content</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Validates absolute URL syntax, warns on non-HTTPS URLs, detects duplicate image URLs across products, and checks empty descriptions, short/long titles, and missing vendor/tags. Note: URL syntax is validated offline without making external network requests.
            </p>
          </div>
          <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/50">
            <h3 className="font-semibold text-slate-900">Formatting &amp; Structure</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Finds leading/trailing whitespace, hidden control characters, inconsistent vendor capitalization, mixed date formats, blank/duplicate column headers, and unclosed CSV quotes.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-slate-900">3. Shopify Product CSV Profile</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          In Shopify CSV exports, multiple sequential rows sharing the same <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">Handle</code> represent product variants or additional gallery images. CatalogGuard groups variants by Handle, ensures variant option combinations are unique, checks that shared Handles appear contiguously, verifies <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">Variant Inventory Policy</code> (<code className="font-mono text-xs">deny</code> / <code className="font-mono text-xs">continue</code>), and validates <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">TRUE</code>/<code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">FALSE</code> boolean columns.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-slate-900">4. Formula Injection Protection</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Untrusted supplier spreadsheets can contain cells beginning with <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">=</code>, <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">+</code>, <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">@</code>, or formula expressions starting with <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">-</code>. When enabled on export (default), CatalogGuard prefixes potentially executable cells with a single quote so spreadsheet software treats them strictly as literal text.
        </p>
      </section>

      <div className="pt-4">
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
        >
          Analyze a CSV File
        </button>
      </div>
    </div>
  );
};
