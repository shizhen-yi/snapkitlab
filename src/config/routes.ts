import type { Language, PageId } from '../types/index.ts';

export const SITE_ORIGIN = 'https://snapkitlab.com';
export const SITE_NAME = 'SnapKitLab';

export interface PageFaqItem {
  question: string;
  answer: string;
}

export interface PageHighlightItem {
  label: string;
  detail: string;
}

export interface LocalizedPageCopy {
  title: string;
  description: string;
  keywords: string;
  h1: string;
  heroSubtitle: string;
  navLabel: string;
  cardSummary: string;
  badge?: string;
  useCaseTitle: string;
  highlights: PageHighlightItem[];
  faqs: PageFaqItem[];
}

export interface PageDefinition {
  id: PageId;
  slug: string;
  category: 'home' | 'yaml' | 'excel' | 'jsonl' | 'guides' | 'legal';
  isTool: boolean;
  priority: string;
  copy: Record<Language, LocalizedPageCopy>;
}

export const PAGES: PageDefinition[] = [
  {
    id: 'home',
    slug: '',
    category: 'home',
    isTool: true,
    priority: '1.0',
    copy: {
      en: {
        title: 'SnapKitLab - Free Online JSON, YAML, Excel, CSV & JSONL Converter | 100% Local',
        description:
          'Fast, 100% client-side developer format conversion toolkit. Convert JSON ⇄ YAML, JSON ⇄ Excel (.xlsx / .csv), and JSONL / NDJSON locally in browser memory with zero server uploads.',
        keywords:
          'JSON to YAML, YAML to JSON, JSON to Excel, Excel to JSON, JSON to CSV, JSONL to Excel, NDJSON converter, client-side developer tools, SnapKitLab',
        h1: 'Free Online JSON, YAML, Excel, CSV & JSONL Converter',
        heroSubtitle:
          'Convert structured developer data 100% locally in your browser—zero server uploads, instant syntax diagnostics, nested flattening, and UTF-8 BOM CSV exports.',
        navLabel: 'Home',
        cardSummary: 'All-in-one local-first JSON, YAML, Excel, CSV, and JSONL workbench.',
        useCaseTitle: 'Why Developers Use SnapKitLab Locally',
        highlights: [
          {
            label: 'Zero-Upload Privacy',
            detail:
              'API payloads, production configs, AI batch outputs, and spreadsheets are parsed strictly in browser memory with js-yaml and SheetJS.',
          },
          {
            label: 'Lossless Type Fidelity',
            detail:
              'Preserves leading-zero IDs ("00123"), boolean-like strings ("yes", "true", "null"), and multi-document YAML streams cleanly.',
          },
          {
            label: 'Nested Flattening & Unflattening',
            detail:
              'Expands nested objects into dot-notation columns (user.address.city) for Excel/CSV and restores them back to structured JSON.',
          },
          {
            label: 'AI Batch JSONL, Cost Audit & custom_id Reconciliation',
            detail:
              'Unwrap OpenAI, Anthropic, and Gemini Batch API .jsonl outputs, flag status_code: 0 silent drops, estimate 50%-off Batch spend, join input/output/error files by custom_id, and export retry.jsonl.',
          },
          {
            label: 'Excel / CSV Dirty-Data Diff & Offline PWA',
            detail:
              'Compare two spreadsheets by single or composite key with CHAR(160) NBSP cleanup, leading-zero matching ("00482" = 482), duplicate alerts, 4-sheet audit .xlsx export, and offline-ready PWA support.',
          },
        ],
        faqs: [
          {
            question: 'Is any JSON, YAML, JSONL, or Excel data uploaded to a server?',
            answer:
              'No. All file parsing and conversion runs strictly inside your browser memory, and the full MIT open-source code is auditable on GitHub. Only lightweight, cookie-free Cloudflare Web Analytics page metrics are collected (never your files).',
          },
          {
            question: 'Which data formats does SnapKitLab support?',
            answer:
              'SnapKitLab supports bidirectional JSON ⇄ YAML, JSON ⇄ Excel (.xlsx / .xls), JSON ⇄ CSV (with UTF-8 BOM), JSONL / NDJSON (OpenAI, Anthropic, and Gemini Batch APIs), and key-based Excel / CSV dirty-data diff & reconciliation.',
          },
          {
            question: 'How does SnapKitLab handle invalid syntax or large tables?',
            answer:
              'Syntax errors highlight the exact offending line and column without crashing the editor. Table previews use pagination (20 to 200 rows per page) to keep DOM rendering responsive.',
          },
        ],
      },
      zh: {
        title: 'SnapKitLab - 免费在线 JSON / YAML / Excel / CSV / JSONL 转换工具 | 100% 本地处理',
        description:
          '纯静态 100% 浏览器本地运行的开发者数据转换工具箱，支持 JSON ⇄ YAML、JSON ⇄ Excel/CSV 与 JSONL/NDJSON 互转，零服务端上传、自动嵌套展平与防乱码导出。',
        keywords:
          'JSON转YAML, YAML转JSON, JSON转Excel, Excel转JSON, JSON转CSV, JSONL转Excel, NDJSON转换, 本地隐私开发工具, SnapKitLab',
        h1: '免费在线 JSON / YAML / Excel / CSV / JSONL 本地转换工具',
        heroSubtitle:
          '所有解析与导出 100% 在浏览器内存中完成，零服务端上传；支持行号精准报错、嵌套对象展平还原、中文不乱码 CSV 与 AI 数据集 JSONL 转换。',
        navLabel: '首页',
        cardSummary: '一站式纯本地 JSON、YAML、Excel、CSV 与 JSONL 开发者工作台。',
        useCaseTitle: '为什么开发者选择纯本地的 SnapKitLab',
        highlights: [
          {
            label: '100% 本地内存处理',
            detail:
              '所有配置文件、接口报文、AI 批处理数据与业务表格均通过浏览器本地引擎解析，绝不上传远程服务器。',
          },
          {
            label: '高保真类型往返',
            detail:
              '自动保护前导零字符串（如 "00123"）与易混淆布尔词（"yes"、"true"、"null"），支持 --- 多文档 YAML 流。',
          },
          {
            label: '嵌套对象展平与逆向还原',
            detail:
              '将深层 JSON 自动展开为 user.address.city 点号列头导出 Excel/CSV，并支持反向还原回嵌套 JSON 结构。',
          },
          {
            label: 'AI Batch JSONL、五折费用核对与 custom_id 关联重跑',
            detail:
              '自动解包 OpenAI / Anthropic / Gemini Batch API 结果，精准识别 status_code: 0 静默丢弃、估算 Batch 五折费用，按 custom_id 关联三文件并一键导出 retry.jsonl。',
          },
          {
            label: 'Excel / CSV 脏数据对账与离线 PWA',
            detail:
              '支持单列/复合主键表格比对，自动清洗 CHAR(160) 隐形空格与前导零差异（"00482" = 482），捕获重复主键并导出 4-Sheet 审计报告 .xlsx；支持加载后断网离线运行。',
          },
        ],
        faqs: [
          {
            question: '我的 JSON、YAML、JSONL 或 Excel 数据会上传到服务器吗？',
            answer:
              '不会。所有文件内容与转换计算均在您本地浏览器内存中完成，支持加载后断网离线运行（PWA），且项目已基于 MIT 协议在 GitHub 完整开源可查；站点仅使用无 Cookie 的 Cloudflare Web Analytics 统计基础访问量，绝不采集您的文件内容。',
          },
          {
            question: '目前支持哪些数据格式与功能？',
            answer:
              '支持 JSON ⇄ YAML、JSON ⇄ Excel (.xlsx / .xls)、JSON ⇄ CSV（自带 UTF-8 BOM 防乱码）、JSONL / NDJSON（含 OpenAI / Anthropic / Gemini Batch 专精工具）以及 Excel / CSV 脏数据主键对账查错。',
          },
          {
            question: '遇到语法错误或大数据表格会卡死吗？',
            answer:
              '非法输入会被安全捕获并在编辑器中精准高亮出错行号与列号；表格预览内置分页渲染（每页 20–200 条），有效避免页面卡顿。',
          },
        ],
      },
    },
  },
  {
    id: 'json-to-yaml',
    slug: 'json-to-yaml',
    category: 'yaml',
    isTool: true,
    priority: '0.9',
    copy: {
      en: {
        title: 'JSON to YAML Converter Online - Free & 100% Client-Side | SnapKitLab',
        description:
          'Convert JSON to clean, valid YAML online in browser memory. Supports 2/4-space indentation, forced string quoting, alphabetical key sorting, and leading-zero protection.',
        keywords:
          'JSON to YAML, convert JSON to YAML online, JSON to YML, Kubernetes YAML converter, safe YAML serialization',
        h1: 'JSON to YAML Converter',
        heroSubtitle:
          'Transform JSON payloads into clean, Kubernetes- and CI/CD-ready YAML locally with automatic string protection, key sorting, and 2/4-space indentation.',
        navLabel: 'JSON to YAML',
        cardSummary: 'Convert JSON to clean YAML with key sorting, force quotes, and safe string quoting.',
        useCaseTitle: 'JSON to YAML Conversion Rules & DevOps Edge Cases',
        highlights: [
          {
            label: 'Leading-Zero & Boolean String Protection',
            detail:
              'Values like "00123", "yes", "no", "true", and "null" are automatically quoted so YAML parsers never silently coerce them into integers or booleans.',
          },
          {
            label: 'Deterministic Key Sorting',
            detail:
              'Enable Sort Keys to recursively alphabetize every nested object—ideal for clean Git diffs across Kubernetes manifests and Helm values.',
          },
          {
            label: 'Colons, Hashes & Multiline Strings',
            detail:
              'Strings containing ": ", "#", or newlines are safely escaped or emitted as readable block scalars without breaking YAML syntax.',
          },
        ],
        faqs: [
          {
            question: 'Why are strings like "00123" or "yes" quoted when converting JSON to YAML?',
            answer:
              'YAML 1.1/1.2 parsers often interpret unquoted numeric or boolean-like tokens as numbers or booleans. Quoting them guarantees lossless round-trip fidelity.',
          },
          {
            question: 'Can I control YAML indentation and force double quotes?',
            answer:
              'Yes. Toggle between 2-space and 4-space indentation, turn on Force Quotes for every string value, or enable Sort Keys for consistent diff output.',
          },
          {
            question: 'Is it safe to paste Kubernetes secrets or production JSON configs here?',
            answer:
              'Yes. All conversion runs strictly in your local browser using js-yaml—nothing is sent to any server or logged remotely.',
          },
        ],
      },
      zh: {
        title: '在线 JSON 转 YAML 工具 - 免费纯本地无上传 | SnapKitLab',
        description:
          '免费在线将 JSON 转换为标准 YAML，100% 浏览器本地运行。支持 2/4 空格缩进、强制引号、Key 递归排序及前导零/布尔字符串防误转保护。',
        keywords: 'JSON转YAML, 在线JSON转YAML, JSON转YML, K8s YAML配置转换, 本地转换工具',
        h1: 'JSON 转 YAML 在线工具',
        heroSubtitle:
          '在浏览器本地将 JSON 实时转换为整洁规范的 YAML，适配 Kubernetes / Docker Compose / GitHub Actions 配置场景，零数据上传。',
        navLabel: 'JSON 转 YAML',
        cardSummary: '将 JSON 转为标准 YAML，支持缩进控制、强制引号与递归 Key 排序。',
        useCaseTitle: 'JSON 转 YAML 核心规则与 DevOps 避坑点',
        highlights: [
          {
            label: '前导零与易混淆字符串自动加引号',
            detail:
              '自动识别 "00123"、"true"、"null"、"yes" 等值并保留引号，防止被 YAML 解析器误转成数字或布尔值。',
          },
          {
            label: '递归 Key 字母排序',
            detail:
              '开启「Key 字母排序」可按字母序统一各级字段顺序，显著减少 Kubernetes 清单或 Helm 配置的 Git Diff 噪音。',
          },
          {
            label: '冒号、井号与多行文本安全输出',
            detail:
              '自动处理含 ": "、"#"、引号或换行的字符串，保证生成的 YAML 语法 100% 合法可读。',
          },
        ],
        faqs: [
          {
            question: '为什么 "00123" 或 "yes" 在转成 YAML 后会带引号？',
            answer:
              'YAML 解析器容易将未加引号的数字串或 yes/no/on/off 识别为数值或布尔值，自动加引号能确保配置往返不失真。',
          },
          {
            question: '支持自定义缩进空格数和强制双引号吗？',
            answer:
              '支持。中间控制面板可一键切换 2 空格 / 4 空格缩进、开启强制引号以及 Key 字母排序。',
          },
          {
            question: '粘贴生产环境配置文件安全吗？',
            answer:
              '完全安全。所有解析与生成都在您本地浏览器内存中通过 js-yaml 执行，绝不发送至任何服务器。',
          },
        ],
      },
    },
  },
  {
    id: 'yaml-to-json',
    slug: 'yaml-to-json',
    category: 'yaml',
    isTool: true,
    priority: '0.9',
    copy: {
      en: {
        title: 'YAML to JSON Converter Online - Multi-Doc & Minify | SnapKitLab',
        description:
          'Convert YAML or multi-document YAML streams (---) to formatted or minified JSON locally in your browser with line-level syntax error highlighting.',
        keywords:
          'YAML to JSON, YML to JSON online, multi-document YAML to JSON, Kubernetes YAML to JSON, YAML syntax validator',
        h1: 'YAML to JSON Converter',
        heroSubtitle:
          'Parse single or multi-document YAML (---) into pretty-printed or single-line minified JSON locally with instant line-and-column error diagnostics.',
        navLabel: 'YAML to JSON',
        cardSummary: 'Convert single or multi-document YAML to formatted or minified JSON with line diagnostics.',
        useCaseTitle: 'YAML to JSON Parsing Capabilities',
        highlights: [
          {
            label: 'Multi-Document YAML Streams (---)',
            detail:
              'Paste multi-resource Kubernetes manifests separated by --- and SnapKitLab automatically parses them into a clean JSON array.',
          },
          {
            label: 'Pretty Print & Single-Line Minify',
            detail:
              'Switch between 2-space / 4-space pretty JSON for debugging or compact single-line JSON ready for curl requests and environment variables.',
          },
          {
            label: 'Exact Line & Column Error Highlighting',
            detail:
              'Broken indentation, tabs in YAML, or missing anchors never crash the page—the editor highlights the exact offending line in red.',
          },
        ],
        faqs: [
          {
            question: 'Does SnapKitLab support multi-document YAML files separated by ---?',
            answer:
              'Yes. Multi-document YAML streams (such as combined Kubernetes Deployment + Service files) are automatically parsed into a JSON array.',
          },
          {
            question: 'What happens if my YAML has tabs or indentation errors?',
            answer:
              'The parser catches the YAMLException safely, highlights the offending line inside CodeMirror, and displays the exact line, column, and reason below the editor.',
          },
          {
            question: 'Can I minify the output JSON for API payloads or CLI flags?',
            answer:
              'Yes. Click Minify in the center control bar to collapse the converted JSON into a single compact line ready to copy.',
          },
        ],
      },
      zh: {
        title: '在线 YAML 转 JSON 工具 - 支持多文档与压缩格式化 | SnapKitLab',
        description:
          '免费在线将 YAML（含 --- 分隔的多文档流）转换为格式化或单行压缩 JSON，100% 本地运行并提供精准到行号与列号的语法诊断。',
        keywords: 'YAML转JSON, YML转JSON在线, 多文档YAML转JSON, YAML语法校验, K8s YAML解析',
        h1: 'YAML 转 JSON 在线工具',
        heroSubtitle:
          '纯本地将单文档或 --- 分隔的多文档 YAML 实时转为格式化/单行压缩 JSON，内置行号高亮报错与一键下载。',
        navLabel: 'YAML 转 JSON',
        cardSummary: '支持多文档 YAML 流解析为格式化或单行压缩 JSON，带精准语法报错。',
        useCaseTitle: 'YAML 转 JSON 核心特性',
        highlights: [
          {
            label: '原生支持 --- 多文档 YAML 流',
            detail:
              '直接粘贴包含多个资源对象的 Kubernetes YAML 文件，系统会自动以 JSON 数组形式完整解析输出。',
          },
          {
            label: '一键格式化与单行压缩',
            detail:
              '支持 2/4 空格美化输出便于排查，也支持一键 Minify 压缩为单行 JSON 用于 API 请求体或环境变量。',
          },
          {
            label: '精准行号与列号报错定位',
            detail:
              '遇到 Tab 缩进错误、未闭合引号或缺失锚点时，编辑器直接标红出错行并在底部给出具体解析原因。',
          },
        ],
        faqs: [
          {
            question: '支持包含多个 --- 分隔符的 Kubernetes YAML 吗？',
            answer:
              '支持。系统会自动检测多文档 YAML 流，并将各个文档按顺序转换为一个标准 JSON 数组。',
          },
          {
            question: 'YAML 缩进出错或混用了 Tab 键会怎样？',
            answer:
              '页面不会崩溃，编辑器会直接高亮出错的那一行，并在底部显示精确的行号、列号与报错信息。',
          },
          {
            question: '可以直接把转换结果压缩成单行 JSON 吗？',
            answer:
              '可以。点击中间控制栏的「压缩 (Minify)」即可输出紧凑单行 JSON，方便一键复制使用。',
          },
        ],
      },
    },
  },
  {
    id: 'json-to-excel',
    slug: 'json-to-excel',
    category: 'excel',
    isTool: true,
    priority: '0.9',
    copy: {
      en: {
        title: 'JSON to Excel (.xlsx) Converter Online - Nested Flattening | SnapKitLab',
        description:
          'Convert nested JSON arrays or objects to Excel (.xlsx) spreadsheets 100% locally in your browser. Automatic dot-notation flattening, auto-fit column widths, and paginated preview.',
        keywords:
          'JSON to Excel, nested JSON to Excel, JSON to XLSX online, flatten JSON to spreadsheet, local JSON Excel converter',
        h1: 'JSON to Excel (.xlsx) Converter',
        heroSubtitle:
          'Flatten deeply nested JSON objects into clean Excel (.xlsx) columns with auto-fitted widths, paginated table previews, and zero server uploads.',
        navLabel: 'JSON to Excel',
        cardSummary: 'Convert nested JSON arrays into clean .xlsx spreadsheets with dot-notation flattening.',
        useCaseTitle: 'How Nested JSON Flattening Works for Excel',
        highlights: [
          {
            label: 'Automatic Dot-Notation Flattening',
            detail:
              'Nested objects like { user: { address: { city: "Tokyo" } } } expand cleanly into user.address.city columns while preserving row alignment.',
          },
          {
            label: 'Leading-Zero & Native Excel Cell Types',
            detail:
              'Exports real .xlsx cells with explicit string, number, and boolean types so IDs like "00123" stay strings instead of losing leading zeros.',
          },
          {
            label: 'Auto-Fitted Column Widths & Pagination',
            detail:
              'Preview large datasets smoothly with 20–200 rows per page and download spreadsheets with automatically sized columns ready to share.',
          },
        ],
        faqs: [
          {
            question: 'How does SnapKitLab flatten nested JSON objects into Excel columns?',
            answer:
              'When "Flatten Nested Objects" is enabled, nested keys are recursively joined with dots (e.g. profile.location.city). Nested arrays stay serialized as compact JSON strings so columns never explode.',
          },
          {
            question: 'Does exporting to .xlsx preserve leading zeros like "00123"?',
            answer:
              'Yes. Unlike plain CSV, Excel .xlsx writes explicit cell data types, preserving string IDs like "00123" verbatim.',
          },
          {
            question: 'Can I keep nested objects as JSON strings inside a single Excel cell?',
            answer:
              'Yes. Toggle "Keep JSON Strings" above the table preview to disable dot-notation flattening and export top-level columns only.',
          },
        ],
      },
      zh: {
        title: '在线 JSON 转 Excel (.xlsx) 工具 - 嵌套自动展平 | SnapKitLab',
        description:
          '100% 浏览器本地将嵌套 JSON 数组或对象转换为 Excel (.xlsx) 工作簿，支持点号列头自动展平、列宽自适应、前导零保真与大数据分页预览。',
        keywords: 'JSON转Excel, 嵌套JSON转Excel, JSON转xlsx在线, JSON展平导出表格, 本地隐私转换',
        h1: 'JSON 转 Excel (.xlsx) 在线工具',
        heroSubtitle:
          '将多层嵌套 JSON 自动展平为清晰的 Excel (.xlsx) 表格列，支持列宽自适应、分页预览与字符串前导零保真，全程本地处理。',
        navLabel: 'JSON 转 Excel',
        cardSummary: '自动展平多层嵌套 JSON 并导出自适应列宽的 .xlsx 工作簿。',
        useCaseTitle: '嵌套 JSON 转 Excel 展平与保真规则',
        highlights: [
          {
            label: '深层嵌套对象点号展平',
            detail:
              '自动将 profile.location.city 等多层对象展开为独立列头，稀疏缺失字段自动补齐 null，保持每行严格对齐。',
          },
          {
            label: '保留 .xlsx 原生类型与前导零',
            detail:
              '工号、邮编等 "00123" 字符串以原生文本单元格写入 .xlsx，打开 Excel 不会被吞掉前导零。',
          },
          {
            label: '列宽自适应与分页表格预览',
            detail:
              '导出前可分页检查数据（20–200 条/页），导出的 .xlsx 自动计算合适列宽，无需手动拉宽列。',
          },
        ],
        faqs: [
          {
            question: '嵌套的 JSON 对象和数组在 Excel 里如何展示？',
            answer:
              '开启「展平嵌套对象」后，多层对象会按点号拆分为独立列；字段内的数组会序列化为紧凑 JSON 字符串写入单元格，防止列数爆炸。',
          },
          {
            question: '导出 .xlsx 会把 "00123" 变成数字 123 吗？',
            answer:
              '不会。.xlsx 文件保存了明确的单元格文本类型，"00123" 会原样保留为字符串。',
          },
          {
            question: '如果不想展开嵌套字段，可以保留原始 JSON 字符串吗？',
            answer:
              '可以。点击表格上方的「保留 JSON 字符串」即可仅按顶层字段生成列头。',
          },
        ],
      },
    },
  },
  {
    id: 'excel-to-json',
    slug: 'excel-to-json',
    category: 'excel',
    isTool: true,
    priority: '0.9',
    copy: {
      en: {
        title: 'Excel to JSON Converter Online (.xlsx / .xls) - Multi-Sheet | SnapKitLab',
        description:
          'Convert Excel (.xlsx, .xls) workbooks to structured JSON locally in your browser. Supports multi-sheet selection, exporting all sheets at once, and dot-notation nested restoration.',
        keywords:
          'Excel to JSON, XLSX to JSON online, convert spreadsheet to JSON, multi-sheet Excel to JSON, unflatten Excel headers',
        h1: 'Excel (.xlsx / .xls) to JSON Converter',
        heroSubtitle:
          'Drag & drop .xlsx or .xls workbooks locally to generate clean JSON—pick any worksheet or export all sheets at once with optional nested-object restoration.',
        navLabel: 'Excel to JSON',
        cardSummary: 'Drag & drop multi-sheet .xlsx/.xls files to convert into clean or nested JSON locally.',
        useCaseTitle: 'Excel to JSON Workflow & Nested Restoration',
        highlights: [
          {
            label: 'Multi-Sheet Selection & Export All',
            detail:
              'Switch between individual worksheets or export every sheet in one grouped JSON object keyed by sheet name.',
          },
          {
            label: 'Restore Nested Structure (Unflatten)',
            detail:
              'Enable "Restore Nested Structure" to turn dot-notation headers like user.address.city and JSON array cells back into real nested JSON.',
          },
          {
            label: 'Prototype-Pollution Safe & 100% Local',
            detail:
              'Parsed strictly in browser memory with SheetJS and guarded against unsafe keys (__proto__, constructor, prototype).',
          },
        ],
        faqs: [
          {
            question: 'Can I convert an Excel workbook with multiple sheets to JSON?',
            answer:
              'Yes. After dropping your .xlsx or .xls file, pick any specific sheet from the dropdown or select "All Worksheets" to export all sheets grouped by sheet name.',
          },
          {
            question: 'How does "Restore Nested Structure" work?',
            answer:
              'It rebuilds dot-separated column headers (e.g. profile.city) into nested JSON objects and parses cell values containing valid JSON arrays or objects back into native JSON.',
          },
          {
            question: 'Are uploaded Excel spreadsheets ever transmitted over the internet?',
            answer:
              'Never. SheetJS reads the ArrayBuffer directly inside your browser tab; sensitive financial or HR spreadsheets stay completely on your machine.',
          },
        ],
      },
      zh: {
        title: '在线 Excel 转 JSON 工具 (.xlsx / .xls) - 多工作表本地解析 | SnapKitLab',
        description:
          '纯浏览器本地将 Excel (.xlsx / .xls) 转换为 JSON，支持多 Sheet 工作表切换或全表合并导出，支持点号列头还原嵌套 JSON 结构，数据零上传。',
        keywords: 'Excel转JSON, xlsx转JSON在线, 多Sheet Excel转JSON, 表格转嵌套JSON, 本地隐私工具',
        h1: 'Excel (.xlsx / .xls) 转 JSON 在线工具',
        heroSubtitle:
          '拖拽上传 .xlsx / .xls 工作簿即可在本地秒级生成 JSON，支持单/多 Sheet 切换与点号列头逆向还原嵌套结构。',
        navLabel: 'Excel 转 JSON',
        cardSummary: '本地解析多工作表 .xlsx/.xls 文件，支持还原点号嵌套 JSON 结构。',
        useCaseTitle: 'Excel 转 JSON 核心能力',
        highlights: [
          {
            label: '多工作表 (Sheet) 自由切换或全量导出',
            detail:
              '自动识别工作簿内所有 Sheet，既可单表导出数组，也可一键按 Sheet 名称分组导出完整 JSON。',
          },
          {
            label: '还原点号嵌套结构与 JSON 单元格',
            detail:
              '勾选「还原嵌套结构」后，user.city 列头和单元格中的 JSON 数组字符串会自动重建为真实嵌套 JSON。',
          },
          {
            label: '零上传 + 防原型污染安全解析',
            detail:
              'SheetJS 直接在浏览器本地读取二进制流，内置 __proto__ 等危险键名拦截，财务或业务表不离开本机。',
          },
        ],
        faqs: [
          {
            question: '一个 Excel 文件里有多个 Sheet 怎么办？',
            answer:
              '上传后系统会自动列出全部工作表，您可以在下拉框中切换任意单个 Sheet，或选择「全部工作表」一次性导出。',
          },
          {
            question: '「还原嵌套结构」适合什么场景？',
            answer:
              '当表头包含点号路径（如 user.address.city）或单元格存有 JSON 数组字符串时，开启后会自动还原成标准嵌套 JSON 对象。',
          },
          {
            question: '上传公司内部表格会有泄露风险吗？',
            answer:
              '完全不会。整个读取和转换过程都在您的浏览器本地内存完成，不向任何服务器发送网络请求。',
          },
        ],
      },
    },
  },
  {
    id: 'json-to-csv',
    slug: 'json-to-csv',
    category: 'excel',
    isTool: true,
    priority: '0.9',
    copy: {
      en: {
        title: 'JSON to CSV Converter Online - UTF-8 BOM & Nested Flattening | SnapKitLab',
        description:
          'Convert JSON arrays or nested objects to UTF-8 BOM CSV files locally in your browser. Opens cleanly in Microsoft Excel without garbled Chinese, Japanese, or Unicode characters.',
        keywords:
          'JSON to CSV, nested JSON to CSV, JSON to CSV UTF-8 BOM, Excel CSV encoding fix, online JSON CSV converter',
        h1: 'JSON to CSV Converter (UTF-8 BOM)',
        heroSubtitle:
          'Flatten nested JSON into RFC-compliant CSV with automatic UTF-8 BOM headers so Unicode, Chinese, and accented characters open cleanly in Microsoft Excel.',
        navLabel: 'JSON to CSV',
        cardSummary: 'Export flattened JSON to UTF-8 BOM .csv files that open cleanly in Excel without garbled text.',
        useCaseTitle: 'Why SnapKitLab CSV Exports Open Cleanly in Excel',
        highlights: [
          {
            label: 'Automatic UTF-8 BOM (EF BB BF)',
            detail:
              'Microsoft Excel on Windows and macOS often misreads plain UTF-8 CSVs. SnapKitLab prepends a UTF-8 BOM automatically so CJK and accented characters never break.',
          },
          {
            label: 'Nested Object Flattening',
            detail:
              'Recursively flattens nested JSON objects into clean dot-notation CSV headers while properly quoting embedded commas and double quotes.',
          },
          {
            label: 'Instant Preview Before Download',
            detail:
              'Verify row counts, column headers, and null cells in the paginated table preview before clicking Export .csv.',
          },
        ],
        faqs: [
          {
            question: 'Why does SnapKitLab add a UTF-8 BOM to exported CSV files?',
            answer:
              'Without a UTF-8 BOM (EF BB BF), Microsoft Excel defaults to legacy local codepages and garbles Chinese, Japanese, Korean, or European accented text. Adding the BOM ensures Excel displays UTF-8 text properly on double-click.',
          },
          {
            question: 'How are commas and quotes inside JSON strings escaped in CSV?',
            answer:
              'Values containing commas, quotes, or newlines are automatically wrapped in double quotes with standard RFC-4180 quote escaping.',
          },
          {
            question: 'Should I use CSV or .xlsx if I have IDs with leading zeros like "00123"?',
            answer:
              'Plain CSV carries no cell type metadata so Excel may strip leading zeros on open. If preserving leading-zero strings matters, click Export .xlsx right next to Export .csv.',
          },
        ],
      },
      zh: {
        title: '在线 JSON 转 CSV 工具 - 自带 UTF-8 BOM 解决 Excel 中文乱码 | SnapKitLab',
        description:
          '免费在线将嵌套 JSON 转为带 UTF-8 BOM 的 CSV 文件，双击用 Microsoft Excel 打开中文绝不乱码。100% 浏览器本地处理，支持嵌套对象展平。',
        keywords: 'JSON转CSV, JSON转CSV中文乱码, UTF-8 BOM CSV导出, 嵌套JSON转CSV, 本地在线转换',
        h1: 'JSON 转 CSV 在线工具（防中文乱码）',
        heroSubtitle:
          '自动写入 UTF-8 BOM 头（EF BB BF），导出的 .csv 文件在 Windows / macOS Excel 中直接打开中文不乱码，支持深层嵌套展平。',
        navLabel: 'JSON 转 CSV',
        cardSummary: '自动写入 UTF-8 BOM 的嵌套 JSON 转 CSV 工具，Excel 双击打开中文不乱码。',
        useCaseTitle: '为什么用 SnapKitLab 导出的 CSV 中文不乱码',
        highlights: [
          {
            label: '默认写入 UTF-8 BOM（EF BB BF）',
            detail:
              '解决 Microsoft Excel 直接打开普通 UTF-8 CSV 出现乱码的老大难问题，中英日韩与特殊符号原样显示。',
          },
          {
            label: '逗号、双引号与嵌套对象规范处理',
            detail:
              '自动展平多层嵌套 JSON，并对含逗号、换行与双引号的字段执行标准 RFC-4180 转义，不会错列。',
          },
          {
            label: '同屏支持一键改导出 .xlsx',
            detail:
              '若数据含 "00123" 等前导零编号，可随时在工具栏一键切换导出 .xlsx 保留原生字符串类型。',
          },
        ],
        faqs: [
          {
            question: '为什么普通在线工具导出的 CSV 用 Excel 打开中文会乱码？',
            answer:
              '因为 Excel 默认不按 UTF-8 识别无 BOM 头的纯文本 CSV。SnapKitLab 自动在文件开头写入 UTF-8 BOM（EF BB BF），确保双击打开即正常显示中文。',
          },
          {
            question: '字段内容本身带有逗号或双引号会导致错列吗？',
            answer:
              '不会。导出引擎会自动按标准 CSV 规范对含逗号、引号或换行的单元格加双引号并转义。',
          },
          {
            question: '前导零编号（如 "00123"）用 CSV 还是 .xlsx 更好？',
            answer:
              '纯文本 CSV 本身不携带类型元信息，Excel 打开时可能按数字解析；若需严格保留前导零，建议点击旁边的「导出 .xlsx」。',
          },
        ],
      },
    },
  },
  {
    id: 'csv-to-json',
    slug: 'csv-to-json',
    category: 'excel',
    isTool: true,
    priority: '0.9',
    copy: {
      en: {
        title: 'CSV to JSON Converter Online - Unflatten Nested Keys | SnapKitLab',
        description:
          'Convert CSV files to formatted or minified JSON locally in your browser. Automatically handles UTF-8 / BOM CSVs, quoted fields, and dot-notation nested key restoration.',
        keywords:
          'CSV to JSON, convert CSV to JSON online, CSV to nested JSON, UTF-8 CSV parser, local CSV converter',
        h1: 'CSV to JSON Converter',
        heroSubtitle:
          'Upload any .csv file locally to produce clean, pretty-printed or minified JSON—with optional dot-notation unflattening to rebuild nested objects.',
        navLabel: 'CSV to JSON',
        cardSummary: 'Convert .csv files into formatted, minified, or unflattened nested JSON locally.',
        useCaseTitle: 'CSV to JSON Features & Encoding Reliability',
        highlights: [
          {
            label: 'UTF-8 & BOM Ready',
            detail:
              'Handles standard UTF-8 and UTF-8 BOM CSV exports cleanly without leaving invisible BOM artifacts in your first JSON key.',
          },
          {
            label: 'Rebuild Nested JSON from Flat Columns',
            detail:
              'Enable "Restore Nested Structure" to automatically convert dot-notation columns (e.g. user.email) back into nested JSON objects.',
          },
          {
            label: 'Pretty or Minified Output',
            detail:
              'Copy or download formatted 2-space JSON for codebases or single-line minified JSON for API imports.',
          },
        ],
        faqs: [
          {
            question: 'Does CSV to JSON handle fields containing commas and newlines?',
            answer:
              'Yes. SnapKitLab uses SheetJS locally to parse quoted CSV fields containing embedded commas, quotes, and multiline text accurately.',
          },
          {
            question: 'Can CSV columns like user.name and user.city be restored as nested JSON?',
            answer:
              'Yes. Check "Restore Nested Structure" in the left options panel to unflatten dot-notation headers into nested JSON objects automatically.',
          },
          {
            question: 'Is my CSV data uploaded anywhere?',
            answer:
              'No. Parsing happens 100% locally in your browser tab with zero server communication.',
          },
        ],
      },
      zh: {
        title: '在线 CSV 转 JSON 工具 - 支持嵌套还原与零上传 | SnapKitLab',
        description:
          '纯浏览器本地将 CSV 文件转换为格式化或压缩 JSON，完美兼容 UTF-8 / BOM 中文编码与复杂引号转义，支持将点号列头还原为嵌套 JSON。',
        keywords: 'CSV转JSON, 在线CSV转JSON, CSV转嵌套JSON, UTF-8 CSV解析, 纯前端转换工具',
        h1: 'CSV 转 JSON 在线工具',
        heroSubtitle:
          '拖拽或选择本地 .csv 文件即可离线生成标准 JSON，完美兼容 UTF-8 BOM 中文编码，支持一键还原嵌套对象结构。',
        navLabel: 'CSV 转 JSON',
        cardSummary: '本地解析 .csv 生成格式化/压缩 JSON，兼容中文编码与点号嵌套还原。',
        useCaseTitle: 'CSV 转 JSON 解析特性',
        highlights: [
          {
            label: '完美兼容 UTF-8 与 BOM 编码',
            detail:
              '自动清理文件头部的 BOM 不可见字符，避免首列字段名出现乱码或隐藏前缀，中文内容无损解析。',
          },
          {
            label: '点号列头还原嵌套 JSON',
            detail:
              '勾选「还原嵌套结构」即可把 user.name、user.city 等扁平列头自动聚合成结构化嵌套对象。',
          },
          {
            label: '支持美化与单行压缩导出',
            detail:
              '可自由切换格式化 JSON 或紧凑单行 JSON，一键复制或下载 .json 文件。',
          },
        ],
        faqs: [
          {
            question: 'CSV 中包含英文逗号、双引号或换行能正确解析吗？',
            answer:
              '可以。工具内置 SheetJS 标准 CSV 解析器，能够准确处理带引号包裹的复杂单元格内容。',
          },
          {
            question: '可以把含点号的表头还原成嵌套 JSON 吗？',
            answer:
              '可以。上传后勾选左侧的「还原嵌套结构」，点号列头和单元格内的 JSON 数组字符串会自动重建为嵌套对象。',
          },
          {
            question: '解析速度和数据安全性如何？',
            answer:
              '所有解析完全在您的本地浏览器内存中完成，无需等待上传下载，且原始文件绝不会离开本机。',
          },
        ],
      },
    },
  },
  {
    id: 'jsonl-to-excel',
    slug: 'jsonl-to-excel',
    category: 'jsonl',
    isTool: true,
    priority: '0.95',
    copy: {
      en: {
        title: 'JSONL / NDJSON to Excel (.xlsx) Converter Online - 100% Local | SnapKitLab',
        description:
          'Convert JSONL / NDJSON files (OpenAI Batch API outputs, LLM fine-tuning datasets, server logs) to Excel (.xlsx) 100% locally in browser memory. Nested flattening & skip-bad-lines mode.',
        keywords:
          'JSONL to Excel, NDJSON to Excel, JSON Lines to XLSX, OpenAI batch JSONL to Excel, LLM dataset to spreadsheet',
        h1: 'JSONL / NDJSON to Excel (.xlsx) Converter',
        heroSubtitle:
          'Turn JSON Lines (.jsonl / .ndjson) from OpenAI Batch APIs, LLM datasets, or structured logs into flattened Excel (.xlsx) tables—100% locally in your browser.',
        navLabel: 'JSONL to Excel',
        cardSummary: 'Convert AI Batch API .jsonl / NDJSON logs into flattened Excel (.xlsx) workbooks locally.',
        badge: 'NEW',
        useCaseTitle: 'Built for AI Batch APIs, LLM Datasets & Log Streams',
        highlights: [
          {
            label: 'OpenAI Batch & Fine-Tuning Ready',
            detail:
              'Inspect nested response.body, usage.prompt_tokens, and metadata columns in a paginated table and export cleanly to .xlsx.',
          },
          {
            label: 'Resilient Log Mode (Skip Broken Lines)',
            detail:
              'Production NDJSON logs often have one truncated line. Toggle "Skip Invalid Lines" to recover every valid JSON record while seeing which lines were skipped.',
          },
          {
            label: 'Line-Accurate Syntax Diagnostics',
            detail:
              'In strict mode, broken JSONL highlights the exact line number in your file so you can fix malformed records in seconds.',
          },
        ],
        faqs: [
          {
            question: 'What is JSONL / NDJSON and why convert it to Excel?',
            answer:
              'JSONL (JSON Lines / Newline-Delimited JSON) stores one JSON object per line—widely used by OpenAI Batch API, LLM fine-tuning datasets, BigQuery, and log pipelines. Converting to Excel lets analysts filter, pivot, and share results quickly.',
          },
          {
            question: 'What if one line in my .jsonl log file is malformed or truncated?',
            answer:
              'Enable "Skip Invalid Lines" to ignore corrupted lines and still export all valid rows, or keep strict mode on to highlight the exact broken line number in the editor.',
          },
          {
            question: 'Is it safe to convert private LLM prompts or customer logs here?',
            answer:
              'Yes. SnapKitLab processes the entire .jsonl file strictly in local browser memory with zero server uploads.',
          },
        ],
      },
      zh: {
        title: '在线 JSONL / NDJSON 转 Excel (.xlsx) 工具 - AI 数据集与日志本地导出 | SnapKitLab',
        description:
          '100% 浏览器本地将 JSONL / NDJSON 文件（OpenAI Batch API 结果、大模型微调数据集、结构化日志）转换为 Excel (.xlsx)，支持嵌套展平与跳过损坏行。',
        keywords:
          'JSONL转Excel, NDJSON转Excel, OpenAI Batch JSONL转表格, 大模型数据集转xlsx, 日志JSONL转换',
        h1: 'JSONL / NDJSON 转 Excel (.xlsx) 在线工具',
        heroSubtitle:
          '专为 OpenAI Batch API 结果、大模型微调数据集与结构化日志打造，100% 本地将 .jsonl / .ndjson 展平并导出为 Excel (.xlsx)。',
        navLabel: 'JSONL 转 Excel',
        cardSummary: '将 AI 批处理 .jsonl / NDJSON 日志一键展平并本地导出为 Excel (.xlsx)。',
        badge: 'NEW',
        useCaseTitle: '专为 AI 数据集、Batch API 与日志流设计',
        highlights: [
          {
            label: '适配 OpenAI Batch / 大模型微调数据',
            detail:
              '自动展平 usage.prompt_tokens、meta.region 等多层嵌套字段，分页预览并一键导出列宽自适应的 .xlsx。',
          },
          {
            label: '容错模式：自动跳过损坏日志行',
            detail:
              '线上导出的 NDJSON 偶尔夹杂截断行；开启「跳过错误行」即可无损提取所有有效记录并标出被跳过行号。',
          },
          {
            label: '严格模式精准定位出错行号',
            detail:
              '关闭容错时会自动高亮 .jsonl 中具体出错的某一行，方便快速修复坏数据。',
          },
        ],
        faqs: [
          {
            question: '什么是 JSONL / NDJSON？为什么经常需要转 Excel？',
            answer:
              'JSONL（每行一个独立 JSON 对象）是 OpenAI Batch API、大模型微调语料、BigQuery 与线上日志的主流格式。转成 Excel 后可直接在表格中筛选、透视与人工评测。',
          },
          {
            question: '日志里混入了几行格式损坏的 JSON 怎么办？',
            answer:
              '勾选「跳过错误行」容错模式，工具会自动忽略坏行并成功导出其余所有有效记录，同时列出被跳过的行号供复核。',
          },
          {
            question: '导入敏感的业务日志或私有 Prompt 数据安全吗？',
            answer:
              '完全安全。所有 JSONL 解析与 Excel 生成均在本地浏览器内存中完成，绝不上传至任何服务器。',
          },
        ],
      },
    },
  },
  {
    id: 'jsonl-to-csv',
    slug: 'jsonl-to-csv',
    category: 'jsonl',
    isTool: true,
    priority: '0.95',
    copy: {
      en: {
        title: 'JSONL / NDJSON to CSV Converter Online - UTF-8 BOM | SnapKitLab',
        description:
          'Convert JSONL / NDJSON streams to clean UTF-8 BOM CSV files in your browser. Automatically flattens nested objects, skips blank or broken log lines, and opens cleanly in Excel.',
        keywords:
          'JSONL to CSV, NDJSON to CSV, JSON Lines to CSV online, convert JSONL to CSV UTF-8, OpenAI JSONL to CSV',
        h1: 'JSONL / NDJSON to CSV Converter',
        heroSubtitle:
          'Convert newline-delimited JSON (.jsonl / .ndjson) into flattened UTF-8 BOM CSV files locally—ready for Excel, pandas, and SQL imports.',
        navLabel: 'JSONL to CSV',
        cardSummary: 'Flatten .jsonl / .ndjson lines into UTF-8 BOM .csv files with optional bad-line skipping.',
        badge: 'NEW',
        useCaseTitle: 'Clean JSONL to CSV Exports for Analytics & Spreadsheets',
        highlights: [
          {
            label: 'Sparse Schema Union Across Lines',
            detail:
              'JSONL records often have different optional fields per line. SnapKitLab builds the complete union of columns and aligns missing values cleanly.',
          },
          {
            label: 'UTF-8 BOM for Excel Compatibility',
            detail:
              'Prepends UTF-8 BOM automatically so multilingual LLM outputs (Chinese, Japanese, emoji, accents) display cleanly in Microsoft Excel.',
          },
          {
            label: 'Zero Server Uploads',
            detail:
              'Process confidential logs and AI datasets entirely inside your local browser memory.',
          },
        ],
        faqs: [
          {
            question: 'What if different lines in my JSONL file have different keys?',
            answer:
              'SnapKitLab scans all parsed records to build a unified column header list and fills missing fields with empty/null cells so every CSV row stays aligned.',
          },
          {
            question: 'Are blank lines at the end of a .jsonl file ignored?',
            answer:
              'Yes. Empty and whitespace-only lines are safely ignored without throwing syntax errors.',
          },
          {
            question: 'Does the exported CSV work with Excel without garbled Unicode?',
            answer:
              'Yes. Every .csv export includes a UTF-8 BOM header so multilingual text opens accurately in Excel.',
          },
        ],
      },
      zh: {
        title: '在线 JSONL / NDJSON 转 CSV 工具 - 自动展平与防乱码 | SnapKitLab',
        description:
          '纯本地在线将 JSONL / NDJSON 转为带 UTF-8 BOM 的 CSV 文件，自动汇总稀疏字段列头、展平嵌套对象，Excel 直接打开中文不乱码。',
        keywords: 'JSONL转CSV, NDJSON转CSV, JSON Lines转CSV在线, AI数据转CSV, 防中文乱码CSV',
        h1: 'JSONL / NDJSON 转 CSV 在线工具',
        heroSubtitle:
          '在浏览器本地将 .jsonl / .ndjson 流转为标准 UTF-8 BOM CSV，自动对齐稀疏字段与展平嵌套对象，直接适配 Excel 与数据分析工具。',
        navLabel: 'JSONL 转 CSV',
        cardSummary: '自动对齐稀疏字段并将 .jsonl / .ndjson 转为防乱码 UTF-8 BOM CSV。',
        badge: 'NEW',
        useCaseTitle: 'JSONL 转 CSV 的关键细节处理',
        highlights: [
          {
            label: '自动汇总稀疏列头',
            detail:
              'JSONL 每行字段往往不完全一致；工具自动收集全部出现过的键名作为统一列头，缺失项自动对齐留空。',
          },
          {
            label: '自带 UTF-8 BOM 中文不乱码',
            detail:
              '导出多语言大模型评测结果或中文业务日志到 CSV 后，双击即可在 Excel 中正常浏览。',
          },
          {
            label: '支持跳过空行与损坏行',
            detail:
              '自动忽略首尾空行，并可一键开启「跳过错误行」过滤异常日志记录。',
          },
        ],
        faqs: [
          {
            question: 'JSONL 每一行的字段不完全相同，转 CSV 会错位吗？',
            answer:
              '不会。工具会先扫描全部有效记录提取完整字段并集，再逐行按统一列序填充，确保严格对齐。',
          },
          {
            question: '文件末尾有空行会导致解析报错吗？',
            answer:
              '不会。空行与纯空白行会自动忽略。',
          },
          {
            question: '导出的 CSV 在 Excel 打开中文正常吗？',
            answer:
              '正常。文件头部默认附带 UTF-8 BOM（EF BB BF），在 Windows 和 macOS 版 Excel 中均可直接正常显示中文。',
          },
        ],
      },
    },
  },
  {
    id: 'jsonl-to-json',
    slug: 'jsonl-to-json',
    category: 'jsonl',
    isTool: true,
    priority: '0.9',
    copy: {
      en: {
        title: 'JSONL / NDJSON to JSON Array Converter Online | SnapKitLab',
        description:
          'Convert JSONL / NDJSON (JSON Lines) into a single valid pretty-printed or minified JSON array 100% locally in your browser with line-level error highlighting.',
        keywords:
          'JSONL to JSON, NDJSON to JSON array, convert JSON Lines to JSON online, validate JSONL online',
        h1: 'JSONL / NDJSON to JSON Converter',
        heroSubtitle:
          'Merge newline-delimited JSON lines into one valid JSON array locally—choose 2/4-space pretty print or single-line minify with instant syntax checks.',
        navLabel: 'JSONL to JSON',
        cardSummary: 'Convert .jsonl / .ndjson lines into a formatted or minified JSON array locally.',
        useCaseTitle: 'JSONL to Standard JSON Array Conversion',
        highlights: [
          {
            label: 'Instant Array Wrapping & Validation',
            detail:
              'Validates every individual JSON line and combines all records into a standards-compliant JSON array ([ ... ]).',
          },
          {
            label: '2/4-Space Pretty or Single-Line Minify',
            detail:
              'Inspect readable indented JSON or compact the array for API requests and test fixtures.',
          },
          {
            label: 'Fault-Tolerant Recovery Option',
            detail:
              'Optionally skip corrupted lines in large log dumps instead of losing the whole payload.',
          },
        ],
        faqs: [
          {
            question: 'How is JSONL different from a regular JSON array?',
            answer:
              'JSONL places each JSON record on its own line without outer brackets or trailing commas, making it streamable. Standard JSON wraps all items inside a single [ ... ] array.',
          },
          {
            question: 'Can this tool validate which line in my JSONL file is broken?',
            answer:
              'Yes. In strict mode, the editor highlights the exact line number and column where JSON parsing failed.',
          },
        ],
      },
      zh: {
        title: '在线 JSONL / NDJSON 转 JSON 数组工具 | SnapKitLab',
        description:
          '免费在线将 JSONL / NDJSON 按行合并为标准 JSON 数组（支持 2/4 空格格式化与单行压缩），100% 本地运行并提供逐行语法诊断。',
        keywords: 'JSONL转JSON, NDJSON转JSON数组, 在线JSONL校验, JSON Lines格式化',
        h1: 'JSONL / NDJSON 转 JSON 数组工具',
        heroSubtitle:
          '在本地浏览器中逐行校验并将 .jsonl / .ndjson 合并为标准 JSON 数组，支持格式化美化、单行压缩与坏行跳过。',
        navLabel: 'JSONL 转 JSON',
        cardSummary: '逐行校验并将 .jsonl / .ndjson 合并为标准格式化或压缩 JSON 数组。',
        useCaseTitle: 'JSONL 转标准 JSON 数组特性',
        highlights: [
          {
            label: '逐行解析并生成标准数组',
            detail:
              '自动忽略空行并逐行验证 JSON 合法性，输出可直接被任意编程语言读取的 [ ... ] 数组。',
          },
          {
            label: '灵活控制格式化与压缩',
            detail:
              '支持 2 空格 / 4 空格美化缩进与单行 Minify，一键复制或下载 .json 文件。',
          },
          {
            label: '精准行号报错与容错恢复',
            detail:
              '严格模式直接标红出错行，容错模式可跳过损坏日志行保留其余全部数据。',
          },
        ],
        faqs: [
          {
            question: 'JSONL 和普通 JSON 数组有什么区别？',
            answer:
              'JSONL 每行是一个独立的紧凑 JSON 对象，没有外层方括号和行尾逗号，便于流式读写；标准 JSON 则是将全部记录包裹在一个 [ ... ] 数组中。',
          },
          {
            question: '可以用它排查 JSONL 哪一行格式写错了吗？',
            answer:
              '可以。默认严格模式下，编辑器会自动定位并高亮报错的精确行号和列号。',
          },
        ],
      },
    },
  },
  {
    id: 'json-to-jsonl',
    slug: 'json-to-jsonl',
    category: 'jsonl',
    isTool: true,
    priority: '0.9',
    copy: {
      en: {
        title: 'JSON & Excel/CSV to JSONL (NDJSON) Converter Online | SnapKitLab',
        description:
          'Convert JSON arrays, Excel (.xlsx), or CSV files into compact JSONL / NDJSON (one JSON object per line) locally—ideal for OpenAI fine-tuning, Batch API, and BigQuery imports.',
        keywords:
          'JSON to JSONL, JSON to NDJSON, Excel to JSONL, CSV to JSONL, OpenAI fine-tuning JSONL generator',
        h1: 'JSON / Excel / CSV to JSONL Converter',
        heroSubtitle:
          'Generate valid newline-delimited .jsonl files from JSON arrays or uploaded Excel/CSV spreadsheets—100% locally for OpenAI fine-tuning, Batch APIs, and ETL pipelines.',
        navLabel: 'JSON to JSONL',
        cardSummary: 'Convert JSON arrays or Excel/CSV spreadsheets into compact .jsonl / .ndjson files.',
        useCaseTitle: 'Prepare Clean JSONL Files for AI & Data Pipelines',
        highlights: [
          {
            label: 'JSON Array → Compact One-Per-Line JSONL',
            detail:
              'Each array item is emitted as a single-line JSON string separated by LF (\\n) with zero stray formatting breaks.',
          },
          {
            label: 'Direct Excel / CSV → JSONL Import',
            detail:
              'Upload .xlsx, .xls, or .csv datasets directly and export clean .jsonl lines with optional dot-notation nested object restoration.',
          },
          {
            label: 'Ready for OpenAI, Vertex AI & BigQuery',
            detail:
              'Follows strict JSON Lines spec so generated .jsonl files upload cleanly to LLM fine-tuning jobs and cloud data warehouses.',
          },
        ],
        faqs: [
          {
            question: 'Can I convert an Excel spreadsheet or CSV directly into a .jsonl file?',
            answer:
              'Yes. Switch to the Excel / CSV → JSONL input tab inside this tool, drop your .xlsx or .csv file, and download the generated .jsonl immediately.',
          },
          {
            question: 'Why must each record in JSONL be on a single line?',
            answer:
              'The JSON Lines specification uses newline characters as record delimiters so streaming tools and ML platforms can read gigabyte files line by line without loading the entire file into memory.',
          },
        ],
      },
      zh: {
        title: '在线 JSON / Excel / CSV 转 JSONL (NDJSON) 工具 | SnapKitLab',
        description:
          '100% 本地将 JSON 数组或 Excel/CSV 表格一键转为标准 JSONL (.jsonl / .ndjson)，适合大模型微调数据集、OpenAI Batch API 与 BigQuery 导入。',
        keywords: 'JSON转JSONL, JSON转NDJSON, Excel转JSONL, CSV转JSONL, 大模型微调JSONL制作',
        h1: 'JSON / Excel / CSV 转 JSONL 在线工具',
        heroSubtitle:
          '在浏览器本地将 JSON 数组或上传的 Excel/CSV 表格转为标准每行一条的 .jsonl 文件，开箱适配大模型微调与数据仓库导入。',
        navLabel: 'JSON 转 JSONL',
        cardSummary: '将 JSON 数组或 Excel/CSV 表格一键生成每行一条的 .jsonl 文件。',
        useCaseTitle: '快速准备大模型与数仓所需的标准 JSONL',
        highlights: [
          {
            label: '严格单行紧凑序列化',
            detail:
              '自动将 JSON 数组中每个元素序列化为无换行的单行 JSON，并以标准换行符分隔，符合 JSON Lines 规范。',
          },
          {
            label: '支持直接从 Excel / CSV 生成 JSONL',
            detail:
              '无需写 Python 脚本，直接拖入 .xlsx 或 .csv 标注表即可一键导出 .jsonl，还支持还原点号嵌套对象。',
          },
          {
            label: '100% 本地离线安全制作数据集',
            detail:
              '私有微调语料和业务表格完全在本地浏览器中转换，杜绝第三方云端留存风险。',
          },
        ],
        faqs: [
          {
            question: '可以直接把 Excel 标注表转成大模型微调需要的 .jsonl 吗？',
            answer:
              '可以。在工具内切换到「Excel / CSV → JSONL」模式，拖入 .xlsx 或 .csv 文件即可直接生成并下载 .jsonl。',
          },
          {
            question: '如果输入的是单个 JSON 对象而不是数组怎么办？',
            answer:
              '工具会自动将其序列化为 1 行合法的 JSONL 记录，不会报错。',
          },
        ],
      },
    },
  },
  {
    id: 'openai-batch-jsonl-to-excel',
    slug: 'openai-batch-jsonl-to-excel',
    category: 'jsonl',
    isTool: true,
    priority: '0.95',
    copy: {
      en: {
        title: 'OpenAI, Anthropic & Gemini Batch API JSONL to Excel & custom_id Matcher | SnapKitLab',
        description:
          'Convert OpenAI, Anthropic & Gemini Batch API .jsonl outputs to clean Excel/CSV locally. Diagnose status_code: 0 silent drops, estimate 50%-off Batch cost, match input/output/error files by custom_id, and export retry.jsonl.',
        keywords:
          'OpenAI Batch API JSONL to Excel, OpenAI batch status_code 0, match OpenAI batch custom_id, OpenAI batch retry jsonl, Anthropic batch JSONL converter, Gemini batch JSONL to Excel',
        h1: 'OpenAI, Anthropic & Gemini Batch API JSONL to Excel Converter',
        heroSubtitle:
          'Unwrap replies, tokens & 50%-off Batch cost estimates, flag status_code: 0 silent drops, join input.jsonl + output.jsonl + error.jsonl by custom_id, and export retry.jsonl—100% locally.',
        navLabel: 'AI Batch → Excel',
        cardSummary: 'Unwrap OpenAI/Anthropic/Gemini Batch .jsonl, flag status 0 drops, estimate cost & export retry.jsonl.',
        badge: 'AI',
        useCaseTitle: 'Purpose-Built for OpenAI, Anthropic & Gemini Batch APIs',
        highlights: [
          {
            label: 'Clean Replies, status_code: 0 Diagnosis & Cost Audit',
            detail:
              'Automatically extracts custom_id, status_code, model, assistant_output, token totals, and 50%-off Batch cost estimates for OpenAI (Chat & Responses), Anthropic, and Gemini Batch APIs—explicitly flagging status_code: 0 silent worker drops.',
          },
          {
            label: 'custom_id 3-File Reconciliation & Retry .jsonl',
            detail:
              'Attach your original input.jsonl and optional error.jsonl to align out-of-order responses side-by-side with prompts, flag missing/duplicate/failed tasks, and export a ready-to-resubmit retry.jsonl.',
          },
          {
            label: 'Web Worker Large-File Mode & MIT Open Source',
            detail:
              'Files over 1 MB run off the main thread in Large File Fast Mode so confidential prompts stay in browser memory without freezing your tab.',
          },
        ],
        faqs: [
          {
            question: 'How does SnapKitLab clean up OpenAI Batch API .jsonl output files?',
            answer:
              'Instead of flattening 30+ noisy envelope fields and leaving choices as an escaped JSON string, AI Batch Clean Extract automatically pulls out custom_id, status_code, model, the plain-text assistant_output, token usage, and any error into clean spreadsheet columns.',
          },
          {
            question: 'How do I match out-of-order Batch outputs back to original prompts and retry failed tasks?',
            answer:
              'Click "+ input.jsonl" below the editor (and "+ error.jsonl" if OpenAI generated a separate error file). SnapKitLab joins all records by custom_id in your original submission order, flags matched, failed, missing, orphan, and duplicate IDs, and lets you export an exact retry.jsonl for every failed or missing request.',
          },
          {
            question: 'Does it also work with Anthropic Message Batches, Gemini Batch API, and fine-tuning datasets?',
            answer:
              'Yes. SnapKitLab auto-detects OpenAI Chat Completions Batch, OpenAI Responses API Batch (including status_code: 0 silent drops), Anthropic Message Batches (params/result), Google Gemini Batch API (key/request/response.candidates), and standard fine-tuning messages .jsonl files.',
          },
          {
            question: 'Can I filter columns before exporting to Excel or CSV?',
            answer:
              'Yes. Click the Columns selector above the table preview to choose the exact fields you want before clicking Export .xlsx or Export .csv.',
          },
        ],
      },
      zh: {
        title: 'OpenAI / Anthropic / Gemini Batch JSONL 转 Excel 与 custom_id 关联重试工具 | SnapKitLab',
        description:
          '专为 OpenAI、Anthropic 与 Gemini Batch API 打造：自动解包回复、Token 与五折费用估算，精准识别 status_code: 0 静默丢弃，按 custom_id 关联三文件并一键导出 retry.jsonl。',
        keywords:
          'OpenAI Batch JSONL转Excel, OpenAI Batch status_code 0, OpenAI Batch custom_id关联, Batch失败重试jsonl, Anthropic批处理, Gemini Batch JSONL转Excel',
        h1: 'OpenAI / Anthropic / Gemini Batch API JSONL 转 Excel 专精工具',
        heroSubtitle:
          '自动解包回复、Token 与 Batch 五折费用估算，精准识别 status_code: 0 静默丢弃，支持三文件 custom_id 关联并一键导出 retry.jsonl，全程本地运行。',
        navLabel: 'AI Batch 转表格',
        cardSummary: '自动提取 OpenAI/Anthropic/Gemini 回复、费用与 status 0 丢弃，按 custom_id 关联导出 retry.jsonl。',
        badge: 'AI',
        useCaseTitle: '为什么专为 OpenAI / Anthropic / Gemini Batch API 打造',
        highlights: [
          {
            label: '一键解包正文、识别 status_code: 0 与五折费用估算',
            detail:
              '自动适配 OpenAI Chat/Responses、Anthropic 与 Gemini Batch API，提取正文与 Token，直接标出 status_code: 0 静默丢弃行并实时估算 Batch 五折参考费用。',
          },
          {
            label: '按 custom_id 关联三文件 + 一键导出重试 retry.jsonl',
            detail:
              '可选导入原始请求 input.jsonl 与单独输出的 error.jsonl，自动按原始顺序将 Prompt 与回复同行拼接，标出缺失、重复、失败任务并一键导出可直接重跑的 retry.jsonl。',
          },
          {
            label: 'Web Worker 后台大文件模式 + MIT 开源可审计',
            detail:
              '超过 1 MB 的批处理文件自动切入后台线程与大文件防卡顿模式，业务文件始终保留在本地内存，完整源码已在 GitHub 开源。',
          },
        ],
        faqs: [
          {
            question: '它和普通 JSONL 转 Excel 有什么区别？',
            answer:
              '普通工具会把 OpenAI Batch 结果展平出几十列接口元数据，且把 choices 留在单元格里变成一串转义 JSON；本工具的「AI Batch 净提取」会自动解包模型正文和 Token 消耗，输出可直接评审的干净表格。',
          },
          {
            question: 'OpenAI Batch 返回顺序乱了、失败任务在单独 error.jsonl 里怎么办？',
            answer:
              '在左侧编辑器下方点击「+ input.jsonl」导入原始请求文件（有单独错误文件再点「+ error.jsonl」），工具会按 custom_id 自动关联并按原始提交顺序排列，标出缺失、重复与失败行，并支持一键导出可直接重新提交的 retry.jsonl。',
          },
          {
            question: '支持 Anthropic Message Batches、Gemini Batch API 和大模型微调格式吗？',
            answer:
              '支持。工具会自动识别 OpenAI Chat Completions Batch、Responses API Batch（含 status_code: 0 静默丢弃检测）、Anthropic Batch、Google Gemini Batch（key/request/candidates）以及标准 messages 微调数据集。',
          },
          {
            question: '上传几十 MB 的批处理文件或私有 Prompt 安全吗？',
            answer:
              '安全且流畅。转换解析与导出全程在您本地浏览器 Web Worker 内存中完成，不会将业务文件上传至任何服务器。',
          },
        ],
      },
    },
  },
  {
    id: 'excel-csv-diff',
    slug: 'excel-csv-diff',
    category: 'excel',
    isTool: true,
    priority: '0.95',
    copy: {
      en: {
        title: 'Compare Excel & CSV Files Locally — Dirty-Data Diff & Audit Tool | SnapKitLab',
        description:
          'Compare two Excel (.xlsx/.xls) or CSV files 100% locally in your browser. Match by single or composite key, clean hidden CHAR(160) spaces, reconcile leading zeros ("00482" = 482), flag duplicate keys, and export a 4-sheet Audit .xlsx.',
        keywords:
          'compare two excel files online local, csv diff tool, excel reconciliation tool, char 160 space excel diff, leading zero text vs number excel compare, composite key spreadsheet diff',
        h1: 'Excel & CSV Dirty-Data Diff & Reconciliation Workbench',
        heroSubtitle:
          'Match two spreadsheets by primary or composite key, auto-clean hidden CHAR(160) NBSP spaces & leading-zero mismatches ("00482" = 482), catch duplicate keys, and export a 4-sheet Audit .xlsx—100% offline-capable in your browser.',
        navLabel: 'Excel / CSV Diff',
        cardSummary: 'Key-based Excel/CSV reconciliation with CHAR(160) cleanup, leading-zero match & 4-sheet audit .xlsx.',
        badge: 'NEW',
        useCaseTitle: 'Built for Real-World Dirty Spreadsheets (ERP, Finance & Ops)',
        highlights: [
          {
            label: 'Hidden CHAR(160) & Leading-Zero Cleanup',
            detail:
              'Toggle instant cleanup of invisible Excel CHAR(160) non-breaking spaces, zero-width characters, trailing padding, and text-vs-number mismatches ("00482" vs 482, "12,50" vs 12.5) without breaking 19-digit IDs.',
          },
          {
            label: 'Single / Composite Keys & Duplicate Alerts',
            detail:
              'Auto-suggests the strongest key column (or lets you select multi-column composite keys or Row-by-Row index) while surfacing every duplicate key in Table A or Table B instead of silently overwriting rows.',
          },
          {
            label: '1-Click 4-Sheet Reconciliation Audit .xlsx',
            detail:
              'Downloads a ready-to-share workbook containing Summary, cell-level Changes (old → new), Only_in_A, and Only_in_B tabs—plus a unified UTF-8 BOM Changes .csv.',
          },
        ],
        faqs: [
          {
            question: 'Are my confidential financial or customer spreadsheets uploaded to a server?',
            answer:
              'Never. Both spreadsheets are parsed and reconciled strictly in your browser memory via SheetJS. Because SnapKitLab includes an offline-ready Service Worker (PWA), you can even disconnect your Wi-Fi after loading the page and run the diff completely offline.',
          },
          {
            question: 'Why does Excel VLOOKUP/XLOOKUP fail when values look identical?',
            answer:
              'Exports from ERPs, web portals, and PDFs frequently embed invisible CHAR(160) non-breaking spaces, trailing spaces, or store numeric SKUs as text ("00482") while another sheet stores them as numbers (482). SnapKitLab normalizes both with one toggle and reports exactly how many dirty cells were cleaned.',
          },
          {
            question: 'What happens if a match key appears multiple times (duplicate keys)?',
            answer:
              'Unlike naive map lookups that silently drop earlier rows, SnapKitLab preserves every occurrence, tags duplicate rows with a DUP badge, reports exact duplicate counts for Table A and Table B, and includes a duplicate_flag column in exported audit reports.',
          },
          {
            question: 'Can I compare two sheets from different Excel files or paste directly from Google Sheets?',
            answer:
              'Yes. Upload any .xlsx, .xls, or .csv (including GBK Chinese CSVs and multi-sheet WPS workbooks) and pick the exact sheet on each side—or click Paste and Ctrl+V cells directly from Excel, WPS, or Google Sheets.',
          },
        ],
      },
      zh: {
        title: '免费本地 Excel / CSV 脏数据对账查错工具 — 支持复合主键与审计报告导出 | SnapKitLab',
        description:
          '100% 浏览器本地对比两份 Excel (.xlsx/.xls) 或 CSV 表格：支持单列/复合主键匹配、自动清洗 CHAR(160) 隐形空格与前导零差异（"00482" = 482）、重复主键预警，一键导出 4-Sheet 对账审计 .xlsx。',
        keywords:
          'Excel表格对比工具, CSV对比查错, 本地Excel对账, CHAR 160隐形空格, Excel前导零对比, 复合主键表格比对, 隐私安全对账工具',
        h1: 'Excel / CSV 脏数据对账查错工作台',
        heroSubtitle:
          '按单列或复合主键秒级比对两份表格，自动容错清洗 CHAR(160) 隐形空格与前导零数字差异（"00482" = 482），精准揪出重复主键与新增/缺失行，一键导出 4-Sheet 审计报告 .xlsx（支持断网离线使用）。',
        navLabel: 'Excel / CSV 对账',
        cardSummary: '单列/复合主键对账，自动清洗 CHAR(160) 空格与前导零差异，一键导出 4-Sheet 审计报告。',
        badge: 'NEW',
        useCaseTitle: '专治真实财务、运营与 ERP 导出表格的四大脏数据痛点',
        highlights: [
          {
            label: '隐形 CHAR(160) 空格与前导零智能清洗',
            detail:
              '一键忽略网页/ERP 导出的不可见 CHAR(160) 不换行空格、零宽字符与首尾空格，并智能对齐文本型前导零与数字（如 "00482" 与 482、"12,50" 与 12.5），同时确保 19 位长整数 ID 不丢精度。',
          },
          {
            label: '单列 / 复合主键匹配 + 重复主键零遗漏预警',
            detail:
              '自动推荐最佳匹配主键，支持多选复合主键或按行号逐行对比；遇到表 A 或表 B 存在重复主键时绝不静默覆盖，完整标出 DUP 徽章与统计数量。',
          },
          {
            label: '一键导出 4-Sheet 对账审计报告 .xlsx',
            detail:
              '直接生成含 Summary（汇总）、Changes（单元格级原值→新值明细）、Only_in_A（缺失行）、Only_in_B（新增行）四个工作表的标准 Excel 审计簿，亦可导出防乱码 UTF-8 BOM 差异 CSV。',
          },
        ],
        faqs: [
          {
            question: '把财务对账表或客户订单 Excel 放进来安全吗？会上传服务器吗？',
            answer:
              '绝不上传。所有表格解析、脏数据比对与审计报告导出均 100% 在您本地浏览器内存中完成。由于站点内置了离线 PWA Service Worker，您甚至可以在加载页面后直接断开网络（拔网线/关 Wi-Fi）继续完成全部对账。',
          },
          {
            question: '为什么 Excel 里看着一模一样的单号，VLOOKUP 却死活匹配不上？',
            answer:
              'ERP 和网页后台导出的表格经常混入不可见的 CHAR(160) 不换行空格、尾部空格，或者一边是文本格式前导零（"00482"）另一边是数值（482）。开启本工具的「脏数据容错」开关即可自动对齐，并统计共净化了多少处脏单元格。',
          },
          {
            question: '如果某张表里有重复主键（比如同一个订单号出现两次），会漏掉吗？',
            answer:
              '不会。传统脚本用哈希表覆盖会悄悄吞掉重复行，SnapKitLab 会保留全部重复记录、在界面高亮 DUP 标签，并在导出的审计报告中专门标出 duplicate_flag。',
          },
          {
            question: '支持 WPS 导出的多 Sheet 表格、GBK 中文 CSV 或直接复制粘贴吗？',
            answer:
              '全部支持。您可以直接拖入 .xlsx/.xls/.csv 文件并分别选择对比的工作表，也可以直接点击「粘贴表格」把 Excel / WPS / 飞书表格里 Ctrl+C 复制的区域粘贴进来立刻对账。',
          },
        ],
      },
    },
  },
  {
    id: 'guides',
    slug: 'guides',
    category: 'guides',
    isTool: false,
    priority: '0.85',
    copy: {
      en: {
        title: 'Developer Guides - JSON, YAML, Excel CSV & AI Batch JSONL | SnapKitLab',
        description:
          'Practical, no-fluff engineering guides on OpenAI Batch API JSONL exports, nested JSON flattening, Excel UTF-8 BOM CSV encoding, and YAML type-safety pitfalls.',
        keywords:
          'JSON to Excel guide, OpenAI Batch JSONL guide, Excel CSV UTF-8 BOM fix, YAML Norway problem, SnapKitLab guides',
        h1: 'Developer Engineering Guides',
        heroSubtitle:
          'Deep-dive troubleshooting guides for real JSON, YAML, Excel/CSV, and AI Batch JSONL workflows.',
        navLabel: 'Guides',
        cardSummary: 'Practical guides on OpenAI Batch JSONL, nested flattening, UTF-8 BOM & YAML safety.',
        useCaseTitle: 'Developer Guides',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: '开发者实战指南 - JSON / YAML / Excel CSV / AI Batch JSONL 避坑 | SnapKitLab',
        description:
          '覆盖 OpenAI Batch JSONL 导出、嵌套 JSON 展平与还原、Excel CSV 中文 UTF-8 BOM 防乱码及 YAML 挪威问题避坑的硬核开发者实战指南。',
        keywords: 'JSON转Excel教程, OpenAI Batch JSONL指南, Excel CSV乱码修复, YAML避坑指南',
        h1: '开发者实战指南',
        heroSubtitle: '聚焦真实开发与 AI 数据工程中的高频格式陷阱，每篇均配零上传本地工具。',
        navLabel: '实战指南',
        cardSummary: 'OpenAI Batch JSONL、嵌套展平、UTF-8 BOM 防乱码与 YAML 避坑实战文章。',
        useCaseTitle: '实战指南',
        highlights: [],
        faqs: [],
      },
    },
  },
  {
    id: 'guide-openai-batch-jsonl',
    slug: 'guides/openai-batch-jsonl-to-excel',
    category: 'guides',
    isTool: false,
    priority: '0.85',
    copy: {
      en: {
        title: 'How to Convert OpenAI & Anthropic Batch API JSONL to Excel & Match custom_id | SnapKitLab',
        description:
          'Step-by-step guide to extracting clean model replies and tokens from OpenAI & Anthropic Batch JSONL, reconciling input.jsonl + output.jsonl + error.jsonl by custom_id, and exporting retry.jsonl locally.',
        keywords:
          'how to convert OpenAI Batch API JSONL to Excel, match OpenAI batch custom_id, OpenAI batch error.jsonl retry, Anthropic batch jsonl csv',
        h1: 'How to Convert OpenAI & Anthropic Batch API JSONL to Excel Without Python',
        heroSubtitle:
          'Extract clean replies & token totals, reconcile input/output/error files by custom_id, and export failed tasks as retry.jsonl locally.',
        navLabel: 'OpenAI Batch JSONL Guide',
        cardSummary: 'Unwrap Batch .jsonl outputs, match input/error files by custom_id, and export retry.jsonl.',
        useCaseTitle: 'Guide',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: '不用写 Python：OpenAI / Anthropic Batch JSONL 转 Excel 与 custom_id 关联重试指南 | SnapKitLab',
        description:
          '教你如何绕开普通工具 30 多列杂乱元数据，纯本地提取模型回复与 Token、按 custom_id 关联 input.jsonl / output.jsonl / error.jsonl 并一键导出失败重试 retry.jsonl。',
        keywords: 'OpenAI Batch JSONL转Excel教程, OpenAI Batch custom_id关联, Batch失败重试jsonl, Anthropic Batch导出表格',
        h1: '不用写 Python：如何将 OpenAI / Anthropic Batch API 的 JSONL 一键转成干净的 Excel',
        heroSubtitle: '自动解包模型正文与 Token 消耗，支持三文件 custom_id 关联与失败任务 retry.jsonl 导出。',
        navLabel: 'OpenAI Batch 指南',
        cardSummary: '不用写脚本，纯本地将 Batch JSONL 导出干净 Excel 并一键生成失败重试 retry.jsonl。',
        useCaseTitle: '实战指南',
        highlights: [],
        faqs: [],
      },
    },
  },
  {
    id: 'guide-flatten-nested-json',
    slug: 'guides/flatten-nested-json-to-excel',
    category: 'guides',
    isTool: false,
    priority: '0.85',
    copy: {
      en: {
        title: 'How to Flatten Deeply Nested JSON to Excel & CSV (And Unflatten Back) | SnapKitLab',
        description:
          'Learn how dot-notation flattening handles sparse keys, arrays of objects, and empty objects—plus how to restore edited spreadsheets back into nested JSON.',
        keywords:
          'flatten nested JSON to Excel, dot notation JSON CSV, unflatten Excel to nested JSON, JSON array to spreadsheet',
        h1: 'How to Flatten Deeply Nested JSON to Excel & CSV (And Unflatten It Back)',
        heroSubtitle:
          'Handle sparse rows, nested arrays, and lossless round-trip restoration cleanly.',
        navLabel: 'Nested JSON Guide',
        cardSummary: 'Dot-notation flattening rules, sparse schemas, and round-trip Excel unflattening.',
        useCaseTitle: 'Guide',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: '多层嵌套 JSON 展平为 Excel / CSV 并无损还原嵌套结构实战指南 | SnapKitLab',
        description:
          '详解点号展平规则、稀疏字段并集对齐、对象数组防列数爆炸，以及业务改完 Excel 后一键无损还原回嵌套 JSON 的完整方法。',
        keywords: '嵌套JSON展平Excel, JSON转表格稀疏字段, Excel还原嵌套JSON教程',
        h1: '多层嵌套 JSON 如何优雅展平为 Excel / CSV（并无损还原回嵌套结构）',
        heroSubtitle: '彻底搞懂点号展平、数组序列化与安全逆向还原。',
        navLabel: '嵌套 JSON 展平指南',
        cardSummary: '点号展平、稀疏字段对齐与 Excel 反向还原嵌套 JSON 指南。',
        useCaseTitle: '实战指南',
        highlights: [],
        faqs: [],
      },
    },
  },
  {
    id: 'guide-csv-utf8-bom',
    slug: 'guides/fix-excel-csv-utf8-bom-encoding',
    category: 'guides',
    isTool: false,
    priority: '0.85',
    copy: {
      en: {
        title: 'Why Microsoft Excel Garbles UTF-8 & Chinese CSV Files (UTF-8 BOM Fix) | SnapKitLab',
        description:
          'Discover why double-clicking UTF-8 CSV files in Excel produces mojibake on Windows/macOS and how adding a 3-byte UTF-8 BOM (EF BB BF) fixes it permanently.',
        keywords:
          'Excel CSV UTF-8 garbled fix, CSV UTF-8 BOM EF BB BF, Chinese characters broken in Excel CSV, JSON to CSV encoding',
        h1: 'Why Microsoft Excel Garbles UTF-8 & Chinese CSV Files (And the UTF-8 BOM Fix)',
        heroSubtitle:
          'Fix mojibake in Excel permanently and know when to choose .xlsx over .csv.',
        navLabel: 'CSV UTF-8 BOM Guide',
        cardSummary: 'Why Excel garbles UTF-8 CSVs and how EF BB BF BOM fixes it cleanly.',
        useCaseTitle: 'Guide',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: '为什么 Excel 打开 UTF-8 中文 CSV 会乱码？UTF-8 BOM 彻底解法 | SnapKitLab',
        description:
          '解析 Windows / macOS 版 Microsoft Excel 双击打开中文 CSV 乱码的根本原因，给出写入 EF BB BF 字节序标记的彻底修复方案。',
        keywords: 'Excel打开CSV中文乱码, UTF-8 BOM解决方法, JSON转CSV不乱码, EF BB BF',
        h1: '为什么 Excel 双击打开 UTF-8 中文 CSV 会乱码？UTF-8 BOM 原理解析与彻底解法',
        heroSubtitle: '一招根治 Excel 中文 CSV 乱码，并区分何时该导出 .xlsx。',
        navLabel: 'CSV 防乱码指南',
        cardSummary: '彻底理解 Excel 打开中文 CSV 乱码原因与 UTF-8 BOM 解决方案。',
        useCaseTitle: '实战指南',
        highlights: [],
        faqs: [],
      },
    },
  },
  {
    id: 'guide-yaml-norway-problem',
    slug: 'guides/yaml-leading-zeros-norway-problem',
    category: 'guides',
    isTool: false,
    priority: '0.85',
    copy: {
      en: {
        title: 'The YAML "Norway Problem" & Leading Zeros ("00123"): Prevent Silent Config Bugs | SnapKitLab',
        description:
          'Learn why unquoted NO, on, off, and 00123 silently turn into booleans or octal integers in YAML parsers—and how safe quoting prevents production outages.',
        keywords:
          'YAML Norway problem, YAML leading zeros 00123, YAML boolean yes no bug, safe JSON to YAML conversion',
        h1: 'The YAML "Norway Problem" & Leading Zeros ("00123"): Preventing Silent Config Bugs',
        heroSubtitle:
          'Stop YAML parsers from silently corrupting country codes, employee IDs, and version strings.',
        navLabel: 'YAML Pitfalls Guide',
        cardSummary: 'Prevent NO, yes, on, and 00123 from silently corrupting YAML configs.',
        useCaseTitle: 'Guide',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: 'YAML「挪威问题」与前导零 ("00123") 陷阱：防止配置静默变质指南 | SnapKitLab',
        description:
          '深入解析 YAML 中 NO、yes、on 与 "00123" 为何会被误解析为布尔值或八进制数，及 Kubernetes 多文档配置转换最佳实践。',
        keywords: 'YAML挪威问题, YAML前导零00123, YAML布尔值陷阱, JSON转YAML加引号',
        h1: 'YAML「挪威问题」与前导零 ("00123") 陷阱：如何避免配置静默变质导致线上故障',
        heroSubtitle: 'DevOps 与 Kubernetes 配置转换必看的标量引号保护与 Key 排序实战。',
        navLabel: 'YAML 避坑指南',
        cardSummary: '防范 NO、on、00123 在 YAML 解析中静默变质的实用指南。',
        useCaseTitle: '实战指南',
        highlights: [],
        faqs: [],
      },
    },
  },
  {
    id: 'guide-openai-batch-status-zero',
    slug: 'guides/openai-batch-status-code-0-custom-id-retry',
    category: 'guides',
    isTool: false,
    priority: '0.85',
    copy: {
      en: {
        title: 'How to Fix OpenAI Batch API status_code: 0 Silent Drops & Missing custom_id Rows | SnapKitLab',
        description:
          'Diagnose why OpenAI Batch API outputs return status_code: 0 with error: null, why output.jsonl arrives out of order or missing IDs, and how to audit 50%-off Batch cost and build retry.jsonl locally.',
        keywords:
          'OpenAI Batch API status_code 0, OpenAI batch missing custom_id, OpenAI batch duplicate custom_id, OpenAI batch retry jsonl, Gemini batch JSONL to Excel',
        h1: 'Fixing OpenAI Batch API status_code: 0 Silent Drops, Missing IDs & Billing Discrepancies',
        heroSubtitle:
          'Catch status_code: 0 rows with error: null, detect missing or duplicate custom_id records, audit 50%-off Batch spend, and export retry.jsonl locally.',
        navLabel: 'Batch status_code: 0 Guide',
        cardSummary: 'Diagnose status_code: 0 silent drops, missing/duplicate custom_id rows & export retry.jsonl.',
        useCaseTitle: 'Guide',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: '排查 OpenAI Batch API status_code: 0 静默丢弃、漏行与重复扣费实战指南 | SnapKitLab',
        description:
          '深入解析 OpenAI Batch API 中 status_code: 0 且 error: null 的静默丢弃陷阱、漏返回 custom_id 与重复行账单核对，以及纯本地一键生成 retry.jsonl 重跑方案。',
        keywords: 'OpenAI Batch status_code 0, OpenAI Batch漏行, OpenAI Batch重复扣费, retry.jsonl导出, Gemini Batch JSONL',
        h1: 'OpenAI Batch API 出现 status_code: 0 静默丢弃与 custom_id 漏行？完整排查与重跑指南',
        heroSubtitle: '精准揪出 error 为 null 的隐性失败任务、核算 Batch 五折账单并一键导出 retry.jsonl。',
        navLabel: 'Batch status 0 排查指南',
        cardSummary: '排查 status_code: 0 静默丢弃、漏行与重复扣费，并一键生成 retry.jsonl。',
        useCaseTitle: '实战指南',
        highlights: [],
        faqs: [],
      },
    },
  },
  {
    id: 'guide-excel-csv-reconciliation',
    slug: 'guides/compare-excel-csv-dirty-data-reconciliation',
    category: 'guides',
    isTool: false,
    priority: '0.85',
    copy: {
      en: {
        title: 'How to Compare Two Messy Excel / CSV Files Without VLOOKUP Breaking (CHAR(160) & Leading Zeros) | SnapKitLab',
        description:
          'Why Excel VLOOKUP and pandas merges miss matches on CHAR(160) non-breaking spaces, leading-zero text SKUs ("00482" vs 482), and duplicate keys—plus a 100% local reconciliation workflow.',
        keywords:
          'compare two excel files dirty data, Excel VLOOKUP CHAR 160 space fix, compare leading zeros Excel CSV, spreadsheet reconciliation audit xlsx, duplicate key CSV diff',
        h1: 'How to Compare Two Messy Excel or CSV Files Without VLOOKUP Breaking',
        heroSubtitle:
          'Fix invisible CHAR(160) spaces, "00482" vs 482 type mismatches, and hidden duplicate keys—then export a 4-sheet reconciliation audit workbook locally.',
        navLabel: 'Excel / CSV Diff Guide',
        cardSummary: 'Clean CHAR(160) NBSP, match leading zeros ("00482" = 482) & export 4-sheet audit workbooks.',
        useCaseTitle: 'Guide',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: '告别 VLOOKUP 匹配失败：Excel / CSV 脏数据对账指南（CHAR(160) 空格、前导零与重复主键） | SnapKitLab',
        description:
          '详解 ERP 与财务对账中肉眼看不见的 CHAR(160) 不换行空格、前导零文本与数字错位（"00482" vs 482）以及重复主键漏算问题，附纯本地 4-Sheet 审计导出方案。',
        keywords: 'Excel对账VLOOKUP失败, CHAR 160隐形空格清洗, Excel前导零对比, CSV表格差异审计报告',
        h1: '告别 VLOOKUP 匹配失败：如何用纯本地工具搞定脏数据 Excel / CSV 对账查错',
        heroSubtitle: '一举解决 CHAR(160) 隐形空格、前导零格式错位与重复主键吞行三大对账噩梦。',
        navLabel: 'Excel/CSV 对账指南',
        cardSummary: '解决 CHAR(160) 隐形空格、前导零错位与重复主键吞行，一键导出审计报告。',
        useCaseTitle: '实战指南',
        highlights: [],
        faqs: [],
      },
    },
  },
  {
    id: 'guide-bigint-snowflake-ids',
    slug: 'guides/prevent-excel-json-19-digit-id-precision-loss',
    category: 'guides',
    isTool: false,
    priority: '0.85',
    copy: {
      en: {
        title: 'How to Prevent 19-Digit Snowflake & Order IDs From Rounding to 0000 or 1.23E+18 in JSON & Excel | SnapKitLab',
        description:
          'Why 19-digit Snowflake, Twitter, Discord, and e-commerce order IDs silently lose their last 4 digits in JavaScript JSON.parse() and Microsoft Excel—and how to protect them as exact strings locally.',
        keywords:
          'Excel 19 digit number precision loss, Excel scientific notation order ID fix, JSON parse Snowflake ID rounding 800, Number MAX_SAFE_INTEGER JSON to Excel, preserve long IDs CSV Excel',
        h1: 'How to Stop 19-Digit Snowflake & Order IDs From Losing Precision in JSON and Excel',
        heroSubtitle:
          'Prevent IEEE-754 float truncation (...800) and Excel scientific notation (1.23457E+18) permanently before your IDs get irreversibly corrupted.',
        navLabel: '19-Digit ID Precision Guide',
        cardSummary: 'Stop 19-digit Snowflake & order IDs from rounding to ...800 or 1.23E+18 in JSON & Excel.',
        useCaseTitle: 'Guide',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: '彻底解决 19 位雪花 ID / 订单号在 JSON 和 Excel 里变科学计数法（1.23E+18）与末位变 0 丢精度 | SnapKitLab',
        description:
          '深入解析为什么 19 位雪花 ID、微信/淘宝/电商订单号在 JS JSON.parse() 中末位变 800、进 Excel 后变 1.23457E+18 且保存后不可逆，附纯前端字符串保真与 .xlsx 导出解法。',
        keywords:
          'Excel 19位数字变0, Excel订单号科学计数法解决, JSON转Excel雪花ID丢精度, JavaScript MAX_SAFE_INTEGER 长整数, 保护19位订单号不截断',
        h1: '19 位雪花 ID / 订单号一进 JSON 和 Excel 就丢精度变 1.23E+18？彻底避坑指南',
        heroSubtitle: '阻断 JavaScript 浮点截断与 Excel 15 位有效数字上限，在数据损坏前一键转为字符串保真。',
        navLabel: '19 位长整数保真指南',
        cardSummary: '防止 19 位雪花 ID 与电商订单号在 JSON/Excel 中变成 ...800 或 1.23E+18。',
        useCaseTitle: '实战指南',
        highlights: [],
        faqs: [],
      },
    },
  },
  {
    id: 'guide-diffchecker-local-excel-diff',
    slug: 'guides/diffchecker-excel-vs-local-key-based-reconciliation',
    category: 'guides',
    isTool: false,
    priority: '0.85',
    copy: {
      en: {
        title: 'Diffchecker Excel & Coordinate Diff vs Local Key-Based Spreadsheet Reconciliation (Free, Zero-Upload) | SnapKitLab',
        description:
          'An objective technical comparison of cloud Excel diff tools (Diffchecker), cell-coordinate local tools (WorkbookDiff), desktop software (xlCompare), and MIT open-source key-based dirty-data reconciliation in the browser.',
        keywords:
          'Diffchecker Excel alternative free, compare Excel files locally no upload, offline Excel diff tool Mac Windows, WorkbookDiff vs key reconciliation, compare CSV by primary key online free',
        h1: 'Diffchecker Excel vs Local Key-Based Reconciliation: Choosing a Safe Spreadsheet Diff Tool',
        heroSubtitle:
          'Why cloud uploads, monthly free-tier caps, and cell-coordinate matching break on real ERP, finance, and e-commerce spreadsheets—and when to use local primary-key reconciliation instead.',
        navLabel: 'Diffchecker vs Local Excel Diff',
        cardSummary: 'Objective breakdown of cloud Excel diff, coordinate diff, and free offline key-based reconciliation.',
        useCaseTitle: 'Guide',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: 'Diffchecker Excel 与单元格坐标对比 vs 纯本地主键表格对账（免费零上传替代方案） | SnapKitLab',
        description:
          '客观对比云端 Excel 对比工具（Diffchecker）、本地单元格坐标对比工具（WorkbookDiff）、桌面买断软件（xlCompare）与纯前端离线 PWA 业务主键脏数据对账的核心差异与适用场景。',
        keywords:
          'Diffchecker Excel 免费替代, Excel在线对比不上传隐私, 离线Excel表格对比Mac Windows, 两张Excel按订单号对账, 免费导出Excel差异审计报告',
        h1: 'Diffchecker Excel 与坐标对比工具 vs 纯本地业务主键对账：财务/电商敏感表格怎么选？',
        heroSubtitle: '客观拆解云端上传合规风险、免费版次数/导出限制、以及“按坐标硬比”与“按主键乱序对账”的本质区别。',
        navLabel: 'Excel 对比工具深度选型',
        cardSummary: '客观对比云端对比、坐标对比与免费离线主键对账，帮财务与电商避坑。',
        useCaseTitle: '实战指南',
        highlights: [],
        faqs: [],
      },
    },
  },
  {
    id: 'guide-wps-excel-date-timezone-shift',
    slug: 'guides/fix-excel-date-off-by-one-day-timezone-and-wps-merged-cells',
    category: 'guides',
    isTool: false,
    priority: '0.8',
    copy: {
      en: {
        title: 'Fix Excel Date Off-by-One-Day Timezone Shifts & WPS Merged-Cell __EMPTY Columns in JSON | SnapKitLab',
        description:
          'Why Excel dates like 2026-12-18 turn into 46374 or 2026-12-17T16:00:00.000Z when converting to JSON—and how to preserve exact calendar dates and eliminate WPS __EMPTY phantom columns locally.',
        keywords:
          'Excel date off by one day JSON, SheetJS timezone date shift fix, Excel serial number 46374 to date, WPS merged cells __EMPTY columns JSON, convert Excel to JSON keep date format',
        h1: 'Fixing Excel Date Off-by-One-Day Timezone Shifts & WPS Merged-Cell Phantom Columns',
        heroSubtitle:
          'Understand Excel date serial numbers, UTC+8 timezone shifts, and WPS __EMPTY merged-header pitfalls when converting spreadsheets to JSON locally.',
        navLabel: 'Excel Dates & WPS Merged Cells',
        cardSummary: 'Stop Excel dates shifting back by 1 day in UTC+8 and clean WPS __EMPTY phantom columns locally.',
        useCaseTitle: 'Guide',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: 'Excel 转 JSON 日期少一天（UTC+8 偏移）与 WPS 合并单元格幽灵空列修复指南 | SnapKitLab',
        description:
          '彻底解决 Excel / WPS 表格转 JSON 时日期变成 46374 或东八区偏移少一天（2026-12-17T16:00:00.000Z）、合并表头出现 __EMPTY 幽灵空列与同名列覆盖问题。',
        keywords:
          'Excel转JSON日期少一天, SheetJS时区偏移UTC+8, Excel日期序列号转字符串, WPS合并单元格__EMPTY空列, 本地Excel转JSON防覆盖',
        h1: 'Excel 转 JSON 日期少一天（UTC+8 偏移）与 WPS 合并单元格幽灵空列修复指南',
        heroSubtitle: '拆解 Excel 日期序列号与东八区跨日偏移原理，本地无损清理 WPS 合并表头与同名列覆盖暗坑。',
        navLabel: 'Excel 日期偏移与 WPS 避坑',
        cardSummary: '解决 Excel 转 JSON 日期少一天与 WPS 合并单元格幽灵空列问题。',
        useCaseTitle: '实战指南',
        highlights: [],
        faqs: [],
      },
    },
  },
  {
    id: 'guide-openai-anthropic-gemini-batch-api-comparison',
    slug: 'guides/openai-anthropic-gemini-batch-api-jsonl-format-cost-audit',
    category: 'guides',
    isTool: false,
    priority: '0.85',
    copy: {
      en: {
        title: 'OpenAI vs Anthropic vs Gemini Batch API JSONL Formats, Silent Failures & 50% Cost Audit | SnapKitLab',
        description:
          'Side-by-side schema guide for OpenAI, Anthropic Claude, and Google Gemini Batch API .jsonl files—catching status_code: 0, SAFETY blocks, max_tokens truncation, and auditing 50%-off batch spend locally.',
        keywords:
          'OpenAI vs Anthropic vs Gemini Batch API, Gemini Batch JSONL to Excel, Anthropic Message Batches JSONL parser, Gemini promptFeedback SAFETY block batch, Batch API 50% cost calculator',
        h1: 'OpenAI vs Anthropic vs Gemini Batch API JSONL Formats & 50% Cost Audit Guide',
        heroSubtitle:
          'Compare all three Batch API JSONL schemas side by side, separate usable replies from SAFETY blocks and truncation, and audit 50%-off batch spend 100% locally.',
        navLabel: 'OpenAI vs Claude vs Gemini Batch',
        cardSummary: 'Unified guide to OpenAI, Anthropic, and Gemini Batch JSONL schemas, SAFETY blocks, and 50% cost audits.',
        useCaseTitle: 'Guide',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: 'OpenAI vs Anthropic vs Gemini 三大 Batch API JSONL 格式对比与 5 折费用审计 | SnapKitLab',
        description:
          '一文对比 OpenAI、Anthropic Claude 与 Google Gemini Batch API 输出 JSONL 字段差异，拆解 status_code: 0 静默丢弃、Gemini SAFETY 拦截、max_tokens 截断统计口径与 5 折费用本地审计。',
        keywords:
          'OpenAI Anthropic Gemini Batch API 对比, Gemini Batch JSONL 转 Excel, Anthropic Batch 解析工具, Gemini SAFETY 拦截统计, AI Batch API 费用估算',
        h1: 'OpenAI vs Anthropic vs Gemini 三大 Batch API JSONL 格式对比与 5 折费用审计',
        heroSubtitle: '对比三家大模型批处理 JSONL 字段结构与隐形失败暗坑，一处搞定干净 Excel 导出、费用估算与 retry.jsonl。',
        navLabel: '三大 AI Batch 格式对比与费用审计',
        cardSummary: '横向对比 OpenAI、Claude、Gemini Batch JSONL 格式、安全拦截与 5 折费用审计。',
        useCaseTitle: '实战指南',
        highlights: [],
        faqs: [],
      },
    },
  },
  {
    id: 'about',
    slug: 'about',
    category: 'legal',
    isTool: false,
    priority: '0.6',
    copy: {
      en: {
        title: 'About SnapKitLab - Local-First Developer Data Conversion Toolkit',
        description:
          'Learn how SnapKitLab converts JSON, YAML, Excel, CSV, and JSONL 100% locally in your browser with zero server uploads and predictable type fidelity.',
        keywords: 'About SnapKitLab, local-first developer tools, client-side data converter, privacy-first JSON converter',
        h1: 'About SnapKitLab',
        heroSubtitle:
          'A fast, privacy-first static toolkit built so developers never have to paste confidential configs, spreadsheets, or AI datasets into opaque remote servers.',
        navLabel: 'About',
        cardSummary: 'Why we built SnapKitLab with a 100% local-first static architecture.',
        useCaseTitle: 'Architecture & Principles',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: '关于 SnapKitLab - 100% 纯本地开发者数据格式转换工具箱',
        description:
          '了解 SnapKitLab 的设计理念：纯静态零后端架构、浏览器本地内存解析与可预期的数据格式保真能力。',
        keywords: '关于SnapKitLab, 纯前端开发工具, 本地隐私数据转换器',
        h1: '关于 SnapKitLab',
        heroSubtitle:
          '打造轻快、无上传、可信赖的纯静态开发者转换工具箱，让您不必再把敏感配置、业务表格或 AI 数据集粘贴到不明远程服务器。',
        navLabel: '关于我们',
        cardSummary: '了解 SnapKitLab 的纯本地架构与设计原则。',
        useCaseTitle: '架构与理念',
        highlights: [],
        faqs: [],
      },
    },
  },
  {
    id: 'privacy',
    slug: 'privacy',
    category: 'legal',
    isTool: false,
    priority: '0.5',
    copy: {
      en: {
        title: 'Privacy Policy | SnapKitLab',
        description:
          'SnapKitLab Privacy Policy: local browser file processing, MIT open-source verification, cookie-free Cloudflare Web Analytics, and Google AdSense disclosures.',
        keywords: 'SnapKitLab privacy policy, client-side data privacy, MIT open source converter, Cloudflare Web Analytics',
        h1: 'Privacy Policy',
        heroSubtitle:
          'Your files and conversion payloads are processed locally in browser memory. Read our MIT open-source verification and analytics disclosures.',
        navLabel: 'Privacy Policy',
        cardSummary: 'Local browser processing, MIT open-source verification, and analytics disclosures.',
        useCaseTitle: 'Privacy Policy',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: '隐私政策 (Privacy Policy) | SnapKitLab',
        description:
          'SnapKitLab 隐私政策：业务文件本地浏览器处理、MIT 开源代码审计说明、Cloudflare Web Analytics 匿名统计与 Google AdSense 披露。',
        keywords: 'SnapKitLab 隐私政策, 本地处理隐私说明, MIT开源验证, Cloudflare Web Analytics',
        h1: '隐私政策 (Privacy Policy)',
        heroSubtitle: '您的业务文件内容始终在浏览器本地处理。查看我们的 MIT 开源可验证说明、匿名访问统计与广告 Cookie 披露。',
        navLabel: '隐私政策',
        cardSummary: '了解本地处理承诺、MIT 开源核查说明与统计/广告披露。',
        useCaseTitle: '隐私政策',
        highlights: [],
        faqs: [],
      },
    },
  },
  {
    id: 'terms',
    slug: 'terms',
    category: 'legal',
    isTool: false,
    priority: '0.5',
    copy: {
      en: {
        title: 'Terms of Service | SnapKitLab',
        description:
          'SnapKitLab Terms of Service covering acceptable use, free personal and commercial developer workflows, and warranty disclaimers.',
        keywords: 'SnapKitLab terms of service, developer toolkit license, usage terms',
        h1: 'Terms of Service',
        heroSubtitle:
          'Clear terms for using SnapKitLab in personal, educational, and commercial developer workflows.',
        navLabel: 'Terms of Service',
        cardSummary: 'Usage license, acceptable use, and disclaimer for SnapKitLab.',
        useCaseTitle: 'Terms of Service',
        highlights: [],
        faqs: [],
      },
      zh: {
        title: '服务条款 (Terms of Service) | SnapKitLab',
        description:
          'SnapKitLab 服务条款：个人与商业开发使用许可、合规使用规范及免责声明。',
        keywords: 'SnapKitLab 服务条款, 使用许可, 免责声明',
        h1: '服务条款 (Terms of Service)',
        heroSubtitle: '清晰透明的个人、教学与商业开发使用规范与免责声明。',
        navLabel: '服务条款',
        cardSummary: '查看 SnapKitLab 的使用许可与免责声明。',
        useCaseTitle: '服务条款',
        highlights: [],
        faqs: [],
      },
    },
  },
];

export const PAGE_MAP: Record<PageId, PageDefinition> = Object.fromEntries(
  PAGES.map((page) => [page.id, page])
) as Record<PageId, PageDefinition>;

export const TOOL_PAGES: PageDefinition[] = PAGES.filter((p) => p.isTool && p.id !== 'home');

export function buildPath(pageId: PageId, language: Language): string {
  const slug = PAGE_MAP[pageId].slug;
  if (language === 'zh') {
    return slug ? `/zh/${slug}` : '/zh';
  }
  return slug ? `/${slug}` : '/';
}

export function buildCanonicalUrl(pageId: PageId, language: Language): string {
  const path = buildPath(pageId, language);
  return `${SITE_ORIGIN}${path}`;
}

export interface RouteMatch {
  pageId: PageId;
  language: Language;
  pathname: string;
  isNotFound: boolean;
}

const SLUG_ALIASES: Record<string, PageId> = {
  'openai-batch-jsonl-excel': 'openai-batch-jsonl-to-excel',
  'openai-batch': 'openai-batch-jsonl-to-excel',
  'openai-batch-to-excel': 'openai-batch-jsonl-to-excel',
  'openai-batch-converter': 'openai-batch-jsonl-to-excel',
  'openai-batch-retry': 'openai-batch-jsonl-to-excel',
  'anthropic-batch-jsonl-to-excel': 'openai-batch-jsonl-to-excel',
  'gemini-batch-jsonl-to-excel': 'openai-batch-jsonl-to-excel',
  'ai-batch-jsonl-to-excel': 'openai-batch-jsonl-to-excel',
  'batch-jsonl-to-excel': 'openai-batch-jsonl-to-excel',
  'excel-diff': 'excel-csv-diff',
  'csv-diff': 'excel-csv-diff',
  'excel-compare': 'excel-csv-diff',
  'compare-excel': 'excel-csv-diff',
  'spreadsheet-diff': 'excel-csv-diff',
  'table-diff': 'excel-csv-diff',
  jsonl: 'jsonl-to-excel',
  'ndjson-to-excel': 'jsonl-to-excel',
  'ndjson-to-csv': 'jsonl-to-csv',
  'ndjson-to-json': 'jsonl-to-json',
  'json-yaml': 'json-to-yaml',
  'json-excel': 'json-to-excel',
  'json-csv': 'json-to-csv',
  'xlsx-to-json': 'excel-to-json',
  'xls-to-json': 'excel-to-json',
  'json-to-xlsx': 'json-to-excel',
  'yml-to-json': 'yaml-to-json',
  'json-to-yml': 'json-to-yaml',
  blog: 'guides',
  docs: 'guides',
  guide: 'guides',
  'guides/openai-batch-jsonl-excel': 'guide-openai-batch-jsonl',
  'privacy-policy': 'privacy',
  'terms-of-service': 'terms',
};

export function parseRoute(rawPathname: string): RouteMatch {
  const cleaned = rawPathname.replace(/\/+$/, '') || '/';
  const lower = cleaned.toLowerCase();
  let language: Language = 'en';
  let slug = '';

  if (lower === '/zh' || lower === '/zh-cn') {
    language = 'zh';
    slug = '';
  } else if (lower.startsWith('/zh/')) {
    language = 'zh';
    slug = lower.slice(4);
  } else if (lower.startsWith('/zh-cn/')) {
    language = 'zh';
    slug = lower.slice(7);
  } else if (lower === '/en') {
    language = 'en';
    slug = '';
  } else if (lower.startsWith('/en/')) {
    language = 'en';
    slug = lower.slice(4);
  } else if (lower !== '/') {
    slug = lower.slice(1);
  }

  const found = PAGES.find((p) => p.slug === slug);
  if (found) {
    return {
      pageId: found.id,
      language,
      pathname: buildPath(found.id, language),
      isNotFound: false,
    };
  }

  const aliasedPageId = SLUG_ALIASES[slug];
  if (aliasedPageId) {
    return {
      pageId: aliasedPageId,
      language,
      pathname: buildPath(aliasedPageId, language),
      isNotFound: false,
    };
  }

  return {
    pageId: 'home',
    language,
    pathname: buildPath('home', language),
    isNotFound: true,
  };
}

export function getAllStaticRoutes(): Array<{
  pageId: PageId;
  language: Language;
  path: string;
  canonicalUrl: string;
  priority: string;
}> {
  const routes: Array<{
    pageId: PageId;
    language: Language;
    path: string;
    canonicalUrl: string;
    priority: string;
  }> = [];

  for (const page of PAGES) {
    for (const language of ['en', 'zh'] as const) {
      routes.push({
        pageId: page.id,
        language,
        path: buildPath(page.id, language),
        canonicalUrl: buildCanonicalUrl(page.id, language),
        priority: language === 'en' ? page.priority : String(Math.max(0.4, Number(page.priority) - 0.1).toFixed(1)),
      });
    }
  }

  return routes;
}

export function buildStructuredData(pageId: PageId, language: Language): Record<string, unknown>[] {
  const page = PAGE_MAP[pageId];
  const copy = page.copy[language];
  const url = buildCanonicalUrl(pageId, language);
  const homeUrl = buildCanonicalUrl('home', language);
  const schemas: Record<string, unknown>[] = [];

  const orgEntity = {
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_ORIGIN,
    sameAs: ['https://github.com/snapkitlab/snapkitlab'],
  };

  if (pageId === 'home') {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: homeUrl,
      description: copy.description,
      inLanguage: language === 'zh' ? 'zh-CN' : 'en',
      publisher: orgEntity,
    });
  } else if (page.category === 'guides' && pageId !== 'guides') {
    const isDec18Guide =
      pageId === 'guide-wps-excel-date-timezone-shift' ||
      pageId === 'guide-openai-anthropic-gemini-batch-api-comparison';
    const isDec17Guide =
      pageId === 'guide-bigint-snowflake-ids' ||
      pageId === 'guide-diffchecker-local-excel-diff';
    const isNewV12Guide =
      pageId === 'guide-openai-batch-status-zero' ||
      pageId === 'guide-excel-csv-reconciliation';
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: copy.h1,
      description: copy.description,
      url,
      inLanguage: language === 'zh' ? 'zh-CN' : 'en',
      datePublished: isDec18Guide
        ? '2026-12-18'
        : isDec17Guide
          ? '2026-12-17'
          : isNewV12Guide
            ? '2026-12-16'
            : '2026-12-14',
      dateModified: isDec18Guide
        ? '2026-12-18'
        : isDec17Guide
          ? '2026-12-17'
          : isNewV12Guide
            ? '2026-12-16'
            : pageId === 'guide-openai-batch-jsonl'
              ? '2026-12-15'
              : '2026-12-14',
      author: orgEntity,
      publisher: orgEntity,
    });
  } else if (page.isTool) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: copy.h1,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any (Web Browser)',
      softwareVersion: '1.3.0',
      license: 'https://opensource.org/licenses/MIT',
      url,
      description: copy.description,
      inLanguage: language === 'zh' ? 'zh-CN' : 'en',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      publisher: orgEntity,
    });
  }

  if (pageId !== 'home') {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: language === 'zh' ? '首页' : 'Home',
          item: homeUrl,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: copy.navLabel,
          item: url,
        },
      ],
    });
  }

  if (copy.faqs.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: copy.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return schemas;
}
