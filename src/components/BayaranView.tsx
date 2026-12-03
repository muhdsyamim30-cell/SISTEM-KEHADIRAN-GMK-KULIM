import React, { useMemo, useState } from 'react';
import { Calendar, Plus, Receipt, Search, Trash2, Users } from 'lucide-react';
import {
  formatDateMY,
  formatRM,
  GelanggangDB,
  Payment,
  PaymentMethod,
  PaymentType,
  paymentTypeLabel,
  todayISO,
} from '../types/silat';

interface BayaranViewProps {
  db: GelanggangDB;
  getStudentName: (id: string) => string;
  onAddPayment: (payload: {
    studentId: string;
    amount: number;
    date: string;
    type: PaymentType;
    method: PaymentMethod | string;
    note: string;
    coach: string;
  }) => Payment;
  onDeletePayment: (paymentId: string) => void;
  onOpenReceipt: (payment: Payment) => void;
  onNotify: (msg: string, isError?: boolean) => void;
  onRequestConfirm: (
    title: string,
    message: string,
    onConfirm: () => void
  ) => void;
}

type HistoryViewMode = 'by-date' | 'by-student';

export const BayaranView: React.FC<BayaranViewProps> = ({
  db,
  getStudentName,
  onAddPayment,
  onDeletePayment,
  onOpenReceipt,
  onNotify,
  onRequestConfirm,
}) => {
  const activeStudents = useMemo(
    () => db.students.filter((s) => s.active !== 'no'),
    [db.students]
  );

  // New payment form state
  const [studentId, setStudentId] = useState<string>(
    activeStudents[0]?.id || db.students[0]?.id || ''
  );
  const [coach, setCoach] = useState<string>(db.activeCoach);
  const [type, setType] = useState<PaymentType>('class');
  const [amount, setAmount] = useState<string>(String(db.settings.classFee));
  const [date, setDate] = useState<string>(todayISO());
  const [method, setMethod] = useState<PaymentMethod>('Tunai');
  const [note, setNote] = useState<string>('');

  // History filter & view state
  const [viewMode, setViewMode] = useState<HistoryViewMode>('by-date');
  const [search, setSearch] = useState<string>('');
  const [filterDate, setFilterDate] = useState<string>('');
  const [filterType, setFilterType] = useState<'all' | PaymentType>('all');
  const [selectedHistoryStudent, setSelectedHistoryStudent] = useState<string>('all');

  const selectedStudentId = studentId || activeStudents[0]?.id || db.students[0]?.id || '';

  const handleTypeChange = (nextType: PaymentType) => {
    setType(nextType);
    if (nextType === 'class') setAmount(String(db.settings.classFee));
    else if (nextType === 'annual') setAmount(String(db.settings.annualFee));
    else setAmount('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) {
      onNotify('Sila daftar dan pilih pesilat terlebih dahulu.', true);
      return;
    }
    const amtNum = Number(amount);
    if (!(amtNum > 0) || !date) {
      onNotify('Sila semak jumlah bayaran (RM) dan tarikh.', true);
      return;
    }

    const created = onAddPayment({
      studentId: selectedStudentId,
      amount: amtNum,
      date,
      type,
      method,
      note,
      coach: coach || db.activeCoach,
    });

    setNote('');
    onNotify('Rekod bayaran disimpan.');
    onOpenReceipt(created);
  };

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...db.payments]
      .filter((p) => {
        if (filterType !== 'all' && p.type !== filterType) return false;
        if (filterDate && p.date !== filterDate) return false;
        if (
          viewMode === 'by-student' &&
          selectedHistoryStudent !== 'all' &&
          p.studentId !== selectedHistoryStudent
        ) {
          return false;
        }
        if (q) {
          const name = getStudentName(p.studentId).toLowerCase();
          const coachName = (p.coach || '').toLowerCase();
          const noteText = (p.note || '').toLowerCase();
          if (
            !name.includes(q) &&
            !coachName.includes(q) &&
            !noteText.includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [
    db.payments,
    filterType,
    filterDate,
    viewMode,
    selectedHistoryStudent,
    search,
    getStudentName,
  ]);

  // Group by date for "Mengikut Tarikh"
  const groupedByDate = useMemo(() => {
    const map = new Map<string, { items: Payment[]; total: number }>();
    for (const p of filteredPayments) {
      const group = map.get(p.date) || { items: [], total: 0 };
      group.items.push(p);
      group.total += p.amount;
      map.set(p.date, group);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredPayments]);

  // Group by student for "Mengikut Pesilat"
  const groupedByStudent = useMemo(() => {
    const map = new Map<
      string,
      {
        studentId: string;
        name: string;
        items: Payment[];
        total: number;
        annualPaid: number;
      }
    >();
    for (const p of filteredPayments) {
      const existing = map.get(p.studentId) || {
        studentId: p.studentId,
        name: getStudentName(p.studentId),
        items: [],
        total: 0,
        annualPaid: 0,
      };
      existing.items.push(p);
      existing.total += p.amount;
      if (p.type === 'annual') existing.annualPaid += p.amount;
      map.set(p.studentId, existing);
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredPayments, getStudentName]);

  const totalFilteredAmount = useMemo(
    () => filteredPayments.reduce((sum, p) => sum + p.amount, 0),
    [filteredPayments]
  );

  const confirmDelete = (p: Payment) => {
    onRequestConfirm(
      'Padam Rekod Bayaran?',
      `Padam transaksi ${formatRM(p.amount)} untuk ${getStudentName(p.studentId)} pada ${formatDateMY(p.date)}? Tindakan ini tidak boleh diundur.`,
      () => {
        onDeletePayment(p.id);
        onNotify('Transaksi bayaran dipadam.');
      }
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#967128]">
          Transaksi & Resit Rasmi
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171715]">
          Rekod Bayaran & Resit
        </h1>
        <p className="mt-1 text-sm text-[#5E5D55]">
          Semua transaksi bayaran harian dan yuran tahunan direkodkan di sini. Tekan Jana Resit untuk cetak atau simpan PDF.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Form: Record New Payment */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 rounded-2xl bg-white border border-[#E5E3DC] p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#171715]">
              Tambah Bayaran Baharu
            </h2>
            <Plus className="w-4 h-4 text-[#967128]" />
          </div>

          <div>
            <label
              htmlFor="pay-student"
              className="block text-xs font-semibold text-[#4A4942] mb-1.5"
            >
              Pesilat
            </label>
            <select
              id="pay-student"
              value={selectedStudentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
            >
              {db.students.length === 0 ? (
                <option value="">Tiada pesilat berdaftar</option>
              ) : (
                db.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.active === 'no' ? ' (Tidak aktif)' : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="pay-coach"
              className="block text-xs font-semibold text-[#4A4942] mb-1.5"
            >
              Diterima Oleh (Gurulatih)
            </label>
            <select
              id="pay-coach"
              value={coach}
              onChange={(e) => setCoach(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
            >
              {db.coaches.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pay-type"
                className="block text-xs font-semibold text-[#4A4942] mb-1.5"
              >
                Jenis Bayaran
              </label>
              <select
                id="pay-type"
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as PaymentType)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              >
                <option value="class">Bayaran Harian</option>
                <option value="annual">Yuran Tahunan</option>
                <option value="other">Lain-lain</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pay-amount"
                className="block text-xs font-semibold text-[#4A4942] mb-1.5"
              >
                Jumlah (RM)
              </label>
              <input
                id="pay-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white font-mono text-sm font-bold text-[#171715] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pay-date"
                className="block text-xs font-semibold text-[#4A4942] mb-1.5"
              >
                Tarikh Bayaran
              </label>
              <input
                id="pay-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              />
            </div>

            <div>
              <label
                htmlFor="pay-method"
                className="block text-xs font-semibold text-[#4A4942] mb-1.5"
              >
                Kaedah
              </label>
              <select
                id="pay-method"
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              >
                <option value="Tunai">Tunai</option>
                <option value="QR / DuitNow">QR / DuitNow</option>
                <option value="Pindahan bank">Pindahan bank</option>
                <option value="Lain-lain">Lain-lain</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="pay-note"
              className="block text-xs font-semibold text-[#4A4942] mb-1.5"
            >
              Catatan / Rujukan (Pilihan)
            </label>
            <input
              id="pay-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Yuran tahunan 2026 / Baju"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
            />
          </div>

          <button
            type="submit"
            disabled={!selectedStudentId}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#171715] text-white text-sm font-semibold hover:bg-[#2C2B27] disabled:opacity-45 cursor-pointer"
          >
            <Receipt className="w-4 h-4 text-[#E6C77A]" />
            <span>Simpan & Jana Resit</span>
          </button>
        </form>

        {/* Right Panel: Payment History (By Date & By Student) */}
        <section className="lg:col-span-8 rounded-2xl bg-white border border-[#E5E3DC] overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#ECEAE2] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#171715]">
                  Sejarah Pembayaran
                </h2>
                <p className="text-xs text-[#6D6C65] tabular-nums">
                  {filteredPayments.length} transaksi · Jumlah dipaparkan:{' '}
                  <strong className="text-[#15803D]">
                    {formatRM(totalFilteredAmount)}
                  </strong>
                </p>
              </div>

              {/* View Mode Switcher: By Date vs By Student */}
              <div className="flex items-center gap-1 p-1 bg-[#F2F1EC] rounded-lg self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setViewMode('by-date')}
                  className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === 'by-date'
                      ? 'bg-white text-[#171715] shadow-xs'
                      : 'text-[#5E5D55] hover:text-[#171715]'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Ikut Tarikh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('by-student')}
                  className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === 'by-student'
                      ? 'bg-white text-[#171715] shadow-xs'
                      : 'text-[#5E5D55] hover:text-[#171715]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Ikut Pesilat</span>
                </button>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-[#8C8A80] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari pesilat / gurulatih..."
                  className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
                />
              </div>

              {viewMode === 'by-date' ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                    aria-label="Tapis mengikut tarikh"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
                  />
                  {filterDate && (
                    <button
                      type="button"
                      onClick={() => setFilterDate('')}
                      className="min-h-[40px] px-2.5 rounded-lg border border-[#DDDAD0] text-xs font-semibold text-[#4A4942] hover:bg-[#F5F4EF] cursor-pointer"
                    >
                      Semua
                    </button>
                  )}
                </div>
              ) : (
                <select
                  value={selectedHistoryStudent}
                  onChange={(e) => setSelectedHistoryStudent(e.target.value)}
                  aria-label="Pilih pesilat"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
                >
                  <option value="all">Semua Pesilat</option>
                  {db.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={filterType}
                onChange={(e) =>
                  setFilterType(e.target.value as 'all' | PaymentType)
                }
                aria-label="Tapis jenis bayaran"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              >
                <option value="all">Semua Jenis Bayaran</option>
                <option value="class">Bayaran Harian / Kelas</option>
                <option value="annual">Yuran Tahunan</option>
                <option value="other">Lain-lain</option>
              </select>
            </div>
          </div>

          {/* Empty State */}
          {filteredPayments.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-[#4A4942]">
                Tiada rekod transaksi ditemui.
              </p>
              <p className="mt-1 text-xs text-[#6D6C65]">
                Rekodkan bayaran baharu atau tanda bayaran harian di menu Kehadiran.
              </p>
            </div>
          ) : viewMode === 'by-date' ? (
            <div className="divide-y divide-[#ECEAE2]">
              {groupedByDate.map(([groupDate, group]) => (
                <div key={groupDate}>
                  <div className="px-4 sm:px-5 py-2.5 bg-[#FAF9F6] flex items-center justify-between gap-4 border-b border-[#ECEAE2]">
                    <span className="text-xs font-bold text-[#171715] tabular-nums">
                      {formatDateMY(groupDate)} ({groupDate})
                    </span>
                    <span className="font-mono text-xs font-bold text-[#15803D] tabular-nums">
                      Kutipan Tarikh: {formatRM(group.total)}
                    </span>
                  </div>
                  <div className="divide-y divide-[#F0EFE9]">
                    {group.items.map((p) => (
                      <div
                        key={p.id}
                        className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FCFBF8]"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#171715] truncate">
                            {getStudentName(p.studentId)}
                          </p>
                          <p className="mt-0.5 text-xs text-[#6D6C65] truncate">
                            {paymentTypeLabel(p.type)} · {p.method} · Gurulatih: {p.coach}
                            {p.note ? ` · ${p.note}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                          <span className="font-mono text-sm font-bold text-[#171715] tabular-nums mr-1">
                            {formatRM(p.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(p)}
                            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4EFE2] text-[#7D5C1B] text-xs font-bold hover:bg-[#EAE1C9] whitespace-nowrap cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>Jana Resit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => confirmDelete(p)}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#E5E3DC] text-[#78766E] hover:text-[#B91C1C] hover:border-red-200 hover:bg-red-50 cursor-pointer"
                            aria-label={`Padam rekod bayaran ${getStudentName(p.studentId)}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-[#ECEAE2]">
              {groupedByStudent.map((group) => (
                <div key={group.studentId}>
                  <div className="px-4 sm:px-5 py-3 bg-[#FAF9F6] flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#ECEAE2]">
                    <div>
                      <span className="text-sm font-bold text-[#171715]">
                        {group.name}
                      </span>
                      <p className="text-xs text-[#6D6C65] tabular-nums">
                        {group.items.length} transaksi · Yuran tahunan:{' '}
                        {formatRM(group.annualPaid)} / {formatRM(db.settings.annualFee)}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-extrabold text-[#15803D] tabular-nums">
                      Jumlah: {formatRM(group.total)}
                    </span>
                  </div>
                  <div className="divide-y divide-[#F0EFE9]">
                    {group.items.map((p) => (
                      <div
                        key={p.id}
                        className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FCFBF8]"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#171715] tabular-nums">
                            {formatDateMY(p.date)} · {paymentTypeLabel(p.type)}
                          </p>
                          <p className="mt-0.5 text-xs text-[#6D6C65] truncate">
                            {p.method} · Gurulatih: {p.coach}
                            {p.note ? ` · ${p.note}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                          <span className="font-mono text-sm font-bold text-[#171715] tabular-nums mr-1">
                            {formatRM(p.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(p)}
                            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4EFE2] text-[#7D5C1B] text-xs font-bold hover:bg-[#EAE1C9] whitespace-nowrap cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>Jana Resit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => confirmDelete(p)}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#E5E3DC] text-[#78766E] hover:text-[#B91C1C] hover:border-red-200 hover:bg-red-50 cursor-pointer"
                            aria-label={`Padam transaksi ${group.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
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
