# Development Guide

## Available npm Scripts

- `npm run dev` — Starts the Vite development server on port 3000.
- `npm run build` — Compiles the production static bundle into `dist/`.
- `npm run preview` — Serves the compiled `dist/` bundle locally to verify production output.
- `npm run lint` — Runs TypeScript type checking (`tsc --noEmit`).
- `npm test` — Runs the Vitest automated test suite (`vitest run`).

## Project Structure

- `src/types/catalog.ts` — Core TypeScript interfaces (`ValidationIssue`, `CatalogSession`, `ValidationReport`, `CellChange`).
- `src/utils/csvParser.ts` — UTF-8 decoding, file size/type checks, and Papa Parse array-mode parsing.
- `src/utils/validationEngine.ts` — Deterministic Standard and Shopify CSV validation rules.
- `src/utils/correctionEngine.ts` — Immutable session state updates, accept/reject suggestions, safe bulk fixes, and undo stack.
- `src/utils/csvExporter.ts` — RFC 4180 CSV serialization, formula injection protection, and error/summary exports.
- `src/config/tiers.ts` — Modular tier capability definitions for future licensing expansion.
- `src/config/aiExtension.ts` — Optional, disabled-by-default AI advisor interface.
- `src/data/sampleCsvs.ts` — Built-in Standard and Shopify test datasets.
- `src/components/` — Shared layout shell, brand mark, and severity indicators.
- `src/pages/` — All 11 application views (Landing, Dashboard, Upload, Results, Preview, Corrections, Export, Docs, Privacy, Terms, About).

## Adding a New Validation Rule

1. Add rule logic inside `src/utils/validationEngine.ts` using `pushIssue(...)`.
2. Specify a unique `ruleId`, `severity`, `category`, `whyItMatters`, and optional `suggestedValue` / `isSafeBulkFix`.
3. Add a unit test in `src/utils/catalogEngine.test.ts` and run `npm test`.
