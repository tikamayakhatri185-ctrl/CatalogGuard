# Features Reference

## Core Features (MVP v1)

- **Drag-and-Drop CSV Upload**: File extension validation, size limit checks (15 MB default), UTF-8 encoding checks, empty file rejection, and syntax/quoting error reporting.
- **Sample Catalog Datasets**: Built-in messy Standard Ecommerce and Shopify Variant CSVs for instant evaluation.
- **8-Category Deterministic Validation**:
  - Required fields (Title, Handle, SKU, Price)
  - Duplicates (Duplicate SKUs, Duplicate IDs, Duplicate Handles in Standard mode, Duplicate Variant Option combinations in Shopify mode, Exact duplicate rows)
  - Pricing (Non-numeric prices, currency symbols, negative prices, decimal formatting, Compare-at price <= selling price, zero/high price warnings)
  - Inventory (Non-integer values, negative quantities, missing inventory on tracked variants)
  - Image URLs (Missing primary image, invalid URL syntax, unsupported protocols, non-HTTPS warnings, duplicate image URLs across products)
  - Product Content (Empty descriptions, short/long titles, missing vendor, type, or tags)
  - Formatting (Leading/trailing whitespace, control characters, vendor casing inconsistencies, mixed date formats)
  - CSV Structure (Missing/blank headers, duplicate headers, mismatched row lengths, unclosed quotes, unrecognized Shopify columns)
- **Validation Results Explorer**: Filter by severity, category, or search term; inspect Clean Rows; jump directly to row repairs.
- **Paginated Data Preview**: Browse spreadsheet rows with cell-level error/warning/edited highlights and an inline cell inspector.
- **Correction Workspace**: Review original vs. suggested values, accept/reject individual fixes, edit any cell manually, apply deterministic bulk fixes, undo changes, and view change history.
- **Export Suite**: Download Corrected CSV, Original CSV backup, Error Report CSV, and Validation Summary TXT with formula injection protection.
