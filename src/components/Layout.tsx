import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  Menu,
  RotateCcw,
  SlidersHorizontal,
  Table2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import type { AppRoute, CatalogSession } from '../types/catalog';
import { BrandMark } from './BrandMark';

interface LayoutProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  session: CatalogSession | null;
  onResetSession: () => void;
  onOpenSettings: () => void;
  customRulesCount?: number;
  children: React.ReactNode;
}

const MARKETING_ROUTES: AppRoute[] = ['landing', 'docs', 'privacy', 'terms', 'about'];

const ROUTE_TITLES: Record<AppRoute, string> = {
  landing: 'Home',
  dashboard: 'Dashboard',
  upload: 'CSV Upload',
  results: 'Validation Results',
  preview: 'Data Preview',
  corrections: 'Correction Workspace',
  export: 'Export',
  docs: 'Documentation',
  privacy: 'Privacy Policy',
  terms: 'Terms of Use',
  about: 'About',
};

export const Layout: React.FC<LayoutProps> = ({
  currentRoute,
  onNavigate,
  session,
  onResetSession,
  onOpenSettings,
  customRulesCount = 0,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isMarketingShell = MARKETING_ROUTES.includes(currentRoute);

  const handleNav = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (isMarketingShell) {
    return (
      <div className="min-h-screen flex flex-col bg-white text-slate-900">
        {/* Strict 3-zone Top Bar Contract */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => handleNav('landing')}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="CatalogGuard Home"
            >
              <BrandMark />
            </button>

            <nav
              aria-label="Primary Navigation"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            >
              <button
                type="button"
                onClick={() => {
                  if (currentRoute !== 'landing') {
                    handleNav('landing');
                    setTimeout(() => {
                      document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
                    }, 50);
                  } else {
                    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Workspace
              </button>
              <button
                type="button"
                onClick={() => handleNav('docs')}
                className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentRoute === 'docs' ? 'text-blue-700 font-semibold' : ''
                }`}
              >
                Documentation
              </button>
              <button
                type="button"
                onClick={() => handleNav('about')}
                className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentRoute === 'about' ? 'text-blue-700 font-semibold' : ''
                }`}
              >
                About
              </button>
              <button
                type="button"
                onClick={() => handleNav('privacy')}
                className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentRoute === 'privacy' ? 'text-blue-700 font-semibold' : ''
                }`}
              >
                Privacy
              </button>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleNav(session ? 'results' : 'upload')}
                className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 cursor-pointer"
              >
                {session ? 'Open Audit' : 'Analyze My CSV'}
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
              <button
                type="button"
                onClick={() => handleNav('upload')}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold bg-blue-700 text-white"
              >
                {session ? 'Open Active Audit' : 'Analyze My CSV'}
              </button>
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Workspace Dashboard
              </button>
              <button
                type="button"
                onClick={() => handleNav('docs')}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Documentation
              </button>
              <button
                type="button"
                onClick={() => handleNav('about')}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => handleNav('privacy')}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => handleNav('terms')}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Terms of Use
              </button>
            </div>
          )}
        </header>

        <main className="flex-1">{children}</main>

        {/* Quiet Footer */}
        <footer className="border-t border-slate-200 bg-slate-50 text-slate-600">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              <div className="md:col-span-2 space-y-3">
                <BrandMark />
                <p className="text-sm text-slate-600 max-w-md leading-relaxed">
                  Find product catalog problems before they become store problems. All CSV parsing, validation, correction, and export steps run locally in your browser.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-3">Application</h3>
                <ul className="space-y-2 text-sm">
                  <li>
                    <button type="button" onClick={() => handleNav('upload')} className="hover:text-slate-900 cursor-pointer">
                      CSV Upload
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => handleNav('dashboard')} className="hover:text-slate-900 cursor-pointer">
                      Workspace Dashboard
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => handleNav('docs')} className="hover:text-slate-900 cursor-pointer">
                      Documentation
                    </button>
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-3">Company &amp; Policies</h3>
                <ul className="space-y-2 text-sm">
                  <li>
                    <button type="button" onClick={() => handleNav('about')} className="hover:text-slate-900 cursor-pointer">
                      About CatalogGuard
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => handleNav('privacy')} className="hover:text-slate-900 cursor-pointer">
                      Privacy Policy
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => handleNav('terms')} className="hover:text-slate-900 cursor-pointer">
                      Terms of Use
                    </button>
                  </li>
                </ul>
              </div>
            </div>
            <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
              <span>CatalogGuard — Local-first ecommerce CSV auditing software.</span>
              <span>No files are uploaded to external servers.</span>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  // Workspace Shell (Dashboard, Upload, Results, Preview, Corrections, Export)
  const navItems: Array<{
    route: AppRoute;
    label: string;
    icon: React.ReactNode;
    meta?: string;
    disabled?: boolean;
  }> = [
    {
      route: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
    },
    {
      route: 'upload',
      label: 'CSV Upload',
      icon: <Upload className="w-4 h-4 shrink-0" />,
    },
    {
      route: 'results',
      label: 'Validation Results',
      icon: <AlertCircle className="w-4 h-4 shrink-0" />,
      meta: session ? `${session.report.summary.totalErrors + session.report.summary.totalWarnings}` : undefined,
    },
    {
      route: 'preview',
      label: 'Data Preview',
      icon: <Table2 className="w-4 h-4 shrink-0" />,
      meta: session ? `${session.workingRows.length}` : undefined,
    },
    {
      route: 'corrections',
      label: 'Correction Workspace',
      icon: <Wrench className="w-4 h-4 shrink-0" />,
      meta: session && session.changes.length > 0 ? `${session.changes.length}` : undefined,
    },
    {
      route: 'export',
      label: 'Export',
      icon: <Download className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[272px] lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-5 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => handleNav('landing')}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md cursor-pointer"
            aria-label="Back to CatalogGuard Landing Page"
          >
            <BrandMark />
          </button>
        </div>

        <nav aria-label="Workspace Navigation" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-800 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap truncate">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.meta !== undefined && (
                  <span className="text-xs font-mono tabular-nums text-slate-500 ml-2 shrink-0">
                    {item.meta}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2 text-xs text-slate-500">
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <button type="button" onClick={() => handleNav('docs')} className="hover:text-slate-900 cursor-pointer">
              Docs
            </button>
            <button type="button" onClick={() => handleNav('privacy')} className="hover:text-slate-900 cursor-pointer">
              Privacy
            </button>
            <button type="button" onClick={() => handleNav('terms')} className="hover:text-slate-900 cursor-pointer">
              Terms
            </button>
            <button type="button" onClick={() => handleNav('about')} className="hover:text-slate-900 cursor-pointer">
              About
            </button>
          </div>
          <p className="text-slate-400">Local browser session only.</p>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200">
              <button type="button" onClick={() => handleNav('landing')}>
                <BrandMark />
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="w-11 h-11 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                aria-label="Close workspace navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav aria-label="Mobile Workspace Navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const active = currentRoute === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNav(item.route)}
                    className={`w-full flex items-center justify-between px-3 py-3 rounded-lg text-sm font-medium ${
                      active ? 'bg-blue-50 text-blue-800 font-semibold' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.meta !== undefined && (
                      <span className="text-xs font-mono tabular-nums text-slate-500">{item.meta}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 flex flex-wrap gap-3 text-xs text-slate-600">
              <button type="button" onClick={() => handleNav('docs')}>
                <span className="inline-flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" /> Docs</span>
              </button>
              <button type="button" onClick={() => handleNav('privacy')}>Privacy</button>
              <button type="button" onClick={() => handleNav('terms')}>Terms</button>
              <button type="button" onClick={() => handleNav('about')}>About</button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[272px] flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Open workspace navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={() => handleNav('landing')}
                className="text-slate-500 hover:text-slate-900 hidden sm:inline whitespace-nowrap shrink-0 cursor-pointer"
              >
                CatalogGuard
              </button>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {ROUTE_TITLES[currentRoute]}
              </span>
              {session && (
                <>
                  <span className="text-slate-300 hidden md:inline" aria-hidden="true">·</span>
                  <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-slate-500 font-mono truncate max-w-[220px]">
                    <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{session.fileName}</span>
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Customize validation rules and thresholds"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
              <span className="hidden sm:inline">
                Rule Settings{customRulesCount > 0 ? ` (${customRulesCount})` : ''}
              </span>
              <span className="sm:hidden">Rules</span>
            </button>
            {session && (
              <button
                type="button"
                onClick={onResetSession}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Clear all CSV data from memory"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Reset Session</span>
              </button>
            )}
            {currentRoute !== 'upload' && (
              <button
                type="button"
                onClick={() => handleNav('upload')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{session ? 'New CSV' : 'Upload CSV'}</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
