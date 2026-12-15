<p align="center">
  <a href="https://snapkitlab.com">
    <img src="./public/og-cover.png" alt="SnapKitLab — 100% Client-Side Developer Data Conversion Toolkit" width="100%" />
  </a>
</p>

<h1 align="center">SnapKitLab</h1>

<p align="center">
  <strong>100% client-side developer data conversion toolkit — JSON ⇄ YAML, JSON ⇄ Excel/CSV/TSV, and OpenAI / Anthropic Batch JSONL.</strong><br/>
  Zero server uploads · Web Worker off-thread engine · Built for real-world dirty data.
</p>

<p align="center">
  <a href="https://snapkitlab.com"><strong>Live App (EN)</strong></a> ·
  <a href="https://snapkitlab.com/zh"><strong>在线体验 (中文)</strong></a> ·
  <a href="./README.zh-CN.md"><strong>中文文档</strong></a> ·
  <a href="https://snapkitlab.com/openai-batch-jsonl-to-excel"><strong>OpenAI Batch JSONL Tool</strong></a>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-indigo.svg" />
  <img alt="100% Client-Side" src="https://img.shields.io/badge/Privacy-100%25%20Client--Side-10b981.svg" />
  <img alt="Tests" src="https://img.shields.io/badge/Tests-38%20Suites%20%2B%2010%2C200%2B%20Fuzz-blue.svg" />
  <img alt="React 19 + TypeScript" src="https://img.shields.io/badge/Stack-React%2019%20%2B%20Vite%208%20%2B%20TS-slate.svg" />
</p>

---

## Why SnapKitLab?

Most online JSON/YAML/Excel converters either upload your proprietary configs and prompts to opaque backend servers, freeze on multi-megabyte payloads, or silently corrupt real-world spreadsheets (mojibake Chinese CSVs, timezone-shifted Excel dates, truncated 19-digit Snowflake IDs, or broken WPS merged cells).

**SnapKitLab runs 100% inside your browser's local memory** — verifiable right here in open-source code — and focuses on eliminating the real-world edge cases developers hit every day.

## Core Tools & Capabilities

| Tool | Live Route | Highlights |
| :--- | :--- | :--- |
| **OpenAI & Anthropic Batch JSONL** | [`/openai-batch-jsonl-to-excel`](https://snapkitlab.com/openai-batch-jsonl-to-excel) | Auto-unwraps nested replies & token usage, **reconciles `input.jsonl` + `output.jsonl` + separate `error.jsonl` by `custom_id`**, flags missing/duplicate/failed rows, and **exports 1-click `retry.jsonl`** |
| **JSONL / NDJSON Workbench** | [`/jsonl-to-excel`](https://snapkitlab.com/jsonl-to-excel) | Bidirectional JSONL ⇄ Excel / CSV / JSON with skip-invalid-lines mode, column selector, and `>1 MB` Large File Fast Mode |
| **JSON ⇄ Excel / CSV / TSV** | [`/json-to-excel`](https://snapkitlab.com/json-to-excel) · [`/excel-to-json`](https://snapkitlab.com/excel-to-json) | Nested dot-notation flattening & restore, direct **Ctrl+V paste** from Excel/WPS/Sheets, API envelope unwrap (`{ code, data: [...] }`), and **Multi-Sheet `.xlsx` export** |
| **JSON ⇄ YAML** | [`/json-to-yaml`](https://snapkitlab.com/json-to-yaml) · [`/yaml-to-json`](https://snapkitlab.com/yaml-to-json) | Live bidirectional sync, CodeMirror 6 with `Ctrl+F` search, line-accurate error highlighting, drag-and-drop file import, and 1-click lenient JSON **Auto-Fix** |

## Real-World Edge Cases Solved

- **100% Local File Processing**: All conversion runs in browser memory with zero payload uploads (the live site uses cookie-free Cloudflare Web Analytics for aggregate page metrics only, never your files). Inspect `src/` or DevTools Network tab during conversion, or self-host offline.
- **OpenAI & Anthropic Batch 3-File Reconciliation**: Aligns out-of-order `output.jsonl` and separate `error.jsonl` against original `input.jsonl` by `custom_id` (Chat Completions, Responses API, and Anthropic Message Batches), flags missing/duplicate/orphan/failed rows, and exports an exact `retry.jsonl` for re-submission.
- **Background Web Worker**: Offloads large JSON/JSONL parsing and `.xlsx`/`.csv` binary generation off the main UI thread.
- **Lenient JSON Auto-Fix**: Character-level repair for `//` & `/* */` comments, trailing commas, single quotes, unquoted keys, UTF-8 BOM (`\uFEFF`), and Python `True`/`False`/`None`.
- **19-Digit Snowflake / BigInt ID Guard**: Detects integers `>15` digits that would lose precision in IEEE-754 JS numbers and protects them as exact strings with one click.
- **Spreadsheet Survival Kit**:
  - **GBK / GB18030 auto-decoding** for Windows Excel / WPS Chinese CSV uploads + **UTF-8 BOM** on CSV export.
  - **European semicolon (`;`) & Tab (`\t`) auto-detection** without corrupting European decimal commas (`"12,50"` stays `"12,50"`, never misparsed as `1250`).
  - **Local-calendar Excel date formatting**: Fixes SheetJS UTC timezone drift (`2026-12-14` stays `2026-12-14`, never shifts to `2026-12-13T16:00:00.000Z`).
  - **WPS `.xlsx` compatibility**: Automatically skips merged banner title rows, fills vertical/horizontal merged cells, and drops blank ghost rows and phantom `__EMPTY` columns.
  - **Excel 32,767-char cell limit guard**: Safely truncates oversized `.xlsx` cells to prevent corrupt workbooks while keeping `.csv` exports 100% untruncated.
- **Battle-Tested**: 38 automated test suites including **10,200+ randomized fuzzing & stress tests** covering prototype-pollution keys (`__proto__`, `toString`, `valueOf`), circular YAML anchors, and 200-level nesting.

## Quick Start (Local Development & Self-Hosting)

Requires **Node.js 22+**.

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server
npm run dev

# 3. Run unit tests + 10,200+ fuzzing stress tests
npm test

# 4. Run linter (Oxlint)
npm run lint

# 5. Build production static bundle (40 prerendered EN/ZH SSG pages + sitemap.xml)
npm run build
```

Deploy the generated `dist/` folder to **Cloudflare Pages / Workers Static Assets**, **Vercel**, **Netlify**, **GitHub Pages**, or any static file server (Nginx / Caddy).

## Project Structure

```text
├── public/                 # Static assets (favicon, og-cover.png, robots.txt, sitemap.xml)
├── scripts/
│   └── prerender.mjs       # Build-time SSG prerenderer (generates 40 EN/ZH HTML pages + JSON-LD)
├── src/
│   ├── components/         # JsonYamlConverter, JsonExcelConverter, JsonlConverter, CodeEditor, ColumnSelector
│   ├── config/routes.ts    # Bilingual route, SEO metadata, hreflang, and structured data registry
│   ├── i18n/               # EN / ZH translations and technical guides
│   ├── utils/              # yamlJson, excelJson, jsonl, aiBatchJsonl, jsonRepair, bigIntGuard, workerClient
│   └── workers/            # Off-thread Web Worker data processor
└── tests/                  # Node native test runner suites (unit, WPS, audit fixes, 10,200+ fuzzing)
```

## Contributing

Bug reports, edge-case test payloads (weird `.xlsx`/`.csv`/`.jsonl` samples!), and pull requests are warmly welcome. Please run `npm test && npm run lint && npm run build` before submitting a PR.

## License

[MIT](./LICENSE) © 2026 [SnapKitLab](https://snapkitlab.com)
