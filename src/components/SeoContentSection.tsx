import {
  ArrowRight,
  ArrowRightLeft,
  BookOpen,
  ChevronDown,
  FileCode2,
  FileSpreadsheet,
  GitCompareArrows,
  Grid2x2,
  ListTree,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { PAGE_MAP, TOOL_PAGES, buildPath } from '../config/routes';
import { GUIDES } from '../content/guides';
import type { Language, PageId } from '../types';

interface SeoContentSectionProps {
  pageId: PageId;
  language: Language;
  onNavigate: (pageId: PageId, lang?: Language) => void;
}

interface CommonStepsCopy {
  eyebrowTools: string;
  titleTools: string;
  subtitleTools: string;
  eyebrowHow: string;
  titleHow: string;
  subtitleHow: string;
  steps: { step: string; title: string; description: string }[];
  eyebrowRules: string;
  eyebrowFaq: string;
  titleFaq: string;
}

const COMMON_COPY: Record<Language, CommonStepsCopy> = {
  en: {
    eyebrowTools: 'All Free Local Tools',
    titleTools: 'Explore Every SnapKitLab Converter',
    subtitleTools:
      'Dedicated zero-upload landing pages for JSON, YAML, Excel, CSV, and JSONL / NDJSON workflows.',
    eyebrowHow: 'How It Works',
    titleHow: '3-Step Local Browser Workflow',
    subtitleHow:
      'Every conversion runs in browser memory—zero uploads, no account required, no server latency.',
    steps: [
      {
        step: '01',
        title: 'Paste or Drop Files',
        description:
          'Paste JSON, YAML, or JSONL directly, load built-in samples, or upload .json, .yaml, .yml, .jsonl, .ndjson, .xlsx, .xls, and .csv files.',
      },
      {
        step: '02',
        title: 'Configure Format Rules',
        description:
          'Pick 2/4-space indentation, force quotes, key sorting, nested object flattening, unflatten restoration, or skip-invalid-lines log recovery.',
      },
      {
        step: '03',
        title: 'Inspect & Export Locally',
        description:
          'Verify exact line/column syntax diagnostics or paginated table previews, then copy or download .yaml, .json, .jsonl, .xlsx, or UTF-8 BOM .csv.',
      },
    ],
    eyebrowRules: 'Specification & Edge Cases',
    eyebrowFaq: 'FAQ',
    titleFaq: 'Frequently Asked Questions',
  },
  zh: {
    eyebrowTools: '全部本地转换工具',
    titleTools: '探索 SnapKitLab 全套格式转换工具',
    subtitleTools:
      '覆盖 JSON、YAML、Excel、CSV 与 JSONL / NDJSON 的专属独立页面，全部 100% 本地浏览器运行。',
    eyebrowHow: '使用说明',
    titleHow: '三步完成本地安全转换',
    subtitleHow: '所有解析与导出均在浏览器本地内存中完成，零服务端上传、免登录、零网络延迟。',
    steps: [
      {
        step: '01',
        title: '粘贴或拖拽文件',
        description:
          '直接粘贴 JSON、YAML 或 JSONL，加载示例数据，或上传本地 .json、.yaml、.yml、.jsonl、.ndjson、.xlsx、.xls、.csv 文件。',
      },
      {
        step: '02',
        title: '配置格式与展平规则',
        description:
          '按需切换 2/4 空格缩进、强制引号、Key 排序、嵌套展平/还原，或开启 JSONL「跳过错误行」日志容错模式。',
      },
      {
        step: '03',
        title: '实时校验并本地导出',
        description:
          '查看行号高亮报错或分页表格预览，一键复制或下载 .yaml、.json、.jsonl、.xlsx 与防中文乱码的 UTF-8 BOM .csv。',
      },
    ],
    eyebrowRules: '规则细节与避坑说明',
    eyebrowFaq: 'FAQ',
    titleFaq: '开发者常见问题',
  },
};

export function SeoContentSection({
  pageId,
  language,
  onNavigate,
}: SeoContentSectionProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const common = COMMON_COPY[language];
  const pageDef = PAGE_MAP[pageId];
  const pageCopy = pageDef.copy[language];

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    target: PageId
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <section
      aria-label={language === 'zh' ? '工具导航、使用说明与常见问题' : 'Tools Directory, Usage Guide and FAQ'}
      className="mx-auto mt-6 w-full max-w-[1680px] space-y-10 px-3 pb-10 sm:px-4"
    >
      {/* Internal-linking Tool Directory (crucial for SEO discovery & user navigation) */}
      <div id="all-tools" className="scroll-mt-20 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-indigo-500 dark:text-indigo-400">
              <Grid2x2 className="h-3.5 w-3.5" />
              <span>{common.eyebrowTools}</span>
            </p>
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white sm:text-lg">
              {common.titleTools}
            </h2>
          </div>
          <p className="max-w-xl text-xs text-slate-500 dark:text-slate-400">
            {common.subtitleTools}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {TOOL_PAGES.map((tool) => {
            const toolCopy = tool.copy[language];
            const isCurrent = tool.id === pageId;
            const Icon =
              tool.id === 'excel-csv-diff'
                ? GitCompareArrows
                : tool.category === 'yaml'
                  ? FileCode2
                  : tool.category === 'excel'
                    ? FileSpreadsheet
                    : ListTree;
            const iconColor =
              tool.id === 'excel-csv-diff'
                ? 'text-teal-500 dark:text-teal-400'
                : tool.category === 'yaml'
                  ? 'text-indigo-500 dark:text-indigo-400'
                  : tool.category === 'excel'
                    ? 'text-emerald-500 dark:text-emerald-400'
                    : 'text-amber-500 dark:text-amber-400';

            return (
              <a
                key={tool.id}
                href={buildPath(tool.id, language)}
                onClick={(e) => handleLinkClick(e, tool.id)}
                className={`group flex flex-col justify-between rounded-xl border p-3.5 transition-all ${
                  isCurrent
                    ? 'border-indigo-500/50 bg-indigo-500/[0.07] shadow-xs dark:border-indigo-400/40 dark:bg-indigo-500/[0.12]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-indigo-500/35 hover:shadow-xs dark:hover:border-indigo-400/30'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
                      <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {toolCopy.navLabel}
                      </h3>
                    </div>
                    {toolCopy.badge && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        {toolCopy.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                    {toolCopy.cardSummary}
                  </p>
                </div>
                <div className="mt-2.5 flex items-center gap-1 text-[11px] font-medium text-indigo-600 opacity-85 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100 dark:text-indigo-400">
                  <span>{language === 'zh' ? '打开工具' : 'Open tool'}</span>
                  <ArrowRight className="h-3 w-3" />
                </div>
              </a>
            );
          })}
        </div>
      </div>

      {/* Page-specific Conversion & Edge-Case Rules */}
      {pageCopy.highlights.length > 0 && (
        <div id="conversion-rules" className="scroll-mt-20 space-y-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{common.eyebrowRules}</span>
            </p>
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white sm:text-lg">
              {pageCopy.useCaseTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {pageCopy.highlights.map((bullet) => (
              <article
                key={bullet.label}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs"
              >
                <div className="mb-2 flex items-center gap-2">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-indigo-500/20 bg-indigo-500/10 text-indigo-500 dark:text-indigo-300">
                    <ArrowRightLeft className="h-3 w-3" />
                  </div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 sm:text-sm">
                    {bullet.label}
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {bullet.detail}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* How It Works */}
      <div id="how-it-works" className="scroll-mt-20 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-indigo-500 dark:text-indigo-400">
              <BookOpen className="h-3.5 w-3.5" />
              <span>{common.eyebrowHow}</span>
            </p>
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white sm:text-lg">
              {common.titleHow}
            </h2>
          </div>
          <p className="max-w-xl text-xs text-slate-500 dark:text-slate-400">
            {common.subtitleHow}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {common.steps.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs"
            >
              <span className="mb-2 inline-block rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-600 dark:bg-white/[0.06] dark:text-indigo-300">
                STEP {item.step}
              </span>
              <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {item.title}
              </h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Page-specific Developer FAQ (100% aligned with FAQPage JSON-LD) */}
      {pageCopy.faqs.length > 0 && (
        <div id="faq" className="scroll-mt-20 space-y-4">
          <div className="space-y-1">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-indigo-500 dark:text-indigo-400">
              {common.eyebrowFaq}
            </p>
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white sm:text-lg">
              {common.titleFaq}
            </h2>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs">
            {pageCopy.faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div key={faq.question}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-slate-50/70 dark:hover:bg-white/[0.02]"
                  >
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 sm:text-sm">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-indigo-500' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[var(--border-subtle)] bg-slate-50/50 px-4 py-3 text-xs leading-relaxed text-slate-600 dark:bg-black/15 dark:text-slate-400">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* Featured Engineering Guides (boosts internal linking & AdSense content depth) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-violet-500 dark:text-violet-400">
              <BookOpen className="h-3.5 w-3.5" />
              <span>{language === 'zh' ? '开发者实战指南' : 'Engineering Guides'}</span>
            </p>
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white sm:text-lg">
              {language === 'zh' ? '深度避坑教程与最佳实践' : 'Troubleshooting Guides & Best Practices'}
            </h2>
          </div>
          <a
            href={buildPath('guides', language)}
            onClick={(e) => handleLinkClick(e, 'guides')}
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            <span>{language === 'zh' ? '查看全部指南' : 'View all guides'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GUIDES.map((guide) => {
            const gCopy = guide.copy[language];
            return (
              <a
                key={guide.id}
                href={buildPath(guide.id, language)}
                onClick={(e) => handleLinkClick(e, guide.id)}
                className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-all hover:border-indigo-500/40 hover:shadow-xs"
              >
                <div className="space-y-1.5">
                  <span className="inline-block rounded bg-indigo-500/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                    {gCopy.tag}
                  </span>
                  <h3 className="text-xs font-semibold leading-snug text-slate-900 group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-300">
                    {gCopy.title}
                  </h3>
                  <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                    {gCopy.summary}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                  <span>{language === 'zh' ? '阅读指南' : 'Read guide'}</span>
                  <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
