import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C29A48] ${
          compact
            ? 'min-h-[40px] px-3 py-2 text-xs bg-[#262623] text-[#E6C77A] border border-[#3B3932] hover:bg-[#32312C]'
            : 'w-full min-h-[44px] px-4 py-2.5 text-sm bg-[#262623] text-[#E6C77A] border border-[#3B3932] hover:bg-[#32312C]'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{compact ? 'Pasang' : 'Pasang Aplikasi'}</span>
      </button>

      {showGuide && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 border border-[#E5E3DC] shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/icon-192.png"
                  alt="Ikon Home Screen PSSGMK Cawangan Kulim"
                  className="w-12 h-12 object-contain rounded-xl bg-white border border-[#E5E3DC] shrink-0"
                />
                <div>
                  <h3 id="pwa-guide-title" className="text-base font-bold text-[#171715]">
                    Pasang ke Skrin Utama
                  </h3>
                  <p className="text-xs text-[#6D6C65]">
                    Ikon SPGS GMK KULIM · Guna secara offline
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#6D6C65] hover:bg-[#F2F1EC] hover:text-[#171715]"
                aria-label="Tutup panduan pasang"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-[#35342F] leading-relaxed">
                <li className="flex gap-2.5">
                  <span className="font-mono font-semibold text-[#967128]">1.</span>
                  <span>
                    Tekan butang <strong>Kongsi (Share)</strong> pada bar bawah Safari.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-mono font-semibold text-[#967128]">2.</span>
                  <span>
                    Skrol ke bawah dan pilih <strong>Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-mono font-semibold text-[#967128]">3.</span>
                  <span>
                    Tekan <strong>Add</strong> — ikon PSSGMK akan muncul di skrin utama telefon.
                  </span>
                </li>
              </ol>
            ) : (
              <div className="mt-4 space-y-2.5 text-sm text-[#35342F] leading-relaxed">
                <div className="flex items-start gap-2.5">
                  <Smartphone className="w-4 h-4 mt-1 text-[#967128] shrink-0" />
                  <p>
                    Untuk memasang aplikasi di Android atau komputer, buka menu pelayar (ikon <strong>⋮</strong> di penjuru kanan atas Chrome/Edge) dan pilih <strong>Install app</strong> atau <strong>Add to Home screen</strong>.
                  </p>
                </div>
                <p className="text-xs text-[#6D6C65]">
                  Selepas dipasang, aplikasi ini berfungsi sepenuhnya tanpa sambungan internet dan menyimpan semua data terus di dalam telefon anda.
                </p>
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] px-5 py-2 rounded-lg bg-[#171715] text-white text-sm font-semibold hover:bg-[#2C2B27]"
              >
                Faham
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="no-print fixed bottom-20 lg:bottom-5 left-4 z-40 flex items-center gap-2 rounded-lg bg-[#171715] px-3.5 py-2 text-xs font-medium text-[#E6C77A] border border-[#3B3932] shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Mod Luar Talian · Data disimpan pada peranti</span>
    </div>
  );
};
