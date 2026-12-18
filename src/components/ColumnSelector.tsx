import { Check, Columns3, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface ColumnSelectorProps {
  allColumns: string[];
  selectedColumns: string[];
  onChange: (next: string[]) => void;
  labelPrefix: string;
  selectAllLabel: string;
  clearAllLabel: string;
}

const POPOVER_WIDTH = 256;
const POPOVER_ESTIMATED_HEIGHT = 300;
const VIEWPORT_PADDING = 8;

export function ColumnSelector({
  allColumns,
  selectedColumns,
  onChange,
  labelPrefix,
  selectAllLabel,
  clearAllLabel,
}: ColumnSelectorProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const maxLeft = Math.max(VIEWPORT_PADDING, window.innerWidth - POPOVER_WIDTH - VIEWPORT_PADDING);
    const preferredLeft = rect.right - POPOVER_WIDTH;
    const left = Math.min(Math.max(VIEWPORT_PADDING, preferredLeft), maxLeft);

    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_PADDING;
    const top =
      spaceBelow >= 200 || rect.top < POPOVER_ESTIMATED_HEIGHT
        ? Math.min(rect.bottom + 6, Math.max(VIEWPORT_PADDING, window.innerHeight - 220))
        : Math.max(VIEWPORT_PADDING, rect.top - POPOVER_ESTIMATED_HEIGHT - 6);

    setCoords({ top, left });
  }, []);

  const closeAndRestoreFocus = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeAndRestoreFocus();
      }
    };

    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    const rafId = window.requestAnimationFrame(() => {
      const firstCheckbox = popoverRef.current?.querySelector<HTMLElement>(
        '[role="checkbox"], button'
      );
      firstCheckbox?.focus();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updatePosition, closeAndRestoreFocus]);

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
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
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

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={labelPrefix}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${POPOVER_WIDTH}px`,
              zIndex: 9999,
            }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 shadow-xl"
          >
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
                aria-label="Close"
                onClick={closeAndRestoreFocus}
                className="cursor-pointer rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div
              role="group"
              aria-label={labelPrefix}
              className="max-h-60 space-y-0.5 overflow-y-auto pr-1"
            >
              {allColumns.map((col) => {
                const checked = selectedSet.has(col);
                return (
                  <button
                    key={col}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggleColumn(col)}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left font-mono text-xs text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]"
                  >
                    <span
                      aria-hidden="true"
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
          </div>,
          document.body
        )}
    </div>
  );
}
