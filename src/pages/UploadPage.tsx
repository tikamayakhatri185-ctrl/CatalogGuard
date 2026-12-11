import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  UploadCloud,
} from 'lucide-react';
import type { ValidationProfile, ValidationSettings } from '../types/catalog';
import { DEFAULT_MAX_FILE_SIZE_BYTES } from '../utils/csvParser';
import {
  SAMPLE_CATALOG_PRESETS,
  type SampleCatalogPreset,
} from '../data/sampleCsvs';
import { triggerBrowserDownload } from '../utils/csvExporter';
import { countCustomValidationRules } from '../components/ValidationSettingsModal';

interface UploadPageProps {
  selectedProfile: ValidationProfile;
  onSelectProfile: (profile: ValidationProfile) => void;
  onUploadFile: (file: File, profile: ValidationProfile) => Promise<void>;
  onLoadSamplePreset: (preset: SampleCatalogPreset) => void;
  validationSettings: ValidationSettings;
  onOpenSettings: () => void;
  isProcessing: boolean;
  progressPercent: number;
  progressStage: string;
  uploadError: string | null;
}

export const UploadPage: React.FC<UploadPageProps> = ({
  selectedProfile,
  onSelectProfile,
  onUploadFile,
  onLoadSamplePreset,
  validationSettings,
  onOpenSettings,
  isProcessing,
  progressPercent,
  progressStage,
  uploadError,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChosen = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    await onUploadFile(files[0], selectedProfile);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const maxMb = (DEFAULT_MAX_FILE_SIZE_BYTES / (1024 * 1024)).toFixed(0);
  const customCount = countCustomValidationRules(validationSettings);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Upload Product Catalog CSV
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Select a validation profile, optionally customize validation rules, and drop your UTF-8 CSV file.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4 text-blue-700" aria-hidden="true" />
          <span>
            Rule Settings{customCount > 0 ? ` (${customCount} custom)` : ''}
          </span>
        </button>
      </div>

      {/* Step 1: Validation Profile Selection */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">1. Choose Validation Profile</h2>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            Title length: {validationSettings.minTitleLength}–{validationSettings.maxTitleLength} chars ·{' '}
            {customCount > 0 ? `${customCount} custom rule${customCount === 1 ? '' : 's'}` : 'Default rules'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onSelectProfile('standard')}
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
              selectedProfile === 'standard'
                ? 'border-blue-700 bg-blue-50/50'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">Standard Ecommerce CSV</span>
              {selectedProfile === 'standard' && (
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
              )}
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              For WooCommerce, custom store exports, and supplier feeds where each row represents an independent product. Flags duplicate handles and SKUs.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSelectProfile('shopify')}
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
              selectedProfile === 'shopify'
                ? 'border-blue-700 bg-blue-50/50'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">Shopify Product CSV</span>
              {selectedProfile === 'shopify' && (
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
              )}
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Validates official Shopify columns, groups repeated Handle rows for variants and gallery images, and checks Inventory Policy, Grams, and Option values.
            </p>
          </button>
        </div>
      </div>

      {/* Step 2: Drag & Drop Upload Box */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-slate-900">2. Select CSV File</h2>
          <span className="text-xs text-slate-500 font-mono">UTF-8 .csv · Max {maxMb} MB</span>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void handleFileChosen(e.dataTransfer.files);
          }}
          className={`border-2 border-dashed rounded-xl p-8 sm:p-12 text-center transition-colors ${
            isDragging
              ? 'border-blue-600 bg-blue-50/60'
              : 'border-slate-300 bg-slate-50/50 hover:border-slate-400'
          }`}
        >
          <UploadCloud className="w-10 h-10 text-blue-700 mx-auto mb-3" aria-hidden="true" />
          <p className="text-base font-semibold text-slate-900">
            Drag and drop your CSV file here
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Or browse from your device. Malformed rows and quoting issues are reported without silent discarding.
          </p>

          <input
            ref={fileInputRef}
            id="csv-file-input"
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => void handleFileChosen(e.target.files)}
          />
          <div className="mt-5">
            <label
              htmlFor="csv-file-input"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              <span>Choose CSV File</span>
            </label>
          </div>
        </div>

        {isProcessing && (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2" role="status">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span>{progressStage}</span>
              <span className="font-mono tabular-nums">{progressPercent}%</span>
            </div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-700 transition-all duration-150"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {uploadError && (
          <div
            role="alert"
            className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-sm text-red-800"
          >
            <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="font-semibold">Unable to process CSV file</div>
              <p className="text-xs text-red-700 mt-1">{uploadError}</p>
            </div>
          </div>
        )}
      </div>

      {/* Sample CSV Testing Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Sample Test Catalogs (Download or Instant Load)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Download these sample CSV files to inspect or re-upload, or load one directly into the CatalogGuard validation engine.
          </p>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
          {SAMPLE_CATALOG_PRESETS.map((preset) => (
            <div
              key={preset.id}
              className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h3 className="text-sm font-semibold text-slate-900">{preset.name}</h3>
                  <span className="text-xs text-slate-300" aria-hidden="true">·</span>
                  <span className="text-xs font-mono text-slate-600">{preset.fileName}</span>
                  <span className="text-xs text-slate-300" aria-hidden="true">·</span>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {preset.profile === 'shopify' ? 'Shopify CSV' : 'Standard CSV'} · {preset.rowCount} rows
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{preset.summary}</p>
                <p className="text-xs text-slate-500">
                  <span className="font-medium text-slate-700">Intentional defects:</span>{' '}
                  {preset.intentionalIssues.join(' · ')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => triggerBrowserDownload(preset.csvContent, preset.fileName)}
                  aria-label={`Download ${preset.fileName}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => onLoadSamplePreset(preset)}
                  aria-label={`Instant load ${preset.name}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Instant Load</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-2.5 text-xs text-slate-500 px-1">
        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          Privacy guarantee: Files are parsed inside your browser using UTF-8 decoding. CatalogGuard does not upload your CSV to any server or save product records to localStorage.
        </p>
      </div>
    </div>
  );
};
