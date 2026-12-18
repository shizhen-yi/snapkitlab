import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Braces,
  Minimize2,
  SlidersHorizontal,
  Wand2,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type {
  JsonToYamlOptions,
  ParseErrorInfo,
  ThemeMode,
  YamlToJsonOptions,
} from '../types';
import {
  classifyUnsafePrecisionNumbers,
  detectUnsafePrecisionNumbers,
  detectUnsafeYamlNumbers,
  stringifyUnsafePrecisionNumbers,
  stringifyUnsafeYamlNumbers,
} from '../utils/bigIntGuard';
import { downloadTextFile } from '../utils/fileHelpers';
import { detectDuplicateJsonKeys, repairLenientJson } from '../utils/jsonRepair';
import {
  SAMPLE_JSON,
  SAMPLE_YAML,
  convertJsonToYaml,
  convertYamlToJson,
  formatJsonString,
  minifyJsonString,
} from '../utils/yamlJson';
import { CodeEditor } from './CodeEditor';
import { PaneToolbar } from './PaneToolbar';

interface JsonYamlConverterProps {
  theme: ThemeMode;
  t: Translations;
  onToast: (message: string, type?: 'info' | 'error') => void;
  initialDirection?: 'json-to-yaml' | 'yaml-to-json';
}

export function JsonYamlConverter({
  theme,
  t,
  onToast,
  initialDirection = 'json-to-yaml',
}: JsonYamlConverterProps) {
  const [jsonText, setJsonText] = useState<string>(SAMPLE_JSON);
  const [yamlText, setYamlText] = useState<string>(() => {
    const res = convertJsonToYaml(SAMPLE_JSON, {
      indent: 2,
      forceQuotes: false,
      sortKeys: false,
    });
    return res.output;
  });

  const [activeDirection, setActiveDirection] = useState<'json-to-yaml' | 'yaml-to-json'>(
    initialDirection
  );
  const [autoSync, setAutoSync] = useState<boolean>(true);

  // JSON -> YAML settings
  const [yamlIndent, setYamlIndent] = useState<2 | 4>(2);
  const [forceQuotes, setForceQuotes] = useState<boolean>(false);
  const [sortKeys, setSortKeys] = useState<boolean>(false);

  // YAML -> JSON settings
  const [jsonPretty, setJsonPretty] = useState<boolean>(true);
  const [jsonIndent, setJsonIndent] = useState<2 | 4>(2);

  // Diagnostics
  const [jsonError, setJsonError] = useState<ParseErrorInfo | null>(null);
  const [yamlError, setYamlError] = useState<ParseErrorInfo | null>(null);
  const [yamlNonJsonFloatCount, setYamlNonJsonFloatCount] = useState<number>(0);
  const [dragTarget, setDragTarget] = useState<'json' | 'yaml' | null>(null);

  const runJsonToYaml = useCallback(
    (sourceJson: string, overrides?: Partial<JsonToYamlOptions>) => {
      setYamlError(null);
      setYamlNonJsonFloatCount(0);
      const result = convertJsonToYaml(sourceJson, {
        indent: overrides?.indent ?? yamlIndent,
        forceQuotes: overrides?.forceQuotes ?? forceQuotes,
        sortKeys: overrides?.sortKeys ?? sortKeys,
      });
      if (result.error) {
        setJsonError(result.error);
        return false;
      }
      setJsonError(null);
      setYamlText(result.output);
      return true;
    },
    [yamlIndent, forceQuotes, sortKeys]
  );

  const runYamlToJson = useCallback(
    (sourceYaml: string, overrides?: Partial<YamlToJsonOptions>) => {
      setJsonError(null);
      const result = convertYamlToJson(sourceYaml, {
        pretty: overrides?.pretty ?? jsonPretty,
        indent: overrides?.indent ?? jsonIndent,
      });
      if (result.error) {
        setYamlError(result.error);
        setYamlNonJsonFloatCount(0);
        return false;
      }
      setYamlError(null);
      setYamlNonJsonFloatCount(result.nonJsonFloatCount ?? 0);
      setJsonText(result.output);
      return true;
    },
    [jsonPretty, jsonIndent]
  );

  const handleYamlIndentChange = (spaces: 2 | 4) => {
    setYamlIndent(spaces);
    if (autoSync && activeDirection === 'json-to-yaml') {
      runJsonToYaml(jsonText, { indent: spaces });
    }
  };

  const handleForceQuotesChange = (checked: boolean) => {
    setForceQuotes(checked);
    if (autoSync && activeDirection === 'json-to-yaml') {
      runJsonToYaml(jsonText, { forceQuotes: checked });
    }
  };

  const handleSortKeysChange = (checked: boolean) => {
    setSortKeys(checked);
    if (autoSync && activeDirection === 'json-to-yaml') {
      runJsonToYaml(jsonText, { sortKeys: checked });
    }
  };

  const handleJsonIndentChange = (spaces: 2 | 4) => {
    setJsonIndent(spaces);
    setJsonPretty(true);
    if (autoSync && activeDirection === 'yaml-to-json') {
      runYamlToJson(yamlText, { indent: spaces, pretty: true });
    } else if (jsonText.trim()) {
      const res = formatJsonString(jsonText, spaces);
      if (!res.error) {
        setJsonError(null);
        setJsonText(res.output);
      }
    }
  };

  const handleJsonChange = (next: string) => {
    setJsonText(next);
    setActiveDirection('json-to-yaml');
    if (autoSync) {
      runJsonToYaml(next);
    } else {
      setJsonError(null);
    }
  };

  const handleYamlChange = (next: string) => {
    setYamlText(next);
    setActiveDirection('yaml-to-json');
    if (autoSync) {
      runYamlToJson(next);
    } else {
      setYamlError(null);
    }
  };

  const handleFormatJson = () => {
    setJsonPretty(true);
    if (autoSync && activeDirection === 'yaml-to-json' && yamlText.trim() && !jsonText.trim()) {
      runYamlToJson(yamlText, { pretty: true });
      return;
    }
    const res = formatJsonString(jsonText, jsonIndent);
    if (res.error) {
      setJsonError(res.error);
      onToast(t.toastJsonSyntaxFormat, 'error');
      return;
    }
    setJsonError(null);
    setJsonText(res.output);
    onToast(t.toastJsonFormatted, 'info');
  };

  const handleMinifyJson = () => {
    setJsonPretty(false);
    const res = minifyJsonString(jsonText);
    if (res.error) {
      setJsonError(res.error);
      onToast(t.toastJsonSyntaxMinify, 'error');
      return;
    }
    setJsonError(null);
    setJsonText(res.output);
    onToast(t.toastJsonMinified, 'info');
  };

  const isJsonOutputStale = activeDirection === 'yaml-to-json' && Boolean(yamlError);
  const isYamlOutputStale = activeDirection === 'json-to-yaml' && Boolean(jsonError);

  const unsafeJsonNumbers = useMemo(
    () =>
      activeDirection === 'json-to-yaml' && !jsonError
        ? detectUnsafePrecisionNumbers(jsonText, 10)
        : [],
    [activeDirection, jsonText, jsonError]
  );

  const unsafeJsonBreakdown = useMemo(
    () => classifyUnsafePrecisionNumbers(unsafeJsonNumbers),
    [unsafeJsonNumbers]
  );

  const duplicateJsonKeys = useMemo(
    () => (!jsonError ? detectDuplicateJsonKeys(jsonText, 5) : []),
    [jsonText, jsonError]
  );

  const unsafeYamlNumbers = useMemo(
    () =>
      activeDirection === 'yaml-to-json' && !yamlError
        ? detectUnsafeYamlNumbers(yamlText, 10)
        : [],
    [activeDirection, yamlText, yamlError]
  );

  const unsafeYamlBreakdown = useMemo(
    () => classifyUnsafePrecisionNumbers(unsafeYamlNumbers),
    [unsafeYamlNumbers]
  );

  const formatPrecisionWarning = (intCount: number, decimalCount: number) => {
    if (intCount > 0 && decimalCount > 0) {
      return t.unsafeMixedPrecisionWarning(intCount, decimalCount);
    }
    if (decimalCount > 0) {
      return t.unsafeDecimalWarning(decimalCount);
    }
    return t.unsafeIntWarning(intCount);
  };

  const handleProtectJsonNumbers = () => {
    const res = stringifyUnsafePrecisionNumbers(jsonText);
    if (res.count === 0) return;
    setActiveDirection('json-to-yaml');
    setJsonText(res.output);
    if (autoSync) {
      runJsonToYaml(res.output);
    } else {
      setJsonError(null);
    }
    onToast(t.toastLongIdsProtected(res.count), 'info');
  };

  const handleProtectYamlNumbers = () => {
    // Quote unrounded numbers directly in the raw YAML source so original digits are never lost!
    const res = stringifyUnsafeYamlNumbers(yamlText);
    if (res.count === 0) return;
    setActiveDirection('yaml-to-json');
    setYamlText(res.output);
    if (autoSync) {
      runYamlToJson(res.output);
    } else {
      setYamlError(null);
    }
    onToast(t.toastLongIdsProtected(res.count), 'info');
  };

  const handleAutoFixJson = () => {
    const res = repairLenientJson(jsonText, jsonIndent);
    if (res.error || !res.changed) {
      onToast(t.toastJsonRepairFailed, 'error');
      return;
    }
    setActiveDirection('json-to-yaml');
    setJsonText(res.repaired);
    if (autoSync) {
      runJsonToYaml(res.repaired);
    } else {
      setJsonError(null);
    }
    onToast(t.toastJsonRepaired, 'info');
  };

  const handleUploadOnJsonPane = (content: string, fileName: string) => {
    if (/\.ya?ml$/i.test(fileName)) {
      setActiveDirection('yaml-to-json');
      setYamlText(content);
      if (autoSync) {
        runYamlToJson(content);
      } else {
        setYamlError(null);
      }
      return;
    }
    setActiveDirection('json-to-yaml');
    setJsonText(content);
    if (autoSync) {
      runJsonToYaml(content);
    } else {
      setJsonError(null);
    }
  };

  const handleUploadOnYamlPane = (content: string, fileName: string) => {
    if (/\.json$/i.test(fileName)) {
      setActiveDirection('json-to-yaml');
      setJsonText(content);
      if (autoSync) {
        runJsonToYaml(content);
      } else {
        setJsonError(null);
      }
      return;
    }
    setActiveDirection('yaml-to-json');
    setYamlText(content);
    if (autoSync) {
      runYamlToJson(content);
    } else {
      setYamlError(null);
    }
  };

  const handlePaneDrop = async (
    e: React.DragEvent<HTMLElement>,
    pane: 'json' | 'yaml'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setDragTarget(null);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      if (pane === 'json') {
        handleUploadOnJsonPane(content, file.name);
      } else {
        handleUploadOnYamlPane(content, file.name);
      }
      onToast(t.toastFileLoaded(file.name), 'info');
    } catch {
      onToast(t.toastFileReadFailed, 'error');
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Split Workspace: JSON Pane | Center Controls | YAML Pane */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[1fr_224px_1fr]">
        {/* Left Pane: JSON */}
        <section
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('Files')) {
              e.preventDefault();
              setDragTarget('json');
            }
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setDragTarget((prev) => (prev === 'json' ? null : prev));
            }
          }}
          onDrop={(e) => void handlePaneDrop(e, 'json')}
          className={`relative flex min-h-[380px] flex-col overflow-hidden rounded-xl border bg-[var(--bg-surface)] shadow-sm transition-colors lg:min-h-0 ${
            dragTarget === 'json'
              ? 'border-indigo-500 ring-2 ring-indigo-500/30'
              : 'border-[var(--border-subtle)]'
          }`}
        >
          {dragTarget === 'json' && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-indigo-500/10 backdrop-blur-[1px]">
              <span className="rounded-lg border border-indigo-500/40 bg-white/95 px-3.5 py-2 text-xs font-semibold text-indigo-600 shadow-sm dark:bg-[#161a23]/95 dark:text-indigo-300">
                {t.dropFileOverlay}
              </span>
            </div>
          )}
          <PaneToolbar
            title="JSON"
            badgeText={
              isJsonOutputStale
                ? t.badgeStaleOutput
                : activeDirection === 'json-to-yaml'
                  ? t.badgeSource
                  : t.badgeOutput
            }
            badgeColor={
              isJsonOutputStale
                ? 'amber'
                : activeDirection === 'json-to-yaml'
                  ? 'indigo'
                  : 'emerald'
            }
            disableOutputActions={isJsonOutputStale}
            value={jsonText}
            t={t}
            acceptFileTypes=".json,.yaml,.yml"
            onLoadSample={() => {
              setActiveDirection('json-to-yaml');
              setJsonText(SAMPLE_JSON);
              if (autoSync) {
                runJsonToYaml(SAMPLE_JSON);
              } else {
                setJsonError(null);
              }
              onToast(t.toastJsonSampleLoaded, 'info');
            }}
            onPasteValue={(text) => {
              setActiveDirection('json-to-yaml');
              setJsonText(text);
              if (autoSync) {
                runJsonToYaml(text);
              } else {
                setJsonError(null);
              }
            }}
            onUploadFile={handleUploadOnJsonPane}
            onDownload={() => {
              downloadTextFile(jsonText, 'converted.json', 'application/json;charset=utf-8');
              onToast(t.toastDownloaded('converted.json'), 'info');
            }}
            onClear={() => {
              setJsonText('');
              setJsonError(null);
              if (autoSync) {
                setYamlText('');
                setYamlError(null);
                setYamlNonJsonFloatCount(0);
              }
            }}
            onToast={onToast}
            extraActions={
              jsonError ? (
                <button
                  type="button"
                  onClick={handleAutoFixJson}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-amber-500/15 px-2 py-1 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-500/25 dark:text-amber-300"
                  title={t.actionAutoFixTitle}
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>{t.actionAutoFix}</span>
                </button>
              ) : undefined
            }
          />
          <div className="min-h-0 flex-1">
            <CodeEditor
              value={jsonText}
              onChange={handleJsonChange}
              language="json"
              theme={theme}
              t={t}
              placeholder={t.jsonPlaceholder}
              error={jsonError}
            />
          </div>
          {unsafeJsonNumbers.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {formatPrecisionWarning(
                    unsafeJsonBreakdown.intCount,
                    unsafeJsonBreakdown.decimalCount
                  )}
                </span>
              </span>
              <button
                type="button"
                onClick={handleProtectJsonNumbers}
                className="cursor-pointer rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-900 transition-colors hover:bg-amber-500/30 dark:text-amber-200"
              >
                {t.protectLongIdsBtn}
              </button>
            </div>
          )}
          {duplicateJsonKeys.length > 0 && (
            <div
              role="status"
              className="flex items-center gap-1.5 border-t border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-300"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{t.duplicateJsonKeyWarning(duplicateJsonKeys.join(', '))}</span>
            </div>
          )}
        </section>

        {/* Center Rail: Bidirectional Triggers & Conversion Settings */}
        <aside className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-sm">
          <div className="space-y-3">
            {/* Bidirectional Actions */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                <span className="flex items-center gap-1">
                  <ArrowRightLeft className="h-3 w-3" />
                  {t.directionLabel}
                </span>
                <label className="flex cursor-pointer items-center gap-1.5 normal-case tracking-normal text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={autoSync}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setAutoSync(next);
                      if (next) {
                        if (activeDirection === 'json-to-yaml' && jsonText.trim()) {
                          runJsonToYaml(jsonText);
                        } else if (activeDirection === 'yaml-to-json' && yamlText.trim()) {
                          runYamlToJson(yamlText);
                        }
                      }
                    }}
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-indigo-500"
                  />
                  <span>{t.liveSync}</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveDirection('json-to-yaml');
                    const ok = runJsonToYaml(jsonText);
                    if (ok) onToast(t.toastJsonToYamlOk, 'info');
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-all ${
                    activeDirection === 'json-to-yaml'
                      ? 'border-indigo-500/40 bg-indigo-500/12 text-indigo-600 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'border-[var(--border-subtle)] bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <span>JSON → YAML</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveDirection('yaml-to-json');
                    const ok = runYamlToJson(yamlText);
                    if (ok) onToast(t.toastYamlToJsonOk, 'info');
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-all ${
                    activeDirection === 'yaml-to-json'
                      ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-[var(--border-subtle)] bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>YAML → JSON</span>
                </button>
              </div>
            </div>

            <div className="h-px bg-[var(--border-subtle)]" />

            {/* JSON -> YAML Options */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                <SlidersHorizontal className="h-3 w-3" />
                <span>{t.jsonToYamlSettings}</span>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-slate-600 dark:text-slate-400">{t.indentWidth}</span>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-black/30">
                  {([2, 4] as const).map((spaces) => (
                    <button
                      key={spaces}
                      type="button"
                      onClick={() => handleYamlIndentChange(spaces)}
                      className={`cursor-pointer rounded-md py-1 text-xs font-medium transition-colors ${
                        yamlIndent === spaces
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232836] dark:text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {spaces === 2 ? t.spaces2 : t.spaces4}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.03]">
                <span>{t.forceQuotes}</span>
                <input
                  type="checkbox"
                  checked={forceQuotes}
                  onChange={(e) => handleForceQuotesChange(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-indigo-500"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.03]">
                <span>{t.sortKeys}</span>
                <input
                  type="checkbox"
                  checked={sortKeys}
                  onChange={(e) => handleSortKeysChange(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-indigo-500"
                />
              </label>
            </div>

            <div className="h-px bg-[var(--border-subtle)]" />

            {/* YAML -> JSON Options */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {t.yamlToJsonSettings}
              </div>

              <div className="space-y-1">
                <span className="text-xs text-slate-600 dark:text-slate-400">{t.jsonIndent}</span>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-black/30">
                  {([2, 4] as const).map((spaces) => (
                    <button
                      key={spaces}
                      type="button"
                      onClick={() => handleJsonIndentChange(spaces)}
                      className={`cursor-pointer rounded-md py-1 text-xs font-medium transition-colors ${
                        jsonIndent === spaces && jsonPretty
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232836] dark:text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {spaces === 2 ? t.spaces2 : t.spaces4}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleFormatJson}
                  className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${
                    jsonPretty
                      ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:border-indigo-400/40 dark:text-indigo-300'
                      : 'border-[var(--border-subtle)] text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.05]'
                  }`}
                  title={t.prettyPrint}
                >
                  <Braces className="h-3.5 w-3.5" />
                  <span>{t.prettyPrint}</span>
                </button>

                <button
                  type="button"
                  onClick={handleMinifyJson}
                  className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${
                    !jsonPretty
                      ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:border-indigo-400/40 dark:text-indigo-300'
                      : 'border-[var(--border-subtle)] text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.05]'
                  }`}
                  title={t.minify}
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>{t.minify}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="hidden rounded-lg bg-slate-100/70 px-2.5 py-2 text-[11px] leading-relaxed text-slate-500 dark:bg-white/[0.03] dark:text-slate-400 lg:block">
            {t.centerHint}
          </div>
        </aside>

        {/* Right Pane: YAML */}
        <section
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('Files')) {
              e.preventDefault();
              setDragTarget('yaml');
            }
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setDragTarget((prev) => (prev === 'yaml' ? null : prev));
            }
          }}
          onDrop={(e) => void handlePaneDrop(e, 'yaml')}
          className={`relative flex min-h-[380px] flex-col overflow-hidden rounded-xl border bg-[var(--bg-surface)] shadow-sm transition-colors lg:min-h-0 ${
            dragTarget === 'yaml'
              ? 'border-indigo-500 ring-2 ring-indigo-500/30'
              : 'border-[var(--border-subtle)]'
          }`}
        >
          {dragTarget === 'yaml' && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-indigo-500/10 backdrop-blur-[1px]">
              <span className="rounded-lg border border-indigo-500/40 bg-white/95 px-3.5 py-2 text-xs font-semibold text-indigo-600 shadow-sm dark:bg-[#161a23]/95 dark:text-indigo-300">
                {t.dropFileOverlay}
              </span>
            </div>
          )}
          <PaneToolbar
            title="YAML"
            badgeText={
              isYamlOutputStale
                ? t.badgeStaleOutput
                : activeDirection === 'yaml-to-json'
                  ? t.badgeSource
                  : t.badgeOutput
            }
            badgeColor={
              isYamlOutputStale
                ? 'amber'
                : activeDirection === 'yaml-to-json'
                  ? 'indigo'
                  : 'emerald'
            }
            disableOutputActions={isYamlOutputStale}
            value={yamlText}
            t={t}
            acceptFileTypes=".yaml,.yml,.json"
            onLoadSample={() => {
              setActiveDirection('yaml-to-json');
              setYamlText(SAMPLE_YAML);
              if (autoSync) {
                runYamlToJson(SAMPLE_YAML);
              } else {
                setYamlError(null);
              }
              onToast(t.toastYamlSampleLoaded, 'info');
            }}
            onPasteValue={(text) => {
              setActiveDirection('yaml-to-json');
              setYamlText(text);
              if (autoSync) {
                runYamlToJson(text);
              } else {
                setYamlError(null);
              }
            }}
            onUploadFile={handleUploadOnYamlPane}
            onDownload={() => {
              downloadTextFile(yamlText, 'converted.yaml', 'text/yaml;charset=utf-8');
              onToast(t.toastDownloaded('converted.yaml'), 'info');
            }}
            onClear={() => {
              setYamlText('');
              setYamlError(null);
              setYamlNonJsonFloatCount(0);
              if (autoSync) {
                setJsonText('');
                setJsonError(null);
              }
            }}
            onToast={onToast}
          />
          <div className="min-h-0 flex-1">
            <CodeEditor
              value={yamlText}
              onChange={handleYamlChange}
              language="yaml"
              theme={theme}
              t={t}
              placeholder={t.yamlPlaceholder}
              error={yamlError}
            />
          </div>
          {unsafeYamlNumbers.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {formatPrecisionWarning(
                    unsafeYamlBreakdown.intCount,
                    unsafeYamlBreakdown.decimalCount
                  )}
                </span>
              </span>
              <button
                type="button"
                onClick={handleProtectYamlNumbers}
                className="cursor-pointer rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-900 transition-colors hover:bg-amber-500/30 dark:text-amber-200"
              >
                {t.protectLongIdsBtn}
              </button>
            </div>
          )}
          {activeDirection === 'yaml-to-json' && !yamlError && yamlNonJsonFloatCount > 0 && (
            <div
              role="status"
              className="flex items-center gap-1.5 border-t border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-700 dark:text-amber-300"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{t.yamlNonJsonFloatWarning(yamlNonJsonFloatCount)}</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
