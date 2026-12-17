<p align="center">
  <a href="https://snapkitlab.com/zh">
    <img src="./public/og-cover.png" alt="SnapKitLab — 100% 浏览器本地运行的开发者格式转换工具箱" width="100%" />
  </a>
</p>

<h1 align="center">SnapKitLab</h1>

<p align="center">
  <strong>100% 浏览器本地零上传（支持断网离线 PWA）的开发者数据工具箱 — JSON ⇄ YAML、JSON ⇄ Excel/CSV/TSV、AI Batch JSONL（OpenAI / Anthropic / Gemini）、Excel/CSV 脏数据对账查错。</strong><br/>
  零后端上传 · 离线 PWA · Web Worker 后台线程不卡顿 · 专治真实业务里的各种“脏数据”坑。
</p>

<p align="center">
  <a href="https://snapkitlab.com/zh"><strong>在线体验 (中文)</strong></a> ·
  <a href="https://snapkitlab.com"><strong>Live App (English)</strong></a> ·
  <a href="./README.md"><strong>English README</strong></a> ·
  <a href="https://snapkitlab.com/zh/openai-batch-jsonl-to-excel"><strong>AI Batch JSONL 专精页</strong></a> ·
  <a href="https://snapkitlab.com/zh/excel-csv-diff"><strong>Excel / CSV 脏数据对账</strong></a>
</p>

---

## 为什么要做 SnapKitLab？

日常写代码和做大模型批处理时，市面上大多数在线转换工具都有几个老大难痛点：
- 把敏感配置、接口日志或私有 Prompt 上传到不透明的第三方服务器，根本不敢用；
- 面对几 MB 大文件页面直接卡死；
- 真实表格场景频频翻车：Excel 打开中文 CSV 乱码、WPS 合并单元格解析错位、Excel 日期跨时区少一天、19 位雪花 ID 丢精度、OpenAI Batch `.jsonl` 展平出一堆杂乱元数据。

**SnapKitLab 100% 在浏览器本地内存中完成解析与导出**（源码完全开放可查，无任何后端接口），把上述开发者真实高频踩坑点逐一做了工程化兜底。

## 核心工具矩阵

| 工具模块 | 在线直达 | 核心能力 |
| :--- | :--- | :--- |
| **OpenAI / Anthropic / Gemini Batch JSONL** | [`/zh/openai-batch-jsonl-to-excel`](https://snapkitlab.com/zh/openai-batch-jsonl-to-excel) | 自动解包模型回复、Token 与 **Batch 五折费用估算**，精准标出 **`status_code: 0` 静默丢弃**，**支持按 `custom_id` 关联三文件**并**一键导出重试 `retry.jsonl`** |
| **Excel / CSV 脏数据对账查错** | [`/zh/excel-csv-diff`](https://snapkitlab.com/zh/excel-csv-diff) | 单列/复合主键表格比对，自动清洗 **`CHAR(160)` 隐形空格**与前导零数字差异（`"00482" = 482`），精准捕获**重复主键**并**一键导出 4-Sheet 审计报告 `.xlsx`** |
| **JSONL / NDJSON 工作台** | [`/zh/jsonl-to-excel`](https://snapkitlab.com/zh/jsonl-to-excel) | JSONL ⇄ Excel / CSV / JSON 互转，支持「跳过错误行」、导出列筛选与 `>1 MB` 大文件防卡顿模式 |
| **JSON ⇄ Excel / CSV / TSV** | [`/zh/json-to-excel`](https://snapkitlab.com/zh/json-to-excel) · [`/zh/excel-to-json`](https://snapkitlab.com/zh/excel-to-json) | 嵌套对象自动点号展平与还原、**直接 `Ctrl+V` 粘贴 Excel/WPS 表格区域转 JSON**、接口包裹数组一键拆表、**多数组一键导出多 Sheet `.xlsx`** |
| **JSON ⇄ YAML 双向互转** | [`/zh/json-to-yaml`](https://snapkitlab.com/zh/json-to-yaml) · [`/zh/yaml-to-json`](https://snapkitlab.com/zh/yaml-to-json) | 实时双向同步、CodeMirror 6 内置 `Ctrl+F` 搜索、行列级语法报错标红、拖拽导入文件、宽松 JSON **一键修复（Auto-Fix）** |

### 实景界面预览 — Excel / CSV 脏数据对账查错工作台

<p align="center">
  <a href="https://snapkitlab.com/zh/excel-csv-diff">
    <img src="./docs/excel-csv-diff-preview.png" alt="SnapKitLab Excel / CSV 脏数据对账查错工作台实景截图" width="100%" />
  </a>
</p>

## 工程级细节与避坑特性

- **100% 本地文件处理 + 断网离线 PWA**：所有业务文件内容均在浏览器内存中转换与对账，绝不上传服务器（在线站点仅使用无 Cookie 的 Cloudflare Web Analytics 收集基础访问与性能指标，不含文件内容）。内置本地 Service Worker (`/sw.js`)，加载页面后即使断开 Wi-Fi 也可照常完成全部转换与对账。
- **OpenAI / Anthropic / Gemini Batch 三文件关联、费用估算与重跑**：将乱序 `output.jsonl` 与独立 `error.jsonl` 按 `custom_id`/`key` 关联回原始 `input.jsonl`，精准诊断 `status_code: 0` 静默丢弃行，实时估算 Batch 五折参考花费，并一键导出可直接重跑的 `retry.jsonl`。
- **Excel / CSV 脏数据对账查错与 4-Sheet 审计报告**：支持单列/复合主键与逐行比对，自动清洗不可见 `CHAR(160)` 不换行空格与零宽字符，兼容前导零文本与数字格式（`"00482" = 482`、`"12,50" = 12.5`）且保护 19 位长整数不丢精度，不吞重复主键，一键导出含 `Summary`/`Changes`/`Only_in_A`/`Only_in_B` 的审计 `.xlsx`。
- **Web Worker 后台线程**：大体积 JSON / JSONL 解析与 `.xlsx` / `.csv` 二进制生成自动切入后台线程，不阻塞主线程渲染。
- **宽松 JSON 一键修复**：字符级安全修复注释（`//`、`/* */`）、尾逗号、单引号、未加引号键名、UTF-8 BOM（`\uFEFF`）与 Python `True`/`False`/`None`。
- **19 位雪花长整数 ID 保护**：自动扫描超过 15 位的超长数字 ID，一键转为字符串防止 JS 双精度浮点截断。
- **国产办公与跨国表格全兼容**：
  - **GBK / GB18030 自动解码**（兼容 Windows Excel / WPS 导出的中文 CSV）+ 导出 CSV 自动附加 **UTF-8 BOM** 彻底告别中文乱码；
  - **欧洲分号 `;` 与 Tab 粘贴自动识别**，且安全保护欧洲小数逗号（`"12,50"` 不会被误解析为 `1250`）和前导零编码（`"00123"`）；
  - **Excel 日期零时区偏移**：修复 SheetJS `.toISOString()` 导致 UTC+8 下日期少一天的问题；
  - **WPS `.xlsx` 专项兼容**：自动跳过首行合并标题栏、回填纵向/横向合并单元格、清除空幽灵行与 `__EMPTY` 幽灵列；
  - **Excel 单格 32,767 字符上限保护**：`.xlsx` 超长文本安全截断防文件损坏，`.csv` 保持 100% 完整不截断。
- **高强度测试覆盖**：包含 49 组自动化测试与 **10,200+ 组随机 Fuzzing 压测**（覆盖 `__proto__`/`toString` 原型链污染键、循环 YAML 锚点、200 层深嵌套、19 位雪花 ID、`status_code: 0` 静默丢弃与 2,000 行表格对账压测）。

## 本地开发与私有部署

需要 **Node.js 22+** 环境：

```bash
# 安装依赖
npm install

# 启动本地开发服务
npm run dev

# 运行全套单元测试 + 10,200+ Fuzzing 压测
npm test

# 代码静态检查
npm run lint

# 构建静态生产包（含 48 个中英文 SSG 预渲染页 + sitemap.xml + PWA 离线缓存）
npm run build
```

将构建生成的 `dist/` 目录直接部署到 **Cloudflare Pages / Workers Static Assets**、**Vercel**、**Netlify**、**GitHub Pages** 或任意静态服务器（Nginx / Caddy）即可运行。

## 开源协议

基于 [MIT License](./LICENSE) 开源 © 2026 [SnapKitLab](https://snapkitlab.com)
