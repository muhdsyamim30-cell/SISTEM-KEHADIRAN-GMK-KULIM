import React, { useState } from 'react';
import { ArrowRight, MapPin, Plus } from 'lucide-react';
import { GelanggangInfo } from '../types/silat';
import { PWAInstallButton } from './PWAInstallButton';

interface SplashScreenProps {
  gelanggangs: GelanggangInfo[];
  activeGelanggangId: string;
  onSelectGelanggang: (id: string) => void;
  onAddGelanggang: (name: string, branch?: string) => GelanggangInfo | null;
  onStart: () => void;
}

export const OFFICIAL_LOGO_PATH =
  '/assets/aistudio/WhatsApp_Image_2025-07-08_at_11.33.08_AM_835b3262.jpeg';

export const SplashScreen: React.FC<SplashScreenProps> = ({
  gelanggangs,
  activeGelanggangId,
  onSelectGelanggang,
  onAddGelanggang,
  onStart,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setErrorMsg('Sila masukkan nama gelanggang.');
      return;
    }
    const created = onAddGelanggang(trimmed);
    if (created) {
      setNewName('');
      setErrorMsg('');
      setShowAdd(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-[#111110] via-[#1F1E1A] to-[#111110] px-5 py-8 text-white overflow-y-auto"
      role="region"
      aria-label="Paparan Mula Aplikasi"
    >
      <div className="w-full max-w-md flex flex-col items-center text-center my-auto">
        <div className="rounded-3xl bg-white p-4 shadow-2xl border border-white/20">
          <img
            src={OFFICIAL_LOGO_PATH}
            alt="Logo Rasmi PSSGM"
            className="w-40 sm:w-48 h-auto max-h-56 object-contain mx-auto"
          />
        </div>

        <p className="mt-5 text-xs font-bold uppercase tracking-widest text-[#E6C77A]">
          PSSGMK® Cawangan Kulim
        </p>

        <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-snug text-balance">
          SISTEM PENGURUSAN GELANGGANG SILAT
        </h1>

        <p className="mt-1.5 text-sm text-[#D6D0BE]">
          Pilih gelanggang untuk membuka papan pemuka, kehadiran &amp; resit
        </p>

        {/* Gelanggang Picker Card */}
        <div className="mt-6 w-full max-w-sm rounded-2xl bg-[#1F1E1A]/90 border border-[#3B3932] p-4 text-left space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="splash-gelanggang"
              className="text-xs font-semibold text-[#E6C77A] flex items-center gap-1.5"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Pilihan Gelanggang</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setShowAdd((v) => !v);
                setErrorMsg('');
              }}
              className="text-xs font-semibold text-white hover:text-[#E6C77A] inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAdd ? 'Tutup' : 'Gelanggang Baharu'}</span>
            </button>
          </div>

          <select
            id="splash-gelanggang"
            value={activeGelanggangId}
            onChange={(e) => onSelectGelanggang(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#121210] border border-[#454238] text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
          >
            {gelanggangs.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          {showAdd && (
            <form onSubmit={handleAdd} className="pt-2 border-t border-[#32302A] space-y-2">
              <label
                htmlFor="splash-new-gelanggang"
                className="block text-xs font-medium text-[#D6D0BE]"
              >
                Masukkan Nama Gelanggang Baharu
              </label>
              <div className="flex gap-2">
                <input
                  id="splash-new-gelanggang"
                  type="text"
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="Contoh: Gelanggang Taman Selasih"
                  className="flex-1 min-w-0 min-h-[42px] px-3 py-2 rounded-xl bg-[#121210] border border-[#454238] text-sm text-white placeholder-[#7D796E] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#C29A48] text-[#171715] text-xs font-bold hover:bg-[#D2AB59] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Tambah
                </button>
              </div>
              {errorMsg && (
                <p className="text-xs text-red-400">{errorMsg}</p>
              )}
            </form>
          )}
        </div>

        <div className="mt-5 w-full max-w-sm flex flex-col gap-3">
          <button
            type="button"
            onClick={onStart}
            className="w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#C29A48] text-[#171715] text-base font-extrabold tracking-wide shadow-lg hover:bg-[#D2AB59] active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span>MULA</span>
            <ArrowRight className="w-5 h-5" />
          </button>

          <PWAInstallButton />
        </div>

        <p className="mt-5 text-xs text-[#9C9788]">
          Hak Milik PSSGMK® Cawangan Kulim · Offline &amp; simpanan peranti
        </p>
      </div>
    </div>
  );
};
