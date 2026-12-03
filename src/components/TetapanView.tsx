import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileSpreadsheet,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  GelanggangDB,
  GelanggangInfo,
  GelanggangRootDB,
  todayISO,
} from '../types/silat';
import {
  buildRootAttendanceRows,
  downloadAttendanceCSV,
  downloadAttendanceExcel,
} from '../utils/exportAttendance';
import { PWAInstallButton } from './PWAInstallButton';

interface TetapanViewProps {
  root: GelanggangRootDB;
  db: GelanggangDB;
  activeGelanggang: GelanggangInfo;
  onSelectGelanggang: (id: string) => void;
  onAddGelanggang: (name: string, branch?: string) => GelanggangInfo | null;
  onRenameGelanggang: (id: string, name: string, branch?: string) => void;
  onDeleteGelanggang: (id: string) => void;
  onUpdateSettings: (classFee: number, annualFee: number) => void;
  onImportBackup: (rawJson: string) => boolean;
  onWipeData: () => void;
  onReturnToSplash: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
  onRequestConfirm: (
    title: string,
    message: string,
    onConfirm: () => void
  ) => void;
}

export const TetapanView: React.FC<TetapanViewProps> = ({
  root,
  db,
  activeGelanggang,
  onSelectGelanggang,
  onAddGelanggang,
  onRenameGelanggang,
  onDeleteGelanggang,
  onUpdateSettings,
  onImportBackup,
  onWipeData,
  onReturnToSplash,
  onNotify,
  onRequestConfirm,
}) => {
  const [classFeeInput, setClassFeeInput] = useState(
    String(db.settings.classFee)
  );
  const [annualFeeInput, setAnnualFeeInput] = useState(
    String(db.settings.annualFee)
  );

  // Sync fee inputs when switching gelanggang
  useEffect(() => {
    setClassFeeInput(String(db.settings.classFee));
    setAnnualFeeInput(String(db.settings.annualFee));
  }, [activeGelanggang.id, db.settings.classFee, db.settings.annualFee]);

  // Gelanggang add/edit form
  const [gName, setGName] = useState('');
  const [gBranch, setGBranch] = useState('PSSGMK® Cawangan Kulim');
  const [editingGId, setEditingGId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetGelanggangForm = () => {
    setEditingGId(null);
    setGName('');
    setGBranch('PSSGMK® Cawangan Kulim');
  };

  const handleSaveGelanggang = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = gName.trim();
    if (!trimmed) {
      onNotify('Sila masukkan nama gelanggang.', true);
      return;
    }

    if (editingGId) {
      onRenameGelanggang(editingGId, trimmed, gBranch);
      onNotify(`Maklumat gelanggang "${trimmed}" dikemas kini.`);
      resetGelanggangForm();
      return;
    }

    const exists = root.gelanggangs.some(
      (g) => g.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      onNotify(`Gelanggang "${trimmed}" sudah wujud.`, true);
      return;
    }

    onAddGelanggang(trimmed, gBranch);
    onNotify(`Gelanggang "${trimmed}" ditambah dan dipilih.`);
    resetGelanggangForm();
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(Number(classFeeInput), Number(annualFeeInput));
    onNotify(`Tetapan yuran untuk ${activeGelanggang.name} disimpan.`);
  };

  const handleExportBackup = () => {
    const filename = `backup-gelanggang-pssgmk-${todayISO()}.json`;
    const blob = new Blob([JSON.stringify(root, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Backup JSON (${filename}) berjaya dimuat turun.`);
  };

  const handleExportAttendanceBackup = (format: 'csv' | 'excel') => {
    const rows = buildRootAttendanceRows(root);
    if (rows.length === 0) {
      onNotify('Tiada rekod kehadiran disimpan untuk dieksport.', true);
      return;
    }
    if (format === 'csv') {
      downloadAttendanceCSV(rows, 'backup-kehadiran-pssgmk');
      onNotify(`Backup kehadiran CSV (${rows.length} baris) berjaya dimuat turun.`);
    } else {
      downloadAttendanceExcel(
        rows,
        'Salinan Sandaran Rekod Kehadiran · PSSGMK® Cawangan Kulim',
        'backup-kehadiran-pssgmk'
      );
      onNotify(`Backup kehadiran Excel (${rows.length} baris) berjaya dimuat turun.`);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    e.target.value = '';

    onRequestConfirm(
      'Pulihkan Backup Data?',
      `Import fail "${file.name}" akan memulihkan data gelanggang, pesilat, kehadiran, gurulatih dan bayaran pada telefon ini.`,
      () => {
        const ok = onImportBackup(text);
        if (ok) {
          onNotify('Data berjaya dipulihkan daripada fail backup.');
        } else {
          onNotify('Fail backup JSON tidak sah atau rosak.', true);
        }
      }
    );
  };

  const handleWipeAll = () => {
    onRequestConfirm(
      'Padam Semua Data?',
      'AMARAN: Semua gelanggang, senarai pesilat, kehadiran, gurulatih dan transaksi pada peranti ini akan dipadamkan secara kekal. Pastikan anda telah memuat turun backup terlebih dahulu.',
      () => {
        onWipeData();
        onNotify('Semua data setempat telah dipadamkan.');
      }
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#967128]">
          Konfigurasi Aplikasi &amp; Data
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171715]">
          Menu Tetapan
        </h1>
        <p className="mt-1 text-sm text-[#5E5D55]">
          Urus pilihan gelanggang, tetapan kadar yuran, pemasangan aplikasi serta backup dan restore data.
        </p>
      </div>

      {/* Section 1: Pilihan & Tambah Gelanggang */}
      <section className="rounded-2xl bg-white border border-[#E5E3DC] p-5 space-y-5">
        <div>
          <h2 className="text-base font-bold text-[#171715]">
            Pilihan Gelanggang
          </h2>
          <p className="mt-0.5 text-xs text-[#6D6C65]">
            Setiap gelanggang mempunyai papan pemuka, pesilat, kehadiran dan rekod bayaran tersendiri.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 divide-y divide-[#ECEAE2] rounded-xl border border-[#E5E3DC] overflow-hidden">
            {root.gelanggangs.map((g) => {
              const isActive = g.id === activeGelanggang.id;
              return (
                <div
                  key={g.id}
                  className={`px-4 py-3.5 flex items-center justify-between gap-3 ${
                    isActive ? 'bg-[#FAF7EE]' : 'bg-white hover:bg-[#FAF9F6]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectGelanggang(g.id);
                      onNotify(`Beralih ke ${g.name}.`);
                    }}
                    className="min-w-0 flex-1 text-left flex items-center gap-3 cursor-pointer"
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-[#C29A48] text-[#171715]'
                          : 'bg-[#F2F1EC] text-[#5E5D55]'
                      }`}
                    >
                      {isActive ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <MapPin className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="block text-sm font-bold text-[#171715] truncate">
                        {g.name}
                      </span>
                      <span className="block text-xs text-[#6D6C65] truncate">
                        {g.branch || 'PSSGMK® Cawangan Kulim'}
                        {isActive ? ' · Aktif Semasa' : ''}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGId(g.id);
                        setGName(g.name);
                        setGBranch(g.branch || 'PSSGMK® Cawangan Kulim');
                      }}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#E5E3DC] bg-white text-[#5E5D55] hover:text-[#171715] hover:bg-[#F5F4EF] cursor-pointer"
                      aria-label={`Edit ${g.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {root.gelanggangs.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onRequestConfirm(
                            'Padam Gelanggang?',
                            `Padam "${g.name}" beserta semua rekod pesilat dan bayaran di dalamnya?`,
                            () => {
                              onDeleteGelanggang(g.id);
                              if (editingGId === g.id) resetGelanggangForm();
                              onNotify(`Gelanggang "${g.name}" dipadam.`);
                            }
                          )
                        }
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#E5E3DC] bg-white text-[#78766E] hover:text-[#B91C1C] hover:bg-red-50 hover:border-red-200 cursor-pointer"
                        aria-label={`Padam ${g.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleSaveGelanggang}
            className="lg:col-span-5 rounded-xl bg-[#FAF9F6] border border-[#E5E3DC] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#171715]">
                {editingGId
                  ? 'Kemas Kini Gelanggang'
                  : '+ Pilihan Gelanggang Baharu'}
              </h3>
              <Plus className="w-4 h-4 text-[#967128]" />
            </div>

            <div>
              <label
                htmlFor="set-gelanggang-name"
                className="block text-xs font-semibold text-[#4A4942] mb-1"
              >
                Nama Gelanggang
              </label>
              <input
                id="set-gelanggang-name"
                type="text"
                value={gName}
                onChange={(e) => setGName(e.target.value)}
                placeholder="Contoh: Gelanggang Taman Selasih"
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              />
            </div>

            <div>
              <label
                htmlFor="set-gelanggang-branch"
                className="block text-xs font-semibold text-[#4A4942] mb-1"
              >
                Cawangan / Lokasi (Pilihan)
              </label>
              <input
                id="set-gelanggang-branch"
                type="text"
                value={gBranch}
                onChange={(e) => setGBranch(e.target.value)}
                placeholder="PSSGMK® Cawangan Kulim"
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 min-h-[42px] px-4 py-2 rounded-lg bg-[#171715] text-white text-sm font-semibold hover:bg-[#2C2B27] cursor-pointer"
              >
                {editingGId ? 'Simpan Perubahan' : 'Tambah Gelanggang'}
              </button>
              {editingGId && (
                <button
                  type="button"
                  onClick={resetGelanggangForm}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-[#DDDAD0] bg-white text-sm font-semibold text-[#4A4942] hover:bg-[#F5F4EF] cursor-pointer"
                >
                  Batal
                </button>
              )}
            </div>
          </form>
        </div>
      </section>

      {/* Section 2: Fee Settings & Backup/Restore */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl bg-white border border-[#E5E3DC] p-5 space-y-4"
        >
          <div>
            <h2 className="text-base font-bold text-[#171715]">
              Tetapan Yuran ({activeGelanggang.name})
            </h2>
            <p className="mt-0.5 text-xs text-[#6D6C65]">
              Kadar lalai ini digunakan apabila menanda kotak Bayar di menu Kehadiran.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="fee-class"
                className="block text-xs font-semibold text-[#4A4942] mb-1.5"
              >
                Bayaran Harian / Kelas (RM)
              </label>
              <input
                id="fee-class"
                type="number"
                step="0.01"
                min="0"
                value={classFeeInput}
                onChange={(e) => setClassFeeInput(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white font-mono text-sm font-bold text-[#171715] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              />
            </div>

            <div>
              <label
                htmlFor="fee-annual"
                className="block text-xs font-semibold text-[#4A4942] mb-1.5"
              >
                Yuran Tahunan (RM)
              </label>
              <input
                id="fee-annual"
                type="number"
                step="0.01"
                min="0"
                value={annualFeeInput}
                onChange={(e) => setAnnualFeeInput(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white font-mono text-sm font-bold text-[#171715] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#171715] text-white text-sm font-semibold hover:bg-[#2C2B27] cursor-pointer"
          >
            <Save className="w-4 h-4 text-[#E6C77A]" />
            <span>Simpan Tetapan Yuran</span>
          </button>
        </form>

        <div className="rounded-2xl bg-white border border-[#E5E3DC] p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#171715]">
              Backup &amp; Restore Data
            </h2>
            <p className="mt-0.5 text-xs text-[#6D6C65] leading-relaxed">
              Aplikasi percuma &amp; offline sepenuhnya — semua data disimpan secara tempatan dalam peranti (IndexedDB &amp; LocalStorage). Muat turun salinan JSON, CSV atau Excel secara berkala.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportBackup}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C29A48] text-[#171715] text-sm font-bold hover:bg-[#B28B3A] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Backup Penuh (JSON)</span>
            </button>

            <button
              type="button"
              onClick={() => handleExportAttendanceBackup('csv')}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDDAD0] bg-white text-sm font-semibold text-[#171715] hover:bg-[#F5F4EF] cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#967128]" />
              <span>Kehadiran (CSV)</span>
            </button>

            <button
              type="button"
              onClick={() => handleExportAttendanceBackup('excel')}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDDAD0] bg-white text-sm font-semibold text-[#15803D] hover:bg-emerald-50 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#15803D]" />
              <span>Kehadiran (Excel)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDDAD0] bg-white text-sm font-semibold text-[#171715] hover:bg-[#F5F4EF] cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Restore Backup JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div className="pt-3 border-t border-[#ECEAE2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#6D6C65]">
              Menyokong fail backup v1 dan v2.
            </p>
            <button
              type="button"
              onClick={handleWipeAll}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-[#B91C1C] hover:bg-red-100 self-start sm:self-auto cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Padam Semua Data</span>
            </button>
          </div>
        </div>
      </div>

      {/* Section 3: App Install, Return to Mula & Offline Info */}
      <div className="rounded-2xl bg-white border border-[#E5E3DC] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="/icon-192.png"
            alt="Ikon Home Screen PSSGMK Cawangan Kulim"
            className="w-11 h-11 object-contain rounded-xl bg-white border border-[#E5E3DC] shrink-0"
          />
          <div>
            <p className="text-sm font-bold text-[#171715]">
              {activeGelanggang.name} · {activeGelanggang.branch || 'PSSGMK® Cawangan Kulim'}
            </p>
            <p className="text-xs text-[#6D6C65]">
              Offline PWA · Percuma tanpa yuran langganan · Ikon PSSGMK Home Screen
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="w-auto">
            <PWAInstallButton compact />
          </div>
          <button
            type="button"
            onClick={onReturnToSplash}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DDDAD0] bg-white text-xs font-semibold text-[#171715] hover:bg-[#F5F4EF] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Paparan Mula</span>
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DDDAD0] bg-white text-xs font-semibold text-[#171715] hover:bg-[#F5F4EF] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Muat Semula</span>
          </button>
        </div>
      </div>
    </div>
  );
};
