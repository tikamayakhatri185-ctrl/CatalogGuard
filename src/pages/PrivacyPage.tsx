import React from 'react';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
          Privacy Policy
        </h1>
        <p className="text-sm text-slate-500 mt-2">
          Last updated: December 2026
        </p>
      </div>

      <section className="space-y-2.5">
        <h2 className="font-display text-lg font-semibold text-slate-900">1. Local Browser Processing</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          CatalogGuard is designed as a client-side web application. When you upload a CSV file, the file is read, parsed, validated, edited, and exported entirely within your web browser&apos;s memory. We do not upload your CSV files or product catalog contents to external servers.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-display text-lg font-semibold text-slate-900">2. Session Storage &amp; Persistence</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Uploaded catalog rows and change histories are held strictly in active browser memory (RAM) for the duration of your session. CatalogGuard does not store sensitive product catalog records in browser localStorage, IndexedDB, or server-side databases by default. Closing the tab or clicking &ldquo;Reset Session&rdquo; clears your catalog data from memory.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-display text-lg font-semibold text-slate-900">3. No User Accounts or Tracking Claims</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          CatalogGuard MVP v1 does not require user accounts, login credentials, or cloud backups. Static hosting providers (such as Cloudflare Pages) may collect standard web server access logs (e.g., IP address and HTTP request timestamps) when serving application assets; refer to your hosting provider&apos;s documentation for infrastructure-level logs.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-display text-lg font-semibold text-slate-900">4. Security Practices</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          All untrusted CSV cell values are rendered using React&apos;s text escaping without raw HTML injection, and exported CSVs neutralize spreadsheet formula injection triggers by default. CatalogGuard does not claim third-party security or compliance certifications.
        </p>
      </section>
    </div>
  );
};
