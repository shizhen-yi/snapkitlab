import { json } from '@codemirror/lang-json';
import { yaml } from '@codemirror/lang-yaml';
import { RangeSetBuilder, type Extension } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { Decoration, type DecorationSet, EditorView, ViewPlugin, type ViewUpdate } from '@codemirror/view';
import CodeMirror from '@uiw/react-codemirror';
import { AlertCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type { ParseErrorInfo, ThemeMode } from '../types';

interface CodeEditorProps {
  value: string;
  onChange?: (val: string) => void;
  language: 'json' | 'yaml';
  theme: ThemeMode;
  t: Translations;
  readOnly?: boolean;
  placeholder?: string;
  error?: ParseErrorInfo | null;
}

function createErrorLineExtension(errorLine: number | null | undefined) {
  const lineDecoration = Decoration.line({ class: 'cm-error-line' });

  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = this.build(view);
      }

      update(update: ViewUpdate) {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = this.build(update.view);
        }
      }

      build(view: EditorView): DecorationSet {
        const builder = new RangeSetBuilder<Decoration>();
        if (errorLine && errorLine >= 1 && errorLine <= view.state.doc.lines) {
          const line = view.state.doc.line(errorLine);
          builder.add(line.from, line.from, lineDecoration);
        }
        return builder.finish();
      }
    },
    {
      decorations: (v) => v.decorations,
    }
  );
}

export function CodeEditor({
  value,
  onChange,
  language,
  theme,
  t,
  readOnly = false,
  placeholder,
  error,
}: CodeEditorProps) {
  const isBrowser = typeof window !== 'undefined';
  const [isFocused, setIsFocused] = useState(false);
  const errorLine = error?.line ?? null;
  const extensions = useMemo(() => {
    const langExt = language === 'json' ? json() : yaml();
    const list: Extension[] = [langExt];
    if (errorLine) {
      list.push(createErrorLineExtension(errorLine));
    }
    return list;
  }, [language, errorLine]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div
        className="cm-wrapper min-h-0 flex-1 overflow-hidden"
        onFocus={() => setIsFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsFocused(false);
          }
        }}
        aria-description={t.editorEscapeHint}
      >
        {isBrowser ? (
          <CodeMirror
            value={value}
            onChange={onChange}
            height="100%"
            theme={theme === 'dark' ? oneDark : 'light'}
            extensions={extensions}
            readOnly={readOnly}
            placeholder={placeholder}
            basicSetup={{
              lineNumbers: true,
              highlightActiveLineGutter: true,
              highlightActiveLine: !readOnly,
              foldGutter: true,
              bracketMatching: true,
              closeBrackets: !readOnly,
              autocompletion: false,
              indentOnInput: true,
              searchKeymap: true,
              tabSize: 2,
            }}
          />
        ) : (
          <pre className="h-full overflow-auto bg-[#11141b] p-3 font-mono text-xs leading-relaxed text-slate-300">
            <code>{value || placeholder || ''}</code>
          </pre>
        )}
      </div>

      {!readOnly && isFocused && !error && (
        <div
          role="note"
          className="border-t border-[var(--border-subtle)] bg-slate-50 px-3 py-1 font-mono text-[11px] text-slate-700 dark:bg-[#0e1117] dark:text-slate-400"
        >
          {t.editorEscapeHint}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 border-t border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-900 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" />
          <div className="min-w-0 flex-1 font-mono leading-relaxed">
            <span className="mr-2 inline-flex items-center rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-semibold text-red-900 dark:bg-red-500/20 dark:text-red-200">
              {error.line ? t.errorLine(error.line) : t.errorSyntaxLabel}
              {error.column ? ` · ${t.errorCol(error.column)}` : ''}
            </span>
            <span className="break-all">{error.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
