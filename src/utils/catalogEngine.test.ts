import { describe, expect, it } from 'vitest';
import {
  decodeUtf8Buffer,
  parseCsvText,
  validateCsvFileMetadata,
} from './csvParser';
import { validateCatalog } from './validationEngine';
import {
  acceptIssueSuggestion,
  applyBulkSafeFixes,
  createCatalogSession,
  rejectIssueSuggestion,
  resetAllChanges,
  revalidateSession,
  undoLastChange,
} from './correctionEngine';
import {
  buildCsvString,
  exportCorrectedCsvContent,
  exportErrorReportCsvContent,
  sanitizeFormulaCell,
} from './csvExporter';
import { DEFAULT_VALIDATION_SETTINGS } from '../types/catalog';
import { SAMPLE_CATALOG_PRESETS } from '../data/sampleCsvs';
import {
  buildEnhanceProductPrompt,
  enhanceProductRequestSchema,
} from '../../server';

describe('CatalogGuard CSV Parser & Metadata Validation', () => {
  it('accepts valid CSV upload metadata and parses valid rows cleanly', () => {
    const check = validateCsvFileMetadata({
      name: 'spring-catalog.csv',
      size: 2048,
      type: 'text/csv',
    });
    expect(check.valid).toBe(true);

    const csv = [
      'handle,title,sku,price,inventory_qty,vendor,product_type,tags,image_url,description',
      'ceramic-mug,Ceramic Coffee Mug,MUG-100,24.00,15,Northwind,Drinkware,"mug, ceramic",https://cdn.example.com/mug.jpg,"Hand-thrown stoneware mug."',
    ].join('\n');

    const parsed = parseCsvText(csv, { fileName: 'spring-catalog.csv' });
    expect(parsed.rows.length).toBe(1);
    expect(parsed.headers.length).toBe(10);
    expect(parsed.parseErrors.length).toBe(0);

    const report = validateCatalog({
      headers: parsed.headers,
      rows: parsed.rows,
      profile: 'standard',
      duplicateHeaders: parsed.duplicateHeaders,
      inconsistentRows: parsed.inconsistentRows,
      parseErrors: parsed.parseErrors,
    });
    expect(report.summary.totalErrors).toBe(0);
    expect(report.summary.totalWarnings).toBe(0);
    expect(report.summary.overallStatus).toBe('pass');
  });

  it('rejects empty files and empty CSV text', () => {
    const emptyMeta = validateCsvFileMetadata({
      name: 'empty.csv',
      size: 0,
      type: 'text/csv',
    });
    expect(emptyMeta.valid).toBe(false);
    expect(emptyMeta.error).toMatch(/empty/i);

    expect(() => parseCsvText('   \n  ')).toThrow(/no readable data/i);
    expect(() => decodeUtf8Buffer(new ArrayBuffer(0))).toThrow(/empty/i);
  });

  it('detects malformed CSV quoting and inconsistent row lengths without discarding rows', () => {
    const malformed = [
      'handle,title,sku,price',
      'mug-1,"Unclosed quote title,MUG-1,19.99',
      'mug-2,Normal Mug,MUG-2,24.00,EXTRA_CELL',
    ].join('\n');

    const parsed = parseCsvText(malformed);
    expect(parsed.parseErrors.length > 0 || parsed.inconsistentRows.length > 0).toBe(true);
    expect(parsed.rows.length).toBeGreaterThanOrEqual(1);

    const report = validateCatalog({
      headers: parsed.headers,
      rows: parsed.rows,
      profile: 'standard',
      duplicateHeaders: parsed.duplicateHeaders,
      inconsistentRows: parsed.inconsistentRows,
      parseErrors: parsed.parseErrors,
    });
    expect(report.issues.some((i) => i.category === 'structure')).toBe(true);
  });

  it('handles Unicode data, commas inside quoted fields, and newlines inside quoted fields', () => {
    const csv = [
      'handle,title,sku,price,inventory_qty,vendor,product_type,tags,image_url,description',
      'cafe-press,"Café Press, 800ml — Brushed Steel",CAF-01,64.00,12,Nordic Brew,Kitchen,"café, press",https://cdn.example.com/press.jpg,"Line one feature.\nLine two with UTF-8: 日本語 & €uro note."',
    ].join('\n');

    const parsed = parseCsvText(csv);
    expect(parsed.rows.length).toBe(1);
    expect(parsed.rows[0].title).toBe('Café Press, 800ml — Brushed Steel');
    expect(parsed.rows[0].description).toContain('\nLine two with UTF-8: 日本語');

    const report = validateCatalog({
      headers: parsed.headers,
      rows: parsed.rows,
      profile: 'standard',
    });
    expect(report.summary.totalErrors).toBe(0);
  });
});

describe('CatalogGuard Validation Engine Rules', () => {
  it('detects duplicate SKUs, missing titles, invalid prices, invalid inventory, and duplicate handles', () => {
    const csv = [
      'handle,title,sku,price,compare_at_price,inventory_qty,image_url',
      'item-one,First Item,SKU-1,25.00,30.00,10,https://cdn.example.com/1.jpg',
      'item-one,,SKU-1,-12.50,10.00,abc,bad-url',
      'item-three,Third Item,SKU-3,notanumber,,2.5,https://cdn.example.com/3.jpg',
    ].join('\n');

    const parsed = parseCsvText(csv);
    const report = validateCatalog({
      headers: parsed.headers,
      rows: parsed.rows,
      profile: 'standard',
    });

    const ruleIds = new Set(report.issues.map((i) => i.ruleId));
    expect(ruleIds.has('DUP_SKU')).toBe(true);
    expect(ruleIds.has('DUP_HANDLE')).toBe(true);
    expect(ruleIds.has('REQ_MISSING_TITLE')).toBe(true);
    expect(ruleIds.has('PRICE_NEGATIVE')).toBe(true);
    expect(ruleIds.has('PRICE_INVALID_FORMAT')).toBe(true);
    expect(ruleIds.has('INV_INVALID_TYPE')).toBe(true);
    expect(ruleIds.has('IMG_MALFORMED_URL')).toBe(true);
  });

  it('supports Shopify product variants sharing the same Handle without false duplicate-handle errors', () => {
    const shopifyCsv = [
      'Handle,Title,Body (HTML),Vendor,Type,Tags,Published,Option1 Name,Option1 Value,Variant SKU,Variant Grams,Variant Inventory Qty,Variant Inventory Policy,Variant Price,Variant Compare At Price,Image Src,Image Position',
      'wool-beanie,Merino Wool Beanie,"<p>Warm knit beanie.</p>",Harbor,Accessories,"wool",TRUE,Color,Charcoal,BN-CHR,180,15,deny,34.00,42.00,https://cdn.example.com/beanie-1.jpg,1',
      'wool-beanie,,,,,,TRUE,Color,Navy,BN-NVY,180,22,deny,34.00,42.00,https://cdn.example.com/beanie-2.jpg,2',
      'wool-beanie,,,,,,,,,,,,,,,https://cdn.example.com/beanie-3.jpg,3',
    ].join('\n');

    const parsed = parseCsvText(shopifyCsv);
    const report = validateCatalog({
      headers: parsed.headers,
      rows: parsed.rows,
      profile: 'shopify',
    });

    expect(report.summary.totalErrors).toBe(0);
    expect(report.issues.some((i) => i.ruleId === 'DUP_HANDLE')).toBe(false);
    expect(report.issues.some((i) => i.ruleId === 'REQ_MISSING_TITLE')).toBe(false);
  });

  it('flags duplicate variant option combinations and non-contiguous handles in Shopify profile', () => {
    const shopifyCsv = [
      'Handle,Title,Option1 Name,Option1 Value,Variant SKU,Variant Price',
      'tee-shirt,Cotton Tee,Size,Medium,TEE-M1,25.00',
      'other-item,Other Item,Size,Small,OTH-S,19.00',
      'tee-shirt,,Size,Medium,TEE-M2,25.00',
    ].join('\n');

    const parsed = parseCsvText(shopifyCsv);
    const report = validateCatalog({
      headers: parsed.headers,
      rows: parsed.rows,
      profile: 'shopify',
    });

    const ruleIds = new Set(report.issues.map((i) => i.ruleId));
    expect(ruleIds.has('SHOPIFY_NONCONTIGUOUS_HANDLE')).toBe(true);
    expect(ruleIds.has('SHOPIFY_DUP_VARIANT_OPTIONS')).toBe(true);
  });

  it('flags missing Handle in Shopify without falsely flagging Title as repeated variant title', () => {
    const shopifyCsv = [
      'Handle,Title,Variant SKU,Variant Price',
      ',Product Missing Handle,MUG-1,24.00',
    ].join('\n');

    const parsed = parseCsvText(shopifyCsv);
    const report = validateCatalog({
      headers: parsed.headers,
      rows: parsed.rows,
      profile: 'shopify',
    });

    const ruleIds = new Set(report.issues.map((i) => i.ruleId));
    expect(ruleIds.has('REQ_MISSING_HANDLE')).toBe(true);
    expect(ruleIds.has('SHOPIFY_VARIANT_TITLE_REPEATED')).toBe(false);
  });
});

describe('CatalogGuard Correction Engine & Exporter', () => {
  it('supports suggestion acceptance, rejection, undo, and reset while preserving original data', () => {
    const csv = [
      'handle,title,sku,price,inventory_qty,vendor,product_type,tags,image_url,description',
      '  padded-mug ,  Ceramic Mug  ,MUG-10,$24.9,10,Northwind,Drinkware,"mug",http://cdn.example.com/mug.jpg,"Sturdy mug."',
    ].join('\n');

    const parsed = parseCsvText(csv);
    let session = createCatalogSession(parsed, 'standard');

    // Accept whitespace fix on title
    const titleWsIssue = session.report.issues.find(
      (i) => i.ruleId === 'FMT_WHITESPACE' && i.column === 'title'
    );
    expect(titleWsIssue).toBeDefined();
    session = acceptIssueSuggestion(session, titleWsIssue!);
    expect(session.workingRows[0].title).toBe('Ceramic Mug');
    expect(session.originalRows[0].title).toBe('  Ceramic Mug  ');
    expect(session.changes.length).toBe(1);

    // Reject HTTP -> HTTPS image suggestion
    const httpIssue = session.report.issues.find((i) => i.ruleId === 'IMG_INSECURE_HTTP');
    expect(httpIssue).toBeDefined();
    session = rejectIssueSuggestion(session, httpIssue!.id);
    expect(session.rejectedIssueIds[httpIssue!.id]).toBe(true);

    // Bulk apply remaining safe fixes (handle whitespace + $24.9 currency cleanup)
    const bulkResult = applyBulkSafeFixes(session);
    session = bulkResult.session;
    expect(bulkResult.appliedCount).toBeGreaterThanOrEqual(2);
    expect(session.workingRows[0].handle).toBe('padded-mug');
    expect(session.workingRows[0].price).toBe('24.9');
    // Rejected HTTP issue must NOT have been auto-rewritten
    expect(session.workingRows[0].image_url).toBe('http://cdn.example.com/mug.jpg');

    // Undo last change
    const beforeUndoLen = session.changes.length;
    session = undoLastChange(session);
    expect(session.changes.length).toBe(beforeUndoLen - 1);

    // Reset all changes restores original data
    session = resetAllChanges(session);
    expect(session.workingRows[0].title).toBe('  Ceramic Mug  ');
    expect(session.changes.length).toBe(0);
  });

  it('protects exported CSV cells against formula injection and escapes commas/quotes/newlines', () => {
    expect(sanitizeFormulaCell('=CMD("calc")')).toBe('\'=CMD("calc")');
    expect(sanitizeFormulaCell('+1+1')).toBe('\'+1+1');
    expect(sanitizeFormulaCell('@SUM(A1:A2)')).toBe('\'@SUM(A1:A2)');
    expect(sanitizeFormulaCell('-1+1')).toBe('\'-1+1');
    expect(sanitizeFormulaCell('-19.99')).toBe('-19.99');

    const dangerousCsv = [
      'handle,title,sku,price,description',
      'evil-item,"=HYPERLINK(""http://evil.example"",""Click"")",SKU-1,19.99,"Quoted, ""inner""\nMultiline"',
    ].join('\n');

    const parsed = parseCsvText(dangerousCsv);
    const session = createCatalogSession(parsed, 'standard');
    const exported = exportCorrectedCsvContent(session, { preventFormulaInjection: true });

    expect(exported).toContain("'=HYPERLINK");
    expect(exported).toContain('"Quoted, ""inner""\nMultiline"');

    const errReport = exportErrorReportCsvContent(session.report.issues, true);
    expect(errReport).toContain('Row Number,Severity,Category');

    const rawNoProtect = buildCsvString(session.headers, session.workingRows, {
      preventFormulaInjection: false,
    });
    expect(rawNoProtect).toContain('"=HYPERLINK');
  });
});

describe('CatalogGuard Custom Validation Settings & Sample Presets', () => {
  it('applies custom required-field toggles, title length bounds, and price thresholds dynamically', () => {
    const csv = [
      'handle,title,sku,price,compare_at_price,inventory_qty,vendor,image_url,description',
      ',ShortItem,,0.00,10.00,-5,,,',
      'valid-item,Midlength Ceramic Kettle,SKU-200,85.5,85.50,12,Northwind,https://cdn.example.com/k.jpg,"Sturdy kettle."',
    ].join('\n');

    const parsed = parseCsvText(csv);
    const baselineSession = createCatalogSession(parsed, 'standard');
    const baselineRuleIds = new Set(baselineSession.report.issues.map((i) => i.ruleId));
    expect(baselineRuleIds.has('REQ_MISSING_HANDLE')).toBe(true);
    expect(baselineRuleIds.has('REQ_MISSING_SKU')).toBe(true);
    expect(baselineRuleIds.has('PRICE_ZERO_REVIEW')).toBe(true);
    expect(baselineRuleIds.has('INV_NEGATIVE')).toBe(true);
    expect(baselineRuleIds.has('IMG_MISSING')).toBe(true);
    expect(baselineRuleIds.has('CONTENT_EMPTY_DESCRIPTION')).toBe(true);
    expect(baselineRuleIds.has('CONTENT_MISSING_VENDOR')).toBe(true);
    expect(baselineRuleIds.has('PRICE_DECIMAL_FORMAT')).toBe(true);
    expect(baselineRuleIds.has('COMPARE_PRICE_LOWER')).toBe(true);

    // Customize rules: relax optional fields & allow $0 / negative inventory, tighten title & high-price floor
    const customSession = revalidateSession(baselineSession, 'standard', {
      ...DEFAULT_VALIDATION_SETTINGS,
      requireHandle: false,
      requireSku: false,
      requireImageUrl: false,
      requireDescription: false,
      requireVendor: false,
      allowNegativeInventory: true,
      allowZeroPrice: true,
      enforceCompareAtHigher: false,
      checkDecimalPlaces: false,
      minTitleLength: 10,
      maxTitleLength: 20,
      minPriceThreshold: 5,
      highPriceWarningThreshold: 80,
    });

    const customRuleIds = new Set(customSession.report.issues.map((i) => i.ruleId));
    expect(customRuleIds.has('REQ_MISSING_HANDLE')).toBe(false);
    expect(customRuleIds.has('REQ_MISSING_SKU')).toBe(false);
    expect(customRuleIds.has('PRICE_ZERO_REVIEW')).toBe(false);
    expect(customRuleIds.has('INV_NEGATIVE')).toBe(false);
    expect(customRuleIds.has('IMG_MISSING')).toBe(false);
    expect(customRuleIds.has('CONTENT_EMPTY_DESCRIPTION')).toBe(false);
    expect(customRuleIds.has('CONTENT_MISSING_VENDOR')).toBe(false);
    expect(customRuleIds.has('PRICE_DECIMAL_FORMAT')).toBe(false);
    expect(customRuleIds.has('COMPARE_PRICE_LOWER')).toBe(false);

    // Tightened title bounds & high price warning should trigger
    expect(customRuleIds.has('CONTENT_SHORT_TITLE')).toBe(true); // "ShortItem" is 9 < 10
    expect(customRuleIds.has('CONTENT_LONG_TITLE')).toBe(true); // "Midlength Ceramic Kettle" is 24 > 20
    expect(customRuleIds.has('PRICE_OUTLIER_HIGH')).toBe(true); // 85.5 >= 80
  });

  it('flags prices below minPriceThreshold and skips missing price errors when requirePrice is false', () => {
    const csv = [
      'handle,title,sku,price,image_url',
      'low-item,Budget Keychain,KEY-1,1.99,https://cdn.example.com/key.jpg',
      'blank-item,Unpriced Sample,KEY-2,,https://cdn.example.com/key2.jpg',
    ].join('\n');

    const parsed = parseCsvText(csv);
    const report = validateCatalog({
      headers: parsed.headers,
      rows: parsed.rows,
      profile: 'standard',
      settings: {
        ...DEFAULT_VALIDATION_SETTINGS,
        requirePrice: false,
        minPriceThreshold: 5,
      },
    });

    const ruleIds = new Set(report.issues.map((i) => i.ruleId));
    expect(ruleIds.has('PRICE_MISSING')).toBe(false);
    expect(ruleIds.has('PRICE_BELOW_MIN_THRESHOLD')).toBe(true);
  });

  it('includes valid downloadable sample catalog presets that detect expected defects', () => {
    expect(SAMPLE_CATALOG_PRESETS.length).toBe(3);

    for (const preset of SAMPLE_CATALOG_PRESETS) {
      const parsed = parseCsvText(preset.csvContent, { fileName: preset.fileName });
      expect(parsed.rows.length).toBe(preset.rowCount);
      const report = validateCatalog({
        headers: parsed.headers,
        rows: parsed.rows,
        profile: preset.profile,
      });
      expect(report.summary.totalErrors).toBeGreaterThan(0);
    }
  });
});

describe('CatalogGuard Validation Engine Regression & Edge Cases', () => {
  it('detects duplicate handles, empty SKUs, invalid image URLs, whitespace, and decimal checks even when standard headers are audited under default shopify profile', () => {
    const csv = [
      'handle,title,sku,price,image_url',
      'mug-one,  Ceramic Mug  ,MUG-1,19.99,https://cdn.example.com/mug.jpg',
      'mug-one,Ceramic Mug Duplicate,,24.50,bad url with spaces',
      'mug-two,,   ,49.9,',
    ].join('\n');

    const parsed = parseCsvText(csv);
    const report = validateCatalog({
      headers: parsed.headers,
      rows: parsed.rows,
      profile: 'shopify',
    });

    const ruleIds = new Set(report.issues.map((i) => i.ruleId));
    expect(ruleIds.has('DUP_HANDLE')).toBe(true);
    expect(ruleIds.has('REQ_MISSING_TITLE')).toBe(true);
    expect(ruleIds.has('REQ_MISSING_SKU')).toBe(true);
    expect(ruleIds.has('IMG_MALFORMED_URL')).toBe(true);
    expect(ruleIds.has('IMG_MISSING')).toBe(true);
    expect(ruleIds.has('FMT_WHITESPACE')).toBe(true);
    expect(ruleIds.has('PRICE_DECIMAL_FORMAT')).toBe(true);

    // Ensure severities distinguish errors vs warnings vs notices
    const dupHandle = report.issues.find((i) => i.ruleId === 'DUP_HANDLE');
    const missingSku = report.issues.find((i) => i.ruleId === 'REQ_MISSING_SKU');
    const missingImg = report.issues.find((i) => i.ruleId === 'IMG_MISSING');
    const whitespace = report.issues.find((i) => i.ruleId === 'FMT_WHITESPACE');
    const decimalNotice = report.issues.find((i) => i.ruleId === 'PRICE_DECIMAL_FORMAT');

    expect(dupHandle?.severity).toBe('error');
    expect(missingSku?.severity).toBe('warning');
    expect(missingImg?.severity).toBe('warning');
    expect(whitespace?.severity).toBe('warning');
    expect(decimalNotice?.severity).toBe('notice');
  });

  it('does not flag valid decimal prices as errors and formats leading-dot and multi-comma prices properly', () => {
    const csv = [
      'handle,title,sku,price,image_url,vendor,description',
      'item-1,Valid Two Decimal,SKU-1,19.99,https://cdn.example.com/1.jpg,Brand,"Desc 1"',
      'item-2,Valid Leading Zero,SKU-2,0.50,https://cdn.example.com/2.jpg,Brand,"Desc 2"',
      'item-3,Leading Dot Decimal,SKU-3,.99,https://cdn.example.com/3.jpg,Brand,"Desc 3"',
      'item-4,Three Decimal Price,SKU-4,12.345,https://cdn.example.com/4.jpg,Brand,"Desc 4"',
      'item-5,Multi Comma Price,SKU-5,"$1,299,999.00",https://cdn.example.com/5.jpg,Brand,"Desc 5"',
    ].join('\n');

    const parsed = parseCsvText(csv);
    const report = validateCatalog({
      headers: parsed.headers,
      rows: parsed.rows,
      profile: 'standard',
    });

    // Valid decimal prices (rows 2 & 3) have zero issues
    expect(report.rowStatuses[0]).toBe('clean');
    expect(report.rowStatuses[1]).toBe('clean');

    // Leading-dot .99 is notice with suggestion 0.99 (not an error)
    const dotIssue = report.issues.find((i) => i.rowNumber === 4 && i.ruleId === 'PRICE_DECIMAL_FORMAT');
    expect(dotIssue?.severity).toBe('notice');
    expect(dotIssue?.suggestedValue).toBe('0.99');

    // 3 decimal digits is warning (not an error)
    const threeDecIssue = report.issues.find((i) => i.rowNumber === 5 && i.ruleId === 'PRICE_EXCESS_DECIMALS');
    expect(threeDecIssue?.severity).toBe('warning');

    // Multi-comma currency string suggests clean 1299999.00
    const commaIssue = report.issues.find((i) => i.rowNumber === 6 && i.ruleId === 'PRICE_INVALID_FORMAT');
    expect(commaIssue?.severity).toBe('error');
    expect(commaIssue?.suggestedValue).toBe('1299999.00');
  });

  it('supports Unicode product names without false errors and catches Unicode NFC/NFD duplicate handles', () => {
    const csv = [
      'handle,title,sku,price,vendor,image_url,description',
      'café-mug,Café Press — 800ml ☕,CAF-1,44.00,Nordic Brew,https://cdn.example.com/cafe.jpg,"Handcrafted stoneware."',
      'cafe\u0301-mug,抹茶ボウル 日本語,CAF-2,52.00,Nordic Brew,https://cdn.example.com/matcha.jpg,"Japanese ceramic bowl."',
    ].join('\n');

    const parsed = parseCsvText(csv);
    const report = validateCatalog({
      headers: parsed.headers,
      rows: parsed.rows,
      profile: 'standard',
    });

    // Unicode titles should not trigger formatting/control errors
    expect(report.issues.some((i) => i.ruleId === 'FMT_CONTROL_CHARS')).toBe(false);
    expect(report.issues.some((i) => i.ruleId === 'CONTENT_SHORT_TITLE')).toBe(false);
    // NFC vs NFD handle duplicate should be caught
    expect(report.issues.some((i) => i.ruleId === 'DUP_HANDLE')).toBe(true);
  });

  it('validates image URLs accurately without treating empty optional fields as errors', () => {
    const csv = [
      'handle,title,sku,price,compare_at_price,inventory_qty,vendor,product_type,tags,image_url,description',
      'minimal-valid,Minimal Valid Product,,29.99,,,,,,,',
      'bad-space-url,Space In URL,SKU-2,19.99,,,,,,https://cdn.example.com/my image.jpg,',
      'bad-host-url,Missing Host TLD,SKU-3,19.99,,,,,,https://notadomain/img.jpg,',
      'ftp-url,FTP Protocol URL,SKU-4,19.99,,,,,,ftp://cdn.example.com/img.jpg,',
      'http-url,Insecure HTTP URL,SKU-5,19.99,,,,,,http://cdn.example.com/img.jpg,',
    ].join('\n');

    const parsed = parseCsvText(csv);
    const report = validateCatalog({
      headers: parsed.headers,
      rows: parsed.rows,
      profile: 'standard',
    });

    // Row 2 (minimal-valid) has only empty optional fields (SKU, compare_at, inventory, vendor, type, tags, image, description)
    // None of those empty optional fields should be flagged as severity 'error'
    const row2Issues = report.issues.filter((i) => i.rowNumber === 2);
    expect(row2Issues.some((i) => i.severity === 'error')).toBe(false);
    expect(row2Issues.some((i) => i.ruleId === 'REQ_MISSING_SKU' && i.severity === 'warning')).toBe(true);
    expect(row2Issues.some((i) => i.ruleId === 'IMG_MISSING' && i.severity === 'warning')).toBe(true);

    // Space URL, missing-TLD host, and FTP protocol are all errors; HTTP is warning
    expect(report.issues.find((i) => i.rowNumber === 3 && i.ruleId === 'IMG_MALFORMED_URL')?.severity).toBe('error');
    expect(report.issues.find((i) => i.rowNumber === 4 && i.ruleId === 'IMG_MALFORMED_URL')?.severity).toBe('error');
    expect(report.issues.find((i) => i.rowNumber === 5 && i.ruleId === 'IMG_UNSUPPORTED_PROTOCOL')?.severity).toBe('error');
    expect(report.issues.find((i) => i.rowNumber === 6 && i.ruleId === 'IMG_INSECURE_HTTP')?.severity).toBe('warning');
  });

  it('validates Gemini enhancement request schema and prompt construction', () => {
    const parsed = enhanceProductRequestSchema.parse({
      productTitle: 'Hi',
      vendor: 'Northwind Coffee',
      productType: 'Coffee Gear',
      minTitleLength: 10,
      maxTitleLength: 80,
      preferHtmlDescription: true,
    });

    const prompt = buildEnhanceProductPrompt(parsed);
    expect(prompt).toContain('between 10 and 80 characters');
    expect(prompt).toContain('Clean Shopify HTML');
    expect(prompt).toContain('Northwind Coffee');
  });
});


