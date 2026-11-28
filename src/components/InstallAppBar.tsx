import React, { useState } from 'react';
import { Download, Monitor, Smartphone, X, CheckCircle2, WifiOff } from 'lucide-react';
import { usePWAInstall, useOnlineStatus, type DevicePlatform } from '../hooks/usePWAInstall';

interface InstallModalProps {
  open: boolean;
  onClose: () => void;
  platform: DevicePlatform;
  isInstallable: boolean;
  onNativeInstall: () => Promise<boolean>;
}

export const InstallGuideModal: React.FC<InstallModalProps> = ({
  open,
  onClose,
  platform,
  isInstallable,
  onNativeInstall,
}) => {
  const [selectedTab, setSelectedTab] = useState<'android' | 'desktop' | 'ios'>(
    platform === 'ios' ? 'ios' : platform === 'android' ? 'android' : 'desktop'
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
    >
      <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 id="install-modal-title" className="text-lg font-semibold text-slate-900 dark:text-white">
              Install Atelier BIM App
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Native standalone workspace for Android phones, tablets, and Windows/Mac PCs
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close install instructions"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {isInstallable && (
            <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex items-center justify-between gap-4">
              <div className="text-sm text-blue-950 dark:text-blue-100">
                <p className="font-semibold">Ready for 1-Click Install</p>
                <p className="text-xs text-blue-800 dark:text-blue-300 mt-0.5">
                  Your browser supports direct standalone installation.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ok = await onNativeInstall();
                  if (ok) onClose();
                }}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors"
              >
                Install Now
              </button>
            </div>
          )}

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setSelectedTab('android')}
              className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                selectedTab === 'android'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Android
            </button>
            <button
              type="button"
              onClick={() => setSelectedTab('desktop')}
              className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                selectedTab === 'desktop'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Windows / Mac PC
            </button>
            <button
              type="button"
              onClick={() => setSelectedTab('ios')}
              className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                selectedTab === 'ios'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              iPad / iPhone
            </button>
          </div>

          {selectedTab === 'android' && (
            <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-xs font-mono flex items-center justify-center shrink-0">1</span>
                <span>Open this studio in <strong>Google Chrome</strong> or <strong>Samsung Internet</strong> on your Android device.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-xs font-mono flex items-center justify-center shrink-0">2</span>
                <span>Tap the <strong>More (⋮)</strong> menu in the top-right corner and select <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-xs font-mono flex items-center justify-center shrink-0">3</span>
                <span>Launch Atelier BIM full-screen from your Android launcher with offline cached floor plans and touch 3D orbit.</span>
              </li>
            </ol>
          )}

          {selectedTab === 'desktop' && (
            <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-xs font-mono flex items-center justify-center shrink-0">1</span>
                <span>In <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong> on Windows, macOS, or Linux, click the <strong>Install icon</strong> in the right side of the address bar.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-xs font-mono flex items-center justify-center shrink-0">2</span>
                <span>Confirm <strong>Install</strong> to add Atelier BIM to your Desktop, Start Menu, or macOS Applications Dock.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-xs font-mono flex items-center justify-center shrink-0">3</span>
                <span>Runs in a dedicated frameless workstation window alongside Revit, AutoCAD, and Rhino.</span>
              </li>
            </ol>
          )}

          {selectedTab === 'ios' && (
            <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-xs font-mono flex items-center justify-center shrink-0">1</span>
                <span>Open Atelier BIM in <strong>Safari</strong> on iPhone or iPad.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-xs font-mono flex items-center justify-center shrink-0">2</span>
                <span>Tap the <strong>Share</strong> button, scroll down, and tap <strong>Add to Home Screen</strong>.</span>
              </li>
            </ol>
          )}

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Offline BIM plan cache active
            </span>
            <span>Android &amp; PC PWA</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BottomInstallFooter: React.FC = () => {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [guideOpen, setGuideOpen] = useState(false);

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) setGuideOpen(true);
    } else {
      setGuideOpen(true);
    }
  };

  return (
    <>
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-200 px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3 pb-safe">
        <div className="flex items-center gap-3 text-xs text-slate-300">
          {!isOnline && (
            <span className="inline-flex items-center gap-1.5 text-amber-400 font-medium">
              <WifiOff className="w-3.5 h-3.5" />
              Offline Mode
            </span>
          )}
          <span className="inline-flex items-center gap-2">
            <Monitor className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-medium text-white">PC Workstation</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-medium text-white">Android Touch Ready</span>
          </span>
          <span className="hidden lg:inline text-slate-400">
            Revit · AutoCAD · 3ds Max · Rhino · ArchiCAD · SketchUp · V-Ray · Lumion
          </span>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {isInstalled ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 px-3 py-2">
              <CheckCircle2 className="w-4 h-4" />
              Installed Standalone App
            </span>
          ) : (
            <button
              type="button"
              onClick={handleInstallClick}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Install App (PC &amp; Android)</span>
            </button>
          )}
        </div>
      </footer>

      <InstallGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        platform={platform}
        isInstallable={isInstallable}
        onNativeInstall={install}
      />
    </>
  );
};
