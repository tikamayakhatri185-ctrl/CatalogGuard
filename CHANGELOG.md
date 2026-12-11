# Changelog

## v1.0.0 (Initial MVP Release)

- Implemented client-side UTF-8 CSV parser with BOM support, size/type checks, duplicate header preservation, and malformed row reporting.
- Implemented deterministic 8-category validation engine with Standard Ecommerce and Shopify Product CSV profiles.
- Built 11-page responsive SaaS interface: Landing, Dashboard, Upload, Validation Results, Data Preview, Correction Workspace, Export, Documentation, Privacy Policy, Terms of Use, and About.
- Added interactive correction workspace with original vs. suggested diff, manual editing, accept/reject, safe bulk cleanups, undo stack, and change history.
- Added RFC 4180 CSV and report exporter with OWASP formula injection neutralization.
- Added automated Vitest unit and integration test suite.
