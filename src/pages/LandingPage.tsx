import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import type { AppRoute, ValidationProfile } from '../types/catalog';
import { PRICING_TIER_SPECS } from '../config/tiers';
import { SeverityIndicator } from '../components/SeverityIndicator';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
  onLoadSample: (profile: ValidationProfile) => void;
}

const EXAMPLE_ISSUES = [
  {
    row: 4,
    column: 'Variant Price',
    severity: 'error' as const,
    original: '-19.99',
    suggested: 'Manual fix required',
    issue: 'Negative price',
    why: 'Storefronts reject negative selling prices during CSV import.',
  },
  {
    row: 5,
    column: 'Variant SKU',
    severity: 'error' as const,
    original: 'KTL-101',
    suggested: 'Assign unique SKU',
    issue: 'Duplicate SKU (matches Row 2)',
    why: 'Duplicate SKUs break warehouse inventory sync and fulfillment routing.',
  },
  {
    row: 2,
    column: 'Title',
    severity: 'warning' as const,
    original: '"  Ceramic Pour-Over Kettle  "',
    suggested: '"Ceramic Pour-Over Kettle"',
    issue: 'Leading or trailing whitespace',
    why: 'Extra spaces create sorting mismatches and duplicate lookup keys.',
  },
  {
    row: 3,
    column: 'Image Src',
    severity: 'warning' as const,
    original: 'http://cdn.example.com/apron.jpg',
    suggested: 'https://cdn.example.com/apron.jpg',
    issue: 'Non-HTTPS image URL',
    why: 'Unencrypted HTTP image links can trigger mixed-content warnings.',
  },
];

const FAQS = [
  {
    q: 'Are my CSV product files uploaded to a server?',
    a: 'No. CatalogGuard parses, validates, edits, and exports your CSV entirely inside your web browser memory. Your product catalog, pricing, and supplier data never leave your device.',
  },
  {
    q: 'Does CatalogGuard work with Shopify variant rows?',
    a: 'Yes. When you select the Shopify Product CSV profile, repeated Handle rows are recognized as valid product variants or additional images rather than false duplicate-product errors, while still checking for non-contiguous handles and duplicate variant options.',
  },
  {
    q: 'Will CatalogGuard invent missing prices or descriptions automatically?',
    a: 'Never. CatalogGuard only suggests deterministic fixes (such as trimming whitespace, standardizing decimal digits, or stripping currency symbols). Missing business values like prices, SKUs, or titles are flagged for your manual review.',
  },
  {
    q: 'Do I need an account or paid API key to use CatalogGuard?',
    a: 'No. The core auditing, correction workspace, and formula-safe export tools work immediately without registration, subscriptions, or external API keys.',
  },
  {
    q: 'What file sizes and encodings are supported?',
    a: 'CatalogGuard supports UTF-8 CSV files (with or without BOM) up to 15 MB per file in browser memory, detecting encoding errors, empty files, and malformed quoting without silently dropping rows.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigate,
  onLoadSample,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-slate-50/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-sm font-medium text-blue-700">
                Ecommerce CSV Auditing · Local Browser Processing
              </p>
              <h1
                className="font-display font-extrabold tracking-tight text-slate-900 leading-[1.1]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Clean Your Product Data Before It Breaks Your Store.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Upload your ecommerce CSV, detect catalog errors, review suggested fixes, and export cleaner product data. Find product catalog problems before they become store problems.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 cursor-pointer"
                >
                  <span>Analyze My CSV</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center px-5 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Features
                </a>
              </div>
              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                <span>Shopify &amp; Standard Ecommerce CSV</span>
                <span aria-hidden="true">·</span>
                <span>Zero server uploads</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onLoadSample('shopify')}
                  className="text-blue-700 font-medium hover:underline cursor-pointer"
                >
                  Test with Sample Shopify CSV
                </button>
              </div>
            </div>

            {/* Real Example Validation Report Preview */}
            <div className="lg:col-span-6">
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Example Validation Report
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5 font-mono">
                      sample-catalog.csv · 8 rows · 12 columns
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLoadSample('standard')}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Live Demo →
                  </button>
                </div>

                <div className="grid grid-cols-3 border-b border-slate-200 divide-x divide-slate-200 bg-white">
                  <div className="p-4">
                    <div className="text-xs text-slate-500">Critical Errors</div>
                    <div className="text-xl font-bold text-red-700 font-mono tabular-nums mt-1">6</div>
                  </div>
                  <div className="p-4">
                    <div className="text-xs text-slate-500">Warnings</div>
                    <div className="text-xl font-bold text-amber-700 font-mono tabular-nums mt-1">8</div>
                  </div>
                  <div className="p-4">
                    <div className="text-xs text-slate-500">Clean Rows</div>
                    <div className="text-xl font-bold text-emerald-700 font-mono tabular-nums mt-1">2 / 8</div>
                  </div>
                </div>

                <div className="divide-y divide-slate-200">
                  {EXAMPLE_ISSUES.map((item) => (
                    <div key={`${item.row}-${item.column}`} className="p-4 hover:bg-slate-50/70 transition-colors">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <SeverityIndicator severity={item.severity} />
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {item.issue}
                          </span>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                          Row {item.row} · {item.column}
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="text-slate-600">
                          Original:{' '}
                          <code className="font-mono text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">
                            {item.original}
                          </code>
                        </div>
                        <div className="text-slate-600">
                          Suggested:{' '}
                          <code className="font-mono text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">
                            {item.suggested}
                          </code>
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500">{item.why}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 lg:py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How CatalogGuard works
            </h2>
            <p className="mt-3 text-slate-600">
              Audit messy supplier spreadsheets and store exports in three deterministic steps without risking live storefront inventory.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 border border-slate-200 rounded-xl bg-white">
              <div className="text-xs font-mono font-semibold text-blue-700 mb-3">01. Upload &amp; Parse</div>
              <h3 className="text-lg font-semibold text-slate-900">Select your CSV and profile</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Drop any UTF-8 ecommerce CSV or choose the Shopify Product CSV profile. CatalogGuard checks encoding, headers, quoting, and row structure immediately in your browser.
              </p>
            </div>
            <div className="p-6 border border-slate-200 rounded-xl bg-white">
              <div className="text-xs font-mono font-semibold text-blue-700 mb-3">02. Audit &amp; Review</div>
              <h3 className="text-lg font-semibold text-slate-900">Inspect row-by-row issues</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Filter errors, warnings, and notices across pricing, SKUs, handles, inventory, image URLs, and content. Every issue shows the exact row, column, and reason it matters.
              </p>
            </div>
            <div className="p-6 border border-slate-200 rounded-xl bg-white">
              <div className="text-xs font-mono font-semibold text-blue-700 mb-3">03. Repair &amp; Export</div>
              <h3 className="text-lg font-semibold text-slate-900">Apply safe fixes and export</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Accept or reject individual suggestions, edit cells manually with full undo history, and download a clean, formula-safe CSV plus an audit error report.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Features Overview */}
      <section id="features" className="py-16 lg:py-20 bg-slate-50/60 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Built for real ecommerce catalog operations
            </h2>
            <p className="mt-3 text-slate-600">
              Every rule is deterministic, transparent, and designed to catch import-breaking spreadsheet mistakes before you upload to your store.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 p-6 bg-white border border-slate-200 rounded-xl">
              <div className="flex items-center gap-2.5 text-slate-900 font-semibold">
                <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
                <h3>Comprehensive 8-category validation engine</h3>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Detects missing required fields, duplicate SKUs and handles, negative or non-numeric prices, compare-at pricing mismatches, invalid inventory counts, malformed image URLs, blank descriptions, inconsistent formatting, and broken CSV structure.
              </p>
              <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-600">
                <span>Required fields</span>
                <span>Duplicate SKUs</span>
                <span>Price &amp; compare-at</span>
                <span>Inventory integers</span>
                <span>Image URL syntax</span>
                <span>Title &amp; SEO length</span>
                <span>Trim whitespace</span>
                <span>CSV structure</span>
              </div>
            </div>

            <div className="p-6 bg-white border border-slate-200 rounded-xl">
              <div className="flex items-center gap-2.5 text-slate-900 font-semibold">
                <FileSpreadsheet className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
                <h3>Shopify variant awareness</h3>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Validates Handle grouping, variant option combinations, Inventory Policy, Grams, Image Position, and TRUE/FALSE boolean formatting according to Shopify CSV conventions.
              </p>
            </div>

            <div className="p-6 bg-white border border-slate-200 rounded-xl">
              <div className="flex items-center gap-2.5 text-slate-900 font-semibold">
                <SlidersHorizontal className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
                <h3>Reviewable correction workspace</h3>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Original uploaded rows remain untouched in memory. Review suggested fixes one by one, edit any cell inline, apply deterministic bulk cleanups, or undo any change.
              </p>
            </div>

            <div className="lg:col-span-2 p-6 bg-white border border-slate-200 rounded-xl">
              <div className="flex items-center gap-2.5 text-slate-900 font-semibold">
                <Lock className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
                <h3>Privacy-first local architecture &amp; formula-safe exports</h3>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Your CSV data stays inside your browser session and is never transmitted to third-party servers or written to persistent storage by default. Exported CSVs neutralize spreadsheet formula injection payloads (<code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">=</code>, <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">+</code>, <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">@</code>) while preserving Unicode and quoted newlines.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Formats & Architecture Transparency */}
      <section className="py-16 lg:py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Supported formats &amp; limits
              </h2>
              <ul className="mt-5 space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>Standard UTF-8 CSV files (with or without UTF-8 BOM), comma, semicolon, or tab delimited.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>Shopify Product CSV format including multi-row variant handles and image-only continuation rows.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>WooCommerce and custom store CSV exports via the Standard Ecommerce validation profile.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>Default browser limit of 15 MB per file to keep sorting, editing, and re-validation responsive.</span>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Modular edition roadmap
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                All validation, correction, and export features run locally today with no account required.
              </p>
              <div className="mt-5 space-y-3">
                {PRICING_TIER_SPECS.map((tier) => (
                  <div key={tier.id} className="p-4 border border-slate-200 rounded-lg bg-slate-50/50">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-sm font-semibold text-slate-900">{tier.name}</span>
                      <span className="text-xs text-slate-500">{tier.audience}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{tier.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 lg:py-20 border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mb-8">
            Frequently asked questions
          </h2>
          <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-base font-semibold text-slate-900">{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-sm text-slate-600 leading-relaxed">{faq.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 bg-slate-900 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Ready to audit your catalog CSV?
          </h2>
          <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto">
            Upload your file or test with our built-in Shopify sample dataset in seconds.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="px-6 py-3 text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Analyze My CSV
            </button>
            <button
              type="button"
              onClick={() => onLoadSample('shopify')}
              className="px-6 py-3 text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Load Sample Shopify CSV
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
