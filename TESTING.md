# Testing Guide

## Automated Test Suite

CatalogGuard uses **Vitest** for unit and integration testing of the CSV parser, validation engine, Shopify variant logic, correction history, and exporter.

Run all tests:

```bash
npm test
```

## Covered Test Cases (`src/utils/catalogEngine.test.ts`)

1. Valid CSV upload metadata and clean validation pass.
2. Empty file metadata rejection, empty buffer error, and blank CSV rejection.
3. Malformed CSV quoting and inconsistent row length detection without discarding rows.
4. Unicode preservation, commas inside quoted fields, and newlines inside quoted fields.
5. Duplicate SKUs, missing titles, negative prices, non-numeric prices, invalid inventory, duplicate handles, and malformed URLs.
6. Shopify Product CSV variant grouping (multiple sequential rows sharing a `Handle`, image-only continuation rows).
7. Shopify duplicate variant option combination and non-contiguous Handle warnings.
8. Correction workspace suggestion acceptance, rejection, safe bulk fix application, undo, and reset to original.
9. Export RFC 4180 quoting and OWASP CSV formula injection protection (`=`, `+`, `@`, `-1+1` vs valid negative number `-19.99`).

## Manual Browser Checklist

- Upload a valid CSV, an empty CSV, and a non-CSV file (e.g., `.txt`).
- Test both Desktop (`1440px`) and Mobile (`390px`) layouts across Landing, Upload, Results, Preview, Corrections, Export, Documentation, Privacy, Terms, and About pages.
