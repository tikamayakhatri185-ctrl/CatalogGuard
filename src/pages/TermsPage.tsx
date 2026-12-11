import React from 'react';

export const TermsPage: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
          Terms of Use
        </h1>
        <p className="text-sm text-slate-500 mt-2">
          Last updated: December 2026
        </p>
      </div>

      <section className="space-y-2.5">
        <h2 className="font-display text-lg font-semibold text-slate-900">1. Purpose of Software</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          CatalogGuard provides automated, rule-based CSV inspection and formatting assistance for ecommerce catalogs. It is a pre-import auditing tool and does not replace backups of your live storefront data.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-display text-lg font-semibold text-slate-900">2. Merchant Responsibility</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          You remain solely responsible for reviewing all suggested fixes, validating exported CSV files, and testing imports on a staging or backup product batch before overwriting live store inventory, pricing, or SKUs.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-display text-lg font-semibold text-slate-900">3. No Warranty</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          CatalogGuard is provided &ldquo;as is&rdquo; without warranties of any kind. While validation rules are tested against documented ecommerce and Shopify CSV specifications, third-party platform import requirements can change independently.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-display text-lg font-semibold text-slate-900">4. External Links &amp; Image URLs</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          CatalogGuard validates image URL syntax and protocol locally without making network requests to external image servers. A passing URL syntax check does not guarantee that an image host is online or publicly reachable.
        </p>
      </section>
    </div>
  );
};
