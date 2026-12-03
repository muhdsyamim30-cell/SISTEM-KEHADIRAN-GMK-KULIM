import React, { useCallback, useRef, useState } from 'react';
import {
  CalendarCheck,
  FileText,
  Home,
  LogOut,
  MapPin,
  Menu,
  Plus,
  Receipt,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { BayaranView } from './components/BayaranView';
import { ConfirmDialog, ToastBanner, ToastState } from './components/ConfirmDialog';
import { GelanggangModal } from './components/GelanggangModal';
import { JurulatihView } from './components/JurulatihView';
import { KehadiranView } from './components/KehadiranView';
import { LaporanView } from './components/LaporanView';
import { PesilatView } from './components/PesilatView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ReceiptModal } from './components/ReceiptModal';
import { OFFICIAL_LOGO_PATH, SplashScreen } from './components/SplashScreen';
import { TetapanView } from './components/TetapanView';
import { UtamaView } from './components/UtamaView';
import { useGelanggangStore } from './hooks/useGelanggangStore';
import { AppPage, Payment } from './types/silat';

interface ConfirmState {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
}

const NAV_ITEMS: {
  id: AppPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'utama', label: 'Utama', icon: Home },
  { id: 'kehadiran', label: 'Kehadiran', icon: CalendarCheck },
  { id: 'bayaran', label: 'Rekod Bayaran', icon: Receipt },
  { id: 'pesilat', label: 'Pesilat', icon: Users },
  { id: 'jurulatih', label: 'Gurulatih', icon: Shield },
  { id: 'laporan', label: 'Laporan', icon: FileText },
  { id: 'tetapan', label: 'Tetapan', icon: Settings },
];

export default function App() {
  const {
    root,
    gelanggangs,
    activeGelanggang,
    db,
    selectGelanggang,
    addGelanggang,
    renameGelanggang,
    deleteGelanggang,
    setActiveCoach,
    addCoach,
    updateCoach,
    deleteCoach,
    saveStudent,
    deleteStudent,
    saveAttendanceAndPayments,
    addPayment,
    deletePayment,
    updateSettings,
    importBackup,
    wipeData,
    getStudentName,
  } = useGelanggangStore();

  const [started, setStarted] = useState(false);
  const [page, setPage] = useState<AppPage>('utama');
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [gelanggangModalOpen, setGelanggangModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const notify = useCallback((message: string, isError = false) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    const id = Date.now();
    setToast({ id, message, type: isError ? 'error' : 'success' });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((cur) => (cur?.id === id ? null : cur));
    }, 3600);
  }, []);

  const requestConfirm = useCallback(
    (title: string, message: string, onConfirm: () => void) => {
      setConfirmState({ open: true, title, message, onConfirm });
    },
    []
  );

  const navigate = (nextPage: AppPage) => {
    setPage(nextPage);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const receiptStudent = receiptPayment
    ? db.students.find((s) => s.id === receiptPayment.studentId)
    : undefined;

  if (!started) {
    return (
      <SplashScreen
        gelanggangs={gelanggangs}
        activeGelanggangId={activeGelanggang.id}
        onSelectGelanggang={selectGelanggang}
        onAddGelanggang={addGelanggang}
        onStart={() => setStarted(true)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#171715] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#171715] text-white border-r border-[#2B2A24] sticky top-0 h-screen">
        <div className="px-5 py-4 border-b border-[#2B2A24] flex items-center gap-3">
          <img
            src={OFFICIAL_LOGO_PATH}
            alt="Logo PSSGM"
            className="w-10 h-10 object-contain rounded-xl bg-white p-0.5 border border-[#3B3932] shrink-0"
          />
          <div className="min-w-0">
            <span className="block text-sm font-extrabold tracking-tight text-white truncate">
              {activeGelanggang.name}
            </span>
            <span className="block text-[11px] text-[#D2C6A3] truncate">
              {activeGelanggang.branch || 'PSSGMK® Cawangan Kulim'}
            </span>
          </div>
        </div>

        {/* Gelanggang Switcher + Add Button */}
        <div className="px-3.5 py-3 border-b border-[#2B2A24] space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="sidebar-gelanggang"
              className="text-[11px] font-semibold text-[#B4B0A4]"
            >
              Pilihan Gelanggang
            </label>
            <button
              type="button"
              onClick={() => setGelanggangModalOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E6C77A] hover:underline cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Gelanggang</span>
            </button>
          </div>
          <select
            id="sidebar-gelanggang"
            value={activeGelanggang.id}
            onChange={(e) => selectGelanggang(e.target.value)}
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[#24231F] border border-[#3B3932] text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
          >
            {gelanggangs.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto" aria-label="Menu utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#C29A48] text-[#171715]'
                    : 'text-[#D6D4CC] hover:bg-[#24231F] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#2B2A24] space-y-2.5">
          <div>
            <label
              htmlFor="sidebar-coach"
              className="block text-[11px] font-semibold text-[#B4B0A4] mb-1.5"
            >
              Gurulatih Aktif
            </label>
            <select
              id="sidebar-coach"
              value={db.activeCoach}
              onChange={(e) => setActiveCoach(e.target.value)}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[#24231F] border border-[#3B3932] text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
            >
              {db.coaches.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <PWAInstallButton />
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="no-print lg:hidden bg-[#171715] text-white px-4 py-3 border-b border-[#2B2A24] flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={() => setGelanggangModalOpen(true)}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
        >
          <img
            src={OFFICIAL_LOGO_PATH}
            alt="Logo PSSGM"
            className="w-9 h-9 object-contain rounded-lg bg-white p-0.5 border border-[#3B3932] shrink-0"
          />
          <div className="min-w-0">
            <span className="block text-sm font-extrabold tracking-tight text-white truncate">
              {activeGelanggang.name}
            </span>
            <span className="block text-[11px] text-[#D2C6A3] truncate">
              {db.activeCoach} · Ketik tukar gelanggang
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setGelanggangModalOpen(true)}
            className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#262623] text-[#E6C77A] border border-[#3B3932] text-xs font-bold whitespace-nowrap cursor-pointer"
            aria-label="Tambah atau tukar gelanggang"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Gelanggang</span>
          </button>
          <PWAInstallButton compact />
        </div>
      </header>

      {/* Main Content Area */}
      <main
        className={`${
          receiptPayment ? 'no-print ' : ''
        }flex-1 min-w-0 pb-24 lg:pb-10`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          {page === 'utama' && (
            <UtamaView
              key={activeGelanggang.id}
              db={db}
              gelanggangs={gelanggangs}
              activeGelanggang={activeGelanggang}
              onSelectGelanggang={selectGelanggang}
              onOpenGelanggangModal={() => setGelanggangModalOpen(true)}
              getStudentName={getStudentName}
              onNavigate={navigate}
              onOpenReceipt={setReceiptPayment}
            />
          )}

          {page === 'kehadiran' && (
            <KehadiranView
              key={activeGelanggang.id}
              db={db}
              activeGelanggang={activeGelanggang}
              onSaveAttendance={saveAttendanceAndPayments}
              onQuickAddCoach={(name) => addCoach(name)}
              onNavigate={navigate}
              onNotify={(msg, isError) => notify(msg, isError)}
            />
          )}

          {page === 'bayaran' && (
            <BayaranView
              key={activeGelanggang.id}
              db={db}
              getStudentName={getStudentName}
              onAddPayment={addPayment}
              onDeletePayment={deletePayment}
              onOpenReceipt={setReceiptPayment}
              onNotify={notify}
              onRequestConfirm={requestConfirm}
            />
          )}

          {page === 'pesilat' && (
            <PesilatView
              key={activeGelanggang.id}
              db={db}
              onSaveStudent={saveStudent}
              onDeleteStudent={deleteStudent}
              onNotify={notify}
              onRequestConfirm={requestConfirm}
            />
          )}

          {page === 'jurulatih' && (
            <JurulatihView
              key={activeGelanggang.id}
              db={db}
              gelanggangs={gelanggangs}
              activeGelanggang={activeGelanggang}
              onAddGelanggang={addGelanggang}
              onAddCoach={addCoach}
              onUpdateCoach={updateCoach}
              onDeleteCoach={deleteCoach}
              onSelectActiveCoach={setActiveCoach}
              onNotify={notify}
              onRequestConfirm={requestConfirm}
            />
          )}

          {page === 'laporan' && (
            <LaporanView
              key={activeGelanggang.id}
              db={db}
              activeGelanggang={activeGelanggang}
              getStudentName={getStudentName}
              onNotify={notify}
            />
          )}

          {page === 'tetapan' && (
            <TetapanView
              key={activeGelanggang.id}
              root={root}
              db={db}
              activeGelanggang={activeGelanggang}
              onSelectGelanggang={selectGelanggang}
              onAddGelanggang={addGelanggang}
              onRenameGelanggang={renameGelanggang}
              onDeleteGelanggang={deleteGelanggang}
              onUpdateSettings={updateSettings}
              onImportBackup={importBackup}
              onWipeData={wipeData}
              onReturnToSplash={() => setStarted(false)}
              onNotify={notify}
              onRequestConfirm={requestConfirm}
            />
          )}
        </div>

        <footer className="no-print max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-6">
          <div className="border-t border-[#E5E3DC] pt-4 text-center text-xs text-[#6D6C65]">
            <p className="font-semibold text-[#4A4942]">
              Hak Milik PSSGMK® Cawangan Kulim
            </p>
            <p className="mt-0.5">
              Offline PWA · Simpanan tempatan pada peranti (IndexedDB &amp; LocalStorage)
            </p>
          </div>
        </footer>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E3DC] pb-safe"
        aria-label="Navigasi mudah alih"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {(
            [
              { id: 'utama', label: 'Utama', icon: Home },
              { id: 'kehadiran', label: 'Kehadiran', icon: CalendarCheck },
              { id: 'bayaran', label: 'Bayaran', icon: Receipt },
              { id: 'jurulatih', label: 'Gurulatih', icon: Shield },
            ] as {
              id: AppPage;
              label: string;
              icon: React.ComponentType<{ className?: string }>;
            }[]
          ).map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                  active ? 'text-[#967128]' : 'text-[#5E5D55]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`h-full flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
              page === 'pesilat' || page === 'laporan' || page === 'tetapan'
                ? 'text-[#967128]'
                : 'text-[#5E5D55]'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span>Menu</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Menu Bottom Sheet */}
      {mobileMenuOpen && (
        <div
          className="no-print lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white p-5 pb-8 border-t border-[#E5E3DC] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-[#D9D6CC] rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#171715]">Menu Aplikasi</h2>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5E5D55] hover:bg-[#F2F1EC]"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setGelanggangModalOpen(true);
                }}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl flex items-center justify-between gap-3 text-sm font-semibold border border-[#E5E3DC] bg-[#FAF9F6] text-[#171715] cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-[#967128]" />
                  <span>+ Pilihan Gelanggang ({activeGelanggang.name})</span>
                </span>
                <Plus className="w-4 h-4 text-[#967128]" />
              </button>

              <button
                type="button"
                onClick={() => navigate('pesilat')}
                className={`w-full min-h-[48px] px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-semibold border cursor-pointer ${
                  page === 'pesilat'
                    ? 'bg-[#FAF7EE] border-[#C29A48] text-[#171715]'
                    : 'bg-white border-[#E5E3DC] text-[#171715]'
                }`}
              >
                <Users className="w-5 h-5 text-[#967128]" />
                <span>Senarai &amp; Pendaftaran Pesilat</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('laporan')}
                className={`w-full min-h-[48px] px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-semibold border cursor-pointer ${
                  page === 'laporan'
                    ? 'bg-[#FAF7EE] border-[#C29A48] text-[#171715]'
                    : 'bg-white border-[#E5E3DC] text-[#171715]'
                }`}
              >
                <FileText className="w-5 h-5 text-[#967128]" />
                <span>Laporan Bulanan (PDF / CSV)</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('tetapan')}
                className={`w-full min-h-[48px] px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-semibold border cursor-pointer ${
                  page === 'tetapan'
                    ? 'bg-[#FAF7EE] border-[#C29A48] text-[#171715]'
                    : 'bg-white border-[#E5E3DC] text-[#171715]'
                }`}
              >
                <Settings className="w-5 h-5 text-[#967128]" />
                <span>Menu Tetapan &amp; Backup</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setStarted(false);
                }}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-semibold border border-[#E5E3DC] bg-white text-[#5E5D55] cursor-pointer"
              >
                <LogOut className="w-5 h-5 text-[#78766E]" />
                <span>Kembali ke Paparan Mula</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gelanggang Picker / Add Modal */}
      <GelanggangModal
        open={gelanggangModalOpen}
        gelanggangs={gelanggangs}
        activeGelanggangId={activeGelanggang.id}
        onClose={() => setGelanggangModalOpen(false)}
        onSelect={selectGelanggang}
        onAdd={addGelanggang}
        onRename={renameGelanggang}
        onDelete={deleteGelanggang}
        onNotify={notify}
      />

      {/* Official Receipt Print / PDF Modal */}
      <ReceiptModal
        payment={receiptPayment}
        student={receiptStudent}
        gelanggang={activeGelanggang}
        onClose={() => setReceiptPayment(null)}
      />

      {/* In-App Confirm Dialog */}
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        danger
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
        onConfirm={() => {
          const fn = confirmState.onConfirm;
          setConfirmState((s) => ({ ...s, open: false }));
          fn();
        }}
      />

      {/* Feedback Toast */}
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {/* Offline Status Banner */}
      <OfflineIndicator />
    </div>
  );
}
