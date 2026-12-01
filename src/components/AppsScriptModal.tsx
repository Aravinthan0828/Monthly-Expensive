import React, { useState, useEffect } from 'react';
import {
  X,
  TableProperties,
  Copy,
  Check,
  Download,
  RefreshCw,
  CloudUpload,
  CloudDownload,
  Unlink,
} from 'lucide-react';
import { GoogleSheetsConfig } from '../types/finance';
import { CODE_GS_SOURCE } from '../data/appsScriptCode';

interface AppsScriptModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: GoogleSheetsConfig;
  syncStatus: 'idle' | 'syncing' | 'error';
  syncError: string | null;
  onSaveConfig: (config: GoogleSheetsConfig) => void;
  onTestConnection: (url: string) => Promise<void>;
  onPushToSheet: () => Promise<void>;
  onPullFromSheet: () => Promise<void>;
  onDisconnect: () => void;
}

export const AppsScriptModal: React.FC<AppsScriptModalProps> = ({
  isOpen,
  onClose,
  config,
  syncStatus,
  syncError,
  onSaveConfig,
  onTestConnection,
  onPushToSheet,
  onPullFromSheet,
  onDisconnect,
}) => {
  const [urlInput, setUrlInput] = useState(config.scriptUrl);
  const [autoSync, setAutoSync] = useState(config.autoSync);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUrlInput(config.scriptUrl);
      setAutoSync(config.autoSync);
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(CODE_GS_SOURCE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadCode = () => {
    const blob = new Blob([CODE_GS_SOURCE], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Code.gs';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = urlInput.trim();
    if (!cleaned) return;
    onSaveConfig({
      ...config,
      scriptUrl: cleaned,
      autoSync,
    });
    await onTestConnection(cleaned);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-6 shadow-2xl space-y-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheets-modal-title"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-tertiary-container)] flex items-center justify-center text-[var(--accent-tertiary)]">
              <TableProperties className="w-5 h-5" />
            </div>
            <div>
              <h3 id="sheets-modal-title" className="font-display text-lg font-bold text-[var(--text-primary)]">
                Google Sheets Apps Script Sync (Code.gs)
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Store & sync all months, salary, category caps, expenses, loans, and savings directly in your Google Sheet
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Google Sheets setup"
            className="w-8 h-8 rounded-full bg-[var(--bg-surface-high)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 1: Connect Web App URL */}
        <form onSubmit={handleConnect} className="p-4 rounded-xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[var(--text-primary)]">
              Apps Script Web App URL
            </label>
            {config.scriptUrl && (
              <span className="text-[11px] font-semibold text-[var(--accent-tertiary)]">
                Connected{config.spreadsheetName ? `: ${config.spreadsheetName}` : ''}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="flex-1 h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-xs font-mono-tabular text-[var(--text-primary)] outline-none"
            />
            <button
              type="submit"
              disabled={syncStatus === 'syncing'}
              className="h-10 px-4 rounded-xl bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
              <span>{config.scriptUrl ? 'Save & Test' : 'Connect Sheet'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => {
                  const next = e.target.checked;
                  setAutoSync(next);
                  if (config.scriptUrl) {
                    onSaveConfig({ ...config, autoSync: next });
                  }
                }}
                className="rounded accent-[var(--accent-tertiary)]"
              />
              <span>Auto-sync to Google Sheet whenever I add or update values</span>
            </label>

            {config.scriptUrl && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={syncStatus === 'syncing'}
                  onClick={onPullFromSheet}
                  className="h-8 px-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-high)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  <span>Load from Sheet</span>
                </button>
                <button
                  type="button"
                  disabled={syncStatus === 'syncing'}
                  onClick={onPushToSheet}
                  className="h-8 px-3 rounded-lg bg-[var(--accent-tertiary)] text-[var(--text-on-tertiary)] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>Push All to Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={onDisconnect}
                  title="Disconnect Google Sheet"
                  className="h-8 px-2.5 rounded-lg text-xs text-[var(--accent-error)] hover:bg-[var(--accent-error-container)] flex items-center gap-1 cursor-pointer"
                >
                  <Unlink className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {syncError && (
            <div className="text-xs text-[var(--accent-error)] bg-[var(--accent-error-container)] px-3 py-2 rounded-lg">
              {syncError}
            </div>
          )}
        </form>

        {/* Step 2: Setup Instructions & Code.gs */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                How to Set Up Google Sheet Backend (Code.gs)
              </h4>
              <ol className="text-xs text-[var(--text-secondary)] list-decimal list-inside space-y-1 mt-1.5">
                <li>Open Google Sheets and create a new spreadsheet.</li>
                <li>Click <strong>Extensions &rarr; Apps Script</strong>, delete existing code, and paste <strong>Code.gs</strong> below.</li>
                <li>Click <strong>Deploy &rarr; New deployment &rarr; Web app</strong> (Execute as: <strong>Me</strong>, Who has access: <strong>Anyone</strong>).</li>
                <li>Copy the generated Web App URL and paste it above.</li>
              </ol>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-start">
              <button
                type="button"
                onClick={handleDownloadCode}
                className="h-9 px-3 rounded-xl bg-[var(--bg-surface-high)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Code.gs</span>
              </button>
              <button
                type="button"
                onClick={handleCopyCode}
                className="h-9 px-3 rounded-xl bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Code.gs'}</span>
              </button>
            </div>
          </div>

          <pre className="p-3.5 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-[11px] font-mono-tabular text-[var(--text-secondary)] overflow-x-auto max-h-56 leading-relaxed">
            {CODE_GS_SOURCE}
          </pre>
        </div>
      </div>
    </div>
  );
};
