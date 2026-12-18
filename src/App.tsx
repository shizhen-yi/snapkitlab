import {
  ArrowLeftRight,
  BookOpen,
  ChevronRight,
  FileCode2,
  FileSpreadsheet,
  GitCompareArrows,
  Languages,
  ListTree,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ExcelDiffTool } from './components/ExcelDiffTool';
import { Footer } from './components/Footer';
import { GuidesPage } from './components/GuidesPage';
import { JsonExcelConverter } from './components/JsonExcelConverter';
import { JsonYamlConverter } from './components/JsonYamlConverter';
import { JsonlConverter, type JsonlMode } from './components/JsonlConverter';
import { LegalAndAboutPage } from './components/LegalAndAboutPage';
import { SeoContentSection } from './components/SeoContentSection';
import type { GuidePageId } from './content/guides';
import {
  PAGE_MAP,
  buildCanonicalUrl,
  buildPath,
  buildStructuredData,
  parseRoute,
} from './config/routes';
import { TRANSLATIONS } from './i18n/translations';
import type { Language, MainTab, PageId, ThemeMode } from './types';

interface ToastState {
  id: number;
  message: string;
  type: 'info' | 'error';
}

interface AppProps {
  initialPathname?: string;
}

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = localStorage.getItem('snapkitlab-theme');
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function getTabForPage(pageId: PageId): MainTab {
  switch (pageId) {
    case 'excel-csv-diff':
      return 'excel-diff';
    case 'json-to-excel':
    case 'excel-to-json':
    case 'json-to-csv':
    case 'csv-to-json':
      return 'json-excel';
    case 'jsonl-to-excel':
    case 'jsonl-to-csv':
    case 'jsonl-to-json':
    case 'json-to-jsonl':
    case 'openai-batch-jsonl-to-excel':
      return 'jsonl';
    default:
      return 'json-yaml';
  }
}

function getJsonlModeForPage(pageId: PageId): JsonlMode {
  switch (pageId) {
    case 'jsonl-to-json':
      return 'jsonl-to-json';
    case 'json-to-jsonl':
      return 'json-to-jsonl';
    default:
      return 'jsonl-to-table';
  }
}

function getSiblingToolPages(pageId: PageId): PageId[] {
  const cat = PAGE_MAP[pageId].category;
  if (cat === 'yaml') return ['json-to-yaml', 'yaml-to-json'];
  if (cat === 'excel') {
    return ['excel-csv-diff', 'json-to-excel', 'excel-to-json', 'json-to-csv', 'csv-to-json'];
  }
  if (cat === 'jsonl') {
    return [
      'openai-batch-jsonl-to-excel',
      'jsonl-to-excel',
      'jsonl-to-csv',
      'jsonl-to-json',
      'json-to-jsonl',
    ];
  }
  return [
    'openai-batch-jsonl-to-excel',
    'excel-csv-diff',
    'json-to-yaml',
    'json-to-excel',
    'json-to-csv',
  ];
}

function isGuidePageId(pageId: PageId): pageId is 'guides' | GuidePageId {
  return pageId === 'guides' || pageId.startsWith('guide-');
}

function syncDocumentHead(pageId: PageId, language: Language): void {
  if (typeof document === 'undefined') return;
  const page = PAGE_MAP[pageId];
  const copy = page.copy[language];
  const canonicalUrl = buildCanonicalUrl(pageId, language);
  const enUrl = buildCanonicalUrl(pageId, 'en');
  const zhUrl = buildCanonicalUrl(pageId, 'zh');

  document.title = copy.title;
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';

  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector<HTMLMetaElement>(selector);
    if (el) el.content = content;
  };

  setMeta('meta[name="description"]', copy.description);
  setMeta('meta[name="keywords"]', copy.keywords);
  setMeta('meta[property="og:title"]', copy.title);
  setMeta('meta[property="og:description"]', copy.description);
  setMeta('meta[property="og:url"]', canonicalUrl);
  setMeta('meta[property="og:locale"]', language === 'zh' ? 'zh_CN' : 'en_US');
  setMeta('meta[name="twitter:title"]', copy.title);
  setMeta('meta[name="twitter:description"]', copy.description);

  const canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonicalLink) canonicalLink.href = canonicalUrl;

  const enAlt = document.querySelector<HTMLLinkElement>('link[rel="alternate"][hreflang="en"]');
  if (enAlt) enAlt.href = enUrl;
  const zhAlt = document.querySelector<HTMLLinkElement>('link[rel="alternate"][hreflang="zh-Hans"]');
  if (zhAlt) zhAlt.href = zhUrl;
  const defaultAlt = document.querySelector<HTMLLinkElement>(
    'link[rel="alternate"][hreflang="x-default"]'
  );
  if (defaultAlt) defaultAlt.href = enUrl;

  const ldScript = document.getElementById('snapkitlab-jsonld');
  if (ldScript) {
    ldScript.textContent = JSON.stringify(buildStructuredData(pageId, language));
  }
}

export default function App({ initialPathname }: AppProps) {
  const initialRoute = parseRoute(
    initialPathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/')
  );

  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [pageId, setPageId] = useState<PageId>(initialRoute.pageId);
  const [language, setLanguage] = useState<Language>(initialRoute.language);
  const [toast, setToast] = useState<ToastState | null>(null);

  const t = TRANSLATIONS[language];
  const currentPage = PAGE_MAP[pageId];
  const currentCopy = currentPage.copy[language];
  const activeTab = getTabForPage(pageId);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('snapkitlab-theme', theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [theme]);

  useEffect(() => {
    syncDocumentHead(pageId, language);
    if (typeof window !== 'undefined') {
      const canonicalPath = buildPath(pageId, language);
      const currentMatch = parseRoute(window.location.pathname);
      if (!currentMatch.isNotFound && window.location.pathname !== canonicalPath) {
        window.history.replaceState({}, '', canonicalPath + window.location.search + window.location.hash);
      }
    }
    try {
      localStorage.setItem('snapkitlab-lang', language);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [pageId, language]);

  useEffect(() => {
    const handlePopState = () => {
      const match = parseRoute(window.location.pathname);
      setPageId(match.pageId);
      setLanguage(match.language);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = useCallback(
    (nextPageId: PageId, nextLang?: Language) => {
      const targetLang = nextLang ?? language;
      const nextPath = buildPath(nextPageId, targetLang);
      setPageId(nextPageId);
      setLanguage(targetLang);

      if (typeof window !== 'undefined') {
        if (window.location.pathname !== nextPath) {
          window.history.pushState({}, '', nextPath);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [language]
  );

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetPageId: PageId
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateTo(targetPageId);
  };

  const showToast = useCallback((message: string, type: 'info' | 'error' = 'info') => {
    const id = Date.now();
    setToast({ id, message, type });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 2600);
  }, []);

  const isLegalOrAbout =
    pageId === 'about' || pageId === 'privacy' || pageId === 'terms';
  const isGuidePage = isGuidePageId(pageId);
  const isToolView = !isLegalOrAbout && !isGuidePage;

  const siblingPages = getSiblingToolPages(pageId);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-4">
          {/* Left: Brand & Primary Converter Navigation */}
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-3 sm:gap-4">
            <a
              href={buildPath('home', language)}
              onClick={(e) => handleNavClick(e, 'home')}
              className="flex items-center gap-2.5 transition-opacity hover:opacity-90"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/30 bg-gradient-to-br from-indigo-500/20 to-violet-500/15 text-indigo-500 dark:text-indigo-300">
                <ArrowLeftRight className="h-4 w-4" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                  {t.brandName}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.brandSubtitle}
                </p>
              </div>
            </a>

            <nav
              aria-label="Converter Mode Switcher"
              className="inline-flex flex-wrap rounded-xl border border-[var(--border-subtle)] bg-slate-100/90 p-0.5 dark:bg-[#0b0d11]"
            >
              <a
                href={buildPath('json-to-yaml', language)}
                onClick={(e) => handleNavClick(e, 'json-to-yaml')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  isToolView && activeTab === 'json-yaml'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1a1f2b] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <FileCode2 className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                <span>{t.tabJsonYaml}</span>
              </a>

              <a
                href={buildPath('json-to-excel', language)}
                onClick={(e) => handleNavClick(e, 'json-to-excel')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  isToolView && activeTab === 'json-excel'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1a1f2b] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
                <span>{t.tabJsonExcel}</span>
              </a>

              <a
                href={buildPath('openai-batch-jsonl-to-excel', language)}
                onClick={(e) => handleNavClick(e, 'openai-batch-jsonl-to-excel')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  isToolView && activeTab === 'jsonl'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1a1f2b] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <ListTree className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
                <span>{t.tabJsonl}</span>
                <span className="rounded bg-amber-500/15 px-1 py-0.2 font-mono text-[9px] font-bold text-amber-700 dark:text-amber-300">
                  AI
                </span>
              </a>

              <a
                href={buildPath('excel-csv-diff', language)}
                onClick={(e) => handleNavClick(e, 'excel-csv-diff')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  isToolView && activeTab === 'excel-diff'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1a1f2b] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <GitCompareArrows className="h-3.5 w-3.5 text-teal-500 dark:text-teal-400" />
                <span>{t.tabExcelDiff}</span>
                <span className="rounded bg-teal-500/15 px-1 py-0.2 font-mono text-[9px] font-bold text-teal-700 dark:text-teal-300">
                  NEW
                </span>
              </a>

              <a
                href={buildPath('guides', language)}
                onClick={(e) => handleNavClick(e, 'guides')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  isGuidePage
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1a1f2b] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 text-violet-500 dark:text-violet-400" />
                <span>{t.tabGuides}</span>
              </a>
            </nav>
          </div>

          {/* Right: Privacy Badge, Language Toggle & Theme Toggle */}
          <div className="flex items-center gap-2">
            <div
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/8 px-3 py-1 text-xs font-medium text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-300"
              title={t.privacyBadgeFull}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden xl:inline">{t.privacyBadgeFull}</span>
              <span className="xl:hidden">{t.privacyBadgeShort}</span>
            </div>

            <a
              href="https://github.com/snapkitlab/snapkitlab"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.githubRepoTitle}
              title={t.githubRepoTitle}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-slate-100/70 text-slate-600 transition-colors hover:bg-slate-200/80 hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.1] dark:hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-4 w-4 fill-current"
              >
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
            </a>

            <button
              type="button"
              onClick={() => navigateTo(pageId, language === 'en' ? 'zh' : 'en')}
              title={t.toggleLangTitle}
              aria-label={t.toggleLangTitle}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-slate-100/70 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/80 hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:bg-white/[0.1] dark:hover:text-white"
            >
              <Languages className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
              <span className="font-mono text-[11px]">
                <span
                  className={
                    language === 'en'
                      ? 'font-bold text-indigo-600 dark:text-indigo-300'
                      : 'opacity-60'
                  }
                >
                  EN
                </span>
                <span className="mx-1 opacity-40">/</span>
                <span
                  className={
                    language === 'zh'
                      ? 'font-bold text-indigo-600 dark:text-indigo-300'
                      : 'opacity-60'
                  }
                >
                  中文
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
              title={theme === 'dark' ? t.switchToLight : t.switchToDark}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-slate-100/70 text-slate-600 transition-colors hover:bg-slate-200/80 hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.1] dark:hover:text-white"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-600" />
              )}
            </button>
          </div>
        </div>
      </header>

      {isLegalOrAbout ? (
        <main className="flex-1">
          <LegalAndAboutPage
            pageId={pageId}
            language={language}
            onNavigate={navigateTo}
          />
        </main>
      ) : isGuidePage ? (
        <main className="flex-1">
          <GuidesPage
            pageId={pageId}
            language={language}
            onNavigate={navigateTo}
          />
        </main>
      ) : (
        <>
          {/* Compact Page-Specific SEO Hero & Quick Route Pills */}
          <section className="mx-auto w-full max-w-[1680px] px-3 pt-3 sm:px-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-4 py-2.5">
              <div className="min-w-0 space-y-0.5">
                {pageId !== 'home' && (
                  <nav
                    aria-label="Breadcrumb"
                    className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400"
                  >
                    <a
                      href={buildPath('home', language)}
                      onClick={(e) => handleNavClick(e, 'home')}
                      className="transition-colors hover:text-indigo-500 dark:hover:text-indigo-300"
                    >
                      SnapKitLab
                    </a>
                    <ChevronRight className="h-3 w-3 opacity-60" />
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {currentCopy.navLabel}
                    </span>
                  </nav>
                )}
                <h1 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white sm:text-base">
                  {currentCopy.h1}
                </h1>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {currentCopy.heroSubtitle}
                </p>
              </div>

              {/* Direct route pills to sibling tools */}
              <div className="flex flex-wrap items-center gap-1.5">
                {siblingPages.map((siblingId) => {
                  const sibCopy = PAGE_MAP[siblingId].copy[language];
                  const active = siblingId === pageId;
                  return (
                    <a
                      key={siblingId}
                      href={buildPath(siblingId, language)}
                      onClick={(e) => handleNavClick(e, siblingId)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-indigo-500/45 bg-indigo-500/12 text-indigo-700 dark:border-indigo-400/40 dark:text-indigo-200'
                          : 'border-[var(--border-subtle)] bg-slate-50/70 text-slate-600 hover:border-indigo-400/40 hover:text-slate-900 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {sibCopy.navLabel}
                    </a>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Main Converter Workspace */}
          <main
            className={
              activeTab === 'excel-diff'
                ? 'mx-auto flex w-full max-w-[1680px] flex-col p-3 sm:p-4'
                : 'mx-auto flex w-full max-w-[1680px] flex-col p-3 sm:p-4 lg:h-[calc(100vh-165px)] lg:min-h-[480px] lg:max-h-[760px]'
            }
          >
            {activeTab === 'excel-diff' && (
              <ExcelDiffTool t={t} onToast={showToast} />
            )}
            {activeTab === 'json-yaml' && (
              <JsonYamlConverter
                key={pageId === 'yaml-to-json' ? 'yaml-to-json' : 'json-to-yaml'}
                theme={theme}
                t={t}
                onToast={showToast}
                initialDirection={
                  pageId === 'yaml-to-json' ? 'yaml-to-json' : 'json-to-yaml'
                }
              />
            )}
            {activeTab === 'json-excel' && (
              <JsonExcelConverter
                key={
                  pageId === 'excel-to-json' || pageId === 'csv-to-json'
                    ? 'excel-to-json'
                    : 'json-to-excel'
                }
                theme={theme}
                t={t}
                onToast={showToast}
                initialMode={
                  pageId === 'excel-to-json' || pageId === 'csv-to-json'
                    ? 'excel-to-json'
                    : 'json-to-excel'
                }
                primaryExportFormat={pageId === 'json-to-csv' ? 'csv' : 'xlsx'}
              />
            )}
            {activeTab === 'jsonl' && (
              <JsonlConverter
                key={`${getJsonlModeForPage(pageId)}-${pageId === 'openai-batch-jsonl-to-excel' ? 'openai' : 'std'}`}
                theme={theme}
                t={t}
                onToast={showToast}
                initialMode={getJsonlModeForPage(pageId)}
                primaryExportFormat={pageId === 'jsonl-to-csv' ? 'csv' : 'xlsx'}
                initialPreset={
                  pageId === 'openai-batch-jsonl-to-excel' ? 'openai-batch' : 'default'
                }
              />
            )}
          </main>

          {/* Internal Tool Directory, Page-Specific Rules, How-To & FAQ */}
          <SeoContentSection
            pageId={pageId}
            language={language}
            onNavigate={navigateTo}
          />
        </>
      )}

      {/* Compliance Footer with real crawlable URLs */}
      <Footer
        pageId={pageId}
        language={language}
        isToolPage={isToolView}
        onNavigate={navigateTo}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed right-4 bottom-12 z-50">
          <div
            role="status"
            className={`rounded-lg border px-3.5 py-2 text-xs font-medium shadow-lg backdrop-blur-md transition-all ${
              toast.type === 'error'
                ? 'border-red-500/35 bg-red-950/90 text-red-200'
                : 'border-[var(--border-subtle)] bg-slate-900/90 text-slate-100 dark:bg-[#1a1f2b]/95'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
