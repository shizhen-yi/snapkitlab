import type { Language, PageId } from '../types/index.ts';

export type GuidePageId =
  | 'guide-openai-batch-jsonl'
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
];

export const GUIDE_MAP: Record<GuidePageId, GuideDefinition> = Object.fromEntries(
  GUIDES.map((g) => [g.id, g])
) as Record<GuidePageId, GuideDefinition>;
