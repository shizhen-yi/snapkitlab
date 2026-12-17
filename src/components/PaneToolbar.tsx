import {
  Check,
  ClipboardPaste,
  Copy,
  Download,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import type { Translations } from '../i18n/translations';
import { copyToClipboard, readFromClipboard } from '../utils/fileHelpers';

interface PaneToolbarProps {
  title: string;
  badgeText?: string;
  badgeColor?: 'indigo' | 'emerald' | 'amber';
  value: string;
  t: Translations;
  acceptFileTypes?: string;
  onLoadSample?: () => void;
  onPasteValue?: (text: string) => void;
  onUploadFile?: (content: string, fileName: string) => void;
  onDownload?: () => void;
  onClear?: () => void;
  onToast?: (message: string, type?: 'info' | 'error') => void;
  extraActions?: ReactNode;
  hidePaste?: boolean;
  hideUpload?: boolean;
  hideSample?: boolean;
  disableOutputActions?: boolean;
  staleBlockedMessage?: string;
}

const BADGE_CLASSES = {
  indigo:
    'bg-indigo-500/12 text-indigo-600 border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/25',
  emerald:
    'bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/25',
  amber:
    'bg-amber-500/12 text-amber-700 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/25',
};

export function PaneToolbar({
  title,
  badgeText,
  badgeColor = 'indigo',
  value,
  t,
  acceptFileTypes = '.json,.yaml,.yml,.txt',
  onLoadSample,
  onPasteValue,
  onUploadFile,
  onDownload,
  onClear,
  onToast,
  extraActions,
  hidePaste = false,
  hideUpload = false,
  hideSample = false,
  disableOutputActions = false,
  staleBlockedMessage,
}: PaneToolbarProps) {
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCopy = async () => {
    if (disableOutputActions) {
      onToast?.(staleBlockedMessage ?? t.staleOutputBlockedToast, 'error');
      return;
    }
    if (!value) {
      onToast?.(t.toastEmptyCopy, 'info');
      return;
    }
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopied(true);
      onToast?.(t.toastCopied, 'info');
      window.setTimeout(() => setCopied(false), 1600);
    } else {
      onToast?.(t.toastCopyFailed, 'error');
    }
  };

  const handlePaste = async () => {
    try {
      const text = await readFromClipboard();
      if (!text) {
        onToast?.(t.toastClipboardEmpty, 'info');
        return;
      }
      onPasteValue?.(text);
      onToast?.(t.toastPasted, 'info');
    } catch {
      onToast?.(t.toastClipboardFailed, 'error');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onUploadFile?.(text, file.name);
      onToast?.(t.toastFileLoaded(file.name), 'info');
    } catch {
      onToast?.(t.toastFileReadFailed, 'error');
    } finally {
      e.target.value = '';
    }
  };

  const actionBtnClass =
    'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-slate-50/80 px-3 py-2 dark:bg-[#0e1117]">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold tracking-wide text-slate-800 dark:text-slate-100">
          {title}
        </span>
        {badgeText && (
          <span
            className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${BADGE_CLASSES[badgeColor]}`}
          >
            {badgeText}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-0.5">
        {extraActions}

        {!hideSample && onLoadSample && (
          <button
            type="button"
            onClick={onLoadSample}
            className={actionBtnClass}
            title={t.actionSampleTitle}
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
            <span className="hidden sm:inline">{t.actionSample}</span>
          </button>
        )}

        {!hidePaste && onPasteValue && (
          <button
            type="button"
            onClick={handlePaste}
            className={actionBtnClass}
            title={t.actionPasteTitle}
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.actionPaste}</span>
          </button>
        )}

        {!hideUpload && onUploadFile && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept={acceptFileTypes}
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={actionBtnClass}
              title={t.actionUploadTitle(acceptFileTypes)}
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.actionUpload}</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={handleCopy}
          disabled={!value || disableOutputActions}
          className={actionBtnClass}
          title={disableOutputActions ? (staleBlockedMessage ?? t.staleOutputBlockedToast) : t.actionCopyTitle}
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">{copied ? t.actionCopied : t.actionCopy}</span>
        </button>

        {onDownload && (
          <button
            type="button"
            onClick={() => {
              if (disableOutputActions) {
                onToast?.(staleBlockedMessage ?? t.staleOutputBlockedToast, 'error');
                return;
              }
              onDownload();
            }}
            disabled={!value || disableOutputActions}
            className={actionBtnClass}
            title={disableOutputActions ? (staleBlockedMessage ?? t.staleOutputBlockedToast) : t.actionDownloadTitle}
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.actionDownload}</span>
          </button>
        )}

        {onClear && (
          <button
            type="button"
            onClick={onClear}
            disabled={!value}
            className={`${actionBtnClass} hover:!text-red-500 dark:hover:!text-red-400`}
            title={t.actionClearTitle}
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.actionClear}</span>
          </button>
        )}
      </div>
    </div>
  );
}
