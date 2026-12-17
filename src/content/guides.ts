import type { Language, PageId } from '../types/index.ts';

export type GuidePageId =
  | 'guide-openai-batch-jsonl'
  | 'guide-openai-batch-status-zero'
  | 'guide-excel-csv-reconciliation'
  | 'guide-bigint-snowflake-ids'
  | 'guide-flatten-nested-json'
  | 'guide-csv-utf8-bom'
  | 'guide-yaml-norway-problem';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  code?: {
    label: string;
    content: string;
  };
  bullets?: string[];
}

export interface LocalizedGuide {
  title: string;
  summary: string;
  readTime: string;
  publishedDate: string;
  tag: string;
  ctaLabel: string;
  ctaDescription: string;
  sections: GuideSection[];
}

export interface GuideDefinition {
  id: GuidePageId;
  relatedToolId: PageId;
  secondaryToolId: PageId;
  copy: Record<Language, LocalizedGuide>;
}

export const GUIDES: GuideDefinition[] = [
  {
    id: 'guide-openai-batch-jsonl',
    relatedToolId: 'openai-batch-jsonl-to-excel',
    secondaryToolId: 'jsonl-to-csv',
    copy: {
      en: {
        title: 'How to Convert OpenAI & Anthropic Batch API JSONL to Excel Without Python',
        summary:
          'Why generic JSONL converters turn OpenAI Batch API outputs into 30+ unreadable columns—and how to extract replies, match input.jsonl + output.jsonl + error.jsonl by custom_id, and export retry.jsonl locally.',
        readTime: '5 min read',
        publishedDate: '2026-12-15',
        tag: 'AI / LLM Workflows',
        ctaLabel: 'Open OpenAI Batch JSONL → Excel Tool',
        ctaDescription:
          'Unwraps OpenAI & Anthropic Batch replies and token totals, reconciles input/output/error files by custom_id, and exports retry.jsonl—100% locally in browser memory.',
        sections: [
          {
            heading: 'Why Generic JSONL-to-Excel Converters Fail on Batch API Outputs',
            paragraphs: [
              'When you download a completed job from the OpenAI Batch API (or Anthropic Message Batches), the result is a .jsonl file where each line contains deeply nested HTTP metadata, response envelopes, and an array inside response.body.choices.',
              'If you drop that file into a generic JSONL converter, you end up with dozens of noisy columns like response.request_id and response.body.system_fingerprint, while the actual model reply stays trapped as an escaped JSON string inside response.body.choices.',
            ],
            code: {
              label: 'Typical OpenAI Batch API Output Line (.jsonl)',
              content: `{"id":"batch_req_01","custom_id":"ticket-00101","response":{"status_code":200,"body":{"model":"gpt-4o-mini","choices":[{"message":{"role":"assistant","content":"Refund approved for #INV-0092."},"finish_reason":"stop"}],"usage":{"prompt_tokens":186,"completion_tokens":26,"total_tokens":212}}},"error":null}`,
            },
          },
          {
            heading: 'The Clean Extraction Schema Analysts Actually Need',
            paragraphs: [
              'Instead of writing a throwaway pandas script every time a batch finishes, you usually want one clean row per request containing only the fields needed for QA, pivot tables, or cost tracking:',
            ],
            bullets: [
              'custom_id — maps each LLM output back to your original database row or support ticket.',
              'status_code & error — isolates HTTP 429 rate limits or failed requests immediately.',
              'model & finish_reason — catches truncated responses (finish_reason = "length").',
              'assistant_output — the unwrapped plain-text reply from choices[0].message.content (or Anthropic result.message.content).',
              'prompt_tokens, completion_tokens, total_tokens — lets you sum exact token spend in Excel.',
            ],
          },
          {
            heading: 'Joining Out-of-Order Outputs, Separate error.jsonl & Exporting Retry Tasks',
            paragraphs: [
              'Two real-world quirks catch almost every OpenAI Batch user off guard: first, OpenAI does not guarantee that output.jsonl stays in your original submission order, and output lines omit your original user prompts. Second, failed or expired requests are often written into a separate error.jsonl file.',
              'In SnapKitLab, click "+ input.jsonl" (and optionally "+ error.jsonl") right below the JSONL editor—or click "Pair Demo" to try a sample pair immediately. The local reconciliation engine matches all three files by custom_id in your original submission order:',
            ],
            bullets: [
              'Side-by-side Prompt & Reply: puts request_system, request_prompt, and assistant_output on the same Excel row.',
              'Automatic Anomaly Flags: highlights ok, failed, missing_response, orphan_response, and duplicate custom_id entries (dup_request / dup_response).',
              '1-Click retry.jsonl Export: bundles the exact original request lines for every failed or missing custom_id so you can re-upload directly to the Batch API without re-running completed tasks.',
            ],
          },
          {
            heading: 'Handling Huge Batch Files and Confidential Prompts Safely',
            paragraphs: [
              'Batch API outputs routinely contain customer emails, support tickets, or proprietary evaluation prompts that should never be uploaded to random third-party servers. Large jobs can also exceed 10 MB and freeze standard browser editors.',
              'SnapKitLab is MIT open-source and runs file conversion 100% locally in browser memory via a background Web Worker. Files over 1 MB automatically enter Large File Fast Mode—bypassing heavy editor DOM rendering while keeping full table pagination, column filtering, and instant .xlsx / UTF-8 BOM .csv / retry.jsonl export.',
            ],
          },
        ],
      },
      zh: {
        title: '不用写 Python：如何将 OpenAI / Anthropic Batch API 的 JSONL 一键转成干净的 Excel',
        summary:
          '为什么普通 JSONL 转换器会把 OpenAI Batch 结果展平出 30 多列天书？教你用纯本地工具自动提取回复正文与 Token，并按 custom_id 关联 input.jsonl / output.jsonl / error.jsonl 一键导出重试 retry.jsonl。',
        readTime: '5 分钟阅读',
        publishedDate: '2026-12-15',
        tag: 'AI / 大模型工程',
        ctaLabel: '立即打开 OpenAI Batch JSONL → Excel 工具',
        ctaDescription:
          '自动解包 OpenAI / Anthropic Batch 回复与 Token 消耗，支持三文件 custom_id 关联和一键导出 retry.jsonl，全程本地内存运行。',
        sections: [
          {
            heading: '为什么普通 JSONL 转 Excel 工具处理 Batch API 结果很难用？',
            paragraphs: [
              '从 OpenAI Batch API 或 Anthropic Message Batches 下载的结果文件是 .jsonl 格式，每行都包裹着多层 HTTP 元数据，真正的模型回复藏在 response.body.choices[0].message.content 里。',
              '用普通通用工具展平，结果会冒出几十列无用字段，而 choices 因为是数组，在 Excel 单元格里依然是一长串带转义符的 JSON 字符串，产品和评测同学根本没法直接阅读和打分。',
            ],
            code: {
              label: '典型的 OpenAI Batch API 输出行 (.jsonl)',
              content: `{"id":"batch_req_01","custom_id":"ticket-00101","response":{"status_code":200,"body":{"model":"gpt-4o-mini","choices":[{"message":{"role":"assistant","content":"分类：退款申请，优先级：高"}],"finish_reason":"stop"}],"usage":{"prompt_tokens":186,"completion_tokens":26,"total_tokens":212}}},"error":null}`,
            },
          },
          {
            heading: '评测与业务分析真正需要的核心干净字段',
            paragraphs: [
              '开启 SnapKitLab 的「AI Batch 净提取」后，无需写任何 Python / pandas 脚本，工具会自动把每行精准拆成以下干净列，并支持导出前按需勾选列：',
            ],
            bullets: [
              'custom_id：精准关联你的原始工单号或数据库主键。',
              'status_code 与 error：一眼筛选出 429 限流或超时失败的行，方便重跑。',
              'model 与 finish_reason：快速发现被截断的输出（finish_reason = "length"）。',
              'assistant_output：直接解包好的纯文本模型回复，打开 Excel 就能阅读评审。',
              'prompt_tokens / completion_tokens / total_tokens：顶部直接汇总总 Token，方便核算批处理成本。',
            ],
          },
          {
            heading: '解决 Batch 乱序与独立 error.jsonl：按 custom_id 关联并一键导出 retry.jsonl',
            paragraphs: [
              '真实跑过 OpenAI Batch API 都会遇到两个棘手细节：第一，output.jsonl 的返回顺序不一定与提交顺序一致，且不含原始 Prompt；第二，失败或过期任务往往会被单独写入一份 error.jsonl 文件。',
              '在 SnapKitLab 编辑器下方点击「+ input.jsonl」（有单独错误文件可再点「+ error.jsonl」），或直接点上方「关联示例」体验，本地引擎会自动按 custom_id 将三份文件按原始提交顺序对齐：',
            ],
            bullets: [
              '原始 Prompt 与模型回复同行对照：直接把 request_system、request_prompt 与 assistant_output 合并进同一张 Excel 表格。',
              '异常任务一目了然：自动标记 ok、failed、missing_response（缺失返回）、orphan_response（未匹配返回）及重复 custom_id。',
              '一键导出重试 retry.jsonl：自动打包所有「失败 + 缺失」任务的原始请求行，无需手写脚本即可直接重新提交给 Batch API 补跑。',
            ],
          },
          {
            heading: '大文件防卡顿与敏感 Prompt 隐私保护',
            paragraphs: [
              'Batch API 输出往往包含用户聊天记录、内部知识库或私有评测集，绝对不适合上传到不明第三方服务器。同时动辄几万行、数十 MB 的 .jsonl 很容易把普通网页编辑器卡死。',
              'SnapKitLab 已基于 MIT 协议完整开源，内置 Web Worker 后台线程与「大文件防卡顿模式」：上传超过 1 MB 的 .jsonl 时自动跳过笨重的代码编辑器全量 DOM 渲染，直接在本地内存完成分页预览、列筛选与 .xlsx / 防乱码 .csv / retry.jsonl 导出。',
            ],
          },
        ],
      },
    },
  },
  {
    id: 'guide-flatten-nested-json',
    relatedToolId: 'json-to-excel',
    secondaryToolId: 'excel-to-json',
    copy: {
      en: {
        title: 'How to Flatten Deeply Nested JSON to Excel & CSV (And Unflatten It Back)',
        summary:
          'A practical guide to dot-notation flattening, sparse schemas, arrays of objects inside spreadsheet cells, and lossless round-trip restoration back into nested JSON.',
        readTime: '5 min read',
        publishedDate: '2026-12-14',
        tag: 'Data Engineering',
        ctaLabel: 'Open Nested JSON → Excel Converter',
        ctaDescription:
          'Preview flattened dot-notation columns, filter which columns to export, and round-trip Excel back to nested JSON locally.',
        sections: [
          {
            heading: 'The Core Problem: Trees vs. 2D Spreadsheets',
            paragraphs: [
              'REST APIs and MongoDB documents return hierarchical trees (objects inside objects, arrays inside objects), whereas Excel and CSV are strictly two-dimensional grids of rows and columns.',
              'The industry-standard way to bridge this gap without losing field context is dot-notation flattening: recursively joining nested object keys with dots (for example, user.address.city).',
            ],
            code: {
              label: 'Nested JSON → Flattened Dot-Notation Headers',
              content: `// Input JSON
{
  "id": "00123",
  "user": { "address": { "city": "Tokyo", "zip": "100-0001" } },
  "tags": ["typescript", "k8s"]
}

// Excel / CSV Columns
id      | user.address.city | user.address.zip | tags
"00123" | "Tokyo"           | "100-0001"       | ["typescript","k8s"]`,
            },
          },
          {
            heading: '3 Edge Cases That Break Naive JSON-to-Excel Scripts',
            paragraphs: [
              'Quick scripts often break on real-world production payloads. Watch out for these three traps:',
            ],
            bullets: [
              'Sparse rows: Row 1 has user.phone, Row 2 omits it. A good converter computes the full union of keys across all records first and fills missing cells with null instead of dropping columns.',
              'Arrays of objects: Flattening orders[0].sku, orders[1].sku, ... orders[99].sku causes column explosion. Keeping arrays serialized as compact JSON strings inside a single cell keeps sheets readable and reversible.',
              'Empty nested objects ({}): Dropping {} silently loses schema structure; serializing it as "{}" preserves it cleanly during round-trip restoration.',
            ],
          },
          {
            heading: 'Round-Trip: Restoring Excel/CSV Back to Nested JSON',
            paragraphs: [
              'When non-technical stakeholders edit the spreadsheet and send it back, you can drop the .xlsx or .csv file into SnapKitLab Excel → JSON and check "Restore Nested Structure".',
              'The unflatten engine rebuilds dot-notation headers into nested objects, parses serialized JSON array/object cells back into native JSON values, and blocks dangerous keys (__proto__, constructor, prototype) to prevent prototype pollution.',
            ],
          },
        ],
      },
      zh: {
        title: '多层嵌套 JSON 如何优雅展平为 Excel / CSV（并无损还原回嵌套结构）',
        summary:
          '深入解析点号展平规则、稀疏字段对齐、对象数组防列数爆炸，以及业务方改完表格后如何一键还原成嵌套 JSON。',
        readTime: '5 分钟阅读',
        publishedDate: '2026-12-14',
        tag: '数据工程实践',
        ctaLabel: '打开嵌套 JSON → Excel 转换器',
        ctaDescription:
          '支持点号自动展平、列筛选导出、列宽自适应，以及 Excel 反向无损还原嵌套 JSON。',
        sections: [
          {
            heading: '核心矛盾：树状 JSON 与二维表格的转换',
            paragraphs: [
              '后端接口与 NoSQL 数据库返回的多是树状嵌套结构，而运营、财务和数据分析师需要的是二维 Excel 表格。业界最通用且可逆的做法是「点号展平（Dot-Notation Flattening）」——将嵌套层级拼接为 user.address.city 这样的列头。',
            ],
            code: {
              label: '嵌套 JSON 自动展平示例',
              content: `// 原始 JSON
{
  "id": "00123",
  "user": { "address": { "city": "上海", "zip": "200000" } },
  "tags": ["typescript", "k8s"]
}

// 展平后的 Excel / CSV 列头
id      | user.address.city | user.address.zip | tags
"00123" | "上海"             | "200000"         | ["typescript","k8s"]`,
            },
          },
          {
            heading: '真实业务数据里最容易翻车的 3 个边界场景',
            paragraphs: [
              '自己随手写脚本转表时，往往会在这三个地方踩坑：',
            ],
            bullets: [
              '稀疏字段丢失：第 1 条记录没有 remark 字段、第 2 条有；如果只按第 1 条取表头就会丢列。正确做法是扫描全量记录求键名并集，缺失格填 null。',
              '对象数组导致列数爆炸：如果把 orders[0].sku ... orders[50].sku 全部拆成列，表格会变成几百列根本没法看。将数组序列化为紧凑 JSON 字符串写入单元格，既保持表格整洁又可逆。',
              '空对象 {} 与前导零丢失：显式保留空对象 "{}" 并使用 .xlsx 原生单元格类型，能保证 "00123" 不会变成 123。',
            ],
          },
          {
            heading: '业务改完表发回来，怎么一键还原成嵌套 JSON？',
            paragraphs: [
              '把对方编辑后的 .xlsx 或 .csv 拖入 SnapKitLab「Excel / CSV → JSON」，勾选左侧的「还原嵌套结构」，引擎就会把 user.address.city 列头和单元格中的数组字符串自动重组为合法嵌套 JSON，同时内置 __proto__ / constructor 原型污染拦截，安全可靠。',
            ],
          },
        ],
      },
    },
  },
  {
    id: 'guide-csv-utf8-bom',
    relatedToolId: 'json-to-csv',
    secondaryToolId: 'csv-to-json',
    copy: {
      en: {
        title: 'Why Microsoft Excel Garbles UTF-8 & Chinese CSV Files (And the UTF-8 BOM Fix)',
        summary:
          'Understand why standard UTF-8 CSV exports show mojibake when double-clicked in Excel on Windows and macOS, and how prepending EF BB BF fixes it permanently.',
        readTime: '3 min read',
        publishedDate: '2026-12-14',
        tag: 'Encoding & Excel',
        ctaLabel: 'Open UTF-8 BOM JSON → CSV Tool',
        ctaDescription:
          'Every .csv exported by SnapKitLab includes a UTF-8 BOM automatically so CJK, accented, and emoji text opens cleanly in Excel.',
        sections: [
          {
            heading: 'Why Does Valid UTF-8 Turn Into Mojibake in Excel?',
            paragraphs: [
              'CSV is plain text with no built-in encoding header. When you double-click a .csv file in Microsoft Excel on Windows (and many macOS setups), Excel assumes the file uses your operating system legacy ANSI/GBK/Windows-1252 codepage unless it sees an explicit Byte Order Mark (BOM).',
              'As a result, valid UTF-8 bytes for Chinese ("林知远"), Japanese ("東京"), or accented European names ("José") get decoded with the wrong charset and turn into unreadable gibberish like "æž—çŸ¥è¿œ".',
            ],
          },
          {
            heading: 'The 3-Byte Solution: UTF-8 BOM (EF BB BF)',
            paragraphs: [
              'Prepending the three UTF-8 BOM bytes (0xEF, 0xBB, 0xBF — Unicode U+FEFF) at the very start of the CSV file immediately signals Microsoft Excel to decode the entire file as UTF-8.',
            ],
            code: {
              label: 'JavaScript / TypeScript UTF-8 BOM Pattern',
              content: `// Prepend \\uFEFF before creating the downloadable CSV Blob
const csvWithBom = '\\uFEFF' + csvContent;
const blob = new Blob([csvWithBom], { type: 'text/csv;charset=utf-8' });`,
            },
          },
          {
            heading: 'When to Export .xlsx Instead of .csv',
            paragraphs: [
              'Even with UTF-8 BOM fixed, plain CSV has one inherent limitation: it stores no cell data types. If your dataset has leading-zero IDs ("00123"), zip codes ("02138"), or 18-digit order numbers, Excel may still auto-convert them to numbers or scientific notation on open.',
              'Whenever strict type fidelity matters, click "Export .xlsx" right beside "Export .csv" in SnapKitLab to preserve explicit string cell types.',
            ],
          },
        ],
      },
      zh: {
        title: '为什么 Excel 双击打开 UTF-8 中文 CSV 会乱码？UTF-8 BOM 原理解析与彻底解法',
        summary:
          '彻底搞懂 Windows / macOS 版 Microsoft Excel 打开中文 CSV 乱码的根因，以及为什么写入 EF BB BF 三字节就能一劳永逸。',
        readTime: '3 分钟阅读',
        publishedDate: '2026-12-14',
        tag: '编码避坑',
        ctaLabel: '打开防乱码 JSON → CSV 工具',
        ctaDescription:
          'SnapKitLab 导出的每一份 .csv 默认自带 UTF-8 BOM 头，Excel 双击直开中文绝不乱码。',
        sections: [
          {
            heading: '明明是标准 UTF-8，为什么 Excel 打开还是乱码？',
            paragraphs: [
              'CSV 本质是纯文本文件，不像 .xlsx 那样在文件结构里写明了编码。当你直接双击打开一份无 BOM 头的 UTF-8 CSV 时，Windows 简体中文版 Excel 会默认按 GBK / ANSI 去解码，于是“林知远”就会瞬间变成“æž—çŸ¥è¿œ”之类的乱码。',
            ],
          },
          {
            heading: '一招根治：在文件头写入 3 字节 UTF-8 BOM（EF BB BF）',
            paragraphs: [
              '只要在 CSV 文本最开头加上 Unicode 字节序标记 U+FEFF（UTF-8 编码即 0xEF 0xBB 0xBF），Microsoft Excel 在读取时会立刻识别该文件为 UTF-8，中、日、韩、欧洲重音字符与 Emoji 全部正常显示。',
            ],
            code: {
              label: '前端生成防乱码 CSV 的标准写法',
              content: `// 在 CSV 内容最前端拼接 \\uFEFF（UTF-8 BOM）
const csvWithBom = '\\uFEFF' + csvContent;
const blob = new Blob([csvWithBom], { type: 'text/csv;charset=utf-8' });`,
            },
          },
          {
            heading: '什么时候应该直接导出 .xlsx 而不是 .csv？',
            paragraphs: [
              '即便解决了中文乱码，纯文本 CSV 依然不携带字段类型元信息：像 "00886" 这种带前导零的工号，或 18 位长订单号/身份证号，Excel 双击打开 CSV 时仍可能吞掉前导零或变成科学计数法。遇到这类数据，直接点击 SnapKitLab 工具栏旁的「导出 .xlsx」即可 100% 保留原生字符串类型。',
            ],
          },
        ],
      },
    },
  },
  {
    id: 'guide-yaml-norway-problem',
    relatedToolId: 'json-to-yaml',
    secondaryToolId: 'yaml-to-json',
    copy: {
      en: {
        title: 'The YAML "Norway Problem" & Leading Zeros ("00123"): Preventing Silent Config Bugs',
        summary:
          'Why unquoted values like NO, on, off, and 00123 silently turn into booleans or octal numbers in YAML—and how safe serialization prevents production incidents.',
        readTime: '4 min read',
        publishedDate: '2026-12-14',
        tag: 'DevOps & YAML',
        ctaLabel: 'Open Safe JSON ⇄ YAML Converter',
        ctaDescription:
          'Automatically quotes ambiguous scalars, supports Force Quotes, recursive Sort Keys, and multi-document (---) Kubernetes YAML.',
        sections: [
          {
            heading: 'What Is the Famous YAML "Norway Problem"?',
            paragraphs: [
              'Under YAML 1.1 (still used by many legacy CI tools, Python PyYAML, and older DevOps parsers), unquoted words like yes, no, on, off, y, and n are parsed as booleans instead of strings.',
              'If you store ISO country codes in a config list—US, GB, DE, NO (Norway)—unquoted NO silently turns into false! Similarly, version strings like 1.0 can coerce into float 1, and zip codes or employee IDs like 00123 can lose their leading zeros or get interpreted as octal integers.',
            ],
            code: {
              label: 'Dangerous Unquoted YAML vs. Safe Quoted YAML',
              content: `# Dangerous (unquoted)
country: NO          # YAML 1.1 parses as boolean false!
employeeId: 00123    # May parse as octal 83 or integer 123
featureFlag: on      # Parses as boolean true

# Safe (SnapKitLab automatic quoting)
country: "NO"
employeeId: "00123"
featureFlag: "on"`,
            },
          },
          {
            heading: 'Multi-Document Kubernetes YAML & Deterministic Git Diffs',
            paragraphs: [
              'Two other common headaches in DevOps workflows are multi-document manifests (separated by ---) and noisy Git diffs when keys jump around between exports.',
            ],
            bullets: [
              'Multi-document parsing: SnapKitLab automatically detects --- streams and converts all documents cleanly into a JSON array.',
              'Sort Keys: Enable alphabetical recursive key sorting before committing Helm values or Kubernetes configs so Git diffs only highlight genuine value changes.',
              'Force Quotes: When targeting strict or mixed YAML 1.1/1.2 parsers across microservices, enable Force Quotes to wrap every string value in double quotes.',
            ],
          },
        ],
      },
      zh: {
        title: 'YAML「挪威问题」与前导零 ("00123") 陷阱：如何避免配置静默变质导致线上故障',
        summary:
          '为什么未加引号的 NO、on、off 与 00123 在 YAML 里会悄悄变成布尔值或八进制数字？DevOps 与 K8s 配置转换必看避坑指南。',
        readTime: '4 分钟阅读',
        publishedDate: '2026-12-14',
        tag: 'DevOps / YAML 避坑',
        ctaLabel: '打开高保真 JSON ⇄ YAML 转换器',
        ctaDescription:
          '自动为易混淆标量加引号，支持强制双引号、递归 Key 排序与 --- 多文档 Kubernetes YAML 解析。',
        sections: [
          {
            heading: '什么是臭名昭著的 YAML「挪威问题（Norway Problem）」？',
            paragraphs: [
              '在广泛存在的 YAML 1.1 解析器（如 Python PyYAML、旧版 CI/CD 引擎）中，未加引号的 yes、no、on、off 会被解析成布尔值 true / false。当国家代码列表里出现挪威的缩写 NO 时，它会悄悄变成 false！',
              '同样危险的还有带前导零的字符串（如工号 "00123"、版本号 "1.0"），如果不加引号保护，往往会被静默转成整数、八进制数或浮点数，引发极其隐蔽的线上 Bug。',
            ],
            code: {
              label: '危险的无引号写法 vs. SnapKitLab 安全引号输出',
              content: `# 危险（未加引号）
country: NO          # YAML 1.1 会误判为布尔值 false！
employeeId: 00123    # 可能被解析成数字 123 或八进制 83
toggle: on           # 误判为布尔值 true

# 安全（SnapKitLab 自动引号保护）
country: "NO"
employeeId: "00123"
toggle: "on"`,
            },
          },
          {
            heading: 'Kubernetes 多文档流与干净的 Git Diff',
            paragraphs: [
              '在真实 DevOps 场景中，以下三个功能可以帮你省去大量排查时间：',
            ],
            bullets: [
              '原生支持 --- 多文档 YAML 流：直接粘贴整份 K8s Deployment + Service 清单，自动转为标准 JSON 数组。',
              '递归 Key 字母排序（Sort Keys）：在导出配置提交 Git 前统一各级字段顺序，杜绝无意义的 Diff 噪音。',
              '强制双引号（Force Quotes）：跨语言微服务混用不同 YAML 解析库时，一键为所有字符串值统一加双引号最稳妥。',
            ],
          },
        ],
      },
    },
  },
  {
    id: 'guide-openai-batch-status-zero',
    relatedToolId: 'openai-batch-jsonl-to-excel',
    secondaryToolId: 'jsonl-to-excel',
    copy: {
      en: {
        title: 'Fixing OpenAI Batch API status_code: 0 Silent Drops, Missing IDs & Billing Discrepancies',
        summary:
          'Why OpenAI Batch jobs sometimes return status_code: 0 with error: null, how missing/duplicate custom_id lines sneak past naive parsers, and how to audit 50%-off Batch cost and build retry.jsonl locally.',
        readTime: '5 min read',
        publishedDate: '2026-12-16',
        tag: 'AI / Batch Debugging',
        ctaLabel: 'Open AI Batch Reconciliation Workbench',
        ctaDescription:
          'Detects status_code: 0 silent drops, joins input/output/error JSONL by custom_id (OpenAI, Anthropic & Gemini), estimates 50%-off Batch spend, and exports retry.jsonl—100% locally.',
        sections: [
          {
            heading: 'The "status_code: 0, error: null" Silent Worker Drop Trap',
            paragraphs: [
              'Production OpenAI Batch API users periodically encounter a baffling failure mode: the batch job finishes with status "completed", yet dozens of rows in output.jsonl contain response.status_code: 0, an empty or null body, and error: null.',
              'If your downstream parser only checks `if (row.error !== null)` to detect failures, every single status_code: 0 row silently passes as a "success" with an empty string reply—corrupting datasets and wasting hours of QA.',
            ],
            code: {
              label: 'Real-World OpenAI Batch Silent Worker Drop (.jsonl)',
              content: `{"id":"batch_req_99x","custom_id":"doc-4082","response":{"status_code":0,"request_id":"","body":null},"error":null}`,
            },
          },
          {
            heading: 'Four Failure Modes to Check Before Trusting Any Batch Output',
            paragraphs: [
              'Before importing a Batch API export into your database or labeling sheet, always verify all four anomalies—whether you use OpenAI, Anthropic Message Batches, or Google Gemini Batch API:',
            ],
            bullets: [
              'Silent worker drops (status_code: 0 with error: null): never reached upstream HTTP 200 and must be treated as failed/retryable.',
              'Missing custom_id rows: requests present in input.jsonl that appear in neither output.jsonl nor error.jsonl.',
              'Duplicate custom_id responses: rare internal worker retries that emit two rows for the same custom_id and can inflate billed token totals.',
              'Separate error.jsonl splits: expired or rate-limited tasks written to a second file that must be merged back before auditing completion.',
            ],
          },
          {
            heading: '3-File Local Audit, Cost Sanity Check & 1-Click retry.jsonl',
            paragraphs: [
              'In SnapKitLab, drop output.jsonl into the main editor, then attach your original input.jsonl (and optional error.jsonl) using the bar underneath. The engine runs 100% locally in your browser (even offline after page load) and immediately highlights:',
            ],
            bullets: [
              'Explicit "silent drop (status 0)" warning badge and error message on every status_code: 0 line.',
              'Real-time 50%-off Batch API cost estimate across OpenAI (gpt-4o, gpt-4.1, gpt-5, o3/o4-mini), Anthropic Claude, and Gemini Batch models to spot billing anomalies fast.',
              '1-Click "Export Retry .jsonl" bundling the exact original request lines for every failed, status_code: 0, or missing custom_id—ready to re-upload without paying twice for succeeded rows.',
            ],
          },
        ],
      },
      zh: {
        title: 'OpenAI Batch API 出现 status_code: 0 静默丢弃与 custom_id 漏行？完整排查与重跑指南',
        summary:
          '解析 OpenAI Batch 任务完成后却出现 status_code: 0 且 error: null 的隐性失败陷阱，以及如何纯本地核对缺失/重复 custom_id、估算 Batch 五折费用并一键导出 retry.jsonl。',
        readTime: '5 分钟阅读',
        publishedDate: '2026-12-16',
        tag: 'AI / Batch 排障',
        ctaLabel: '立即打开 AI Batch 对账重试工作台',
        ctaDescription:
          '自动识别 status_code: 0 静默丢弃、估算 OpenAI / Anthropic / Gemini Batch 五折费用、按 custom_id 关联三文件并一键导出 retry.jsonl。',
        sections: [
          {
            heading: '为什么 status_code: 0 且 error: null 是最隐蔽的 Batch 陷阱？',
            paragraphs: [
              '很多团队在跑大规模 OpenAI Batch 任务时都踩过同一个坑：任务面板明明显示 Completed，下载回来的 output.jsonl 里却混着若干条 status_code 为 0、body 为空、且 error 字段竟然为 null 的记录。',
              '如果你的解析脚本只通过判断 `error != null` 来筛查失败行，这些静默丢弃（Silent Worker Drop）的记录就会被误判为成功，直接把空白回复写入业务数据库。',
            ],
            code: {
              label: '典型的 OpenAI Batch 静默丢弃返回行 (.jsonl)',
              content: `{"id":"batch_req_99x","custom_id":"doc-4082","response":{"status_code":0,"request_id":"","body":null},"error":null}`,
            },
          },
          {
            heading: '批处理结果入库前必须核对的 4 类异常',
            paragraphs: [
              '无论使用 OpenAI Batch API、Anthropic Message Batches 还是 Google Gemini Batch API，在交付数据前都建议核查以下四项指标：',
            ],
            bullets: [
              'status_code: 0 静默丢弃行：未返回有效 HTTP 2xx，必须纳入失败重试队列。',
              '缺失 custom_id（Missing）：存在于原始 input.jsonl，却既不在 output.jsonl 也不在 error.jsonl 中的漏行任务。',
              '重复 custom_id（Duplicate）：底层重试偶尔会产出同一 custom_id 的多条记录，容易造成 Token 统计与扣费异常。',
              '独立 error.jsonl 拆分：超时或触发限流的任务往往被写到独立的错误文件，需要合并对齐后才能准确计算完成率。',
            ],
          },
          {
            heading: '三文件纯本地对账、五折费用核对与一键导出 retry.jsonl',
            paragraphs: [
              '在 SnapKitLab 中载入 output.jsonl 后，点击底部按钮附加原始 input.jsonl（以及可选的 error.jsonl），全部运算在本地浏览器内完成（支持断网离线运行）：',
            ],
            bullets: [
              '自动对 status_code: 0 行打上「静默丢弃 (status 0)」红色预警徽章并写入明确报错说明。',
              '内置 OpenAI / Anthropic / Gemini 主流模型 Batch 五折参考单价，实时汇总 Token 与预估美元花费，快速发现异常计费。',
              '点击「导出重试 .jsonl」自动提取所有失败、status 0 与缺失任务的原始请求行，无需手写脚本即可直接二次提交。',
            ],
          },
        ],
      },
    },
  },
  {
    id: 'guide-excel-csv-reconciliation',
    relatedToolId: 'excel-csv-diff',
    secondaryToolId: 'excel-to-json',
    copy: {
      en: {
        title: 'How to Compare Two Messy Excel or CSV Files Without VLOOKUP Breaking',
        summary:
          'Why Excel VLOOKUP and XLOOKUP fail on invisible CHAR(160) non-breaking spaces, leading-zero SKUs ("00482" vs 482), and duplicate keys—and how to generate a 4-sheet audit workbook locally.',
        readTime: '6 min read',
        publishedDate: '2026-12-16',
        tag: 'Excel / Data Ops',
        ctaLabel: 'Open Excel / CSV Dirty-Data Diff Workbench',
        ctaDescription:
          'Compare two .xlsx / .csv files or pasted tables by single/composite key with CHAR(160) cleanup, leading-zero matching, duplicate alerts, and 4-sheet Audit .xlsx export—100% locally.',
        sections: [
          {
            heading: 'Why Values That Look Identical Still Fail VLOOKUP & XLOOKUP',
            paragraphs: [
              'Anyone reconciling ERP exports against warehouse, bank, or vendor spreadsheets has stared at two cells that look 100% identical to the human eye—yet Excel returns #N/A or flags every row as changed.',
              'In practice, three invisible dirty-data bugs cause 90% of false spreadsheet diffs:',
            ],
            bullets: [
              'Invisible CHAR(160) Non-Breaking Spaces (&nbsp;) and zero-width characters copied from web portals or PDFs—Excel TRIM() does NOT remove CHAR(160)!',
              'Text-vs-Number leading-zero drift: one system exports SKU "00482" as text while Excel silently converts it to the number 482 (or formats decimals as European "12,50" vs 12.50).',
              'Silent duplicate key overwrites: VLOOKUP always stops at the first matching row, quietly hiding duplicate invoices or double-shipped orders.',
            ],
          },
          {
            heading: 'Single Keys, Composite Keys & Duplicate-Safe Reconciliation',
            paragraphs: [
              'Row-by-row comparison breaks the moment a single row is inserted or sorted differently. True reconciliation aligns records by a business key (such as order_id, sku, or a multi-column composite key like store_id + invoice_no).',
              'Unlike naive scripts that overwrite keys in a hash map, SnapKitLab indexes every occurrence per key, pairs them deterministically, tags duplicates with a DUP badge, and preserves exact row numbers from both Table A and Table B.',
            ],
            code: {
              label: 'Dirty-Data Normalization Example (Handled Automatically)',
              content: `Table A (ERP):       order_id=ORD-1003 | sku="00482" | customer="Acme Corp\\u00A0 " | price="12.50"
Table B (Warehouse): order_id=ORD-1003 | sku=482     | customer="Acme Corp"        | price="12,50"
Result with Rules ON: Unchanged (1 dirty CHAR(160) cell cleaned, 2 leading-zero/numeric matches)`,
            },
          },
          {
            heading: 'Exporting a Clean 4-Sheet Audit Workbook (.xlsx) Offline',
            paragraphs: [
              'Finance, ops, and compliance teams rarely want raw terminal diffs—they need an auditable Excel file they can email or attach to a ticket. SnapKitLab generates a structured 4-sheet .xlsx locally in one click:',
            ],
            bullets: [
              'Summary: high-level KPIs (rows A/B, modified, only in A/B, duplicate counts, dirty cells cleaned, schema column changes).',
              'Changes: cell-level audit trail listing key, row_in_a, row_in_b, column, value_in_a, value_in_b, and duplicate_flag.',
              'Only_in_A & Only_in_B: complete original rows that are missing from the target sheet or newly added.',
            ],
          },
        ],
      },
      zh: {
        title: '告别 VLOOKUP 匹配失败：如何用纯本地工具搞定脏数据 Excel / CSV 对账查错',
        summary:
          '深度拆解财务与运营对账中最折磨人的 CHAR(160) 隐形空格、前导零文本/数字错位（"00482" vs 482）和重复主键漏算问题，并介绍纯本地 4-Sheet 审计报告导出流程。',
        readTime: '6 分钟阅读',
        publishedDate: '2026-12-16',
        tag: 'Excel / 数据对账',
        ctaLabel: '立即打开 Excel / CSV 脏数据对账工作台',
        ctaDescription:
          '支持单列/复合主键匹配、自动清洗 CHAR(160) 与前导零差异、重复主键标红及 4-Sheet 审计报告 .xlsx 导出，100% 本地浏览器运行。',
        sections: [
          {
            heading: '为什么肉眼看着一模一样的单元格，VLOOKUP 却死活匹配不上？',
            paragraphs: [
              '做过 ERP、财务流水或仓库出货对账的人几乎都遇到过这种崩溃瞬间：两张表里的客户名和 SKU 肉眼看完全一样，用 Excel 的 VLOOKUP / XLOOKUP 却满屏 #N/A。',
              '真实业务里，90% 的“假差异”都源于以下三个肉眼不可见的脏数据陷阱：',
            ],
            bullets: [
              '隐形 CHAR(160) 不换行空格与零宽字符：从网页后台或 PDF 复制进 Excel 的文字常带 Unicode \\u00A0，Excel 自带的 TRIM() 函数根本清不掉它！',
              '前导零文本 vs 数值错位：系统 A 导出的商品编号是文本 "00482"，系统 B 被 Excel 静默吞零成了数字 482（或出现 "12,50" 与 12.5 的小数格式差异）。',
              '重复主键被悄悄覆盖：VLOOKUP 默认只匹配第一条，订单表里如果重复录入了同一单号，公式根本不会报警。',
            ],
          },
          {
            heading: '单列 / 复合主键对齐与防吞行重复预警',
            paragraphs: [
              '只要两份表的排序不同或中间插删了一行，按行号死比就会整张表错位。可靠的对账必须基于业务主键（如 order_id、sku，或由「门店 + 单号」组成的复合主键）。',
              'SnapKitLab 在按主键对齐的同时，会完整保留每张表中的全部重复记录，在界面高亮 DUP 标签，并保留每一行在表 A 与表 B 中的原始行号，杜绝静默吞行。',
            ],
            code: {
              label: '脏数据容错清洗实测示例',
              content: `表 A (ERP):  order_id=ORD-1003 | sku="00482" | customer="Acme Corp\\u00A0 " | price="12.50"
表 B (仓库): order_id=ORD-1003 | sku=482     | customer="Acme Corp"        | price="12,50"
开启脏数据容错后：判定一致（自动净化 1 处 CHAR(160) 隐形空格，兼容 2 处前导零/数字格式差异）`,
            },
          },
          {
            heading: '一键导出 4-Sheet 审计报告 .xlsx（支持断网离线核对）',
            paragraphs: [
              '对账完成后，财务和运营同学通常需要一份可直接存档或发邮件的 Excel 审计底稿。点击「导出对账审计 .xlsx」即可在本地瞬间生成 4 个标准工作表：',
            ],
            bullets: [
              'Summary：汇总两表行数、一致/修改/缺失/新增数、重复主键数、脏数据清洗数与表头增删列变化。',
              'Changes：精确到单元格级的变更清单（主键、表A行号、表B行号、列名、原值、新值、重复标记）。',
              'Only_in_A 与 Only_in_B：分别完整列出仅在基准表存在（缺失/删除）以及仅在目标表存在（新增）的原始整行数据。',
            ],
          },
        ],
      },
    },
  },
  {
    id: 'guide-bigint-snowflake-ids',
    relatedToolId: 'json-to-excel',
    secondaryToolId: 'excel-csv-diff',
    copy: {
      en: {
        title: 'How to Stop 19-Digit Snowflake & Order IDs From Losing Precision in JSON and Excel',
        summary:
          'Why 64-bit Snowflake, Twitter, Discord, and e-commerce order IDs silently round to ...800 in JSON.parse() or turn into 1.23457E+18 with trailing zeros in Excel—and how to protect every digit permanently.',
        readTime: '5 min read',
        publishedDate: '2026-12-17',
        tag: 'Data Precision / Excel',
        ctaLabel: 'Open JSON → Excel With 19-Digit ID Guard',
        ctaDescription:
          'Automatically scans raw JSON for >15-digit integers before JSON.parse(), protects them as exact strings in one click, and exports clean .xlsx workbooks—100% locally.',
        sections: [
          {
            heading: 'The Double Trap: JavaScript Rounding + Excel 15-Digit Truncation',
            paragraphs: [
              'Modern distributed systems (Java MyBatis-Plus, Go, Discord, X/Twitter, and large e-commerce ERPs) rely on 64-bit Snowflake IDs—18 to 19 digits long, like 1234567890123456789. Unfortunately, both browser JavaScript and Microsoft Excel use IEEE-754 64-bit floating-point numbers internally.',
              'JavaScript numbers lose integer precision above Number.MAX_SAFE_INTEGER (9,007,199,254,740,991 — 16 digits), while Microsoft Excel silently zeroes out EVERY digit past the 15th significant digit and displays 1.23457E+18. Worse: if an analyst hits Ctrl+S on a .csv in Excel, the original last 4 digits are destroyed forever.',
            ],
            code: {
              label: 'What Silently Happens to a 19-Digit Order ID',
              content: `Original API JSON:   {"order_id": 1234567890123456789}
JS JSON.parse():     1234567890123456800   <-- Last 3 digits silently corrupted!
Excel CSV open:      1.23457E+18           <-- Displayed in scientific notation
Excel cell stored:   1234567890123450000   <-- Last 4 digits permanently zeroed out!`,
            },
          },
          {
            heading: 'Why Re-Formatting the Column After Opening CSV Is Too Late',
            paragraphs: [
              'A classic mistake is opening a .csv file in Excel by double-clicking, noticing 1.23457E+18, and changing the cell format to "Text" or "Number". Once Excel has already parsed the unquoted numeric token on file open, those trailing 4 digits are already 0000 in memory—formatting cannot bring them back.',
            ],
            bullets: [
              'Never double-click raw .csv files containing 16+ digit numeric IDs if you plan to save them back from Excel.',
              'Always serialize 64-bit IDs as quoted JSON strings ("1234567890123456789") before converting to spreadsheets.',
              'Prefer native .xlsx over .csv when handing IDs to non-technical stakeholders: .xlsx embeds an explicit string cell type (t="s") so Excel never converts the ID into a float.',
            ],
          },
          {
            heading: 'How SnapKitLab Protects Long IDs Automatically (Conversion & Diff)',
            paragraphs: [
              'SnapKitLab scans the raw JSON text character-by-character BEFORE JSON.parse() runs. Whenever it spots unquoted integers longer than 15 digits, a warning banner appears with a 1-click "Protect as Strings" button:',
            ],
            bullets: [
              'Lexer-Safe Quoting: wraps only unquoted >15-digit integer values in quotes—never mangling floating-point decimals, existing strings, or nested keys.',
              'Native .xlsx String Cells: exports protected IDs as true Excel text cells so double-clicking the .xlsx shows all 19 digits cleanly with zero scientific notation.',
              'Precision-Safe Spreadsheet Diff: even in our Excel/CSV Dirty-Data Diff tool, numeric normalization switches to string-level BigInt comparison for >15-digit integers so 1234567890123456789 never falsely matches 1234567890123456788.',
            ],
          },
        ],
      },
      zh: {
        title: '19 位雪花 ID / 订单号一进 JSON 和 Excel 就丢精度变 1.23E+18？彻底避坑指南',
        summary:
          '为什么后端返回的 19 位雪花 ID 或电商订单号在浏览器 JSON.parse() 里末位变 800、双击进 Excel 后变 1.23457E+18 且保存后彻底找不回来？一文讲透底层原因与零损坏解法。',
        readTime: '5 分钟阅读',
        publishedDate: '2026-12-17',
        tag: '数据保真 / Excel 避坑',
        ctaLabel: '打开带 19 位 ID 保护的 JSON → Excel 工具',
        ctaDescription:
          '在 JSON.parse() 解析前自动扫描超过 15 位的长整数，一键转为字符串保真并导出真文本格式 .xlsx，全程 100% 本地运行。',
        sections: [
          {
            heading: '双重精度惨案：JS 浮点截断 + Excel 15 位有效数字上限',
            paragraphs: [
              '国内 Java（MyBatis-Plus）、Go 与各大电商 ERP 普遍使用 64 位雪花算法生成 18～19 位订单号或主键（例如 1234567890123456789）。偏偏浏览器 JavaScript 与 Microsoft Excel 底层都采用 IEEE-754 双精度浮点数。',
              'JS 超过 16 位安全整数（9007199254740991）就会悄悄四舍五入；而 Excel 更狠——只要数字超过 15 位，不仅显示成 1.23457E+18 科学计数法，第 16 位之后的数字会直接被永久置零！运营或财务只要顺手点了一下 Ctrl+S 保存 CSV，最后 4 位订单号就彻底毁了、神仙也改不回来。',
            ],
            code: {
              label: '19 位订单号在各环节被悄悄毁掉的全过程',
              content: `后端原始 JSON：   {"order_id": 1234567890123456789}
JS JSON.parse()： 1234567890123456800   <-- 末 3 位已经悄悄变质！
Excel 打开 CSV：  1.23457E+18           <-- 自动显示为科学计数法
Excel 实际存储：  1234567890123450000   <-- 末 4 位永久变 0，不可逆！`,
            },
          },
          {
            heading: '为什么进 Excel 以后再改“文本格式”已经晚了？',
            paragraphs: [
              '很多人看到 1.23457E+18 后，习惯全选整列右键改成“文本”或“数值”，结果发现末尾全是 0000。因为 Excel 在双击打开 CSV 的那一瞬间就已经把数字按 15 位浮点数读进内存了，后 4 位当时就已经丢失。',
            ],
            bullets: [
              '只要数据里含 16 位以上的订单号、运单号、身份证号，千万别直接双击打开纯 CSV 并保存。',
              '在 JSON 转表格之前，就必须把原始报文里的超长数字转成带双引号的字符串（"1234567890123456789"）。',
              '交付给财务和运营时优先导 .xlsx 而非 .csv：.xlsx 会在单元格 XML 里写入显式文本类型（t="s"），双击打开永不变科学计数法。',
            ],
          },
          {
            heading: 'SnapKitLab 如何从源头保住每一位数（转换 + 对账全链路）',
            paragraphs: [
              'SnapKitLab 会在调用 JSON.parse() 之前，先用字符级扫描器检查原始 JSON 文本。一旦发现超过 15 位的裸长整数，顶部会立即弹出黄色预警并提供「转为字符串保真」一键按钮：',
            ],
            bullets: [
              '词法级精准加引号：只给未加引号的 >15 位长整数补双引号，绝不误伤普通小数、已有字符串或 JSON 键名。',
              '原生 .xlsx 文本单元格：导出后 Excel / WPS 双击直接完整展示 19 位数字，拒绝 E+18。',
              '对账引擎同样防碰撞：在 Excel / CSV 脏数据对账工作台中，超过 15 位的整数采用字符串级精确比对，绝不会把 1234567890123456789 和 1234567890123456788 误判成同一个单号。',
            ],
          },
        ],
      },
    },
  },
];

export const GUIDE_MAP: Record<GuidePageId, GuideDefinition> = Object.fromEntries(
  GUIDES.map((g) => [g.id, g])
) as Record<GuidePageId, GuideDefinition>;
