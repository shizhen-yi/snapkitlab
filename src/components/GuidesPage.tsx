import { ArrowLeft, ArrowRight, BookOpen, Clock, ShieldCheck, Sparkles } from 'lucide-react';
import { PAGE_MAP, buildPath } from '../config/routes';
import { GUIDES, GUIDE_MAP, type GuidePageId } from '../content/guides';
import type { Language, PageId } from '../types';

interface GuidesPageProps {
  pageId: 'guides' | GuidePageId;
  language: Language;
  onNavigate: (pageId: PageId, lang?: Language) => void;
}

export function GuidesPage({ pageId, language, onNavigate }: GuidesPageProps) {
  const isZh = language === 'zh';

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    target: PageId
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  if (pageId === 'guides') {
    return (
      <section className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10">
        <div className="mb-6">
          <a
            href={buildPath('home', language)}
            onClick={(e) => handleLinkClick(e, 'home')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isZh ? '返回 SnapKitLab 工具箱' : 'Back to SnapKitLab Toolkit'}</span>
          </a>
        </div>

        <header className="mb-8 space-y-2">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-indigo-500 dark:text-indigo-400">
            <BookOpen className="h-4 w-4" />
            <span>{isZh ? '开发者实战指南' : 'Developer Engineering Guides'}</span>
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {isZh
              ? 'JSON、YAML、Excel / CSV 与 AI Batch JSONL 避坑实战'
              : 'Practical Guides for JSON, YAML, Excel / CSV & AI Batch JSONL'}
          </h1>
          <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            {isZh
              ? '聚焦真实开发与 AI 数据工程中的高频痛点——每篇指南都配有可直接本地试用的零上传工具。'
              : 'Deep, zero-fluff engineering guides for real data format pitfalls—each paired with a 100% client-side interactive converter.'}
          </p>
        </header>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {GUIDES.map((guide) => {
            const copy = guide.copy[language];
            const toolCopy = PAGE_MAP[guide.relatedToolId].copy[language];
            return (
              <article
                key={guide.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xs transition-all hover:border-indigo-500/40 hover:shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="rounded-md bg-indigo-500/12 px-2 py-0.5 font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                      {copy.tag}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <Clock className="h-3 w-3" />
                      {copy.readTime}
                    </span>
                  </div>

                  <h2 className="text-base font-bold leading-snug text-slate-900 dark:text-white">
                    <a
                      href={buildPath(guide.id, language)}
                      onClick={(e) => handleLinkClick(e, guide.id)}
                      className="block transition-colors hover:text-indigo-600 dark:hover:text-indigo-300"
                    >
                      {copy.title}
                    </a>
                  </h2>

                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {copy.summary}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5 text-xs">
                  <a
                    href={buildPath(guide.id, language)}
                    onClick={(e) => handleLinkClick(e, guide.id)}
                    className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
                  >
                    <span>{isZh ? '阅读全文' : 'Read guide'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>

                  <a
                    href={buildPath(guide.relatedToolId, language)}
                    onClick={(e) => handleLinkClick(e, guide.relatedToolId)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-slate-50/70 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-indigo-400/50 hover:text-indigo-600 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:text-indigo-300"
                  >
                    {toolCopy.navLabel} →
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  const guide = GUIDE_MAP[pageId];
  const copy = guide.copy[language];
  const otherGuides = GUIDES.filter((g) => g.id !== pageId);

  return (
    <article className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <a
          href={buildPath('guides', language)}
          onClick={(e) => handleLinkClick(e, 'guides')}
          className="inline-flex items-center gap-1.5 font-medium text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{isZh ? '返回全部实战指南' : 'All Developer Guides'}</span>
        </a>
        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
          <span className="rounded bg-indigo-500/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
            {copy.tag}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {copy.readTime}
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm sm:p-8">
        <header className="space-y-3 border-b border-[var(--border-subtle)] pb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {copy.title}
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {copy.summary}
          </p>
        </header>

        {/* Top interactive tool CTA */}
        <div className="my-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-indigo-500/30 bg-indigo-500/[0.07] p-4 dark:bg-indigo-500/[0.11]">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isZh ? '在线立即免费试用（100% 本地无上传）' : 'Try It Live Now (100% Local · Zero Uploads)'}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {copy.ctaDescription}
            </p>
          </div>
          <a
            href={buildPath(guide.relatedToolId, language)}
            onClick={(e) => handleLinkClick(e, guide.relatedToolId)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-500"
          >
            <span>{copy.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Guide Body */}
        <div className="space-y-8 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {copy.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                {section.heading}
              </h2>
              {section.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
              {section.bullets && (
                <ul className="list-disc space-y-2 pl-5 text-sm">
                  {section.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
              {section.code && (
                <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#0e1117]">
                  <div className="border-b border-white/10 px-3.5 py-2 font-mono text-[11px] font-medium text-slate-400">
                    {section.code.label}
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
                    <code>{section.code.content}</code>
                  </pre>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>
              {isZh
                ? '所有数据均在您的本地浏览器内存中解析，绝不上传至任何服务器。'
                : 'Every byte is processed locally inside your browser memory—never sent to any server.'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={buildPath(guide.relatedToolId, language)}
              onClick={(e) => handleLinkClick(e, guide.relatedToolId)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
            >
              <span>{PAGE_MAP[guide.relatedToolId].copy[language].navLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <a
              href={buildPath(guide.secondaryToolId, language)}
              onClick={(e) => handleLinkClick(e, guide.secondaryToolId)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-400/50 dark:text-slate-200"
            >
              <span>{PAGE_MAP[guide.secondaryToolId].copy[language].navLabel}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Related Guides */}
      <div className="mt-8 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          {isZh ? '更多实战指南' : 'More Engineering Guides'}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {otherGuides.map((item) => (
            <a
              key={item.id}
              href={buildPath(item.id, language)}
              onClick={(e) => handleLinkClick(e, item.id)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-all hover:border-indigo-500/40"
            >
              <span className="font-mono text-[10px] font-semibold uppercase text-indigo-600 dark:text-indigo-400">
                {item.copy[language].tag}
              </span>
              <h3 className="mt-1 text-xs font-semibold leading-snug text-slate-900 dark:text-slate-100">
                {item.copy[language].title}
              </h3>
            </a>
          ))}
        </div>
      </div>
    </article>
  );
}
