import React, { useEffect, useState } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  DEFAULT_VALIDATION_SETTINGS,
  type ValidationSettings,
} from '../types/catalog';

interface ValidationSettingsModalProps {
  isOpen: boolean;
  settings: ValidationSettings;
  hasActiveSession: boolean;
  onClose: () => void;
  onApply: (nextSettings: ValidationSettings) => void;
}

export function countCustomValidationRules(settings: ValidationSettings): number {
  let count = 0;
  (Object.keys(DEFAULT_VALIDATION_SETTINGS) as Array<keyof ValidationSettings>).forEach((key) => {
    if (settings[key] !== DEFAULT_VALIDATION_SETTINGS[key]) {
      count += 1;
    }
  });
  return count;
}

const REQUIRED_FIELD_OPTIONS: Array<{
  key: keyof Pick<
    ValidationSettings,
    | 'requireTitle'
    | 'requireHandle'
    | 'requireSku'
    | 'requirePrice'
    | 'requireImageUrl'
    | 'requireDescription'
    | 'requireVendor'
  >;
  label: string;
  hint: string;
}> = [
  {
    key: 'requireTitle',
    label: 'Require Product Title',
    hint: 'Flag blank titles on primary product rows and missing title columns.',
  },
  {
    key: 'requireHandle',
    label: 'Require Handle / URL Slug',
    hint: 'Flag empty handle identifiers needed for product URLs and Shopify grouping.',
  },
  {
    key: 'requireSku',
    label: 'Require SKU',
    hint: 'Warn when variant or product SKU values are empty.',
  },
  {
    key: 'requirePrice',
    label: 'Require Selling Price',
    hint: 'Flag blank price cells as critical errors.',
  },
  {
    key: 'requireImageUrl',
    label: 'Require Image URL',
    hint: 'Warn when primary product rows have no image URL.',
  },
  {
    key: 'requireDescription',
    label: 'Require Description',
    hint: 'Warn when product body or description cells are empty.',
  },
  {
    key: 'requireVendor',
    label: 'Require Vendor / Brand',
    hint: 'Warn when vendor or brand cells are missing.',
  },
];

export const ValidationSettingsModal: React.FC<ValidationSettingsModalProps> = ({
  isOpen,
  settings,
  hasActiveSession,
  onClose,
  onApply,
}) => {
  const [draft, setDraft] = useState<ValidationSettings>(settings);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft({ ...settings });
      setValidationError(null);
    }
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const updateBoolean = (key: keyof ValidationSettings, value: boolean) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setValidationError(null);
  };

  const updateNumber = (key: keyof ValidationSettings, raw: string, integer: boolean) => {
    const parsed = raw === '' ? 0 : integer ? parseInt(raw, 10) : parseFloat(raw);
    const safeVal = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    setDraft((prev) => ({ ...prev, [key]: safeVal }));
    setValidationError(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      draft.maxTitleLength > 0 &&
      draft.minTitleLength > 0 &&
      draft.minTitleLength > draft.maxTitleLength
    ) {
      setValidationError('Minimum title length cannot exceed maximum title length.');
      return;
    }
    if (
      draft.highPriceWarningThreshold > 0 &&
      draft.minPriceThreshold > 0 &&
      draft.minPriceThreshold >= draft.highPriceWarningThreshold
    ) {
      setValidationError(
        'Minimum price warning threshold must be lower than the high price outlier threshold.'
      );
      return;
    }
    onApply(draft);
  };

  const handleReset = () => {
    setDraft({ ...DEFAULT_VALIDATION_SETTINGS });
    setValidationError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/45"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="validation-settings-title"
        className="relative z-10 w-full max-w-2xl max-h-[90vh] bg-white border border-slate-200 rounded-xl shadow-xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="validation-settings-title"
                className="font-display text-lg font-bold text-slate-900"
              >
                Validation Rule Settings
              </h2>
              <p className="text-xs text-slate-500">
                Customize required fields, title length bounds, and price thresholds for your catalog checks.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close validation rule settings"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0">
          <div className="p-6 overflow-y-auto space-y-7">
            {/* Section 1: Required Fields */}
            <section className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Required Fields</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose which catalog columns must be populated on primary product rows.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {REQUIRED_FIELD_OPTIONS.map((opt) => {
                  const id = `setting-${opt.key}`;
                  return (
                    <label
                      key={opt.key}
                      htmlFor={id}
                      className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        id={id}
                        type="checkbox"
                        checked={Boolean(draft[opt.key])}
                        onChange={(e) => updateBoolean(opt.key, e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                      />
                      <span className="text-xs leading-snug">
                        <span className="block font-semibold text-slate-900">{opt.label}</span>
                        <span className="block text-slate-500 mt-0.5">{opt.hint}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>

            {/* Section 2: Title Length & Inventory */}
            <section className="space-y-3 pt-5 border-t border-slate-200">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Title Length &amp; Inventory Rules
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Set character limits for product titles (enter 0 to disable a length check).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="setting-minTitleLength"
                    className="block text-xs font-semibold text-slate-800 mb-1.5"
                  >
                    Minimum Title Length (chars)
                  </label>
                  <input
                    id="setting-minTitleLength"
                    type="number"
                    min={0}
                    max={200}
                    step={1}
                    value={draft.minTitleLength}
                    onChange={(e) => updateNumber('minTitleLength', e.target.value, true)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <p className="text-xs text-slate-500 mt-1">Default: 4 characters</p>
                </div>

                <div>
                  <label
                    htmlFor="setting-maxTitleLength"
                    className="block text-xs font-semibold text-slate-800 mb-1.5"
                  >
                    Maximum Title Length (chars)
                  </label>
                  <input
                    id="setting-maxTitleLength"
                    type="number"
                    min={0}
                    max={500}
                    step={1}
                    value={draft.maxTitleLength}
                    onChange={(e) => updateNumber('maxTitleLength', e.target.value, true)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <p className="text-xs text-slate-500 mt-1">Default: 90 characters</p>
                </div>
              </div>

              <label
                htmlFor="setting-allowNegativeInventory"
                className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                <input
                  id="setting-allowNegativeInventory"
                  type="checkbox"
                  checked={draft.allowNegativeInventory}
                  onChange={(e) => updateBoolean('allowNegativeInventory', e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                />
                <span className="text-xs leading-snug">
                  <span className="block font-semibold text-slate-900">
                    Allow Negative Inventory Quantities
                  </span>
                  <span className="block text-slate-500 mt-0.5">
                    Useful for made-to-order or backorder catalogs even without Shopify &quot;continue&quot; policy.
                  </span>
                </span>
              </label>
            </section>

            {/* Section 3: Price Thresholds */}
            <section className="space-y-3 pt-5 border-t border-slate-200">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Price Validation Thresholds
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure floor/ceiling price alerts, $0.00 handling, and decimal formatting rules.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="setting-minPriceThreshold"
                    className="block text-xs font-semibold text-slate-800 mb-1.5"
                  >
                    Minimum Price Warning Floor
                  </label>
                  <input
                    id="setting-minPriceThreshold"
                    type="number"
                    min={0}
                    step="0.01"
                    value={draft.minPriceThreshold}
                    onChange={(e) => updateNumber('minPriceThreshold', e.target.value, false)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Set above 0 (e.g. 5.00) to warn on abnormally low prices.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="setting-highPriceWarningThreshold"
                    className="block text-xs font-semibold text-slate-800 mb-1.5"
                  >
                    High Price Outlier Threshold
                  </label>
                  <input
                    id="setting-highPriceWarningThreshold"
                    type="number"
                    min={0}
                    step={1}
                    value={draft.highPriceWarningThreshold}
                    onChange={(e) => updateNumber('highPriceWarningThreshold', e.target.value, false)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Default: 50,000 (enter 0 to disable high-price warnings).
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <label
                  htmlFor="setting-allowZeroPrice"
                  className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    id="setting-allowZeroPrice"
                    type="checkbox"
                    checked={draft.allowZeroPrice}
                    onChange={(e) => updateBoolean('allowZeroPrice', e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                  />
                  <span className="text-xs leading-snug">
                    <span className="block font-semibold text-slate-900">
                      Allow $0.00 Product Prices
                    </span>
                    <span className="block text-slate-500 mt-0.5">
                      Suppress manual-review warnings for free samples or zero-cost add-ons.
                    </span>
                  </span>
                </label>

                <label
                  htmlFor="setting-enforceCompareAtHigher"
                  className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    id="setting-enforceCompareAtHigher"
                    type="checkbox"
                    checked={draft.enforceCompareAtHigher}
                    onChange={(e) => updateBoolean('enforceCompareAtHigher', e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                  />
                  <span className="text-xs leading-snug">
                    <span className="block font-semibold text-slate-900">
                      Require Compare-At Price Strictly Higher Than Selling Price
                    </span>
                    <span className="block text-slate-500 mt-0.5">
                      Warn when compare-at price is equal to or lower than selling price.
                    </span>
                  </span>
                </label>

                <label
                  htmlFor="setting-checkDecimalPlaces"
                  className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    id="setting-checkDecimalPlaces"
                    type="checkbox"
                    checked={draft.checkDecimalPlaces}
                    onChange={(e) => updateBoolean('checkDecimalPlaces', e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                  />
                  <span className="text-xs leading-snug">
                    <span className="block font-semibold text-slate-900">
                      Flag Non-Standard Decimal Places
                    </span>
                    <span className="block text-slate-500 mt-0.5">
                      Flag single-decimal prices (e.g. 49.9) and 3+ decimal places (e.g. 32.999).
                    </span>
                  </span>
                </label>
              </div>
            </section>

            {validationError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800"
              >
                {validationError}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Defaults</span>
            </button>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                {hasActiveSession ? 'Save & Re-validate' : 'Apply Rule Settings'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
