import React from 'react';
import {
  ArrowRight,
  CalendarCheck,
  FileText,
  MapPin,
  Plus,
  Receipt,
  Settings,
  UserPlus,
} from 'lucide-react';
import {
  AppPage,
  formatDateMY,
  formatRM,
  GelanggangDB,
  GelanggangInfo,
  Payment,
  paymentTypeLabel,
  todayISO,
} from '../types/silat';

interface UtamaViewProps {
  db: GelanggangDB;
  gelanggangs: GelanggangInfo[];
  activeGelanggang: GelanggangInfo;
  onSelectGelanggang: (id: string) => void;
  onOpenGelanggangModal: () => void;
  getStudentName: (id: string) => string;
  onNavigate: (page: AppPage) => void;
  onOpenReceipt: (payment: Payment) => void;
}

export const UtamaView: React.FC<UtamaViewProps> = ({
  db,
  gelanggangs,
  activeGelanggang,
  onSelectGelanggang,
  onOpenGelanggangModal,
  getStudentName,
  onNavigate,
  onOpenReceipt,
}) => {
  const today = todayISO();
  const currentMonth = today.slice(0, 7);

  const activeStudents = db.students.filter((s) => s.active !== 'no');
  const todaySession = db.attendance.find((a) => a.date === today);
  const todayPresentCount = todaySession
    ? todaySession.records.filter((r) => r.status === 'Hadir').length
    : 0;

  const todayCollection = db.payments
    .filter((p) => p.date === today)
    .reduce((sum, p) => sum + p.amount, 0);

  const monthCollection = db.payments
    .filter((p) => p.date.startsWith(currentMonth))
    .reduce((sum, p) => sum + p.amount, 0);

  // Unpaid class balance: present attendance records without a matching class payment on that date
  const unpaidClassDue = db.attendance.reduce((total, session) => {
    const unpaidInSession = session.records.filter((rec) => {
      if (rec.status !== 'Hadir') return false;
      if (rec.paid && (rec.amount ?? 0) > 0) return false;
      const hasClassPayment = db.payments.some(
        (p) =>
          p.type === 'class' &&
          p.studentId === rec.studentId &&
          (p.sourceAttendanceDate === session.date ||
            p.date === session.date ||
            p.note === `Kelas ${session.date}`)
      );
      return !hasClassPayment;
    }).length;
    return total + unpaidInSession * db.settings.classFee;
  }, 0);

  const recentPayments = [...db.payments].slice(-6).reverse();

  return (
    <div className="space-y-6">
      {/* Gelanggang Switcher Bar on Dashboard */}
      <div className="rounded-2xl bg-white border border-[#E5E3DC] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#FAF7EE] border border-[#EAE1C9] flex items-center justify-center text-[#967128] shrink-0">
            <MapPin className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold text-[#6D6C65]">
              Gelanggang Aktif
            </span>
            <select
              aria-label="Pilih gelanggang untuk dashboard"
              value={activeGelanggang.id}
              onChange={(e) => onSelectGelanggang(e.target.value)}
              className="mt-0.5 w-full sm:w-auto font-bold text-sm text-[#171715] bg-transparent focus:outline-none cursor-pointer"
            >
              {gelanggangs.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenGelanggangModal}
          className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DDDAD0] bg-[#FAF9F6] text-xs font-bold text-[#171715] hover:bg-[#F0EFE9] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-[#967128]" />
          <span>Pilihan Gelanggang</span>
        </button>
      </div>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#967128]">
            {activeGelanggang.branch || 'PSSGMK® Cawangan Kulim'} · {activeGelanggang.name}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171715]">
            Dashboard {activeGelanggang.name}
          </h1>
          <p className="mt-1 text-sm text-[#5E5D55]">
            Data disimpan terus pada telefon ini · Gurulatih aktif:{' '}
            <span className="font-semibold text-[#171715]">{db.activeCoach}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('kehadiran')}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#171715] text-white text-sm font-semibold hover:bg-[#2B2A25] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <CalendarCheck className="w-4 h-4 text-[#E6C77A]" />
          <span>Rekod Kehadiran & Bayaran</span>
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white border border-[#E5E3DC] p-4 sm:p-5">
          <span className="text-xs font-medium text-[#6D6C65]">Pesilat Aktif</span>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-[#171715] tabular-nums">
            {activeStudents.length}
          </div>
          <p className="mt-1 text-xs text-[#6D6C65] tabular-nums">
            Hadir hari ini: {todayPresentCount}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#E5E3DC] p-4 sm:p-5">
          <span className="text-xs font-medium text-[#6D6C65]">Kutipan Hari Ini</span>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-[#15803D] tabular-nums">
            {formatRM(todayCollection)}
          </div>
          <p className="mt-1 text-xs text-[#6D6C65] tabular-nums">
            {formatDateMY(today)}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#E5E3DC] p-4 sm:p-5">
          <span className="text-xs font-medium text-[#6D6C65]">Kutipan Bulan Ini</span>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-[#171715] tabular-nums">
            {formatRM(monthCollection)}
          </div>
          <p className="mt-1 text-xs text-[#6D6C65]">
            Yuran kelas & tahunan
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#E5E3DC] p-4 sm:p-5">
          <span className="text-xs font-medium text-[#6D6C65]">Tunggakan Kelas</span>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-[#B45309] tabular-nums">
            {formatRM(unpaidClassDue)}
          </div>
          <p className="mt-1 text-xs text-[#6D6C65]">
            Hadir belum bayar kelas
          </p>
        </div>
      </div>

      {/* Two-Column Split: Quick Actions + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-4 rounded-2xl bg-white border border-[#E5E3DC] p-5">
          <h2 className="text-base font-bold text-[#171715]">Tindakan Pantas</h2>
          <p className="mt-0.5 text-xs text-[#6D6C65]">
            Akses terus ke menu utama gelanggang.
          </p>

          <div className="mt-4 divide-y divide-[#ECEAE2]">
            <button
              type="button"
              onClick={() => onNavigate('kehadiran')}
              className="w-full min-h-[52px] py-3 flex items-center justify-between gap-3 text-left hover:text-[#967128] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[#171715]">
                <CalendarCheck className="w-4 h-4 text-[#967128] shrink-0" />
                <span>Kehadiran & Bayaran Harian</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#8C8A80] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('bayaran')}
              className="w-full min-h-[52px] py-3 flex items-center justify-between gap-3 text-left hover:text-[#967128] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[#171715]">
                <Receipt className="w-4 h-4 text-[#967128] shrink-0" />
                <span>Rekod Bayaran & Jana Resit</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#8C8A80] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('pesilat')}
              className="w-full min-h-[52px] py-3 flex items-center justify-between gap-3 text-left hover:text-[#967128] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[#171715]">
                <UserPlus className="w-4 h-4 text-[#967128] shrink-0" />
                <span>Daftar / Kemas Kini Pesilat</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#8C8A80] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('laporan')}
              className="w-full min-h-[52px] py-3 flex items-center justify-between gap-3 text-left hover:text-[#967128] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[#171715]">
                <FileText className="w-4 h-4 text-[#967128] shrink-0" />
                <span>Laporan Bulanan (PDF / CSV)</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#8C8A80] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('tetapan')}
              className="w-full min-h-[52px] py-3 flex items-center justify-between gap-3 text-left hover:text-[#967128] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[#171715]">
                <Settings className="w-4 h-4 text-[#967128] shrink-0" />
                <span>Tetapan, Gelanggang &amp; Backup</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#8C8A80] shrink-0" />
            </button>
          </div>
        </section>

        <section className="lg:col-span-8 rounded-2xl bg-white border border-[#E5E3DC] p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#171715]">Transaksi Terkini</h2>
              <p className="mt-0.5 text-xs text-[#6D6C65]">
                Tekan Jana Resit untuk mencetak atau menyimpan PDF.
              </p>
            </div>
            {db.payments.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('bayaran')}
                className="text-xs font-semibold text-[#967128] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Lihat semua
              </button>
            )}
          </div>

          {recentPayments.length === 0 ? (
            <div className="mt-5 rounded-xl bg-[#F9F8F5] border border-[#ECEAE2] p-6 text-center">
              <p className="text-sm font-medium text-[#4A4942]">
                Belum ada transaksi bayaran direkodkan.
              </p>
              <p className="mt-1 text-xs text-[#6D6C65]">
                {activeStudents.length === 0
                  ? 'Mulakan dengan mendaftar nama pesilat dalam menu Pesilat.'
                  : 'Rekod kehadiran & bayaran harian atau tambah bayaran baharu.'}
              </p>
              <button
                type="button"
                onClick={() =>
                  onNavigate(activeStudents.length === 0 ? 'pesilat' : 'kehadiran')
                }
                className="mt-4 min-h-[40px] px-4 py-2 rounded-lg bg-[#171715] text-white text-xs font-semibold hover:bg-[#2C2B27] cursor-pointer"
              >
                {activeStudents.length === 0 ? 'Daftar Pesilat Pertama' : 'Buka Menu Kehadiran'}
              </button>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#ECEAE2]">
              {recentPayments.map((p) => (
                <div
                  key={p.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#171715] truncate">
                      {getStudentName(p.studentId)}
                    </p>
                    <p className="mt-0.5 text-xs text-[#6D6C65] truncate">
                      {formatDateMY(p.date)} · {paymentTypeLabel(p.type)} · {p.coach}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-sm font-bold text-[#15803D] tabular-nums">
                      {formatRM(p.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(p)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#DDDAD0] bg-white text-xs font-semibold text-[#171715] hover:bg-[#F5F4EF] whitespace-nowrap cursor-pointer"
                    >
                      Jana Resit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
