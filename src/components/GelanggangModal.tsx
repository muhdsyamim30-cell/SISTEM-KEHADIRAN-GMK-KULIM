import React, { useState } from 'react';
import { Check, MapPin, Pencil, Plus, Trash2, X } from 'lucide-react';
import { GelanggangInfo } from '../types/silat';

interface GelanggangModalProps {
  open: boolean;
  gelanggangs: GelanggangInfo[];
  activeGelanggangId: string;
  onClose: () => void;
  onSelect: (id: string) => void;
  onAdd: (name: string, branch?: string) => void;
  onRename: (id: string, name: string, branch?: string) => void;
  onDelete: (id: string) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const GelanggangModal: React.FC<GelanggangModalProps> = ({
  open,
  gelanggangs,
  activeGelanggangId,
  onClose,
  onSelect,
  onAdd,
  onRename,
  onDelete,
  onNotify,
}) => {
  const [name, setName] = useState('');
  const [branch, setBranch] = useState('PSSGMK® Cawangan Kulim');
  const [editingId, setEditingId] = useState<string | null>(null);

  if (!open) return null;

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setBranch('PSSGMK® Cawangan Kulim');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      onNotify('Sila masukkan nama gelanggang.', true);
      return;
    }

    if (editingId) {
      onRename(editingId, trimmed, branch);
      onNotify(`Nama gelanggang dikemas kini kepada "${trimmed}".`);
      resetForm();
      return;
    }

    const exists = gelanggangs.some(
      (g) => g.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      onNotify(`Gelanggang "${trimmed}" sudah wujud.`, true);
      return;
    }

    onAdd(trimmed, branch);
    onNotify(`Gelanggang "${trimmed}" ditambah dan dipilih.`);
    resetForm();
    onClose();
  };

  const startEdit = (g: GelanggangInfo) => {
    setEditingId(g.id);
    setName(g.name);
    setBranch(g.branch || 'PSSGMK® Cawangan Kulim');
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gelanggang-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white border border-[#E5E3DC] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#FAF9F6] border-b border-[#E5E3DC] flex items-center justify-between gap-3">
          <div>
            <h2
              id="gelanggang-modal-title"
              className="text-base font-bold text-[#171715]"
            >
              Pilihan Gelanggang
            </h2>
            <p className="text-xs text-[#6D6C65]">
              Pilih gelanggang aktif atau masukkan nama gelanggang baharu.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#6D6C65] hover:bg-[#ECEAE2] hover:text-[#171715] cursor-pointer"
            aria-label="Tutup pilihan gelanggang"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Existing Gelanggang List */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#5E5D55]">
              Senarai Gelanggang ({gelanggangs.length})
            </span>
            <div className="divide-y divide-[#ECEAE2] rounded-xl border border-[#E5E3DC] overflow-hidden">
              {gelanggangs.map((g) => {
                const isActive = g.id === activeGelanggangId;
                return (
                  <div
                    key={g.id}
                    className={`px-3.5 py-3 flex items-center justify-between gap-3 ${
                      isActive ? 'bg-[#FAF7EE]' : 'bg-white hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(g.id);
                        onNotify(`Beralih ke ${g.name}.`);
                        onClose();
                      }}
                      className="min-w-0 flex-1 text-left flex items-center gap-3 cursor-pointer"
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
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
                        onClick={() => startEdit(g)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#E5E3DC] bg-white text-[#5E5D55] hover:text-[#171715] hover:bg-[#F5F4EF] cursor-pointer"
                        aria-label={`Edit ${g.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {gelanggangs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(g.id);
                            if (editingId === g.id) resetForm();
                            onNotify(`Gelanggang "${g.name}" dipadam.`);
                          }}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#E5E3DC] bg-white text-[#78766E] hover:text-[#B91C1C] hover:bg-red-50 hover:border-red-200 cursor-pointer"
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
          </div>

          {/* Add / Edit Gelanggang Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl bg-[#FAF9F6] border border-[#E5E3DC] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#171715]">
                {editingId
                  ? 'Kemas Kini Nama Gelanggang'
                  : '+ Tambah Pilihan Gelanggang Baharu'}
              </h3>
              <Plus className="w-4 h-4 text-[#967128]" />
            </div>

            <div>
              <label
                htmlFor="modal-gelanggang-name"
                className="block text-xs font-semibold text-[#4A4942] mb-1"
              >
                Nama Gelanggang
              </label>
              <input
                id="modal-gelanggang-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Gelanggang Taman Selasih"
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              />
            </div>

            <div>
              <label
                htmlFor="modal-gelanggang-branch"
                className="block text-xs font-semibold text-[#4A4942] mb-1"
              >
                Cawangan / Lokasi (Pilihan)
              </label>
              <input
                id="modal-gelanggang-branch"
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="PSSGMK® Cawangan Kulim"
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 min-h-[42px] px-4 py-2 rounded-lg bg-[#171715] text-white text-sm font-semibold hover:bg-[#2C2B27] cursor-pointer"
              >
                {editingId ? 'Simpan Perubahan' : 'Tambah & Masuk Gelanggang'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-[#DDDAD0] bg-white text-sm font-semibold text-[#4A4942] hover:bg-[#F5F4EF] cursor-pointer"
                >
                  Batal
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
