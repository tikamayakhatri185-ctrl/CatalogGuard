import React from 'react';
import type { AppRoute } from '../types/catalog';

interface AboutPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
          About CatalogGuard
        </h1>
        <p className="text-base text-slate-600 mt-2 leading-relaxed">
          Find product catalog problems before they become store problems.
        </p>
      </div>

      <section className="space-y-3 text-sm text-slate-600 leading-relaxed">
        <p>
          CatalogGuard was built to solve an everyday operational bottleneck for Shopify merchants, WooCommerce operators, and ecommerce catalog managers: importing spreadsheets full of hidden formatting defects, duplicate SKUs, negative prices, broken image URLs, and misaligned variant rows.
        </p>
        <p>
          Instead of sending confidential supplier price lists or unreleased product launches to an external cloud server, CatalogGuard runs its entire CSV parser, validation rule engine, interactive correction workbench, and RFC 4180 exporter locally in your browser.
        </p>
      </section>

      <section className="p-6 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
        <h2 className="font-display text-lg font-semibold text-slate-900">Design Principles</h2>
        <ul className="space-y-2 text-sm text-slate-600">
          <li>· Deterministic validation rules that never invent missing business data.</li>
          <li>· Local-first browser execution with zero mandatory accounts or external APIs.</li>
          <li>· Explicit review and undo history for every modification.</li>
          <li>· Clean, modular TypeScript architecture built for long-term maintainability.</li>
        </ul>
      </section>

      <div>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
        >
          Start Auditing a CSV
        </button>
      </div>
    </div>
  );
};
