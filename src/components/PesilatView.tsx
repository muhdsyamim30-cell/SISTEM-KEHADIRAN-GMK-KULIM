import React, { useMemo, useState } from 'react';
import { Pencil, Search, Trash2, UserPlus } from 'lucide-react';
import {
  ActiveStatus,
  formatRM,
  GelanggangDB,
  Gender,
  Student,
} from '../types/silat';

interface PesilatViewProps {
  db: GelanggangDB;
  onSaveStudent: (student: Omit<Student, 'id'> & { id?: string }) => Student;
  onDeleteStudent: (studentId: string) => void;
  onNotify: (msg: string, isError?: boolean) => void;
  onRequestConfirm: (
    title: string,
    message: string,
    onConfirm: () => void
  ) => void;
}

export const PesilatView: React.FC<PesilatViewProps> = ({
  db,
  onSaveStudent,
  onDeleteStudent,
  onNotify,
  onRequestConfirm,
}) => {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<Gender>('Lelaki');
  const [phone, setPhone] = useState('');
  const [active, setActive] = useState<ActiveStatus>('yes');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'yes' | 'no'>('all');

  const resetForm = () => {
    setEditingId(undefined);
    setName('');
    setAge('');
    setGender('Lelaki');
    setPhone('');
    setActive('yes');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onNotify('Sila masukkan nama penuh pesilat.', true);
      return;
    }
    onSaveStudent({
      id: editingId,
      name,
      age,
      gender,
      phone,
      active,
    });
    onNotify(editingId ? 'Maklumat pesilat dikemas kini.' : 'Pesilat baharu didaftarkan.');
    resetForm();
  };

  const startEdit = (s: Student) => {
    setEditingId(s.id);
    setName(s.name);
    setAge(s.age);
    setGender(s.gender);
    setPhone(s.phone);
    setActive(s.active);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDelete = (s: Student) => {
    onRequestConfirm(
      'Padam Pesilat?',
      `Padam "${s.name}" daripada senarai pesilat? Rekod sejarah transaksi terdahulu akan dikekalkan.`,
      () => {
        onDeleteStudent(s.id);
        if (editingId === s.id) resetForm();
        onNotify(`"${s.name}" telah dipadam.`);
      }
    );
  };

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.students.filter((s) => {
      if (statusFilter !== 'all' && s.active !== statusFilter) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.phone.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [db.students, search, statusFilter]);

  const totalPaidByStudent = useMemo(() => {
    const totals = new Map<string, number>();
    for (const p of db.payments) {
      totals.set(p.studentId, (totals.get(p.studentId) || 0) + p.amount);
    }
    return totals;
  }, [db.payments]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#967128]">
          Pendaftaran Ahli Gelanggang
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171715]">
          Senarai Pesilat
        </h1>
        <p className="mt-1 text-sm text-[#5E5D55]">
          Daftar ahli baharu atau kemas kini maklumat pesilat untuk kehadiran dan bayaran.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 rounded-2xl bg-white border border-[#E5E3DC] p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#171715]">
              {editingId ? 'Kemas Kini Pesilat' : 'Daftar Pesilat Baharu'}
            </h2>
            <UserPlus className="w-4 h-4 text-[#967128]" />
          </div>

          <div>
            <label
              htmlFor="st-name"
              className="block text-xs font-semibold text-[#4A4942] mb-1.5"
            >
              Nama Penuh
            </label>
            <input
              id="st-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Ahmad bin Ali"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="st-age"
                className="block text-xs font-semibold text-[#4A4942] mb-1.5"
              >
                Umur
              </label>
              <input
                id="st-age"
                type="number"
                min="1"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="14"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              />
            </div>

            <div>
              <label
                htmlFor="st-gender"
                className="block text-xs font-semibold text-[#4A4942] mb-1.5"
              >
                Jantina
              </label>
              <select
                id="st-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              >
                <option value="Lelaki">Lelaki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="st-phone"
                className="block text-xs font-semibold text-[#4A4942] mb-1.5"
              >
                No. Telefon
              </label>
              <input
                id="st-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01X-XXXXXXX"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              />
            </div>

            <div>
              <label
                htmlFor="st-active"
                className="block text-xs font-semibold text-[#4A4942] mb-1.5"
              >
                Status
              </label>
              <select
                id="st-active"
                value={active}
                onChange={(e) => setActive(e.target.value as ActiveStatus)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              >
                <option value="yes">Aktif</option>
                <option value="no">Tidak aktif</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#171715] text-white text-sm font-semibold hover:bg-[#2C2B27] cursor-pointer"
            >
              {editingId ? 'Simpan Perubahan' : 'Daftar Pesilat'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#DDDAD0] bg-white text-sm font-semibold text-[#4A4942] hover:bg-[#F5F4EF] cursor-pointer"
              >
                Batal
              </button>
            )}
          </div>
        </form>

        <section className="lg:col-span-8 rounded-2xl bg-white border border-[#E5E3DC] overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#ECEAE2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#171715]">
                Ahli Berdaftar ({filteredStudents.length})
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-[#8C8A80] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama / telefon..."
                  className="w-full sm:w-52 min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#F2F1EC] rounded-lg">
                {(
                  [
                    ['all', 'Semua'],
                    ['yes', 'Aktif'],
                    ['no', 'Tidak Aktif'],
                  ] as ['all' | 'yes' | 'no', string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setStatusFilter(val)}
                    className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      statusFilter === val
                        ? 'bg-white text-[#171715] shadow-xs'
                        : 'text-[#5E5D55] hover:text-[#171715]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-[#4A4942]">
                Tiada pesilat ditemui.
              </p>
              <p className="mt-1 text-xs text-[#6D6C65]">
                Gunakan borang di sebelah untuk mendaftar pesilat baharu.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#ECEAE2]">
              {filteredStudents.map((s) => {
                const paidTotal = totalPaidByStudent.get(s.id) || 0;
                return (
                  <div
                    key={s.id}
                    className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF9F6]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#171715] truncate">
                          {s.name}
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            s.active === 'no' ? 'text-[#78766E]' : 'text-[#15803D]'
                          }`}
                        >
                          · {s.active === 'no' ? 'Tidak aktif' : 'Aktif'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#6D6C65] tabular-nums">
                        {s.age ? `${s.age} tahun` : 'Umur -'} · {s.gender} ·{' '}
                        {s.phone || 'Tiada telefon'} · Jumlah bayaran:{' '}
                        <strong className="text-[#171715]">{formatRM(paidTotal)}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(s)}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDDAD0] bg-white text-xs font-semibold text-[#171715] hover:bg-[#F5F4EF] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelete(s)}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#E5E3DC] text-[#78766E] hover:text-[#B91C1C] hover:border-red-200 hover:bg-red-50 cursor-pointer"
                        aria-label={`Padam ${s.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
