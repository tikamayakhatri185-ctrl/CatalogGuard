import React, { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_VALIDATION_SETTINGS,
  type AppRoute,
  type CatalogSession,
  type ValidationIssue,
  type ValidationProfile,
  type ValidationSettings,
} from './types/catalog';
import { Layout } from './components/Layout';
import {
  ValidationSettingsModal,
  countCustomValidationRules,
} from './components/ValidationSettingsModal';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { UploadPage } from './pages/UploadPage';
import { ResultsPage } from './pages/ResultsPage';
import { DataPreviewPage } from './pages/DataPreviewPage';
import { CorrectionWorkspacePage } from './pages/CorrectionWorkspacePage';
import { ExportPage } from './pages/ExportPage';
import { DocumentationPage } from './pages/DocumentationPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { AboutPage } from './pages/AboutPage';
import { parseCsvFile, parseCsvText } from './utils/csvParser';
import {
  acceptIssueSuggestion,
  applyBulkSafeFixes,
  applyCellChange,
  createCatalogSession,
  rejectIssueSuggestion,
  resetAllChanges,
  revalidateSession,
  undoLastChange,
  unrejectIssueSuggestion,
} from './utils/correctionEngine';
import {
  SAMPLE_SHOPIFY_CSV,
  SAMPLE_STANDARD_CSV,
  type SampleCatalogPreset,
} from './data/sampleCsvs';

const VALID_ROUTES: AppRoute[] = [
  'landing',
  'dashboard',
  'upload',
  'results',
  'preview',
  'corrections',
  'export',
  'docs',
  'privacy',
  'terms',
  'about',
];

function getInitialRoute(): AppRoute {
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') {
    return 'upload';
  }
  const hash = window.location.hash.replace(/^#\/?/, '') as AppRoute;
  if (VALID_ROUTES.includes(hash)) {
    return hash;
  }
  return 'landing';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(getInitialRoute);
  const [selectedProfile, setSelectedProfile] = useState<ValidationProfile>('shopify');
  const [validationSettings, setValidationSettings] = useState<ValidationSettings>(
    DEFAULT_VALIDATION_SETTINGS
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [session, setSession] = useState<CatalogSession | null>(null);
  const [focusedIssueId, setFocusedIssueId] = useState<string | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressStage, setProgressStage] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    const targetHash = nextRoute === 'landing' ? '' : `#${nextRoute}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash || window.location.pathname + window.location.search);
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '') as AppRoute;
      if (VALID_ROUTES.includes(hash)) {
        setRoute(hash);
      } else if (window.location.hash === '') {
        setRoute('landing');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleUploadFile = async (file: File, profile: ValidationProfile) => {
    setUploadError(null);
    setIsProcessing(true);
    setProgressPercent(5);
    setProgressStage('Validating file metadata...');

    try {
      const parsed = await parseCsvFile(file, (pct, stage) => {
        setProgressPercent(pct);
        setProgressStage(stage);
      });
      const newSession = createCatalogSession(parsed, profile, validationSettings);
      setSession(newSession);
      setFocusedIssueId(null);
      navigate('results');
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'An unexpected error occurred while reading the CSV file.'
      );
    } finally {
      setIsProcessing(false);
      setProgressPercent(0);
      setProgressStage('');
    }
  };

  const handleLoadSample = (profile: ValidationProfile) => {
    setUploadError(null);
    setSelectedProfile(profile);
    const rawCsv = profile === 'shopify' ? SAMPLE_SHOPIFY_CSV : SAMPLE_STANDARD_CSV;
    const fileName =
      profile === 'shopify' ? 'sample-shopify-variants-errors.csv' : 'sample-ecommerce-errors.csv';
    const parsed = parseCsvText(rawCsv, {
      fileName,
      fileSize: new Blob([rawCsv]).size,
    });
    const newSession = createCatalogSession(parsed, profile, validationSettings);
    setSession(newSession);
    setFocusedIssueId(null);
    navigate('results');
  };

  const handleLoadSamplePreset = (preset: SampleCatalogPreset) => {
    setUploadError(null);
    setSelectedProfile(preset.profile);
    const parsed = parseCsvText(preset.csvContent, {
      fileName: preset.fileName,
      fileSize: new Blob([preset.csvContent]).size,
    });
    const newSession = createCatalogSession(parsed, preset.profile, validationSettings);
    setSession(newSession);
    setFocusedIssueId(null);
    navigate('results');
  };

  const handleApplySettings = (nextSettings: ValidationSettings) => {
    setValidationSettings(nextSettings);
    if (session) {
      setSession((prev) =>
        prev ? revalidateSession(prev, prev.profile, nextSettings) : null
      );
    }
    setIsSettingsOpen(false);
  };

  const handleSwitchProfile = (profile: ValidationProfile) => {
    setSelectedProfile(profile);
    if (session) {
      setSession((prev) =>
        prev ? revalidateSession(prev, profile, validationSettings) : null
      );
    }
  };

  const handleResetSession = () => {
    setSession(null);
    setFocusedIssueId(null);
    setUploadError(null);
    navigate('upload');
  };

  const handleJumpToIssueFix = (issue: ValidationIssue) => {
    setFocusedIssueId(issue.id);
    navigate('corrections');
  };

  const handleAcceptSuggestion = (issue: ValidationIssue) => {
    setSession((prev) => (prev ? acceptIssueSuggestion(prev, issue) : null));
  };

  const handleRejectSuggestion = (issueId: string) => {
    setSession((prev) => (prev ? rejectIssueSuggestion(prev, issueId) : null));
  };

  const handleUnrejectSuggestion = (issueId: string) => {
    setSession((prev) => (prev ? unrejectIssueSuggestion(prev, issueId) : null));
  };

  const handleManualEdit = (
    rowIndex: number,
    column: string,
    newValue: string,
    issueId?: string
  ) => {
    setSession((prev) =>
      prev
        ? applyCellChange(prev, {
            rowIndex,
            column,
            newValue,
            source: 'manual',
            issueId,
          })
        : null
    );
  };

  const handleApplyBulkSafeFixes = (): number => {
    if (!session) return 0;
    const res = applyBulkSafeFixes(session);
    setSession(res.session);
    return res.appliedCount;
  };

  const handleUndo = () => {
    setSession((prev) => (prev ? undoLastChange(prev) : null));
  };

  const handleResetAllChanges = () => {
    setSession((prev) => (prev ? resetAllChanges(prev) : null));
  };

  const customRulesCount = countCustomValidationRules(validationSettings);

  return (
    <>
      <Layout
        currentRoute={route}
        onNavigate={navigate}
        session={session}
        onResetSession={handleResetSession}
        onOpenSettings={() => setIsSettingsOpen(true)}
        customRulesCount={customRulesCount}
      >
        {route === 'landing' && (
          <LandingPage onNavigate={navigate} onLoadSample={handleLoadSample} />
        )}
        {route === 'dashboard' && (
          <DashboardPage
            session={session}
            onNavigate={navigate}
            onSwitchProfile={handleSwitchProfile}
            onLoadSample={handleLoadSample}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}
        {route === 'upload' && (
          <UploadPage
            selectedProfile={selectedProfile}
            onSelectProfile={setSelectedProfile}
            onUploadFile={handleUploadFile}
            onLoadSamplePreset={handleLoadSamplePreset}
            validationSettings={validationSettings}
            onOpenSettings={() => setIsSettingsOpen(true)}
            isProcessing={isProcessing}
            progressPercent={progressPercent}
            progressStage={progressStage}
            uploadError={uploadError}
          />
        )}
        {route === 'results' && (
          <ResultsPage
            session={session}
            onNavigate={navigate}
            onJumpToIssueFix={handleJumpToIssueFix}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}
        {route === 'preview' && <DataPreviewPage session={session} onNavigate={navigate} />}
        {route === 'corrections' && (
          <CorrectionWorkspacePage
            session={session}
            focusedIssueId={focusedIssueId}
            onClearFocus={() => setFocusedIssueId(null)}
            onAcceptSuggestion={handleAcceptSuggestion}
            onRejectSuggestion={handleRejectSuggestion}
            onUnrejectSuggestion={handleUnrejectSuggestion}
            onManualEdit={handleManualEdit}
            onApplyBulkSafeFixes={handleApplyBulkSafeFixes}
            onUndo={handleUndo}
            onResetAll={handleResetAllChanges}
            onNavigate={navigate}
          />
        )}
        {route === 'export' && <ExportPage session={session} onNavigate={navigate} />}
        {route === 'docs' && <DocumentationPage onNavigate={navigate} />}
        {route === 'privacy' && <PrivacyPage />}
        {route === 'terms' && <TermsPage />}
        {route === 'about' && <AboutPage onNavigate={navigate} />}
      </Layout>

      <ValidationSettingsModal
        isOpen={isSettingsOpen}
        settings={validationSettings}
        hasActiveSession={Boolean(session)}
        onClose={() => setIsSettingsOpen(false)}
        onApply={handleApplySettings}
      />
    </>
  );
}
