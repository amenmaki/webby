import { useEffect, useState } from 'react';
import { BookmarkPlus, Check, Copy, Download, X } from 'lucide-react';
import type { StoreAppItem } from '../types/store';
import { formatBytes } from '../utils/fileCodec';

interface AppDetailModalProps {
  app: StoreAppItem | null;
  isSignedIn: boolean;
  isDownloading: boolean;
  isSavingVault: boolean;
  onClose: () => void;
  onDownload: (app: StoreAppItem) => void;
  onSaveToVault: (app: StoreAppItem) => void;
}

export function AppDetailModal({
  app,
  isSignedIn,
  isDownloading,
  isSavingVault,
  onClose,
  onDownload,
  onSaveToVault,
}: AppDetailModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!app) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [app, onClose]);

  if (!app) return null;

  const handleCopyHash = async () => {
    try {
      await navigator.clipboard.writeText(app.sha256);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-detail-title"
    >
      <div
        className="w-full max-w-2xl bg-white border border-black/15 rounded-lg overflow-hidden shadow-xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-black/10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
              <span>{app.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">v{app.version}</span>
              <span aria-hidden="true">·</span>
              <span>by {app.authorName}</span>
            </div>
            <h2
              id="app-detail-title"
              className="mt-1 font-display text-2xl font-bold text-[#111315] tracking-tight"
            >
              {app.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="p-2 text-[#6B7280] hover:text-[#111315] rounded-md hover:bg-[#F7F7F5] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <p className="text-[15px] leading-relaxed text-[#374151] whitespace-pre-line">
            {app.description}
          </p>

          <div className="bg-[#F7F7F5] border border-black/8 rounded-md p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-xs text-[#6B7280]">Package File</div>
                <div className="mt-0.5 font-mono text-xs font-medium text-[#111315] truncate">
                  {app.fileName}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">File Size</div>
                <div className="mt-0.5 font-mono text-xs font-medium text-[#111315] tabular-nums">
                  {formatBytes(app.sizeBytes)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">Downloads</div>
                <div className="mt-0.5 font-mono text-xs font-medium text-[#111315] tabular-nums">
                  {app.downloadCount.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-black/8 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-[#6B7280]">SHA-256 Checksum</div>
                <div className="mt-0.5 font-mono text-xs text-[#111315] truncate">
                  {app.sha256}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyHash}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111315] bg-white border border-black/15 rounded-md hover:bg-[#EFEFEA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Hash'}
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-[#F7F7F5] border-t border-black/10 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSaveToVault(app)}
            disabled={isSavingVault}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#111315] bg-white border border-black/15 rounded-md hover:bg-[#EFEFEA] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookmarkPlus className="w-4 h-4" />
            {isSavingVault
              ? 'Saving...'
              : isSignedIn
                ? 'Save to Vault'
                : 'Sign In to Save'}
          </button>

          <button
            type="button"
            onClick={() => onDownload(app)}
            disabled={isDownloading}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {isDownloading ? 'Downloading...' : 'Download App'}
          </button>
        </div>
      </div>
    </div>
  );
}
