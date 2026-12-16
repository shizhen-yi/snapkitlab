import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react';
import { buildPath } from '../config/routes';
import type { Language, PageId } from '../types';

interface LegalAndAboutPageProps {
  pageId: 'about' | 'privacy' | 'terms';
  language: Language;
  onNavigate: (pageId: PageId, lang?: Language) => void;
}

export function LegalAndAboutPage({
  pageId,
  language,
  onNavigate,
}: LegalAndAboutPageProps) {
  const isZh = language === 'zh';

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    target: PageId
  ) => {
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <article className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-10">
      <div className="mb-6">
        <a
          href={buildPath('home', language)}
          onClick={(e) => handleLinkClick(e, 'home')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{isZh ? '返回 SnapKitLab 工具首页' : 'Back to SnapKitLab Toolkit'}</span>
        </a>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm sm:p-8">
        {pageId === 'about' && (
          <div className="space-y-6 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <header className="space-y-2 border-b border-[var(--border-subtle)] pb-5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{isZh ? '100% 纯静态 · 本地优先架构' : '100% Static · Local-First Architecture'}</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {isZh ? '关于 SnapKitLab' : 'About SnapKitLab'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                https://snapkitlab.com · {isZh ? '面向开发者的纯本地数据格式转换工具箱' : 'Client-Side Developer Data Conversion Toolkit'}
              </p>
            </header>

            {isZh ? (
              <>
                <section className="space-y-2">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    1. 为什么做 SnapKitLab？
                  </h2>
                  <p>
                    日常开发中，我们频繁需要在 <strong>JSON、YAML、Excel (.xlsx)、CSV 与 JSONL / NDJSON</strong> 之间来回转换——无论是排查 Kubernetes 配置、整理接口响应给运营导表，还是分析 OpenAI Batch API 与大模型微调数据集。
                  </p>
                  <p>
                    市面上很多在线转换站存在将文件上传至后端、强制登录、弹窗广告干扰严重、导出 CSV 中文乱码，或把前导零工号（如 <code>&quot;00123&quot;</code>）静默转坏的问题。SnapKitLab 的目标是提供一个<strong>清爽、零上传、转换规则透明且经过单元测试验证</strong>的常备开发者工具箱。
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    2. 技术架构与隐私保障
                  </h2>
                  <ul className="list-disc space-y-1.5 pl-5">
                    <li>
                      <strong>零后端上传</strong>：所有解析、嵌套展平、类型保真与文件生成均使用 <code>js-yaml</code> 与 <code>SheetJS</code> 在您的浏览器本地内存中完成，站点不设有任何接收用户业务数据的后端接口。
                    </li>
                    <li>
                      <strong>高保真往返</strong>：自动保护 YAML 中的前导零与布尔关键词字符串；CSV 导出默认写入 UTF-8 BOM（<code>EF BB BF</code>），解决 Excel 打开中文乱码。
                    </li>
                    <li>
                      <strong>AI 与批处理工作流原生支持</strong>：内置 JSONL / NDJSON 与 OpenAI / Anthropic / Gemini Batch API 专用工作台，支持自动解包模型回复、Token 统计与 Batch 五折费用估算、识别 <code>status_code: 0</code> 静默丢弃、按 <code>custom_id</code> 关联原始 <code>input.jsonl</code> 与 <code>error.jsonl</code> 并一键导出重试 <code>retry.jsonl</code>。
                    </li>
                    <li>
                      <strong>Excel / CSV 脏数据对账查错与离线 PWA</strong>：内置纯前端表格对账引擎，支持单列/复合主键匹配、重复主键预警、<code>CHAR(160)</code> 隐形空格与前导零（<code>&quot;00482&quot;</code> vs <code>482</code>）容错清洗，以及一键导出 4-Sheet 审计报告 <code>.xlsx</code>；并内置本地 Service Worker 支持断网离线运行。
                    </li>
                    <li>
                      <strong>MIT 协议完全开源</strong>：完整前端源码公开在{' '}
                      <a
                        href="https://github.com/snapkitlab/snapkitlab"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-indigo-600 underline hover:text-indigo-500 dark:text-indigo-400"
                      >
                        github.com/snapkitlab/snapkitlab
                      </a>
                      ，随时可供审计或自行离线部署。
                    </li>
                  </ul>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    3. 联系与反馈
                  </h2>
                  <p>
                    如果您发现了边界格式问题、希望新增其他纯前端开发工具（如 TOML、XML、JSON Schema），或有任何合作与合规咨询，欢迎直接联系我们：
                  </p>
                  <p>
                    <a
                      href="mailto:contact@snapkitlab.com"
                      className="inline-flex items-center gap-1.5 font-mono text-indigo-600 underline hover:text-indigo-500 dark:text-indigo-400"
                    >
                      <Mail className="h-4 w-4" />
                      <span>contact@snapkitlab.com</span>
                    </a>
                  </p>
                </section>
              </>
            ) : (
              <>
                <section className="space-y-2">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    1. Why We Built SnapKitLab
                  </h2>
                  <p>
                    Software engineers, data analysts, and AI practitioners constantly convert between{' '}
                    <strong>JSON, YAML, Excel (.xlsx), CSV, and JSONL / NDJSON</strong>—whether
                    auditing Kubernetes manifests, flattening API payloads for stakeholders, or
                    inspecting OpenAI Batch API and LLM fine-tuning outputs.
                  </p>
                  <p>
                    Many legacy online converters upload your files to remote servers, silently drop
                    leading zeros (turning <code>&quot;00123&quot;</code> into <code>123</code>), or
                    export broken UTF-8 CSVs that display garbled characters in Microsoft Excel.
                    SnapKitLab was built to provide a fast, predictable, unit-tested alternative that
                    keeps every byte inside your browser.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    2. Architecture &amp; Engineering Guarantees
                  </h2>
                  <ul className="list-disc space-y-1.5 pl-5">
                    <li>
                      <strong>100% Client-Side Execution</strong>: Powered locally in browser memory
                      with <code>js-yaml</code>, <code>SheetJS</code>, and <code>CodeMirror 6</code>
                      . There is no server-side upload endpoint.
                    </li>
                    <li>
                      <strong>Predictable Type Fidelity</strong>: Automatic string quoting for
                      ambiguous YAML scalars, explicit cell types for <code>.xlsx</code>, and UTF-8
                      BOM headers for international <code>.csv</code> exports.
                    </li>
                    <li>
                      <strong>Modern AI &amp; Batch API Workflows</strong>: Dedicated JSONL / NDJSON
                      and OpenAI / Anthropic / Gemini Batch workbench with clean output unwrapping,
                      token &amp; 50%-off Batch cost estimation, explicit <code>status_code: 0</code>{' '}
                      silent-drop diagnosis, <code>custom_id</code> reconciliation across{' '}
                      <code>input.jsonl</code>, <code>output.jsonl</code>, and{' '}
                      <code>error.jsonl</code>, plus 1-click <code>retry.jsonl</code> export.
                    </li>
                    <li>
                      <strong>Excel / CSV Dirty-Data Diff &amp; Offline-Ready PWA</strong>: Compare
                      two spreadsheets or pasted tables by single/composite key with{' '}
                      <code>CHAR(160)</code> NBSP cleanup, leading-zero matching (
                      <code>&quot;00482&quot; = 482</code>), duplicate-key detection, and 4-sheet
                      audit <code>.xlsx</code> export—all backed by an offline-capable Service
                      Worker.
                    </li>
                    <li>
                      <strong>MIT Open Source</strong>: Full source code is publicly auditable and
                      self-hostable at{' '}
                      <a
                        href="https://github.com/snapkitlab/snapkitlab"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-indigo-600 underline hover:text-indigo-500 dark:text-indigo-400"
                      >
                        github.com/snapkitlab/snapkitlab
                      </a>
                      .
                    </li>
                  </ul>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    3. Contact &amp; Feature Requests
                  </h2>
                  <p>
                    Found an edge case, want to suggest a new local developer utility, or have
                    privacy or partnership inquiries? Reach out anytime:
                  </p>
                  <p>
                    <a
                      href="mailto:contact@snapkitlab.com"
                      className="inline-flex items-center gap-1.5 font-mono text-indigo-600 underline hover:text-indigo-500 dark:text-indigo-400"
                    >
                      <Mail className="h-4 w-4" />
                      <span>contact@snapkitlab.com</span>
                    </a>
                  </p>
                </section>
              </>
            )}
          </div>
        )}

        {pageId === 'privacy' && (
          <div className="space-y-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <header className="space-y-2 border-b border-[var(--border-subtle)] pb-5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {isZh ? '隐私政策 (Privacy Policy)' : 'Privacy Policy'}
              </h1>
              <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
                {isZh
                  ? '最近更新：2026 年 12 月 · SnapKitLab (https://snapkitlab.com)'
                  : 'Last Updated: December 2026 · SnapKitLab (https://snapkitlab.com)'}
              </p>
            </header>

            {isZh ? (
              <>
                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    1. 本地浏览器处理与 MIT 开源可验证说明
                  </h2>
                  <p>
                    所有文件内容及转换数据（JSON、YAML、JSONL / NDJSON、Excel 与 CSV）均在您当前浏览器的本地内存中完成解析与转换。<strong>转换功能本身不向我们的服务器发送或存储您的任何业务数据。</strong>
                  </p>
                  <p>
                    SnapKitLab 采用 MIT 协议完全开源，您可以随时在{' '}
                    <a
                      href="https://github.com/snapkitlab/snapkitlab"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-indigo-500 underline hover:text-indigo-400"
                    >
                      github.com/snapkitlab/snapkitlab
                    </a>{' '}
                    查阅完整源代码，或在转换操作期间打开浏览器开发者工具（<code>F12 → Network</code>）核实转换过程未上传您的业务文件。由于本站已内置本地 Service Worker 离线缓存（PWA），您甚至可以在首次加载页面后<strong>直接断开 Wi-Fi / 飞行模式</strong>继续完成全部转换与对账。对于高度机密的生产数据，您也可以下载源码在完全离线环境中自行构建运行。
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    2. 浏览器本地存储 (localStorage)
                  </h2>
                  <p>
                    本工具仅使用浏览器的 <code>localStorage</code> 保存界面偏好设置（例如深色/浅色主题{' '}
                    <code>snapkitlab-theme</code> 与界面语言 <code>snapkitlab-lang</code>
                    ），不会向本地存储写入任何业务文件内容或个人敏感信息。
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    3. Google AdSense 与第三方广告 Cookie 说明
                  </h2>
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
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    4. 匿名访问统计与托管基础设施
                  </h2>
                  <p>
                    本站静态资源托管于 Cloudflare，并使用不依赖跨站跟踪 Cookie 的{' '}
                    <strong>Cloudflare Web Analytics</strong>{' '}
                    收集基础页面访问量、地区分布与性能指标（浏览器会在页面加载、路由切换或离开页面时发送轻量的统计信标请求）。这些统计数据<strong>绝不包含您输入、粘贴或转换的任何文件内容</strong>。
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    5. 联系方式
                  </h2>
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
                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    1. Local Browser Processing &amp; Open-Source Verification
                  </h2>
                  <p>
                    All file contents and conversion payloads (JSON, YAML, JSONL / NDJSON, Excel,
                    and CSV) are parsed and converted strictly inside your local web browser memory.{' '}
                    <strong>
                      The conversion features themselves never transmit, upload, log, or store your
                      business data on our servers.
                    </strong>
                  </p>
                  <p>
                    SnapKitLab is open source under the MIT License. You can audit the full source
                    code at{' '}
                    <a
                      href="https://github.com/snapkitlab/snapkitlab"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-indigo-500 underline hover:text-indigo-400"
                    >
                      github.com/snapkitlab/snapkitlab
                    </a>
                    , or inspect browser DevTools (<code>F12 → Network</code>) during conversion to
                    verify that your file data is not uploaded. Because SnapKitLab ships with an
                    offline-ready Service Worker (PWA), you can even{' '}
                    <strong>disconnect your Wi-Fi after page load</strong> and run every conversion
                    or spreadsheet diff completely offline. For highly sensitive production data,
                    you can also clone the repository and run it in a fully air-gapped environment.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    2. Local Browser Storage (localStorage)
                  </h2>
                  <p>
                    SnapKitLab uses browser <code>localStorage</code> solely to remember UI
                    preferences such as theme (<code>snapkitlab-theme</code>) and language (
                    <code>snapkitlab-lang</code>). No personal data or conversion contents are
                    persisted.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    3. Google AdSense &amp; Third-Party Advertising Cookies
                  </h2>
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
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    4. Hosting &amp; Aggregated Analytics
                  </h2>
                  <p>
                    SnapKitLab is served via Cloudflare static hosting and uses privacy-friendly,
                    cookie-free <strong>Cloudflare Web Analytics</strong> to collect aggregate page
                    views and Core Web Vitals performance metrics (which sends a lightweight beacon
                    on page load, route transitions, and unload). These analytics{' '}
                    <strong>never include any file contents or conversion payloads you enter</strong>
                    .
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    5. Contact Information
                  </h2>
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
            )}
          </div>
        )}

        {pageId === 'terms' && (
          <div className="space-y-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <header className="space-y-2 border-b border-[var(--border-subtle)] pb-5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {isZh ? '服务条款 (Terms of Service)' : 'Terms of Service'}
              </h1>
              <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
                {isZh
                  ? '最近更新：2026 年 12 月 · SnapKitLab (https://snapkitlab.com)'
                  : 'Last Updated: December 2026 · SnapKitLab (https://snapkitlab.com)'}
              </p>
            </header>

            {isZh ? (
              <>
                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    1. 条款接受
                  </h2>
                  <p>
                    访问并使用 SnapKitLab（以下简称“本服务”），即表示您同意受本服务条款约束。若您不同意任何条款内容，请停止使用本服务。
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    2. 使用许可与规范
                  </h2>
                  <p>
                    SnapKitLab 为个人学习、开源项目及商业开发工作流提供免费的纯前端格式转换工具。您同意不通过自动化恶意抓取或异常请求干扰本站静态托管基础设施的正常运行。
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    3. 免责声明（按“现状”提供）
                  </h2>
                  <p>
                    本服务按“现状”及“可用”状态提供，不附带任何明示或暗示的担保。尽管我们致力于保障 JSON、YAML、JSONL、Excel 与 CSV 解析与导出的准确性，但在将转换结果用于生产环境或关键业务前，您应自行核验结果。
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    4. 联系方式
                  </h2>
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
                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    1. Acceptance of Terms
                  </h2>
                  <p>
                    By accessing and using SnapKitLab (&ldquo;the Service&rdquo;), you agree to be
                    bound by these Terms of Service. If you do not agree with any part of these
                    terms, please discontinue use of the Service.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    2. License &amp; Acceptable Use
                  </h2>
                  <p>
                    SnapKitLab provides free, client-side developer format conversion utilities for
                    personal, educational, and commercial workflows. You agree not to abuse,
                    automate excessive scraping against, or disrupt the static hosting infrastructure
                    of the Service.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    3. Disclaimer of Warranties (&ldquo;As-Is&rdquo;)
                  </h2>
                  <p>
                    The Service is provided on an &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo;
                    basis without warranties of any kind. While we strive for accurate JSON, YAML,
                    JSONL, Excel, and CSV parsing, you are responsible for validating converted
                    output before using it in production systems.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    4. Contact
                  </h2>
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
        )}
      </div>
    </article>
  );
}
