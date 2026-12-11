# CatalogGuard

**Find product catalog problems before they become store problems.**

CatalogGuard is a local-first, privacy-focused ecommerce CSV auditing and product data validation web application. Merchants, catalog managers, and agencies can upload product spreadsheets, detect import-breaking errors, review suggested fixes, edit cells with full undo history, and export clean, formula-safe CSV files—all inside the browser with zero server uploads.

## Key Capabilities

- **Local Browser Processing**: CSV parsing, validation, correction, and export run 100% client-side in browser memory.
- **Standard & Shopify Profiles**: Supports general ecommerce CSVs as well as multi-row Shopify Product CSV variants grouped by `Handle`.
- **8-Category Validation Engine**: Checks required fields, duplicates, pricing & compare-at consistency, inventory counts, image URL syntax, product content, formatting, and CSV structure.
- **Interactive Correction Workspace**: Review original vs. suggested values, accept or reject fixes, edit cells manually, apply safe deterministic bulk cleanups, and undo changes.
- **Formula-Safe Exports**: Export Corrected CSV, Original CSV backup, Error Report CSV, and Validation Summary with OWASP CSV formula injection neutralization.

## Quick Start

```bash
npm install
npm run dev
```

Run automated tests:

```bash
npm test
```

Build for production:

```bash
npm run build
```

See `INSTALLATION.md`, `DEVELOPMENT.md`, and `DEPLOYMENT.md` for full guides.
