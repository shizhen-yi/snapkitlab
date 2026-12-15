import { Mail, ShieldCheck } from 'lucide-react';
import { buildPath } from '../config/routes';
import type { Language, PageId } from '../types';

interface FooterProps {
  pageId: PageId;
  language: Language;
  isToolPage: boolean;
  onNavigate: (pageId: PageId, lang?: Language) => void;
}

export function Footer({ pageId, language, isToolPage, onNavigate }: FooterProps) {
  const isZh = language === 'zh';

  const handleRouteClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    target: PageId
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <footer className="sticky bottom-0 z-30 mt-auto border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1680px] items-center justify-between gap-3 px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400 sm:px-4 sm:text-xs">
        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <a
            href={buildPath('home', language)}
            onClick={(e) => handleRouteClick(e, 'home')}
            className="font-semibold text-slate-800 transition-colors hover:text-indigo-500 dark:text-slate-200 dark:hover:text-indigo-300"
          >
            SnapKitLab
          </a>
          <span>·</span>
          <span>© 2026</span>
          <span className="hidden items-center gap-1 text-emerald-600 dark:text-emerald-400 lg:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{isZh ? '100% 本地浏览器处理' : '100% Client-Side Processing'}</span>
          </span>
        </div>

        <nav
          aria-label={isZh ? '页脚导航与法律信息' : 'Footer Navigation and Legal'}
          className="flex w-full items-center justify-between gap-3 overflow-x-auto whitespace-nowrap sm:w-auto sm:justify-end sm:gap-4"
        >
          {isToolPage && (
            <>
              <a
                href="#how-it-works"
                className="shrink-0 transition-colors hover:text-slate-900 dark:hover:text-white"
              >
                {isZh ? '使用说明' : 'How It Works'}
              </a>
              <a
                href="#conversion-rules"
                className="shrink-0 transition-colors hover:text-slate-900 dark:hover:text-white"
              >
                {isZh ? '转换规则' : 'Rules'}
              </a>
              <a
                href="#faq"
                className="shrink-0 transition-colors hover:text-slate-900 dark:hover:text-white"
              >
                {isZh ? '常见问题' : 'FAQ'}
              </a>
            </>
          )}
          <a
            href={buildPath('guides', language)}
            onClick={(e) => handleRouteClick(e, 'guides')}
            className={`shrink-0 transition-colors hover:text-slate-900 dark:hover:text-white ${
              pageId === 'guides' || pageId.startsWith('guide-')
                ? 'font-semibold text-indigo-600 dark:text-indigo-300'
                : ''
            }`}
          >
            {isZh ? '实战指南' : 'Guides'}
          </a>
          <a
            href={buildPath('about', language)}
            onClick={(e) => handleRouteClick(e, 'about')}
            className={`shrink-0 transition-colors hover:text-slate-900 dark:hover:text-white ${
              pageId === 'about' ? 'font-semibold text-indigo-600 dark:text-indigo-300' : ''
            }`}
          >
            {isZh ? '关于我们' : 'About'}
          </a>
          <a
            href={buildPath('privacy', language)}
            onClick={(e) => handleRouteClick(e, 'privacy')}
            className={`shrink-0 transition-colors hover:text-slate-900 dark:hover:text-white ${
              pageId === 'privacy' ? 'font-semibold text-indigo-600 dark:text-indigo-300' : ''
            }`}
          >
            {isZh ? '隐私政策' : 'Privacy Policy'}
          </a>
          <a
            href={buildPath('terms', language)}
            onClick={(e) => handleRouteClick(e, 'terms')}
            className={`shrink-0 transition-colors hover:text-slate-900 dark:hover:text-white ${
              pageId === 'terms' ? 'font-semibold text-indigo-600 dark:text-indigo-300' : ''
            }`}
          >
            {isZh ? '服务条款' : 'Terms'}
          </a>
          <a
            href="https://github.com/snapkitlab/snapkitlab"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 transition-colors hover:text-indigo-500 dark:hover:text-indigo-300"
          >
            <span>{isZh ? 'MIT 开源' : 'MIT Open Source'}</span>
          </a>
          <a
            href="mailto:contact@snapkitlab.com"
            title="contact@snapkitlab.com"
            className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] transition-colors hover:text-indigo-500 dark:hover:text-indigo-300"
          >
            <Mail className="h-3.5 w-3.5" />
            <span className="hidden md:inline">contact@snapkitlab.com</span>
            <span className="md:hidden">{isZh ? '联系我们' : 'Contact'}</span>
          </a>
        </nav>
      </div>
    </footer>
  );
}
