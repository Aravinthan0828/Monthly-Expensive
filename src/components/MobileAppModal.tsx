import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Smartphone, Download, Copy, Check, ExternalLink } from 'lucide-react';

interface MobileAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallPWA: () => Promise<boolean>;
}

export const MobileAppModal: React.FC<MobileAppModalProps> = ({
  isOpen,
  onClose,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallPWA,
}) => {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const currentUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-6 shadow-2xl space-y-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-app-modal-title"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary-soft)] flex items-center justify-center text-[var(--accent-primary)]">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="mobile-app-modal-title" className="font-display text-lg font-bold text-[var(--text-primary)]">
                    Mobile App & Android APK
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Install RupeeFlow directly on Android, iOS, or package as an Android APK
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close mobile install modal"
                className="w-8 h-8 rounded-full bg-[var(--bg-surface-high)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Option 1: Direct 1-Tap Mobile App Install (PWA) */}
            <div className="p-4 rounded-xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  1. Instant Mobile App Install (Recommended)
                </span>
                <span className="text-[11px] font-semibold text-[var(--accent-tertiary)]">
                  Offline Ready
                </span>
              </div>

              {isInstalled ? (
                <div className="p-3 rounded-lg bg-[var(--accent-tertiary-container)] text-xs font-semibold text-[var(--accent-tertiary)]">
                  RupeeFlow is already installed on this device in standalone app mode.
                </div>
              ) : isInstallable ? (
                <button
                  type="button"
                  onClick={async () => {
                    await onInstallPWA();
                  }}
                  className="w-full h-11 rounded-xl bg-[var(--accent-tertiary)] text-[var(--text-on-tertiary)] text-xs font-bold flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Install RupeeFlow Mobile App Now</span>
                </button>
              ) : isIOS ? (
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  On iPhone / iPad Safari: tap the <strong>Share</strong> icon in the toolbar, then select{' '}
                  <strong>Add to Home Screen</strong> to install RupeeFlow as a full-screen mobile app.
                </p>
              ) : (
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Open this URL in <strong>Android Chrome</strong>, tap the browser menu (⋮), and tap{' '}
                  <strong>Install app</strong> or <strong>Add to Home screen</strong>. It installs as a full-screen app with offline support.
                </p>
              )}
            </div>

            {/* Option 2: Package as .APK using PWABuilder */}
            <div className="p-4 rounded-xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] space-y-3">
              <span className="text-xs font-bold text-[var(--text-primary)] block">
                2. Generate Signed Android .APK File
              </span>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Because a browser app cannot compile a signed Android binary locally, you can generate an installable{' '}
                <strong>.apk</strong> from this live PWA in under 1 minute using Microsoft PWABuilder:
              </p>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={currentUrl}
                  className="flex-1 h-9 px-3 rounded-lg bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs font-mono-tabular text-[var(--text-secondary)] outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="h-9 px-3 rounded-lg bg-[var(--bg-surface-high)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5 text-[var(--accent-tertiary)]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUrl ? 'Copied' : 'Copy URL'}</span>
                </button>
              </div>

              <ol className="text-xs text-[var(--text-secondary)] list-decimal list-inside space-y-1">
                <li>Copy the app URL above (use the Shared App URL for public access).</li>
                <li>
                  Open{' '}
                  <a
                    href="https://www.pwabuilder.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1"
                  >
                    <span>pwabuilder.com</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>{' '}
                  and paste the URL.
                </li>
                <li>Select <strong>Package for Stores &rarr; Android &rarr; Download APK</strong>.</li>
              </ol>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
