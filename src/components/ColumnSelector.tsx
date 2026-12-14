import { Check, Columns3, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ColumnSelectorProps {
  allColumns: string[];
  selectedColumns: string[];
  onChange: (next: string[]) => void;
  labelPrefix: string;
  selectAllLabel: string;
  clearAllLabel: string;
}

export function ColumnSelector({
  allColumns,
  selectedColumns,
  onChange,
  labelPrefix,
  selectAllLabel,
  clearAllLabel,
}: ColumnSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  if (allColumns.length <= 1) return null;

  const selectedSet = new Set(selectedColumns);
  const activeCount = allColumns.filter((c) => selectedSet.has(c)).length;

  const toggleColumn = (col: string) => {
    if (selectedSet.has(col)) {
      if (activeCount <= 1) return; // Always keep at least 1 column
      onChange(allColumns.filter((c) => selectedSet.has(c) && c !== col));
    } else {
      onChange(allColumns.filter((c) => selectedSet.has(c) || c === col));
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
          activeCount < allColumns.length
            ? 'border-indigo-500/45 bg-indigo-500/12 text-indigo-700 dark:border-indigo-400/40 dark:text-indigo-200'
            : 'border-[var(--border-subtle)] bg-white text-slate-700 hover:bg-slate-100 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.12]'
        }`}
      >
        <Columns3 className="h-3.5 w-3.5" />
        <span>
          {labelPrefix} ({activeCount}/{allColumns.length})
        </span>
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-1.5 w-64 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 shadow-xl">
          <div className="mb-2 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <div className="flex items-center gap-2 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => onChange([...allColumns])}
                className="cursor-pointer text-indigo-600 hover:underline dark:text-indigo-400"
              >
                {selectAllLabel}
              </button>
              <span className="opacity-40">·</span>
              <button
                type="button"
                onClick={() => onChange([allColumns[0]])}
                className="cursor-pointer text-slate-500 hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
              >
                {clearAllLabel}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="max-h-60 space-y-0.5 overflow-y-auto pr-1">
            {allColumns.map((col) => {
              const checked = selectedSet.has(col);
              return (
                <button
                  key={col}
                  type="button"
                  onClick={() => toggleColumn(col)}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left font-mono text-xs text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]"
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? 'border-indigo-500 bg-indigo-500 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" />}
                  </span>
                  <span className="truncate" title={col}>
                    {col}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
