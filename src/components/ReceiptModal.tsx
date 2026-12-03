import React from 'react';
import { Printer, X } from 'lucide-react';
import {
  formatDateMY,
  formatRM,
  GelanggangInfo,
  Payment,
  paymentTypeLabel,
  Student,
} from '../types/silat';

interface ReceiptModalProps {
  payment: Payment | null;
  student: Student | undefined;
  gelanggang: GelanggangInfo;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  payment,
  student,
  gelanggang,
  onClose,
}) => {
  if (!payment) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs print-only-container"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-title"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white border border-[#E5E3DC] shadow-2xl overflow-hidden print-only-container">
        {/* Modal Action Header (Hidden when printing) */}
        <div className="no-print flex items-center justify-between gap-4 px-6 py-4 bg-[#F9F8F5] border-b border-[#E5E3DC]">
          <div>
            <h3 id="receipt-title" className="text-sm font-bold text-[#171715]">
              Pratonton Resit Rasmi
            </h3>
            <p className="text-xs text-[#6D6C65]">
              Gunakan butang di bawah untuk mencetak atau menyimpan sebagai fail PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#6D6C65] hover:bg-[#ECEAE2] hover:text-[#171715] cursor-pointer"
            aria-label="Tutup resit"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Receipt Body */}
        <div className="p-6 sm:p-8 bg-white text-[#171715]">
          <div className="flex items-center justify-between gap-4 pb-5 border-b-2 border-[#171715]">
            <div className="flex items-center gap-3.5">
              <img
                src="/assets/aistudio/WhatsApp_Image_2025-07-08_at_11.33.08_AM_835b3262.jpeg"
                alt="Logo PSSGM"
                className="w-14 h-14 object-contain rounded-xl bg-white p-1 border border-[#E5E3DC] shrink-0"
              />
              <div>
                <p className="text-xs font-bold tracking-wider uppercase text-[#967128]">
                  {gelanggang.branch || 'PSSGMK® Cawangan Kulim'}
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#171715] leading-tight">
                  RESIT BAYARAN {gelanggang.name.toUpperCase()}
                </h2>
              </div>
            </div>
            <div className="text-right">
              <span className="block text-[11px] text-[#6D6C65]">No. Resit</span>
              <span className="font-mono text-xs font-semibold text-[#171715]">
                #{payment.id.toUpperCase()}
              </span>
            </div>
          </div>

          <dl className="mt-5 divide-y divide-[#ECEAE2] text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#6D6C65]">Tarikh Bayaran</dt>
              <dd className="font-medium text-[#171715] tabular-nums">
                {formatDateMY(payment.date)} ({payment.date})
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#6D6C65]">Nama Pesilat</dt>
              <dd className="font-bold text-[#171715] text-right">
                {student?.name || 'Pesilat Dipadam'}
              </dd>
            </div>
            {student?.phone && (
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-[#6D6C65]">No. Telefon</dt>
                <dd className="font-mono text-xs text-[#171715] tabular-nums">
                  {student.phone}
                </dd>
              </div>
            )}
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#6D6C65]">Jenis Bayaran</dt>
              <dd className="font-medium text-[#171715]">
                {paymentTypeLabel(payment.type)}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#6D6C65]">Kaedah Bayaran</dt>
              <dd className="font-medium text-[#171715]">{payment.method || 'Tunai'}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#6D6C65]">Diterima Oleh (Gurulatih)</dt>
              <dd className="font-semibold text-[#171715]">{payment.coach}</dd>
            </div>
            <div className="py-3 flex items-start justify-between gap-4">
              <dt className="text-[#6D6C65] shrink-0">Catatan</dt>
              <dd className="text-right text-[#35342F]">{payment.note || '-'}</dd>
            </div>
          </dl>

          <div className="mt-5 rounded-xl bg-[#F6F5F0] border border-[#E5E3DC] p-4 flex items-center justify-between gap-4">
            <span className="text-sm font-semibold text-[#4A4942]">
              Jumlah Diterima
            </span>
            <span className="font-mono text-2xl font-extrabold text-[#171715] tabular-nums">
              {formatRM(payment.amount)}
            </span>
          </div>

          <div className="mt-6 pt-4 border-t border-dashed border-[#D6D3C9] flex items-end justify-between gap-4 text-xs text-[#6D6C65]">
            <div>
              <p>Status: Lunas / Disahkan</p>
              <p className="mt-0.5">Dijana oleh Sistem Pengurusan Gelanggang Silat</p>
            </div>
            <div className="text-right">
              <div className="w-36 border-b border-[#9E9B90] mb-1 h-6" />
              <span>Tandatangan Gurulatih</span>
            </div>
          </div>
        </div>

        {/* Modal Footer Actions (Hidden when printing) */}
        <div className="no-print flex flex-wrap items-center justify-end gap-2.5 px-6 py-4 bg-[#F9F8F5] border-t border-[#E5E3DC]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-lg border border-[#DDDAD0] bg-white text-sm font-semibold text-[#2B2A25] hover:bg-[#F2F1EC] cursor-pointer"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#171715] text-white text-sm font-semibold hover:bg-[#2C2B27] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
