# Architecture Overview

CatalogGuard is structured as a modular, client-side single-page application (SPA) with strict separation between pure business logic (`src/utils/`) and React UI presentation (`src/pages/`, `src/components/`).

## Data Flow

1. **File Ingestion (`csvParser.ts`)**:
   - Validates `.csv` extension, non-zero byte length, and the 15 MB browser limit.
   - Reads raw bytes and decodes strictly as UTF-8 (`TextDecoder('utf-8', { fatal: true })`), stripping optional UTF-8 BOM.
   - Parses via Papa Parse in array mode (`header: false`) so duplicate column headers and inconsistent row column counts are preserved and surfaced instead of silently overwritten.
2. **Validation Engine (`validationEngine.ts`)**:
   - Pure, deterministic function `validateCatalog(...)` returning a `ValidationReport` with `summary`, `issues`, and `rowStatuses`.
   - Supports `standard` and `shopify` profiles without external network calls.
3. **Correction Engine (`correctionEngine.ts`)**:
   - Holds `originalRows` (immutable reference) and `workingRows` inside an in-memory `CatalogSession`.
   - Every cell edit, accepted suggestion, or bulk fix appends a `CellChange` record and triggers deterministic re-validation.
   - Supports full step-by-step Undo and Restore Original.
4. **Export System (`csvExporter.ts`)**:
   - Serializes rows back to RFC 4180 CSV with UTF-8 BOM and optional Shopify column alignment.
   - Neutralizes spreadsheet formula injection triggers (`=`, `+`, `@`, `\t`, `\r`, and non-numeric leading `-`).

## Future Extension Points

- **Commercial Licensing (`src/config/tiers.ts`)**: Tier limits and capability flags are centralized in `PRICING_TIER_SPECS`.
- **Optional AI Advisor (`src/config/aiExtension.ts`)**: Defines `AiCatalogAdvisor` interface for optional future explanations or copy suggestions behind explicit user consent.
