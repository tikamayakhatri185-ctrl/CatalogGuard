import { z } from 'zod';
import {
  DEFAULT_VALIDATION_SETTINGS,
  type CsvParseErrorItem,
  type IssueCategory,
  type IssueSeverity,
  type ValidationIssue,
  type ValidationProfile,
  type ValidationReport,
  type ValidationSettings,
  type ValidationSummary,
} from '../types/catalog';

export const SHOPIFY_KNOWN_COLUMNS = [
  'Handle',
  'Title',
  'Body (HTML)',
  'Vendor',
  'Product Category',
  'Type',
  'Tags',
  'Published',
  'Option1 Name',
  'Option1 Value',
  'Option1 Linked To',
  'Option2 Name',
  'Option2 Value',
  'Option2 Linked To',
  'Option3 Name',
  'Option3 Value',
  'Option3 Linked To',
  'Variant SKU',
  'Variant Grams',
  'Variant Inventory Tracker',
  'Variant Inventory Qty',
  'Variant Inventory Policy',
  'Variant Fulfillment Service',
  'Variant Price',
  'Variant Compare At Price',
  'Variant Requires Shipping',
  'Variant Taxable',
  'Variant Barcode',
  'Image Src',
  'Image Position',
  'Image Alt Text',
  'Gift Card',
  'SEO Title',
  'SEO Description',
  'Google Shopping / Google Product Category',
  'Google Shopping / Gender',
  'Google Shopping / Age Group',
  'Google Shopping / MPN',
  'Google Shopping / Condition',
  'Google Shopping / Custom Product',
  'Variant Image',
  'Variant Weight Unit',
  'Variant Tax Code',
  'Cost per item',
  'Included / United States',
  'Price / United States',
  'Compare At Price / United States',
  'Included / International',
  'Price / International',
  'Compare At Price / International',
  'Status',
];

const SHOPIFY_BOOLEAN_COLUMNS = [
  'Published',
  'Variant Requires Shipping',
  'Variant Taxable',
  'Gift Card',
];

const STANDARD_COLUMN_ALIASES = {
  handle: ['handle', 'slug', 'url_handle', 'product_handle', 'handle_id', 'permalink'],
  id: ['id', 'product_id', 'item_id'],
  title: ['title', 'name', 'product_name', 'product_title'],
  sku: ['sku', 'variant_sku', 'product_sku', 'item_sku', 'seller_sku', 'sku_id', 'sku_code'],
  price: ['price', 'variant_price', 'unit_price', 'sale_price', 'selling_price', 'product_price', 'regular_price'],
  compareAtPrice: ['compare_at_price', 'compare_price', 'msrp', 'variant_compare_at_price'],
  inventory: ['inventory_qty', 'inventory', 'stock', 'qty', 'quantity', 'variant_inventory_qty'],
  imageUrl: [
    'image_url',
    'image',
    'image_src',
    'main_image',
    'featured_image',
    'image_link',
    'img_url',
    'product_image',
    'variant_image',
    'thumbnail',
  ],
  description: ['description', 'body', 'body_html', 'body_(html)', 'product_description'],
  vendor: ['vendor', 'brand', 'manufacturer'],
  productType: ['product_type', 'type', 'category', 'product_category'],
  tags: ['tags', 'keywords'],
  date: ['updated_at', 'created_at', 'publish_date', 'date'],
};

const httpUrlSchema = z.string().url();

function normalizeHeaderName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function findColumn(headers: string[], candidates: string[]): string | undefined {
  for (const candidate of candidates) {
    const found = headers.find((h) => normalizeHeaderName(h) === candidate);
    if (found) return found;
  }
  return undefined;
}

function findExactColumn(headers: string[], exactName: string): string | undefined {
  const lower = exactName.trim().toLowerCase();
  return headers.find((h) => h.trim().toLowerCase() === lower);
}

function stripZeroWidthAndEdgeWhitespace(value: string): string {
  return value
    .replace(/^[\s\u00A0\u200B\u200C\u200D\uFEFF]+/, '')
    .replace(/[\s\u00A0\u200B\u200C\u200D\uFEFF]+$/, '');
}

function parseNumericString(
  raw: string
): { valid: boolean; value: number | null; cleanedSuggestion?: string; leadingZeroAdded?: boolean } {
  const trimmed = raw.trim();
  if (trimmed === '') return { valid: false, value: null };

  // Plain valid numbers: e.g. 19.99, 0, 120, -19.99
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return { valid: true, value: Number(trimmed) };
  }

  // Leading-dot decimals like ".99" or "-.50"
  if (/^-?\.\d+$/.test(trimmed)) {
    const normalized = trimmed.startsWith('-.')
      ? `-0${trimmed.slice(1)}`
      : `0${trimmed}`;
    return {
      valid: true,
      value: Number(normalized),
      cleanedSuggestion: normalized,
      leadingZeroAdded: true,
    };
  }

  // Detect currency symbol or comma thousand separators like "$49.99" or "1,299,999.00"
  const currencyStripped = trimmed
    .replace(/^[$€£¥]\s*/, '')
    .replace(/,(?=\d{3}(?:,\d{3})*(?:\.\d+)?$)/g, '');
  if (/^-?\d+(\.\d+)?$/.test(currencyStripped)) {
    return { valid: false, value: Number(currencyStripped), cleanedSuggestion: currencyStripped };
  }
  return { valid: false, value: null };
}

function detectDateFormat(value: string): 'iso' | 'slash-ymd' | 'slash-mdy' | 'other' | null {
  const v = value.trim();
  if (!v) return null;
  if (/^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:?\d{2})?)?$/.test(v)) return 'iso';
  if (/^\d{4}\/\d{2}\/\d{2}$/.test(v)) return 'slash-ymd';
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v)) return 'slash-mdy';
  return 'other';
}

export interface ValidateCatalogInput {
  headers: string[];
  rows: Record<string, string>[];
  profile: ValidationProfile;
  settings?: ValidationSettings;
  duplicateHeaders?: string[];
  inconsistentRows?: Array<{ rowNumber: number; expectedColumns: number; actualColumns: number }>;
  parseErrors?: CsvParseErrorItem[];
}

export function validateCatalog(input: ValidateCatalogInput): ValidationReport {
  const {
    headers,
    rows,
    profile,
    duplicateHeaders = [],
    inconsistentRows = [],
    parseErrors = [],
  } = input;
  const settings = input.settings ?? DEFAULT_VALIDATION_SETTINGS;

  const issues: ValidationIssue[] = [];
  let issueSeq = 0;
  let passedChecks = 0;

  const pushIssue = (issue: Omit<ValidationIssue, 'id'>) => {
    issueSeq += 1;
    issues.push({
      id: `iss-${issueSeq}`,
      ...issue,
    });
  };

  // --- H. STRUCTURAL VALIDATION ---
  // 1. Missing/empty headers
  let emptyHeaderFound = false;
  headers.forEach((h, idx) => {
    if (h.startsWith('__empty_header_') || h.trim() === '') {
      emptyHeaderFound = true;
      pushIssue({
        ruleId: 'STRUCT_EMPTY_HEADER',
        name: 'Missing column header',
        description: `Column #${idx + 1} in the header row is blank.`,
        severity: 'error',
        category: 'structure',
        rowNumber: 1,
        rowIndex: -1,
        column: `Column ${idx + 1}`,
        originalValue: '',
        whyItMatters: 'Import tools rely on column headers to map fields accurately. Blank headers cause mapping failures or shifted values.',
      });
    } else if (h.startsWith('__extra_col_')) {
      emptyHeaderFound = true;
      pushIssue({
        ruleId: 'STRUCT_EXTRA_CELL',
        name: 'Unexpected extra column data',
        description: `Data extends past the header row into column #${idx + 1}.`,
        severity: 'error',
        category: 'structure',
        rowNumber: 1,
        rowIndex: -1,
        column: h,
        originalValue: '',
        whyItMatters: 'Unescaped commas in a row create extra columns that misalign product attributes during store import.',
      });
    }
  });
  if (!emptyHeaderFound) passedChecks += 1;

  // 2. Duplicate headers
  if (duplicateHeaders.length > 0) {
    for (const dup of duplicateHeaders) {
      pushIssue({
        ruleId: 'STRUCT_DUPLICATE_HEADER',
        name: 'Duplicate column header',
        description: `The column header "${dup}" appears more than once.`,
        severity: 'error',
        category: 'structure',
        rowNumber: 1,
        rowIndex: -1,
        column: dup,
        originalValue: dup,
        whyItMatters: 'Duplicate headers cause ecommerce importers to overwrite values or reject the file.',
      });
    }
  } else {
    passedChecks += 1;
  }

  // 3. Parse/quoting errors
  if (parseErrors.length > 0) {
    for (const err of parseErrors) {
      pushIssue({
        ruleId: 'STRUCT_CSV_QUOTING',
        name: 'Malformed CSV syntax or quoting',
        description: err.message,
        severity: 'error',
        category: 'structure',
        rowNumber: err.row ?? 1,
        rowIndex: err.row ? Math.max(0, err.row - 2) : -1,
        column: 'CSV Structure',
        originalValue: err.code,
        whyItMatters: 'Unmatched quotation marks or malformed delimiters cause rows to merge or split unpredictably.',
      });
    }
  } else {
    passedChecks += 1;
  }

  // 4. Inconsistent row column count
  if (inconsistentRows.length > 0) {
    for (const bad of inconsistentRows) {
      pushIssue({
        ruleId: 'STRUCT_ROW_LENGTH',
        name: 'Inconsistent row column count',
        description: `Row ${bad.rowNumber} has ${bad.actualColumns} columns instead of the expected ${bad.expectedColumns}.`,
        severity: 'error',
        category: 'structure',
        rowNumber: bad.rowNumber,
        rowIndex: Math.max(0, bad.rowNumber - 2),
        column: 'Row Structure',
        originalValue: `${bad.actualColumns} columns`,
        whyItMatters: 'Rows with missing or extra delimiters shift SKU, price, and inventory values into the wrong columns.',
      });
    }
  } else {
    passedChecks += 1;
  }

  // 5. Shopify unexpected columns check
  if (profile === 'shopify') {
    const knownLower = new Set(SHOPIFY_KNOWN_COLUMNS.map((c) => c.toLowerCase()));
    const unexpectedCols = headers.filter(
      (h) =>
        !h.startsWith('__empty_header_') &&
        !h.startsWith('__extra_col_') &&
        !knownLower.has(h.trim().toLowerCase()) &&
        !h.toLowerCase().includes('metafield')
    );
    if (unexpectedCols.length > 0) {
      for (const col of unexpectedCols) {
        pushIssue({
          ruleId: 'SHOPIFY_UNEXPECTED_COLUMN',
          name: 'Unrecognized Shopify column',
          description: `Column "${col}" is not part of the standard Shopify product CSV schema.`,
          severity: 'notice',
          category: 'shopify',
          rowNumber: 1,
          rowIndex: -1,
          column: col,
          originalValue: col,
          whyItMatters: 'Shopify ignores unrecognized columns during product import unless mapped via a third-party app.',
        });
      }
    } else {
      passedChecks += 1;
    }
  }

  // Column resolution (Shopify prioritizes official Shopify headers, then falls back cleanly to standard aliases)
  const colHandle =
    profile === 'shopify'
      ? findExactColumn(headers, 'Handle') || findColumn(headers, STANDARD_COLUMN_ALIASES.handle)
      : findColumn(headers, STANDARD_COLUMN_ALIASES.handle);
  const colId = findColumn(headers, STANDARD_COLUMN_ALIASES.id);
  const colTitle =
    profile === 'shopify'
      ? findExactColumn(headers, 'Title') || findColumn(headers, STANDARD_COLUMN_ALIASES.title)
      : findColumn(headers, STANDARD_COLUMN_ALIASES.title);
  const colSku =
    profile === 'shopify'
      ? findExactColumn(headers, 'Variant SKU') || findColumn(headers, STANDARD_COLUMN_ALIASES.sku)
      : findColumn(headers, STANDARD_COLUMN_ALIASES.sku);
  const colPrice =
    profile === 'shopify'
      ? findExactColumn(headers, 'Variant Price') || findColumn(headers, STANDARD_COLUMN_ALIASES.price)
      : findColumn(headers, STANDARD_COLUMN_ALIASES.price);
  const colCompareAt =
    profile === 'shopify'
      ? findExactColumn(headers, 'Variant Compare At Price') ||
        findColumn(headers, STANDARD_COLUMN_ALIASES.compareAtPrice)
      : findColumn(headers, STANDARD_COLUMN_ALIASES.compareAtPrice);
  const colInventory =
    profile === 'shopify'
      ? findExactColumn(headers, 'Variant Inventory Qty') ||
        findColumn(headers, STANDARD_COLUMN_ALIASES.inventory)
      : findColumn(headers, STANDARD_COLUMN_ALIASES.inventory);
  const colInvPolicy =
    profile === 'shopify' ? findExactColumn(headers, 'Variant Inventory Policy') : undefined;
  const colInvTracker =
    profile === 'shopify' ? findExactColumn(headers, 'Variant Inventory Tracker') : undefined;
  const colImage =
    profile === 'shopify'
      ? findExactColumn(headers, 'Image Src') || findColumn(headers, STANDARD_COLUMN_ALIASES.imageUrl)
      : findColumn(headers, STANDARD_COLUMN_ALIASES.imageUrl);
  const colDescription =
    profile === 'shopify'
      ? findExactColumn(headers, 'Body (HTML)') ||
        findColumn(headers, STANDARD_COLUMN_ALIASES.description)
      : findColumn(headers, STANDARD_COLUMN_ALIASES.description);
  const colVendor =
    profile === 'shopify'
      ? findExactColumn(headers, 'Vendor') || findColumn(headers, STANDARD_COLUMN_ALIASES.vendor)
      : findColumn(headers, STANDARD_COLUMN_ALIASES.vendor);
  const colType =
    profile === 'shopify'
      ? findExactColumn(headers, 'Type') ||
        findExactColumn(headers, 'Product Category') ||
        findColumn(headers, STANDARD_COLUMN_ALIASES.productType)
      : findColumn(headers, STANDARD_COLUMN_ALIASES.productType);
  const colTags =
    profile === 'shopify'
      ? findExactColumn(headers, 'Tags') || findColumn(headers, STANDARD_COLUMN_ALIASES.tags)
      : findColumn(headers, STANDARD_COLUMN_ALIASES.tags);
  const colDate = findColumn(headers, STANDARD_COLUMN_ALIASES.date);

  // Shopify-specific columns
  const colOpt1Name = profile === 'shopify' ? findExactColumn(headers, 'Option1 Name') : undefined;
  const colOpt1Val = profile === 'shopify' ? findExactColumn(headers, 'Option1 Value') : undefined;
  const colOpt2Val = profile === 'shopify' ? findExactColumn(headers, 'Option2 Value') : undefined;
  const colOpt3Val = profile === 'shopify' ? findExactColumn(headers, 'Option3 Value') : undefined;
  const colGrams = profile === 'shopify' ? findExactColumn(headers, 'Variant Grams') : undefined;
  const colImgPos = profile === 'shopify' ? findExactColumn(headers, 'Image Position') : undefined;

  // Check required structural columns presence for the selected profile
  if (profile === 'shopify') {
    if (!colHandle) {
      pushIssue({
        ruleId: 'SHOPIFY_MISSING_HANDLE_COL',
        name: 'Missing required Handle column',
        description: 'Shopify product CSV files require a "Handle" column to group products and variants.',
        severity: 'error',
        category: 'shopify',
        rowNumber: 1,
        rowIndex: -1,
        column: 'Handle',
        originalValue: '',
        whyItMatters: 'Shopify cannot create or match products without a Handle column.',
      });
    } else {
      passedChecks += 1;
    }
    if (!colTitle && settings.requireTitle) {
      pushIssue({
        ruleId: 'SHOPIFY_MISSING_TITLE_COL',
        name: 'Missing Title column',
        description: 'Shopify product CSV files require a "Title" column for new product imports.',
        severity: 'error',
        category: 'shopify',
        rowNumber: 1,
        rowIndex: -1,
        column: 'Title',
        originalValue: '',
        whyItMatters: 'New products require a Title on their first variant row.',
      });
    } else {
      passedChecks += 1;
    }
  } else {
    if (!colTitle && settings.requireTitle) {
      pushIssue({
        ruleId: 'REQ_MISSING_TITLE_COL',
        name: 'Missing product title column',
        description: 'No recognized title/name column was detected.',
        severity: 'error',
        category: 'required',
        rowNumber: 1,
        rowIndex: -1,
        column: 'title',
        originalValue: '',
        whyItMatters: 'Storefronts require product titles for catalog listings and search.',
      });
    } else {
      passedChecks += 1;
    }
  }

  // Tracking maps for duplicates & consistency
  const skuOccurrences = new Map<string, number[]>();
  const handleOccurrences = new Map<string, number[]>();
  const idOccurrences = new Map<string, number[]>();
  const recordFingerprints = new Map<string, number[]>();
  const imageOwners = new Map<string, Set<string>>();
  const dateFormatsSeen = new Map<string, string[]>();
  const vendorCasingMap = new Map<string, Set<string>>();
  const shopifyVariantKeys = new Map<string, number[]>();

  // First pass: collect Shopify handle grouping metadata & duplicate tracking
  const seenHandlesInShopify = new Set<string>();
  const lastHandlePerRow: string[] = [];

  for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
    const row = rows[rowIndex];
    const rowNumber = rowIndex + 2;
    const rawHandle = colHandle ? (row[colHandle] ?? '').trim() : '';
    const normHandle = rawHandle.normalize('NFC').toLowerCase();
    lastHandlePerRow.push(normHandle);

    if (normHandle) {
      const list = handleOccurrences.get(normHandle) ?? [];
      list.push(rowNumber);
      handleOccurrences.set(normHandle, list);
    }

    if (colSku) {
      const normSku = (row[colSku] ?? '').trim().normalize('NFC').toLowerCase();
      if (normSku) {
        const list = skuOccurrences.get(normSku) ?? [];
        list.push(rowNumber);
        skuOccurrences.set(normSku, list);
      }
    }

    if (colId) {
      const normId = (row[colId] ?? '').trim().normalize('NFC').toLowerCase();
      if (normId) {
        const list = idOccurrences.get(normId) ?? [];
        list.push(rowNumber);
        idOccurrences.set(normId, list);
      }
    }

    if (colImage) {
      const imgUrl = (row[colImage] ?? '').trim();
      if (imgUrl) {
        const ownerKey = normHandle || `row-${rowNumber}`;
        const set = imageOwners.get(imgUrl) ?? new Set<string>();
        set.add(ownerKey);
        imageOwners.set(imgUrl, set);
      }
    }

    if (colVendor) {
      const v = (row[colVendor] ?? '').trim().normalize('NFC');
      if (v) {
        const set = vendorCasingMap.get(v.toLowerCase()) ?? new Set<string>();
        set.add(v);
        vendorCasingMap.set(v.toLowerCase(), set);
      }
    }

    if (colDate) {
      const d = (row[colDate] ?? '').trim();
      const fmt = detectDateFormat(d);
      if (fmt) {
        const list = dateFormatsSeen.get(fmt) ?? [];
        list.push(String(rowNumber));
        dateFormatsSeen.set(fmt, list);
      }
    }

    // Exact duplicate record fingerprint
    const fingerprint = headers
      .map((h) => (row[h] ?? '').trim())
      .join('\u001f');
    const fpList = recordFingerprints.get(fingerprint) ?? [];
    fpList.push(rowNumber);
    recordFingerprints.set(fingerprint, fpList);
  }

  // Row-by-row validation
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
    const row = rows[rowIndex];
    const rowNumber = rowIndex + 2;

    const rawHandle = colHandle ? row[colHandle] ?? '' : '';
    const trimmedHandle = stripZeroWidthAndEdgeWhitespace(rawHandle);
    const normHandle = trimmedHandle.normalize('NFC').toLowerCase();
    const rawTitle = colTitle ? row[colTitle] ?? '' : '';
    const trimmedTitle = stripZeroWidthAndEdgeWhitespace(rawTitle);
    const rawSku = colSku ? row[colSku] ?? '' : '';
    const trimmedSku = stripZeroWidthAndEdgeWhitespace(rawSku);

    const productIdentifier =
      trimmedTitle || trimmedHandle || trimmedSku || `Row ${rowNumber}`;

    // Determine if this is a Shopify continuation row (variant or image-only row)
    const isShopifyContinuationRow =
      profile === 'shopify' &&
      normHandle !== '' &&
      seenHandlesInShopify.has(normHandle);
    const isShopifyPrimaryRow = !isShopifyContinuationRow;

    if (profile === 'shopify' && normHandle !== '') {
      seenHandlesInShopify.add(normHandle);
    }

    const isShopifyImageOnlyRow =
      profile === 'shopify' &&
      isShopifyContinuationRow &&
      (colPrice ? (row[colPrice] ?? '').trim() === '' : true) &&
      (colSku ? (row[colSku] ?? '').trim() === '' : true) &&
      (colOpt1Val ? (row[colOpt1Val] ?? '').trim() === '' : true) &&
      (colImage ? (row[colImage] ?? '').trim() !== '' : false);

    // --- G. FORMATTING: Leading/trailing whitespace & control chars across all cells ---
    for (const h of headers) {
      if (h.startsWith('__')) continue;
      const val = row[h] ?? '';
      const cleanedEdgeVal = stripZeroWidthAndEdgeWhitespace(val);
      if (val !== '' && val !== cleanedEdgeVal) {
        pushIssue({
          ruleId: 'FMT_WHITESPACE',
          name: 'Leading or trailing whitespace',
          description: `Value in "${h}" has extra spaces at the start or end.`,
          severity: 'warning',
          category: 'formatting',
          rowNumber,
          rowIndex,
          column: h,
          originalValue: val,
          suggestedValue: cleanedEdgeVal,
          isSafeBulkFix: true,
          whyItMatters: 'Trailing spaces in SKUs, handles, or titles can cause duplicate product creation and failed lookups.',
          productIdentifier,
        });
      }

      if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFD]/.test(val)) {
        const cleaned = val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFD]/g, '');
        pushIssue({
          ruleId: 'FMT_CONTROL_CHARS',
          name: 'Unexpected control or replacement character',
          description: `Cell "${h}" contains hidden control or corrupted UTF-8 replacement characters.`,
          severity: 'error',
          category: 'formatting',
          rowNumber,
          rowIndex,
          column: h,
          originalValue: val,
          suggestedValue: cleaned,
          isSafeBulkFix: true,
          whyItMatters: 'Hidden control characters break storefront HTML rendering and API imports.',
          productIdentifier,
        });
      }
    }

    // --- A. REQUIRED FIELD VALIDATION ---
    if (settings.requireHandle && colHandle && trimmedHandle === '') {
      pushIssue({
        ruleId: 'REQ_MISSING_HANDLE',
        name: 'Missing product handle',
        description: 'Product handle/identifier is empty.',
        severity: 'error',
        category: 'required',
        rowNumber,
        rowIndex,
        column: colHandle,
        originalValue: rawHandle,
        whyItMatters:
          profile === 'shopify'
            ? 'Shopify requires a Handle on every row to identify the product and group its variants.'
            : 'Handles uniquely identify product URLs and prevent duplicate imports.',
        productIdentifier,
      });
    }

    if (colTitle) {
      if (settings.requireTitle && isShopifyPrimaryRow && trimmedTitle === '') {
        pushIssue({
          ruleId: 'REQ_MISSING_TITLE',
          name: 'Missing product title',
          description: 'Product title is empty on a primary product row.',
          severity: 'error',
          category: 'required',
          rowNumber,
          rowIndex,
          column: colTitle,
          originalValue: rawTitle,
          whyItMatters: 'Products without titles fail import validation or appear blank in store navigation.',
          productIdentifier,
        });
      } else if (profile === 'shopify' && !isShopifyPrimaryRow && trimmedTitle !== '') {
        pushIssue({
          ruleId: 'SHOPIFY_VARIANT_TITLE_REPEATED',
          name: 'Title repeated on Shopify variant row',
          description: `Continuation row for handle "${trimmedHandle}" includes a Title ("${trimmedTitle}").`,
          severity: 'notice',
          category: 'shopify',
          rowNumber,
          rowIndex,
          column: colTitle,
          originalValue: rawTitle,
          suggestedValue: '',
          isSafeBulkFix: false,
          whyItMatters: 'In Shopify CSVs, Title only belongs on the first row for each Handle; variant rows leave Title blank.',
          productIdentifier,
        });
      }
    }

    if (settings.requireSku && colSku && !isShopifyImageOnlyRow && trimmedSku === '') {
      pushIssue({
        ruleId: 'REQ_MISSING_SKU',
        name: 'Missing SKU',
        description: 'SKU cell is empty.',
        severity: 'warning',
        category: 'required',
        rowNumber,
        rowIndex,
        column: colSku,
        originalValue: rawSku,
        whyItMatters: 'Missing SKUs make inventory syncing, fulfillment routing, and order reconciliation error-prone.',
        productIdentifier,
      });
    }

    // --- C. PRICE VALIDATION ---
    if (colPrice && !isShopifyImageOnlyRow) {
      const rawPrice = row[colPrice] ?? '';
      const trimmedPrice = rawPrice.trim();
      if (trimmedPrice === '') {
        if (settings.requirePrice) {
          pushIssue({
            ruleId: 'PRICE_MISSING',
            name: 'Missing price',
            description: 'Product price is blank.',
            severity: 'error',
            category: 'pricing',
            rowNumber,
            rowIndex,
            column: colPrice,
            originalValue: rawPrice,
            whyItMatters: 'Products without prices cannot be checked out or may default to $0.00.',
            productIdentifier,
          });
        }
      } else {
        const parsedPrice = parseNumericString(trimmedPrice);
        if (!parsedPrice.valid) {
          pushIssue({
            ruleId: 'PRICE_INVALID_FORMAT',
            name: parsedPrice.cleanedSuggestion ? 'Price contains currency formatting' : 'Non-numeric price',
            description: parsedPrice.cleanedSuggestion
              ? `Price "${trimmedPrice}" includes currency symbols or thousand separators.`
              : `Price "${trimmedPrice}" is not a valid number.`,
            severity: 'error',
            category: 'pricing',
            rowNumber,
            rowIndex,
            column: colPrice,
            originalValue: rawPrice,
            suggestedValue: parsedPrice.cleanedSuggestion,
            isSafeBulkFix: Boolean(parsedPrice.cleanedSuggestion),
            whyItMatters: 'Ecommerce CSV importers require plain decimal numbers without currency symbols.',
            productIdentifier,
          });
        } else if (parsedPrice.value !== null) {
          if (parsedPrice.value < 0) {
            pushIssue({
              ruleId: 'PRICE_NEGATIVE',
              name: 'Negative price',
              description: `Price (${parsedPrice.value}) cannot be negative.`,
              severity: 'error',
              category: 'pricing',
              rowNumber,
              rowIndex,
              column: colPrice,
              originalValue: rawPrice,
              whyItMatters: 'Negative prices are rejected by payment processors and store platforms.',
              productIdentifier,
            });
          } else {
            if (parsedPrice.value === 0) {
              if (!settings.allowZeroPrice) {
                pushIssue({
                  ruleId: 'PRICE_ZERO_REVIEW',
                  name: 'Zero price needs manual review',
                  description: 'Price is set to 0. Verify whether this item is intentionally free.',
                  severity: 'warning',
                  category: 'pricing',
                  rowNumber,
                  rowIndex,
                  column: colPrice,
                  originalValue: rawPrice,
                  whyItMatters: 'Accidental $0.00 listings allow customers to check out items for free.',
                  productIdentifier,
                });
              }
            } else if (
              settings.minPriceThreshold > 0 &&
              parsedPrice.value < settings.minPriceThreshold
            ) {
              pushIssue({
                ruleId: 'PRICE_BELOW_MIN_THRESHOLD',
                name: 'Price below minimum threshold',
                description: `Price (${parsedPrice.value}) is below the configured minimum threshold of ${settings.minPriceThreshold}.`,
                severity: 'warning',
                category: 'pricing',
                rowNumber,
                rowIndex,
                column: colPrice,
                originalValue: rawPrice,
                whyItMatters: 'Prices below your catalog floor often indicate missing digits or accidental markdown errors.',
                productIdentifier,
              });
            } else if (
              settings.highPriceWarningThreshold > 0 &&
              parsedPrice.value >= settings.highPriceWarningThreshold
            ) {
              pushIssue({
                ruleId: 'PRICE_OUTLIER_HIGH',
                name: 'Unusually high price',
                description: `Price (${parsedPrice.value}) meets or exceeds the configured threshold of ${settings.highPriceWarningThreshold.toLocaleString()} and should be verified.`,
                severity: 'warning',
                category: 'pricing',
                rowNumber,
                rowIndex,
                column: colPrice,
                originalValue: rawPrice,
                whyItMatters: 'Decimal-point typos (e.g. 4999 instead of 49.99) cause lost conversions.',
                productIdentifier,
              });
            }

            // Decimal formatting check (e.g., .99 -> 0.99, 49.9 -> 49.90)
            if (parsedPrice.leadingZeroAdded && parsedPrice.cleanedSuggestion) {
              pushIssue({
                ruleId: 'PRICE_DECIMAL_FORMAT',
                name: 'Missing leading zero on decimal price',
                description: `Price "${trimmedPrice}" omits the leading zero before the decimal point.`,
                severity: 'notice',
                category: 'pricing',
                rowNumber,
                rowIndex,
                column: colPrice,
                originalValue: rawPrice,
                suggestedValue: parsedPrice.cleanedSuggestion,
                isSafeBulkFix: true,
                whyItMatters: 'Formatting decimals with a leading zero (e.g. 0.99) prevents parsing ambiguity across importers.',
                productIdentifier,
              });
            } else if (settings.checkDecimalPlaces) {
              if (/^\d+\.\d$/.test(trimmedPrice)) {
                pushIssue({
                  ruleId: 'PRICE_DECIMAL_FORMAT',
                  name: 'Single-digit decimal price',
                  description: `Price "${trimmedPrice}" has 1 decimal digit instead of 2.`,
                  severity: 'notice',
                  category: 'pricing',
                  rowNumber,
                  rowIndex,
                  column: colPrice,
                  originalValue: rawPrice,
                  suggestedValue: `${trimmedPrice}0`,
                  isSafeBulkFix: true,
                  whyItMatters: 'Standardizing prices to two decimal places improves spreadsheet consistency.',
                  productIdentifier,
                });
              } else if (/^\d+\.\d{3,}$/.test(trimmedPrice)) {
                pushIssue({
                  ruleId: 'PRICE_EXCESS_DECIMALS',
                  name: 'More than two decimal places',
                  description: `Price "${trimmedPrice}" has more than two decimal digits.`,
                  severity: 'warning',
                  category: 'pricing',
                  rowNumber,
                  rowIndex,
                  column: colPrice,
                  originalValue: rawPrice,
                  whyItMatters: 'Currencies with two minor units may round unexpectedly during import.',
                  productIdentifier,
                });
              }
            }
          }

          // Compare-at price check
          if (colCompareAt) {
            const rawCompare = row[colCompareAt] ?? '';
            const trimmedCompare = rawCompare.trim();
            if (trimmedCompare !== '') {
              const parsedCompare = parseNumericString(trimmedCompare);
              if (!parsedCompare.valid) {
                pushIssue({
                  ruleId: 'COMPARE_PRICE_INVALID',
                  name: 'Invalid compare-at price',
                  description: `Compare-at price "${trimmedCompare}" is not a valid plain number.`,
                  severity: 'error',
                  category: 'pricing',
                  rowNumber,
                  rowIndex,
                  column: colCompareAt,
                  originalValue: rawCompare,
                  suggestedValue: parsedCompare.cleanedSuggestion,
                  isSafeBulkFix: Boolean(parsedCompare.cleanedSuggestion),
                  whyItMatters: 'Non-numeric compare-at prices fail import validation.',
                  productIdentifier,
                });
              } else if (parsedCompare.value !== null) {
                if (parsedCompare.value < 0) {
                  pushIssue({
                    ruleId: 'COMPARE_PRICE_NEGATIVE',
                    name: 'Negative compare-at price',
                    description: `Compare-at price (${parsedCompare.value}) cannot be negative.`,
                    severity: 'error',
                    category: 'pricing',
                    rowNumber,
                    rowIndex,
                    column: colCompareAt,
                    originalValue: rawCompare,
                    whyItMatters: 'Negative compare-at prices break storefront discount calculations.',
                    productIdentifier,
                  });
                } else if (
                  settings.enforceCompareAtHigher &&
                  parsedCompare.value <= parsedPrice.value
                ) {
                  pushIssue({
                    ruleId: 'COMPARE_PRICE_LOWER',
                    name: 'Compare-at price not higher than price',
                    description: `Compare-at price (${parsedCompare.value}) is less than or equal to selling price (${parsedPrice.value}).`,
                    severity: 'warning',
                    category: 'pricing',
                    rowNumber,
                    rowIndex,
                    column: colCompareAt,
                    originalValue: rawCompare,
                    whyItMatters: 'Shopify and WooCommerce ignore or hide sale badges when compare-at price is not strictly higher than selling price.',
                    productIdentifier,
                  });
                }
              }
            }
          }
        }
      }
    }

    // --- D. INVENTORY VALIDATION ---
    if (colInventory && !isShopifyImageOnlyRow) {
      const rawInv = row[colInventory] ?? '';
      const trimmedInv = rawInv.trim();
      const invTracked =
        profile !== 'shopify' ||
        !colInvTracker ||
        (row[colInvTracker] ?? '').trim() !== '';

      if (trimmedInv === '') {
        if (invTracked) {
          pushIssue({
            ruleId: 'INV_MISSING',
            name: 'Missing inventory quantity',
            description: 'Inventory quantity is empty.',
            severity: 'warning',
            category: 'inventory',
            rowNumber,
            rowIndex,
            column: colInventory,
            originalValue: rawInv,
            whyItMatters: 'Blank inventory quantities may import as 0 (out of stock) or disable tracking unexpectedly.',
            productIdentifier,
          });
        }
      } else if (!/^-?\d+$/.test(trimmedInv)) {
        pushIssue({
          ruleId: 'INV_INVALID_TYPE',
          name: 'Invalid inventory quantity',
          description: `Inventory value "${trimmedInv}" must be a whole integer.`,
          severity: 'error',
          category: 'inventory',
          rowNumber,
          rowIndex,
          column: colInventory,
          originalValue: rawInv,
          whyItMatters: 'Fractional or non-numeric stock quantities are rejected by store inventory systems.',
          productIdentifier,
        });
      } else {
        const qty = Number(trimmedInv);
        const policy = colInvPolicy ? (row[colInvPolicy] ?? '').trim().toLowerCase() : 'deny';
        const allowNegativeInShopify = profile === 'shopify' && policy === 'continue';
        if (qty < 0 && !allowNegativeInShopify && !settings.allowNegativeInventory) {
          pushIssue({
            ruleId: 'INV_NEGATIVE',
            name: 'Negative inventory quantity',
            description: `Inventory quantity (${qty}) is negative${profile === 'shopify' ? ' while inventory policy is not "continue"' : ''}.`,
            severity: 'error',
            category: 'inventory',
            rowNumber,
            rowIndex,
            column: colInventory,
            originalValue: rawInv,
            whyItMatters: 'Negative stock counts cause overselling or import rejection when backorders are disabled.',
            productIdentifier,
          });
        }
      }
    }

    // --- E. IMAGE VALIDATION ---
    if (colImage) {
      const rawImg = row[colImage] ?? '';
      const trimmedImg = rawImg.trim();
      if (trimmedImg === '') {
        if (settings.requireImageUrl && isShopifyPrimaryRow) {
          pushIssue({
            ruleId: 'IMG_MISSING',
            name: 'Missing image URL',
            description: 'Primary product row has no image URL.',
            severity: 'warning',
            category: 'images',
            rowNumber,
            rowIndex,
            column: colImage,
            originalValue: rawImg,
            whyItMatters: 'Products without images look broken in storefront grids and fail channel feed approvals.',
            productIdentifier,
          });
        }
      } else {
        const hasSpaces = /\s/.test(trimmedImg);
        const urlCheck = hasSpaces ? { success: false as const } : httpUrlSchema.safeParse(trimmedImg);
        let parsedUrl: URL | null = null;
        if (urlCheck.success) {
          try {
            parsedUrl = new URL(trimmedImg);
          } catch {
            parsedUrl = null;
          }
        }
        const hasValidHost =
          parsedUrl !== null &&
          parsedUrl.hostname !== '' &&
          (parsedUrl.hostname === 'localhost' || parsedUrl.hostname.includes('.'));

        if (!urlCheck.success || !parsedUrl) {
          pushIssue({
            ruleId: 'IMG_MALFORMED_URL',
            name: 'Malformed image URL',
            description: `"${trimmedImg}" is not a valid absolute URL.`,
            severity: 'error',
            category: 'images',
            rowNumber,
            rowIndex,
            column: colImage,
            originalValue: rawImg,
            whyItMatters: 'Relative paths, unencoded spaces, or malformed URLs cannot be downloaded by ecommerce platforms during CSV import.',
            productIdentifier,
          });
        } else if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
          pushIssue({
            ruleId: 'IMG_UNSUPPORTED_PROTOCOL',
            name: 'Unsupported image URL protocol',
            description: `Protocol "${parsedUrl.protocol}" is not supported for product image imports.`,
            severity: 'error',
            category: 'images',
            rowNumber,
            rowIndex,
            column: colImage,
            originalValue: rawImg,
            whyItMatters: 'Store importers require public HTTP or HTTPS image URLs.',
            productIdentifier,
          });
        } else if (!hasValidHost) {
          pushIssue({
            ruleId: 'IMG_MALFORMED_URL',
            name: 'Malformed image URL',
            description: `"${trimmedImg}" does not include a valid public domain name.`,
            severity: 'error',
            category: 'images',
            rowNumber,
            rowIndex,
            column: colImage,
            originalValue: rawImg,
            whyItMatters: 'Incomplete hostnames cannot be fetched by ecommerce storefronts during import.',
            productIdentifier,
          });
        } else if (parsedUrl.protocol === 'http:') {
          pushIssue({
            ruleId: 'IMG_INSECURE_HTTP',
            name: 'Non-HTTPS image URL',
            description: 'Image URL uses unencrypted http:// instead of https://.',
            severity: 'warning',
            category: 'images',
            rowNumber,
            rowIndex,
            column: colImage,
            originalValue: rawImg,
            suggestedValue: `https://${trimmedImg.slice(7)}`,
            isSafeBulkFix: false, // Server might not support HTTPS, so keep reviewable rather than blind bulk rewrite!
            whyItMatters: 'HTTP image links can trigger mixed-content warnings or fail strict marketplace imports (Note: URL reachability is not verified offline).',
            productIdentifier,
          });
        }
      }
    }

    // --- F. PRODUCT CONTENT VALIDATION ---
    if (isShopifyPrimaryRow) {
      if (colTitle && trimmedTitle !== '') {
        const titleCharCount = [...trimmedTitle].length;
        if (settings.minTitleLength > 0 && titleCharCount < settings.minTitleLength) {
          pushIssue({
            ruleId: 'CONTENT_SHORT_TITLE',
            name: 'Extremely short product title',
            description: `Title "${trimmedTitle}" is ${titleCharCount} characters (minimum configured: ${settings.minTitleLength}).`,
            severity: 'warning',
            category: 'content',
            rowNumber,
            rowIndex,
            column: colTitle,
            originalValue: rawTitle,
            whyItMatters: 'Very short titles reduce search discoverability and confuse shoppers.',
            productIdentifier,
          });
        } else if (settings.maxTitleLength > 0 && titleCharCount > settings.maxTitleLength) {
          pushIssue({
            ruleId: 'CONTENT_LONG_TITLE',
            name: 'Excessively long product title',
            description: `Title is ${titleCharCount} characters (maximum configured: ${settings.maxTitleLength} characters).`,
            severity: 'warning',
            category: 'content',
            rowNumber,
            rowIndex,
            column: colTitle,
            originalValue: rawTitle,
            whyItMatters: 'Long titles truncate in search results, mobile product cards, and marketplace feeds.',
            productIdentifier,
          });
        }
      }

      if (settings.requireDescription && colDescription && (row[colDescription] ?? '').trim() === '') {
        pushIssue({
          ruleId: 'CONTENT_EMPTY_DESCRIPTION',
          name: 'Empty product description',
          description: 'Product description is blank on a primary product row.',
          severity: 'warning',
          category: 'content',
          rowNumber,
          rowIndex,
          column: colDescription,
          originalValue: row[colDescription] ?? '',
          whyItMatters: 'Blank descriptions hurt conversion rates and organic search indexing.',
          productIdentifier,
        });
      }

      if (settings.requireVendor && colVendor && (row[colVendor] ?? '').trim() === '') {
        pushIssue({
          ruleId: 'CONTENT_MISSING_VENDOR',
          name: 'Missing vendor information',
          description: 'Vendor / brand field is blank.',
          severity: 'warning',
          category: 'content',
          rowNumber,
          rowIndex,
          column: colVendor,
          originalValue: row[colVendor] ?? '',
          whyItMatters: 'Automated storefront collections and brand filters often depend on Vendor values.',
          productIdentifier,
        });
      }

      if (colType && (row[colType] ?? '').trim() === '') {
        pushIssue({
          ruleId: 'CONTENT_MISSING_TYPE',
          name: 'Missing product type or category',
          description: 'Product type/category field is blank.',
          severity: 'notice',
          category: 'content',
          rowNumber,
          rowIndex,
          column: colType,
          originalValue: row[colType] ?? '',
          whyItMatters: 'Product type helps organize tax overrides, collection rules, and analytics.',
          productIdentifier,
        });
      }

      if (colTags && (row[colTags] ?? '').trim() === '') {
        pushIssue({
          ruleId: 'CONTENT_MISSING_TAGS',
          name: 'Missing product tags',
          description: 'Tags field is blank.',
          severity: 'notice',
          category: 'content',
          rowNumber,
          rowIndex,
          column: colTags,
          originalValue: row[colTags] ?? '',
          whyItMatters: 'Tags power storefront faceted filtering and smart collections.',
          productIdentifier,
        });
      }
    }

    // --- SHOPIFY SPECIFIC VARIANT & FIELD RULES ---
    if (profile === 'shopify') {
      for (const boolColName of SHOPIFY_BOOLEAN_COLUMNS) {
        const actualCol = findExactColumn(headers, boolColName);
        if (!actualCol) continue;
        const val = (row[actualCol] ?? '').trim();
        if (val === '') continue;
        const upper = val.toUpperCase();
        if (upper !== 'TRUE' && upper !== 'FALSE') {
          const suggested =
            upper === 'YES' || upper === '1'
              ? 'TRUE'
              : upper === 'NO' || upper === '0'
              ? 'FALSE'
              : undefined;
          pushIssue({
            ruleId: 'SHOPIFY_BOOLEAN_FORMAT',
            name: 'Non-standard Shopify boolean value',
            description: `Column "${actualCol}" has "${val}" instead of TRUE or FALSE.`,
            severity: 'warning',
            category: 'shopify',
            rowNumber,
            rowIndex,
            column: actualCol,
            originalValue: row[actualCol] ?? '',
            suggestedValue: suggested,
            isSafeBulkFix: Boolean(suggested),
            whyItMatters: 'Shopify expects TRUE or FALSE for boolean columns such as Published and Variant Taxable.',
            productIdentifier,
          });
        } else if (val !== upper) {
          pushIssue({
            ruleId: 'SHOPIFY_BOOLEAN_CASING',
            name: 'Inconsistent boolean capitalization',
            description: `Value "${val}" in "${actualCol}" uses lowercase/mixed case.`,
            severity: 'notice',
            category: 'formatting',
            rowNumber,
            rowIndex,
            column: actualCol,
            originalValue: row[actualCol] ?? '',
            suggestedValue: upper,
            isSafeBulkFix: true,
            whyItMatters: 'Consistent TRUE/FALSE casing avoids parser mismatches across spreadsheet tools.',
            productIdentifier,
          });
        }
      }

      if (colInvPolicy && !isShopifyImageOnlyRow) {
        const policyVal = (row[colInvPolicy] ?? '').trim();
        if (policyVal !== '' && policyVal !== 'deny' && policyVal !== 'continue') {
          const lower = policyVal.toLowerCase();
          pushIssue({
            ruleId: 'SHOPIFY_INV_POLICY',
            name: 'Invalid Shopify inventory policy',
            description: `Variant Inventory Policy "${policyVal}" must be "deny" or "continue".`,
            severity: 'error',
            category: 'shopify',
            rowNumber,
            rowIndex,
            column: colInvPolicy,
            originalValue: row[colInvPolicy] ?? '',
            suggestedValue: lower === 'deny' || lower === 'continue' ? lower : undefined,
            isSafeBulkFix: lower === 'deny' || lower === 'continue',
            whyItMatters: 'Shopify rejects variant rows with unrecognized inventory policies.',
            productIdentifier,
          });
        }
      }

      if (colGrams && !isShopifyImageOnlyRow) {
        const gramsVal = (row[colGrams] ?? '').trim();
        if (gramsVal !== '' && (!/^\d+(\.\d+)?$/.test(gramsVal) || Number(gramsVal) < 0)) {
          pushIssue({
            ruleId: 'SHOPIFY_GRAMS_INVALID',
            name: 'Invalid variant weight (grams)',
            description: `Variant Grams "${gramsVal}" must be a non-negative number.`,
            severity: 'error',
            category: 'shopify',
            rowNumber,
            rowIndex,
            column: colGrams,
            originalValue: row[colGrams] ?? '',
            whyItMatters: 'Shipping rate calculators require valid numeric weights in grams.',
            productIdentifier,
          });
        }
      }

      if (colImgPos) {
        const posVal = (row[colImgPos] ?? '').trim();
        if (posVal !== '' && (!/^\d+$/.test(posVal) || Number(posVal) < 1)) {
          pushIssue({
            ruleId: 'SHOPIFY_IMAGE_POSITION',
            name: 'Invalid Shopify image position',
            description: `Image Position "${posVal}" must be a positive integer starting at 1.`,
            severity: 'error',
            category: 'shopify',
            rowNumber,
            rowIndex,
            column: colImgPos,
            originalValue: row[colImgPos] ?? '',
            whyItMatters: 'Shopify sorts product gallery images using 1-based positive integers.',
            productIdentifier,
          });
        }
      }

      // Track duplicate variant option combinations within the same Handle
      if (normHandle && !isShopifyImageOnlyRow) {
        const opt1 = colOpt1Val ? (row[colOpt1Val] ?? '').trim().toLowerCase() : '';
        const opt2 = colOpt2Val ? (row[colOpt2Val] ?? '').trim().toLowerCase() : '';
        const opt3 = colOpt3Val ? (row[colOpt3Val] ?? '').trim().toLowerCase() : '';
        if (opt1 || opt2 || opt3) {
          const comboKey = `${normHandle}::${opt1}::${opt2}::${opt3}`;
          const list = shopifyVariantKeys.get(comboKey) ?? [];
          list.push(rowNumber);
          shopifyVariantKeys.set(comboKey, list);
        }
      }

      if (isShopifyPrimaryRow && colOpt1Name && colOpt1Val) {
        const n1 = (row[colOpt1Name] ?? '').trim();
        const v1 = (row[colOpt1Val] ?? '').trim();
        if (n1 !== '' && v1 === '') {
          pushIssue({
            ruleId: 'SHOPIFY_OPTION_MISSING_VALUE',
            name: 'Option name set without Option1 Value',
            description: `Option1 Name "${n1}" is defined, but Option1 Value is blank.`,
            severity: 'error',
            category: 'shopify',
            rowNumber,
            rowIndex,
            column: colOpt1Val,
            originalValue: row[colOpt1Val] ?? '',
            whyItMatters: 'Shopify requires a matching Option1 Value whenever Option1 Name is specified.',
            productIdentifier,
          });
        }
      }
    }
  }

  // --- B. DUPLICATE DETECTION ---
  // 1. Duplicate SKUs
  let duplicateSkuFound = false;
  for (const [normSku, rowNums] of skuOccurrences.entries()) {
    if (rowNums.length > 1) {
      duplicateSkuFound = true;
      for (const rowNum of rowNums) {
        const rowIndex = rowNum - 2;
        pushIssue({
          ruleId: 'DUP_SKU',
          name: 'Duplicate SKU',
          description: `SKU "${rows[rowIndex][colSku!]?.trim() || normSku}" appears in ${rowNums.length} rows (${rowNums.join(', ')}).`,
          severity: 'error',
          category: 'duplicates',
          rowNumber: rowNum,
          rowIndex,
          column: colSku!,
          originalValue: rows[rowIndex][colSku!] ?? '',
          whyItMatters: 'Duplicate SKUs break warehouse inventory syncing, 3PL routing, and order reporting.',
          productIdentifier: (colTitle ? rows[rowIndex][colTitle!]?.trim() : '') || normSku,
        });
      }
    }
  }
  if (colSku && !duplicateSkuFound) passedChecks += 1;

  // 2. Duplicate Handles
  // Standard profile: every repeated handle is a duplicate-handle error.
  // Shopify profile: repeated handles are valid ONLY when contiguous AND representing true variant rows
  // (blank Title + option values, or image-only gallery rows). Repeated handles without variant/image semantics
  // or non-contiguous groups are flagged properly.
  let duplicateHandleFound = false;
  for (const [normHandle, rowNums] of handleOccurrences.entries()) {
    if (rowNums.length > 1) {
      if (profile === 'standard') {
        duplicateHandleFound = true;
        for (const rowNum of rowNums) {
          const rowIndex = rowNum - 2;
          pushIssue({
            ruleId: 'DUP_HANDLE',
            name: 'Duplicate product handle',
            description: `Handle "${normHandle}" appears in multiple rows (${rowNums.join(', ')}).`,
            severity: 'error',
            category: 'duplicates',
            rowNumber: rowNum,
            rowIndex,
            column: colHandle!,
            originalValue: rows[rowIndex][colHandle!] ?? '',
            whyItMatters: 'Duplicate handles overwrite earlier products or cause URL slug collisions during import.',
            productIdentifier: normHandle,
          });
        }
      } else {
        // Shopify: check contiguous grouping AND whether continuation rows are legitimate variants/gallery images
        let nonContiguous = false;
        for (let idx = 1; idx < rowNums.length; idx++) {
          if (rowNums[idx] !== rowNums[idx - 1] + 1) {
            nonContiguous = true;
            break;
          }
        }
        if (nonContiguous) {
          duplicateHandleFound = true;
          for (const rowNum of rowNums) {
            const rowIndex = rowNum - 2;
            pushIssue({
              ruleId: 'SHOPIFY_NONCONTIGUOUS_HANDLE',
              name: 'Non-contiguous Shopify handle rows',
              description: `Rows for Handle "${normHandle}" are separated (rows ${rowNums.join(', ')}).`,
              severity: 'warning',
              category: 'shopify',
              rowNumber: rowNum,
              rowIndex,
              column: colHandle!,
              originalValue: rows[rowIndex][colHandle!] ?? '',
              whyItMatters: 'Shopify expects all variant and image rows sharing a Handle to be grouped together sequentially.',
              productIdentifier: normHandle,
            });
          }
        }

        // Detect non-variant duplicate product handle collisions in Shopify mode:
        // e.g., when continuation rows define no Option values and are not image-only gallery rows
        const conflictingRows = rowNums.slice(1).filter((rowNum) => {
          const r = rows[rowNum - 2];
          const hasAnyOptionValue =
            (colOpt1Val ? (r[colOpt1Val] ?? '').trim() !== '' : false) ||
            (colOpt2Val ? (r[colOpt2Val] ?? '').trim() !== '' : false) ||
            (colOpt3Val ? (r[colOpt3Val] ?? '').trim() !== '' : false);
          const isImgOnly =
            (colPrice ? (r[colPrice] ?? '').trim() === '' : true) &&
            (colSku ? (r[colSku] ?? '').trim() === '' : true) &&
            !hasAnyOptionValue &&
            (colImage ? (r[colImage] ?? '').trim() !== '' : false);
          return !hasAnyOptionValue && !isImgOnly;
        });

        if (conflictingRows.length > 0) {
          duplicateHandleFound = true;
          const affectedRows = [rowNums[0], ...conflictingRows];
          for (const rowNum of affectedRows) {
            const rowIndex = rowNum - 2;
            pushIssue({
              ruleId: 'DUP_HANDLE',
              name: 'Duplicate product handle',
              description: `Handle "${normHandle}" repeats across standalone product rows (${affectedRows.join(', ')}) without Shopify variant options or image-only gallery structure.`,
              severity: 'error',
              category: 'duplicates',
              rowNumber: rowNum,
              rowIndex,
              column: colHandle!,
              originalValue: rows[rowIndex][colHandle!] ?? '',
              whyItMatters: 'Without Option values to distinguish variants, Shopify overwrites the earlier product instead of creating separate products.',
              productIdentifier: normHandle,
            });
          }
        }
      }
    }
  }
  if (colHandle && !duplicateHandleFound) passedChecks += 1;

  // 3. Shopify duplicate variant option combinations
  if (profile === 'shopify') {
    let dupVariantCombo = false;
    for (const [comboKey, rowNums] of shopifyVariantKeys.entries()) {
      if (rowNums.length > 1) {
        dupVariantCombo = true;
        const [handlePart] = comboKey.split('::');
        for (const rowNum of rowNums) {
          const rowIndex = rowNum - 2;
          pushIssue({
            ruleId: 'SHOPIFY_DUP_VARIANT_OPTIONS',
            name: 'Duplicate variant option combination',
            description: `Handle "${handlePart}" has identical option values on rows ${rowNums.join(', ')}.`,
            severity: 'error',
            category: 'duplicates',
            rowNumber: rowNum,
            rowIndex,
            column: colOpt1Val || 'Option1 Value',
            originalValue: colOpt1Val ? rows[rowIndex][colOpt1Val] ?? '' : '',
            whyItMatters: 'Shopify rejects products that define two variants with the exact same option values.',
            productIdentifier: handlePart,
          });
        }
      }
    }
    if (!dupVariantCombo) passedChecks += 1;
  }

  // 4. Duplicate Identifiers
  if (colId) {
    let dupIdFound = false;
    for (const [normId, rowNums] of idOccurrences.entries()) {
      if (rowNums.length > 1) {
        dupIdFound = true;
        for (const rowNum of rowNums) {
          const rowIndex = rowNum - 2;
          pushIssue({
            ruleId: 'DUP_IDENTIFIER',
            name: 'Duplicate product ID',
            description: `Identifier "${normId}" appears in rows ${rowNums.join(', ')}.`,
            severity: 'error',
            category: 'duplicates',
            rowNumber: rowNum,
            rowIndex,
            column: colId,
            originalValue: rows[rowIndex][colId] ?? '',
            whyItMatters: 'Duplicate primary identifiers corrupt product updates and cause record overwrites.',
            productIdentifier: normId,
          });
        }
      }
    }
    if (!dupIdFound) passedChecks += 1;
  }

  // 5. Repeated identical records
  let exactDupFound = false;
  for (const [, rowNums] of recordFingerprints.entries()) {
    if (rowNums.length > 1) {
      exactDupFound = true;
      for (const rowNum of rowNums.slice(1)) {
        const rowIndex = rowNum - 2;
        pushIssue({
          ruleId: 'DUP_EXACT_ROW',
          name: 'Repeated identical product record',
          description: `Row ${rowNum} is an exact duplicate of row ${rowNums[0]}.`,
          severity: 'error',
          category: 'duplicates',
          rowNumber: rowNum,
          rowIndex,
          column: headers[0] || 'Row',
          originalValue: `Matches row ${rowNums[0]}`,
          whyItMatters: 'Exact duplicate rows inflate variant counts or trigger import failures.',
          productIdentifier: (colTitle ? rows[rowIndex][colTitle]?.trim() : '') || `Row ${rowNum}`,
        });
      }
    }
  }
  if (!exactDupFound) passedChecks += 1;

  // 6. Duplicate image URLs across different products
  if (colImage) {
    let dupImgFound = false;
    for (const [imgUrl, owners] of imageOwners.entries()) {
      if (owners.size > 1) {
        dupImgFound = true;
        for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
          if ((rows[rowIndex][colImage] ?? '').trim() === imgUrl) {
            pushIssue({
              ruleId: 'IMG_DUPLICATE_URL',
              name: 'Image URL reused across multiple products',
              description: `Image URL is shared by ${owners.size} distinct products.`,
              severity: 'warning',
              category: 'images',
              rowNumber: rowIndex + 2,
              rowIndex,
              column: colImage,
              originalValue: imgUrl,
              whyItMatters: 'Reusing identical image URLs across unrelated products often signals a copy-paste error in the catalog.',
              productIdentifier: (colTitle ? rows[rowIndex][colTitle!]?.trim() : '') || `Row ${rowIndex + 2}`,
            });
          }
        }
      }
    }
    if (!dupImgFound) passedChecks += 1;
  }

  // --- G. INCONSISTENT VENDOR CASING & DATE FORMATS ---
  if (colVendor) {
    let casingIssue = false;
    for (const [, variants] of vendorCasingMap.entries()) {
      if (variants.size > 1) {
        casingIssue = true;
        const canonical = Array.from(variants)[0];
        for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
          const val = (rows[rowIndex][colVendor] ?? '').trim();
          if (val && variants.has(val) && val !== canonical) {
            pushIssue({
              ruleId: 'FMT_VENDOR_CASING',
              name: 'Inconsistent vendor capitalization',
              description: `Vendor "${val}" differs in capitalization from "${canonical}".`,
              severity: 'notice',
              category: 'formatting',
              rowNumber: rowIndex + 2,
              rowIndex,
              column: colVendor,
              originalValue: rows[rowIndex][colVendor] ?? '',
              suggestedValue: canonical,
              isSafeBulkFix: true,
              whyItMatters: 'Mixed vendor capitalization creates duplicate brand facets in storefront filters.',
              productIdentifier: (colTitle ? rows[rowIndex][colTitle!]?.trim() : '') || val,
            });
          }
        }
      }
    }
    if (!casingIssue) passedChecks += 1;
  }

  if (colDate && dateFormatsSeen.size > 1) {
    for (const [fmt, rowList] of dateFormatsSeen.entries()) {
      if (fmt !== 'iso') {
        for (const rStr of rowList) {
          const rowNumber = Number(rStr);
          const rowIndex = rowNumber - 2;
          const orig = rows[rowIndex][colDate] ?? '';
          const slashMatch = orig.trim().match(/^(\d{4})\/(\d{2})\/(\d{2})$/);
          const suggested = slashMatch ? `${slashMatch[1]}-${slashMatch[2]}-${slashMatch[3]}` : undefined;
          pushIssue({
            ruleId: 'FMT_DATE_INCONSISTENT',
            name: 'Inconsistent date format',
            description: `Date "${orig}" uses a different format from ISO YYYY-MM-DD used elsewhere in the sheet.`,
            severity: 'warning',
            category: 'formatting',
            rowNumber,
            rowIndex,
            column: colDate,
            originalValue: orig,
            suggestedValue: suggested,
            isSafeBulkFix: Boolean(suggested),
            whyItMatters: 'Mixed date formats (MM/DD/YYYY vs YYYY-MM-DD) cause month/day swaps during spreadsheet imports.',
            productIdentifier: (colTitle ? rows[rowIndex][colTitle!]?.trim() : '') || `Row ${rowNumber}`,
          });
        }
      }
    }
  } else if (colDate) {
    passedChecks += 1;
  }

  // Sort issues by severity weight then rowNumber
  const severityRank: Record<IssueSeverity, number> = {
    error: 0,
    warning: 1,
    notice: 2,
  };
  issues.sort((a, b) => {
    if (severityRank[a.severity] !== severityRank[b.severity]) {
      return severityRank[a.severity] - severityRank[b.severity];
    }
    return a.rowNumber - b.rowNumber;
  });

  // Compute row-level statuses
  const rowStatuses: Record<number, 'error' | 'warning' | 'notice' | 'clean'> = {};
  for (let i = 0; i < rows.length; i++) {
    rowStatuses[i] = 'clean';
  }
  for (const iss of issues) {
    if (iss.rowIndex >= 0) {
      const current = rowStatuses[iss.rowIndex] ?? 'clean';
      if (iss.severity === 'error') {
        rowStatuses[iss.rowIndex] = 'error';
      } else if (iss.severity === 'warning' && current !== 'error') {
        rowStatuses[iss.rowIndex] = 'warning';
      } else if (iss.severity === 'notice' && current === 'clean') {
        rowStatuses[iss.rowIndex] = 'notice';
      }
    }
  }

  const totalErrors = issues.filter((i) => i.severity === 'error').length;
  const totalWarnings = issues.filter((i) => i.severity === 'warning').length;
  const totalNotices = issues.filter((i) => i.severity === 'notice').length;
  const cleanRows = Object.values(rowStatuses).filter((s) => s === 'clean').length;

  // Baseline check categories evaluated across rows without issues
  const checkCategories: IssueCategory[] = [
    'required',
    'pricing',
    'inventory',
    'images',
    'content',
    'formatting',
  ];
  for (const cat of checkCategories) {
    if (!issues.some((i) => i.category === cat)) {
      passedChecks += 1;
    }
  }

  const summary: ValidationSummary = {
    totalRows: rows.length,
    totalColumns: headers.filter((h) => !h.startsWith('__extra_col_')).length,
    totalErrors,
    totalWarnings,
    totalNotices,
    passedChecks,
    cleanRows,
    overallStatus: totalErrors > 0 ? 'fail' : totalWarnings > 0 ? 'warnings' : 'pass',
    profile,
    analyzedAt: new Date().toISOString(),
  };

  return {
    summary,
    issues,
    rowStatuses,
  };
}
