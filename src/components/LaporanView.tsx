import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import {
  formatDateMY,
  formatRM,
  GelanggangDB,
  GelanggangInfo,
  paymentTypeLabel,
  todayISO,
} from '../types/silat';
import {
  buildAttendanceRows,
  downloadAttendanceCSV,
  downloadAttendanceExcel,
} from '../utils/exportAttendance';

interface LaporanViewProps {
  db: GelanggangDB;
  activeGelanggang: GelanggangInfo;
  getStudentName: (id: string) => string;
  onNotify: (msg: string, isError?: boolean) => void;
}

const MONTHS_MY = [
  'Januari',
  'Februari',
  'Mac',
  'April',
  'Mei',
  'Jun',
  'Julai',
  'Ogos',
  'September',
  'Oktober',
  'November',
  'Disember',
];

export const LaporanView: React.FC<LaporanViewProps> = ({
  db,
  activeGelanggang,
  getStudentName,
  onNotify,
}) => {
  const now = new Date();
  const [month, setMonth] = useState(
    String(now.getMonth() + 1).padStart(2, '0')
  );
  const [year, setYear] = useState(String(now.getFullYear()));

  const ym = `${year}-${month}`;

  const report = useMemo(() => {
    const sessions = db.attendance
      .filter((a) => a.date.startsWith(ym))
      .sort((a, b) => a.date.localeCompare(b.date));

    const payments = db.payments
      .filter((p) => p.date.startsWith(ym))
      .sort((a, b) => a.date.localeCompare(b.date));

    const total = payments.reduce((sum, p) => sum + p.amount, 0);
    const classTotal = payments
      .filter((p) => p.type === 'class')
      .reduce((sum, p) => sum + p.amount, 0);
    const annualTotal = payments
      .filter((p) => p.type === 'annual')
      .reduce((sum, p) => sum + p.amount, 0);

    const presentTotal = sessions.reduce(
      (sum, a) => sum + a.records.filter((r) => r.status === 'Hadir').length,
      0
    );

    const studentRows = db.students
      .map((st) => {
        const recs = sessions.flatMap((a) =>
          a.records.filter((r) => r.studentId === st.id)
        );
        const stPayments = payments.filter((p) => p.studentId === st.id);
        const annualPaid = db.payments
          .filter((p) => p.studentId === st.id && p.type === 'annual')
          .reduce((sum, p) => sum + p.amount, 0);

        return {
          student: st,
          hadir: recs.filter((r) => r.status === 'Hadir').length,
          tidakHadir: recs.filter((r) => r.status === 'Tidak hadir').length,
          paidMonth: stPayments.reduce((sum, p) => sum + p.amount, 0),
          annualPaid,
        };
      })
      .filter((r) => r.hadir > 0 || r.tidakHadir > 0 || r.paidMonth > 0);

    return {
      sessions,
      payments,
      total,
      classTotal,
      annualTotal,
      presentTotal,
      studentRows,
    };
  }, [db, ym]);

  const handleExportCSV = () => {
    const rows = [
      [
        'Gelanggang',
        'Tarikh',
        'Nama Pesilat',
        'Jenis Bayaran',
        'Jumlah (RM)',
        'Kaedah',
        'Gurulatih',
        'Catatan',
      ],
    ];
    for (const p of report.payments) {
      rows.push([
        activeGelanggang.name,
        p.date,
        getStudentName(p.studentId),
        paymentTypeLabel(p.type),
        p.amount.toFixed(2),
        p.method,
        p.coach,
        p.note,
      ]);
    }
    const csv =
      '\ufeff' +
      rows
        .map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')
        )
        .join('\r\n');
    const slug = activeGelanggang.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-${slug || 'gelanggang'}-${ym}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Fail CSV laporan ${activeGelanggang.name} (${ym}) dimuat turun.`);
  };

  const handleExportAttendance = (format: 'csv' | 'excel') => {
    const rows = buildAttendanceRows({
      gelanggangName: activeGelanggang.name,
      sessions: report.sessions,
      students: db.students,
    });
    if (rows.length === 0) {
      onNotify(
        `Tiada rekod kehadiran bagi bulan ${MONTHS_MY[Number(month) - 1] || month} ${year}.`,
        true
      );
      return;
    }
    if (format === 'csv') {
      downloadAttendanceCSV(rows, `kehadiran-${activeGelanggang.name}-${ym}`);
      onNotify(`Fail CSV kehadiran (${ym}) dimuat turun.`);
    } else {
      downloadAttendanceExcel(
        rows,
        `Rekod Kehadiran ${MONTHS_MY[Number(month) - 1] || month} ${year} · ${activeGelanggang.name}`,
        `kehadiran-${activeGelanggang.name}-${ym}`
      );
      onNotify(`Fail Excel kehadiran (${ym}) dimuat turun.`);
    }
  };

  const monthLabel = MONTHS_MY[Number(month) - 1] || month;

  return (
    <div className="space-y-6">
      <div className="no-print">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#967128]">
          {activeGelanggang.name} · Cetakan &amp; Eksport
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171715]">
          Laporan Bulanan
        </h1>
        <p className="mt-1 text-sm text-[#5E5D55]">
          Jana laporan kehadiran dan kutipan bulanan bagi{' '}
          <strong>{activeGelanggang.name}</strong> untuk cetakan, PDF atau Excel (CSV).
        </p>
      </div>

      {/* Report Controls (No-Print) */}
      <div className="no-print rounded-2xl bg-white border border-[#E5E3DC] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="grid grid-cols-2 gap-3 flex-1 max-w-md">
          <div>
            <label
              htmlFor="rep-month"
              className="block text-xs font-semibold text-[#4A4942] mb-1.5"
            >
              Bulan
            </label>
            <select
              id="rep-month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
            >
              {MONTHS_MY.map((mName, idx) => {
                const val = String(idx + 1).padStart(2, '0');
                return (
                  <option key={val} value={val}>
                    {mName}
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label
              htmlFor="rep-year"
              className="block text-xs font-semibold text-[#4A4942] mb-1.5"
            >
              Tahun
            </label>
            <input
              id="rep-year"
              type="number"
              min="2020"
              max="2100"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#171715] text-white text-sm font-semibold hover:bg-[#2C2B27] cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#E6C77A]" />
            <span>Cetak / Simpan PDF</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportAttendance('csv')}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDDAD0] bg-white text-sm font-semibold text-[#171715] hover:bg-[#F5F4EF] cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#967128]" />
            <span>Kehadiran CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportAttendance('excel')}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDDAD0] bg-white text-sm font-semibold text-[#15803D] hover:bg-emerald-50 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#15803D]" />
            <span>Kehadiran Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDDAD0] bg-white text-sm font-semibold text-[#171715] hover:bg-[#F5F4EF] cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#5E5D55]" />
            <span>Bayaran CSV</span>
          </button>
        </div>
      </div>

      {/* Printable Report Card */}
      <section className="rounded-2xl bg-white border border-[#E5E3DC] p-5 sm:p-6 print-only-container space-y-5">
        <div className="border-b border-[#ECEAE2] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#967128]">
              {activeGelanggang.branch || 'PSSGMK® Cawangan Kulim'} ·{' '}
              {activeGelanggang.name}
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#171715]">
              Laporan Bulanan — {monthLabel} {year}
            </h2>
          </div>
          <span className="text-xs text-[#6D6C65] tabular-nums">
            Dijana pada {formatDateMY(todayISO())}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#FAF9F6] border border-[#ECEAE2] p-3.5">
            <span className="text-xs text-[#6D6C65]">Sesi Latihan</span>
            <div className="mt-1 font-mono text-xl font-bold text-[#171715] tabular-nums">
              {report.sessions.length}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF9F6] border border-[#ECEAE2] p-3.5">
            <span className="text-xs text-[#6D6C65]">Jumlah Kehadiran</span>
            <div className="mt-1 font-mono text-xl font-bold text-[#171715] tabular-nums">
              {report.presentTotal}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF9F6] border border-[#ECEAE2] p-3.5">
            <span className="text-xs text-[#6D6C65]">Kutipan Kelas</span>
            <div className="mt-1 font-mono text-xl font-bold text-[#171715] tabular-nums">
              {formatRM(report.classTotal)}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF9F6] border border-[#ECEAE2] p-3.5">
            <span className="text-xs text-[#6D6C65]">Jumlah Kutipan</span>
            <div className="mt-1 font-mono text-xl font-bold text-[#15803D] tabular-nums">
              {formatRM(report.total)}
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-[#171715] mb-2.5">
            Ringkasan Mengikut Pesilat
          </h3>
          <div className="overflow-x-auto border border-[#ECEAE2] rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#FAF9F6] border-b border-[#ECEAE2] text-xs font-semibold text-[#5E5D55]">
                  <th className="py-2.5 px-3.5">Nama Pesilat</th>
                  <th className="py-2.5 px-3 text-right">Hadir</th>
                  <th className="py-2.5 px-3 text-right">Tidak Hadir</th>
                  <th className="py-2.5 px-3 text-right">Kutipan Bulan Ini</th>
                  <th className="py-2.5 px-3.5 text-right">Yuran Tahunan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE2]">
                {report.studentRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-6 px-4 text-center text-xs text-[#6D6C65]"
                    >
                      Tiada rekod kehadiran atau bayaran bagi bulan {monthLabel}{' '}
                      {year}.
                    </td>
                  </tr>
                ) : (
                  report.studentRows.map((row) => (
                    <tr key={row.student.id}>
                      <td className="py-2.5 px-3.5 font-medium text-[#171715]">
                        {row.student.name}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {row.hadir}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#6D6C65]">
                        {row.tidakHadir}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#15803D] tabular-nums">
                        {formatRM(row.paidMonth)}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono tabular-nums">
                        {formatRM(row.annualPaid)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
