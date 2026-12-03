import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, FileSpreadsheet, Plus, Save, Search, UserPlus } from 'lucide-react';
import { DailyAttendanceInput } from '../hooks/useGelanggangStore';
import {
  AppPage,
  AttendanceSession,
  formatRM,
  formatRMCompact,
  GelanggangDB,
  GelanggangInfo,
  PaymentMethod,
  todayISO,
} from '../types/silat';
import {
  buildAttendanceRows,
  downloadAttendanceCSV,
  downloadAttendanceExcel,
} from '../utils/exportAttendance';

interface KehadiranViewProps {
  db: GelanggangDB;
  activeGelanggang: GelanggangInfo;
  onSaveAttendance: (
    date: string,
    coach: string,
    note: string,
    entries: DailyAttendanceInput[],
    method: PaymentMethod
  ) => void;
  onQuickAddCoach: (name: string) => void;
  onNavigate: (page: AppPage) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

interface RowDraft {
  hadir: boolean;
  paid: boolean;
  amount: string;
}

type FilterMode = 'all' | 'hadir' | 'paid' | 'unpaid';

export const KehadiranView: React.FC<KehadiranViewProps> = ({
  db,
  activeGelanggang,
  onSaveAttendance,
  onQuickAddCoach,
  onNavigate,
  onNotify,
}) => {
  const [date, setDate] = useState<string>(todayISO());
  const [coach, setCoach] = useState<string>(db.activeCoach);
  const [note, setNote] = useState<string>('');
  const [method, setMethod] = useState<PaymentMethod>('Tunai');
  const [search, setSearch] = useState<string>('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [showAddCoach, setShowAddCoach] = useState(false);
  const [newCoachName, setNewCoachName] = useState('');

  const activeStudents = useMemo(
    () => db.students.filter((s) => s.active !== 'no'),
    [db.students]
  );

  // Sync local draft rows whenever date, activeStudents, or stored session changes
  useEffect(() => {
    const existingSession = db.attendance.find((a) => a.date === date);
    setNote(existingSession?.note || '');
    setCoach(existingSession?.coach || db.activeCoach);

    const nextDrafts: Record<string, RowDraft> = {};
    for (const s of activeStudents) {
      const rec = existingSession?.records.find((r) => r.studentId === s.id);
      const linkedPayment = db.payments.find(
        (p) =>
          p.type === 'class' &&
          p.studentId === s.id &&
          (p.sourceAttendanceDate === date ||
            (p.date === date && p.note === `Kelas ${date}`))
      );

      const hadir = rec ? rec.status === 'Hadir' : false;
      const isPaid = Boolean(
        (rec?.paid && (rec.amount ?? 0) > 0) || (linkedPayment && linkedPayment.amount > 0)
      );
      const amt = linkedPayment
        ? linkedPayment.amount
        : rec?.paid && rec.amount
          ? rec.amount
          : 0;

      nextDrafts[s.id] = {
        hadir,
        paid: isPaid,
        amount: isPaid ? String(amt) : '0',
      };
    }
    setDrafts(nextDrafts);
  }, [date, activeStudents, db.attendance, db.payments, db.activeCoach]);

  const updateRow = (studentId: string, updater: (cur: RowDraft) => RowDraft) => {
    setDrafts((prev) => {
      const cur = prev[studentId] || { hadir: false, paid: false, amount: '0' };
      return {
        ...prev,
        [studentId]: updater(cur),
      };
    });
  };

  const toggleHadir = (studentId: string) => {
    updateRow(studentId, (cur) => ({
      ...cur,
      hadir: !cur.hadir,
    }));
  };

  const togglePaid = (studentId: string) => {
    updateRow(studentId, (cur) => {
      const nextPaid = !cur.paid;
      const currentNum = Number(cur.amount) || 0;
      const nextAmount = nextPaid
        ? String(currentNum > 0 ? currentNum : db.settings.classFee)
        : '0';
      return {
        ...cur,
        paid: nextPaid,
        amount: nextAmount,
      };
    });
  };

  const handleAmountChange = (studentId: string, val: string) => {
    const cleaned = val.replace(/[^0-9.]/g, '');
    const numeric = Number(cleaned) || 0;
    updateRow(studentId, (cur) => ({
      ...cur,
      amount: cleaned,
      paid: numeric > 0,
    }));
  };

  const markAllHadir = () => {
    setDrafts((prev) => {
      const next = { ...prev };
      for (const s of activeStudents) {
        const cur = next[s.id] || { hadir: false, paid: false, amount: '0' };
        next[s.id] = { ...cur, hadir: true };
      }
      return next;
    });
  };

  const markPresentAsPaid = () => {
    setDrafts((prev) => {
      const next = { ...prev };
      for (const s of activeStudents) {
        const cur = next[s.id] || { hadir: false, paid: false, amount: '0' };
        if (cur.hadir && !cur.paid) {
          next[s.id] = {
            ...cur,
            paid: true,
            amount: String(db.settings.classFee),
          };
        }
      }
      return next;
    });
  };

  // Real-time automatic calculations
  const summary = useMemo(() => {
    let hadirCount = 0;
    let paidCount = 0;
    let unpaidHadirCount = 0;
    let dailyTotal = 0;

    for (const s of activeStudents) {
      const d = drafts[s.id] || { hadir: false, paid: false, amount: '0' };
      const amt = d.paid ? Math.max(0, Number(d.amount) || 0) : 0;
      if (d.hadir) hadirCount += 1;
      if (d.paid && amt > 0) {
        paidCount += 1;
        dailyTotal += amt;
      } else if (d.hadir) {
        unpaidHadirCount += 1;
      }
    }

    return { hadirCount, paidCount, unpaidHadirCount, dailyTotal };
  }, [activeStudents, drafts]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeStudents.filter((s) => {
      if (q && !s.name.toLowerCase().includes(q)) return false;
      const d = drafts[s.id] || { hadir: false, paid: false, amount: '0' };
      const isPaid = d.paid && (Number(d.amount) || 0) > 0;
      if (filter === 'hadir') return d.hadir;
      if (filter === 'paid') return isPaid;
      if (filter === 'unpaid') return !isPaid;
      return true;
    });
  }, [activeStudents, search, filter, drafts]);

  const handleSave = () => {
    if (!date) return;
    const entries: DailyAttendanceInput[] = activeStudents.map((s) => {
      const d = drafts[s.id] || { hadir: false, paid: false, amount: '0' };
      const amt = d.paid ? Math.max(0, Number(d.amount) || 0) : 0;
      return {
        studentId: s.id,
        hadir: d.hadir,
        paid: d.paid && amt > 0,
        amount: amt,
      };
    });
    onSaveAttendance(date, coach, note, entries, method);
    onNotify(
      `Kehadiran & kutipan harian ${formatRM(summary.dailyTotal)} berjaya disimpan.`
    );
  };

  const getMergedSessionsForExport = (): AttendanceSession[] => {
    const otherSessions = db.attendance.filter((a) => a.date !== date);
    if (activeStudents.length === 0) return db.attendance;
    const currentSession: AttendanceSession = {
      date,
      note: note.trim(),
      coach: coach || db.activeCoach,
      records: activeStudents.map((s) => {
        const d = drafts[s.id] || { hadir: false, paid: false, amount: '0' };
        const amt = d.paid ? Math.max(0, Number(d.amount) || 0) : 0;
        return {
          studentId: s.id,
          status: d.hadir ? 'Hadir' : 'Tidak hadir',
          paid: d.paid && amt > 0,
          amount: amt,
        };
      }),
    };
    return [...otherSessions, currentSession];
  };

  const handleExportAttendance = (format: 'csv' | 'excel') => {
    const rows = buildAttendanceRows({
      gelanggangName: activeGelanggang.name,
      sessions: getMergedSessionsForExport(),
      students: db.students,
    });
    if (rows.length === 0) {
      onNotify('Tiada rekod kehadiran untuk dieksport.', true);
      return;
    }
    if (format === 'csv') {
      downloadAttendanceCSV(rows, `kehadiran-${activeGelanggang.name}`);
      onNotify(`Fail CSV rekod kehadiran (${rows.length} baris) dimuat turun.`);
    } else {
      downloadAttendanceExcel(
        rows,
        `Rekod Kehadiran · ${activeGelanggang.name} (${activeGelanggang.branch || 'PSSGMK® Cawangan Kulim'})`,
        `kehadiran-${activeGelanggang.name}`
      );
      onNotify(`Fail Excel rekod kehadiran (${rows.length} baris) dimuat turun.`);
    }
  };

  const handleAddInlineCoach = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCoachName.trim();
    if (!trimmed) return;
    onQuickAddCoach(trimmed);
    setCoach(trimmed);
    setNewCoachName('');
    setShowAddCoach(false);
    onNotify(`Gurulatih "${trimmed}" ditambah dan dipilih.`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#967128]">
            Kehadiran &amp; Kutipan Kelas
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171715]">
            Kehadiran &amp; Bayaran Harian
          </h1>
          <p className="mt-1 text-sm text-[#5E5D55]">
            Tanda kehadiran dan bayaran harian dalam satu jadual. Jumlah kutipan harian dikira automatik.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleExportAttendance('csv')}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DDDAD0] bg-white text-xs font-semibold text-[#171715] hover:bg-[#F5F4EF] whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#5E5D55]" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportAttendance('excel')}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DDDAD0] bg-white text-xs font-semibold text-[#15803D] hover:bg-emerald-50 whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#15803D]" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={activeStudents.length === 0}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C29A48] text-[#171715] text-sm font-bold hover:bg-[#B28B3A] disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Kehadiran &amp; Bayaran</span>
          </button>
        </div>
      </div>

      {/* Session Controls: Date, Coach Selector, Payment Method, Note */}
      <div className="rounded-2xl bg-white border border-[#E5E3DC] p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label
              htmlFor="att-date"
              className="block text-xs font-semibold text-[#4A4942] mb-1.5"
            >
              Tarikh Latihan
            </label>
            <input
              id="att-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="att-coach"
                className="block text-xs font-semibold text-[#4A4942]"
              >
                Nama Gurulatih
              </label>
              <button
                type="button"
                onClick={() => setShowAddCoach((v) => !v)}
                className="text-xs font-semibold text-[#967128] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Tambah</span>
              </button>
            </div>
            <select
              id="att-coach"
              value={coach}
              onChange={(e) => setCoach(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] font-medium focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
            >
              {db.coaches.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="att-method"
              className="block text-xs font-semibold text-[#4A4942] mb-1.5"
            >
              Kaedah Bayaran Harian
            </label>
            <select
              id="att-method"
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] font-medium focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
            >
              <option value="Tunai">Tunai</option>
              <option value="QR / DuitNow">QR / DuitNow</option>
              <option value="Pindahan bank">Pindahan bank</option>
              <option value="Lain-lain">Lain-lain</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="att-note"
              className="block text-xs font-semibold text-[#4A4942] mb-1.5"
            >
              Catatan Sesi (Pilihan)
            </label>
            <input
              id="att-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Latihan asas / bunga"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
            />
          </div>
        </div>

        {showAddCoach && (
          <form
            onSubmit={handleAddInlineCoach}
            className="mt-4 pt-4 border-t border-[#ECEAE2] flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
          >
            <div className="flex-1">
              <label
                htmlFor="inline-coach-name"
                className="block text-xs font-semibold text-[#4A4942] mb-1.5"
              >
                Tambah Gurulatih Baharu
              </label>
              <input
                id="inline-coach-name"
                type="text"
                value={newCoachName}
                onChange={(e) => setNewCoachName(e.target.value)}
                placeholder="Masukkan nama gurulatih baharu..."
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#171715] text-white text-sm font-semibold hover:bg-[#2C2B27] whitespace-nowrap cursor-pointer"
              >
                Simpan Gurulatih
              </button>
              <button
                type="button"
                onClick={() => setShowAddCoach(false)}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-[#DDDAD0] bg-white text-sm font-semibold text-[#4A4942] hover:bg-[#F5F4EF] whitespace-nowrap cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Live Automatic Daily Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-white border border-[#E5E3DC] px-4 py-3.5">
          <span className="text-xs text-[#6D6C65]">Jumlah Hadir</span>
          <div className="mt-1 font-mono text-xl font-bold text-[#171715] tabular-nums">
            {summary.hadirCount} / {activeStudents.length}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#E5E3DC] px-4 py-3.5">
          <span className="text-xs text-[#6D6C65]">Sudah Bayar</span>
          <div className="mt-1 font-mono text-xl font-bold text-[#15803D] tabular-nums">
            {summary.paidCount} pesilat
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#E5E3DC] px-4 py-3.5">
          <span className="text-xs text-[#6D6C65]">Hadir Belum Bayar</span>
          <div className="mt-1 font-mono text-xl font-bold text-[#B45309] tabular-nums">
            {summary.unpaidHadirCount} pesilat
          </div>
        </div>
        <div className="rounded-xl bg-[#171715] border border-[#2C2B25] px-4 py-3.5 text-white">
          <span className="text-xs text-[#D6C9A5]">Jumlah Kutipan Harian</span>
          <div className="mt-1 font-mono text-2xl font-extrabold text-[#E6C77A] tabular-nums">
            {formatRM(summary.dailyTotal)}
          </div>
        </div>
      </div>

      {/* Main Attendance & Daily Payment Sheet */}
      {activeStudents.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E5E3DC] p-8 text-center">
          <p className="text-base font-bold text-[#171715]">
            Tiada pesilat aktif berdaftar
          </p>
          <p className="mt-1 text-sm text-[#6D6C65]">
            Daftar nama pesilat terlebih dahulu sebelum merekod kehadiran dan bayaran harian.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('pesilat')}
            className="mt-4 min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#171715] text-white text-sm font-semibold hover:bg-[#2C2B27] cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Daftar Pesilat</span>
          </button>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-[#E5E3DC] overflow-hidden">
          {/* Toolbar: Search + Segmented Filter + Bulk Helpers */}
          <div className="p-4 border-b border-[#ECEAE2] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 text-[#8C8A80] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama pesilat..."
                  className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#F2F1EC] rounded-lg overflow-x-auto">
                {(
                  [
                    ['all', 'Semua'],
                    ['hadir', 'Hadir'],
                    ['paid', 'Sudah Bayar'],
                    ['unpaid', 'Belum Bayar'],
                  ] as [FilterMode, string][]
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFilter(mode)}
                    className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      filter === mode
                        ? 'bg-white text-[#171715] shadow-xs'
                        : 'text-[#5E5D55] hover:text-[#171715]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={markAllHadir}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#DDDAD0] bg-white text-xs font-semibold text-[#171715] hover:bg-[#F5F4EF] whitespace-nowrap cursor-pointer"
              >
                Tanda Semua Hadir
              </button>
              <button
                type="button"
                onClick={markPresentAsPaid}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#DDDAD0] bg-white text-xs font-semibold text-[#15803D] hover:bg-emerald-50 whitespace-nowrap cursor-pointer"
              >
                Bayar Semua Hadir ({formatRMCompact(db.settings.classFee)})
              </button>
            </div>
          </div>

          {/* Interactive Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#ECEAE2] bg-[#FAF9F6] text-xs font-semibold text-[#5E5D55]">
                  <th className="py-3 px-4">Nama Pesilat</th>
                  <th className="py-3 px-3 text-center w-24">Hadir</th>
                  <th className="py-3 px-3 text-center w-28">Bayar</th>
                  <th className="py-3 px-4 text-right w-36">Jumlah (RM)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE2] text-sm">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 px-4 text-center text-sm text-[#6D6C65]">
                      Tiada pesilat sepadan dengan penapis ini.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => {
                    const d = drafts[s.id] || { hadir: false, paid: false, amount: '0' };
                    const amtNum = d.paid ? Math.max(0, Number(d.amount) || 0) : 0;
                    const isPaid = d.paid && amtNum > 0;

                    return (
                      <tr
                        key={s.id}
                        className={`transition-colors ${
                          isPaid
                            ? 'bg-emerald-50/45 hover:bg-emerald-50/70'
                            : 'hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-semibold text-[#171715]">
                              {s.name}
                            </span>
                            <span className="mt-0.5 text-xs flex items-center gap-1.5">
                              {isPaid ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#15803D]">
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Sudah Bayar · {formatRMCompact(amtNum)}</span>
                                </span>
                              ) : d.hadir ? (
                                <span className="font-medium text-[#B45309]">
                                  Hadir · Belum Bayar
                                </span>
                              ) : (
                                <span className="text-[#78766E]">
                                  Belum Bayar
                                </span>
                              )}
                            </span>
                          </div>
                        </td>

                        {/* Checkbox Hadir */}
                        <td className="py-2 px-3 text-center">
                          <label className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] cursor-pointer rounded-lg hover:bg-black/5">
                            <input
                              type="checkbox"
                              checked={d.hadir}
                              onChange={() => toggleHadir(s.id)}
                              aria-label={`Kehadiran ${s.name}`}
                              className="w-5 h-5 accent-[#171715] rounded cursor-pointer"
                            />
                          </label>
                        </td>

                        {/* Checkbox Bayaran Harian */}
                        <td className="py-2 px-3 text-center">
                          <label className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] cursor-pointer rounded-lg hover:bg-black/5">
                            <input
                              type="checkbox"
                              checked={isPaid}
                              onChange={() => togglePaid(s.id)}
                              aria-label={`Bayaran harian ${s.name}`}
                              className="w-5 h-5 accent-[#15803D] rounded cursor-pointer"
                            />
                          </label>
                        </td>

                        {/* Ruangan Jumlah Bayaran (RM) */}
                        <td className="py-2 px-4 text-right">
                          <div className="inline-flex items-center justify-end w-28 rounded-lg border border-[#D9D6CC] bg-white px-2.5 min-h-[42px] focus-within:ring-2 focus-within:ring-[#C29A48]">
                            <span className="font-mono text-xs font-semibold text-[#6D6C65] mr-1 select-none">
                              RM
                            </span>
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0"
                              step="0.5"
                              value={d.amount}
                              onChange={(e) => handleAmountChange(s.id, e.target.value)}
                              aria-label={`Jumlah bayaran ${s.name}`}
                              className="w-full text-right font-mono text-sm font-bold text-[#171715] tabular-nums bg-transparent focus:outline-none"
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#E5E3DC] bg-[#FAF9F6]">
                  <td colSpan={3} className="py-3.5 px-4 text-sm font-bold text-[#171715]">
                    Jumlah Kutipan Harian ({date})
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-base font-extrabold text-[#15803D] tabular-nums">
                    {formatRM(summary.dailyTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Bottom Save Bar */}
          <div className="p-4 border-t border-[#ECEAE2] bg-[#FAF9F6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#5E5D55]">
              Bayaran harian yang ditanda akan direkodkan terus ke dalam menu <strong>Rekod Bayaran</strong> atas nama <strong>{coach}</strong>.
            </p>
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#171715] text-white text-sm font-semibold hover:bg-[#2C2B27] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#E6C77A]" />
              <span>Simpan Rekod ({formatRM(summary.dailyTotal)})</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
