import { X } from 'lucide-react';
import { useEffect } from 'react';
import type { Language } from '../types';

export type LegalDocType = 'privacy' | 'terms' | null;

interface LegalModalProps {
  docType: LegalDocType;
  language: Language;
  onClose: () => void;
}

export function LegalModal({ docType, language, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!docType) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [docType, onClose]);

  if (!docType) return null;

  const isZh = language === 'zh';
  const title =
    docType === 'privacy'
      ? isZh
        ? '隐私政策 (Privacy Policy)'
        : 'Privacy Policy'
      : isZh
        ? '服务条款 (Terms of Service)'
        : 'Terms of Service';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          <h2
            id="legal-modal-title"
            className="text-base font-semibold text-slate-900 dark:text-white"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isZh ? '关闭弹窗' : 'Close modal'}
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {docType === 'privacy' ? (
            isZh ? (
              <>
                <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                  最近更新：2026 年 12 月 · SnapKitLab (https://snapkitlab.com)
                </p>

                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    1. 100% 本地浏览器处理，零服务端上传
                  </h3>
                  <p>
                    SnapKitLab 采用纯静态本地优先架构。您输入、粘贴或上传的所有 JSON、YAML、Excel
                    （.xlsx / .xls）及 CSV 数据，均仅在您当前浏览器的本地内存中完成解析与转换。
                    我们不会将您的任何数据发送、上传、记录、存储或审查于任何远程服务器。
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    2. 浏览器本地存储 (localStorage)
                  </h3>
                  <p>
                    本工具仅使用浏览器的 <code>localStorage</code> 保存界面偏好设置（例如深色/浅色主题
                    <code>snapkitlab-theme</code> 与界面语言 <code>snapkitlab-lang</code>），不会向本地存储写入任何业务文件内容或个人敏感信息。
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    3. Google AdSense 与第三方广告 Cookie 说明
                  </h3>
                  <p>
                    为持续向全球开发者免费提供工具服务，本站可能会展示由 Google AdSense 及第三方广告合作伙伴提供的广告：
                  </p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>
                      包括 Google 在内的第三方供应商会使用 Cookie，根据用户此前对本网站或其他网站的访问记录展示广告。
                    </li>
                    <li>
                      Google 使用广告 Cookie 可使其及其合作伙伴根据用户对 SnapKitLab 及其他互联网网站的访问情况向用户投放广告。
                    </li>
                    <li>
                      您可以随时访问{' '}
                      <a
                        href="https://www.google.com/settings/ads"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-500 underline hover:text-indigo-400"
                      >
                        Google 广告设置
                      </a>{' '}
                      或{' '}
                      <a
                        href="https://www.aboutads.info/choices/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-500 underline hover:text-indigo-400"
                      >
                        www.aboutads.info
                      </a>{' '}
                      停用个性化广告。
                    </li>
                  </ul>
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    4. 联系方式
                  </h3>
                  <p>
                    如对本隐私政策有任何疑问，请发送邮件至{' '}
                    <a
                      href="mailto:contact@snapkitlab.com"
                      className="font-mono text-indigo-500 underline hover:text-indigo-400"
                    >
                      contact@snapkitlab.com
                    </a>
                    。
                  </p>
                </section>
              </>
            ) : (
              <>
                <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                  Last Updated: December 2026 · SnapKitLab (https://snapkitlab.com)
                </p>

                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    1. 100% Client-Side Data Processing
                  </h3>
                  <p>
                    SnapKitLab is built with a strict local-first architecture. All JSON, YAML,
                    Excel (.xlsx / .xls), and CSV data you type, paste, or upload is parsed and
                    converted exclusively inside your local web browser memory. We never transmit,
                    upload, log, store, or inspect your payloads or files on any server.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    2. Local Browser Storage (localStorage)
                  </h3>
                  <p>
                    SnapKitLab uses browser <code>localStorage</code> solely to remember UI
                    preferences such as theme (<code>snapkitlab-theme</code>) and language (
                    <code>snapkitlab-lang</code>). No personal data or conversion contents are
                    persisted.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    3. Google AdSense &amp; Third-Party Advertising Cookies
                  </h3>
                  <p>
                    To keep SnapKitLab free for developers worldwide, we may display advertisements
                    served by Google AdSense and its third-party advertising partners:
                  </p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>
                      Third-party vendors, including Google, use cookies to serve ads based on a
                      user&apos;s prior visits to this website or other websites on the internet.
                    </li>
                    <li>
                      Google&apos;s use of advertising cookies enables it and its partners to serve
                      ads to users based on their visit to SnapKitLab and/or other sites on the
                      Internet.
                    </li>
                    <li>
                      Users may opt out of personalized advertising by visiting{' '}
                      <a
                        href="https://www.google.com/settings/ads"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-500 underline hover:text-indigo-400"
                      >
                        Google Ads Settings
                      </a>{' '}
                      or{' '}
                      <a
                        href="https://www.aboutads.info/choices/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-500 underline hover:text-indigo-400"
                      >
                        www.aboutads.info
                      </a>
                      .
                    </li>
                  </ul>
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    4. Contact Information
                  </h3>
                  <p>
                    If you have any questions about this Privacy Policy, please contact us at{' '}
                    <a
                      href="mailto:contact@snapkitlab.com"
                      className="font-mono text-indigo-500 underline hover:text-indigo-400"
                    >
                      contact@snapkitlab.com
                    </a>
                    .
                  </p>
                </section>
              </>
            )
          ) : isZh ? (
            <>
              <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                最近更新：2026 年 12 月 · SnapKitLab (https://snapkitlab.com)
              </p>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  1. 条款接受
                </h3>
                <p>
                  访问并使用 SnapKitLab（以下简称“本服务”），即表示您同意受本服务条款约束。若您不同意任何条款内容，请停止使用本服务。
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  2. 使用许可与规范
                </h3>
                <p>
                  SnapKitLab 为个人学习、开源项目及商业开发工作流提供免费的纯前端格式转换工具。您同意不通过自动化恶意抓取或异常请求干扰本站静态托管基础设施的正常运行。
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  3. 免责声明（按“现状”提供）
                </h3>
                <p>
                  本服务按“现状”及“可用”状态提供，不附带任何明示或暗示的担保。尽管我们致力于保障 JSON、YAML、Excel 与 CSV 解析与导出的准确性，但在将转换结果用于生产环境或关键业务前，您应自行核验结果。
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  4. 联系方式
                </h3>
                <p>
                  如有服务条款相关问题或反馈建议，请联系{' '}
                  <a
                    href="mailto:contact@snapkitlab.com"
                    className="font-mono text-indigo-500 underline hover:text-indigo-400"
                  >
                    contact@snapkitlab.com
                  </a>
                  。
                </p>
              </section>
            </>
          ) : (
            <>
              <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                Last Updated: December 2026 · SnapKitLab (https://snapkitlab.com)
              </p>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  1. Acceptance of Terms
                </h3>
                <p>
                  By accessing and using SnapKitLab (&ldquo;the Service&rdquo;), you agree to be
                  bound by these Terms of Service. If you do not agree with any part of these
                  terms, please discontinue use of the Service.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  2. License &amp; Acceptable Use
                </h3>
                <p>
                  SnapKitLab provides free, client-side developer format conversion utilities for
                  personal, educational, and commercial workflows. You agree not to abuse,
                  automate excessive scraping against, or disrupt the static hosting infrastructure
                  of the Service.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  3. Disclaimer of Warranties (&ldquo;As-Is&rdquo;)
                </h3>
                <p>
                  The Service is provided on an &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo;
                  basis without warranties of any kind. While we strive for accurate JSON, YAML,
                  Excel, and CSV parsing, you are responsible for validating converted output
                  before using it in production systems.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  4. Contact
                </h3>
                <p>
                  Questions or feedback regarding these Terms of Service may be sent to{' '}
                  <a
                    href="mailto:contact@snapkitlab.com"
                    className="font-mono text-indigo-500 underline hover:text-indigo-400"
                  >
                    contact@snapkitlab.com
                  </a>
                  .
                </p>
              </section>
            </>
          )}
        </div>

        <div className="flex justify-end border-t border-[var(--border-subtle)] bg-slate-50/70 px-5 py-3 dark:bg-black/20">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
          >
            {isZh ? '关闭' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
