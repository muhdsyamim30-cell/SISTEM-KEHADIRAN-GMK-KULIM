import React, { useMemo, useState } from 'react';
import {
  Check,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  CoachProfile,
  formatRM,
  GelanggangDB,
  GelanggangInfo,
} from '../types/silat';

interface JurulatihViewProps {
  db: GelanggangDB;
  gelanggangs: GelanggangInfo[];
  activeGelanggang: GelanggangInfo;
  onAddGelanggang: (
    name: string,
    branch?: string,
    switchActive?: boolean
  ) => GelanggangInfo | null;
  onAddCoach: (
    name: string,
    phone?: string,
    role?: string,
    gelanggangIds?: string[]
  ) => string | null;
  onUpdateCoach: (
    oldName: string,
    nextName: string,
    phone?: string,
    role?: string,
    gelanggangIds?: string[]
  ) => void;
  onDeleteCoach: (name: string) => void;
  onSelectActiveCoach: (name: string) => void;
  onNotify: (msg: string, isError?: boolean) => void;
  onRequestConfirm: (
    title: string,
    message: string,
    onConfirm: () => void
  ) => void;
}

export const JurulatihView: React.FC<JurulatihViewProps> = ({
  db,
  gelanggangs,
  activeGelanggang,
  onAddGelanggang,
  onAddCoach,
  onUpdateCoach,
  onDeleteCoach,
  onSelectActiveCoach,
  onNotify,
  onRequestConfirm,
}) => {
  const [editingName, setEditingName] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('Gurulatih Gelanggang');
  const [selectedGelanggangIds, setSelectedGelanggangIds] = useState<string[]>([
    activeGelanggang.id,
  ]);
  const [showNewGelanggang, setShowNewGelanggang] = useState(false);
  const [newGelanggangName, setNewGelanggangName] = useState('');

  const resetForm = () => {
    setEditingName(null);
    setName('');
    setPhone('');
    setRole('Gurulatih Gelanggang');
    setSelectedGelanggangIds([activeGelanggang.id]);
    setShowNewGelanggang(false);
    setNewGelanggangName('');
  };

  const toggleGelanggang = (gId: string) => {
    setSelectedGelanggangIds((prev) =>
      prev.includes(gId) ? prev.filter((id) => id !== gId) : [...prev, gId]
    );
  };

  const handleAddInlineGelanggang = () => {
    const trimmed = newGelanggangName.trim();
    if (!trimmed) {
      onNotify('Sila masukkan nama gelanggang baharu.', true);
      return;
    }
    const created = onAddGelanggang(trimmed, 'PSSGMK® Cawangan Kulim', false);
    if (created) {
      setSelectedGelanggangIds((prev) =>
        prev.includes(created.id) ? prev : [...prev, created.id]
      );
      setNewGelanggangName('');
      setShowNewGelanggang(false);
      onNotify(`Gelanggang "${created.name}" ditambah dan ditanda untuk gurulatih ini.`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      onNotify('Sila masukkan nama gurulatih.', true);
      return;
    }

    const chosenIds =
      selectedGelanggangIds.length > 0
        ? selectedGelanggangIds
        : [activeGelanggang.id];

    if (editingName) {
      onUpdateCoach(editingName, trimmed, phone, role, chosenIds);
      onNotify(`Maklumat gurulatih "${trimmed}" dikemas kini.`);
      resetForm();
      return;
    }

    const exists = db.coaches.some(
      (c) => c.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      onNotify(`Gurulatih "${trimmed}" sudah wujud dalam senarai.`, true);
      return;
    }

    onAddCoach(trimmed, phone, role, chosenIds);
    onNotify(`Gurulatih baharu "${trimmed}" ditambah dan diaktifkan.`);
    resetForm();
  };

  const startEdit = (profile: CoachProfile) => {
    setEditingName(profile.name);
    setName(profile.name);
    setPhone(profile.phone || '');
    setRole(profile.role || 'Gurulatih Gelanggang');
    setSelectedGelanggangIds(
      profile.gelanggangIds && profile.gelanggangIds.length > 0
        ? profile.gelanggangIds
        : [activeGelanggang.id]
    );
  };

  const confirmDelete = (coachName: string) => {
    if (db.coaches.length <= 1) {
      onNotify('Sekurang-kurangnya satu gurulatih mesti dikekalkan.', true);
      return;
    }
    onRequestConfirm(
      'Padam Gurulatih?',
      `Padam "${coachName}" daripada senarai gurulatih? Rekod kehadiran dan transaksi terdahulu tetap dikekalkan.`,
      () => {
        onDeleteCoach(coachName);
        if (editingName === coachName) resetForm();
        onNotify(`Gurulatih "${coachName}" dipadam.`);
      }
    );
  };

  const coachStats = useMemo(() => {
    const map = new Map<string, { sessions: number; totalCollected: number }>();
    for (const c of db.coaches) {
      map.set(c, { sessions: 0, totalCollected: 0 });
    }
    for (const a of db.attendance) {
      const cur = map.get(a.coach) || { sessions: 0, totalCollected: 0 };
      cur.sessions += 1;
      map.set(a.coach, cur);
    }
    for (const p of db.payments) {
      const cur = map.get(p.coach) || { sessions: 0, totalCollected: 0 };
      cur.totalCollected += p.amount;
      map.set(p.coach, cur);
    }
    return map;
  }, [db.coaches, db.attendance, db.payments]);

  const gelanggangNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of gelanggangs) {
      map.set(g.id, g.name);
    }
    return map;
  }, [gelanggangs]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#967128]">
          Pengurusan Tenaga Pengajar
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171715]">
          Menu Gurulatih
        </h1>
        <p className="mt-1 text-sm text-[#5E5D55]">
          Tambah gurulatih dan pilih gelanggang yang gurulatih mengajar. Gurulatih akan tersedia terus semasa merekod kehadiran dan bayaran.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Add / Edit Coach Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-white border border-[#E5E3DC] p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#171715]">
              {editingName ? 'Kemas Kini Gurulatih' : 'Tambah Gurulatih Baharu'}
            </h2>
            <UserPlus className="w-4 h-4 text-[#967128]" />
          </div>

          <div>
            <label
              htmlFor="coach-name"
              className="block text-xs font-semibold text-[#4A4942] mb-1.5"
            >
              Nama Gurulatih
            </label>
            <input
              id="coach-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Cikgu Mohd Syamim"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="coach-role"
                className="block text-xs font-semibold text-[#4A4942] mb-1.5"
              >
                Peranan / Jawatan
              </label>
              <input
                id="coach-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Ketua Gurulatih"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              />
            </div>

            <div>
              <label
                htmlFor="coach-phone"
                className="block text-xs font-semibold text-[#4A4942] mb-1.5"
              >
                No. Telefon (Pilihan)
              </label>
              <input
                id="coach-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01X-XXXXXXX"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D9D6CC] bg-white text-sm text-[#171715] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
              />
            </div>
          </div>

          {/* Gelanggang yang Jurulatih Mengajar */}
          <div className="rounded-xl bg-[#FAF9F6] border border-[#ECEAE2] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#171715] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#967128]" />
                <span>Gelanggang yang Diajar</span>
              </span>
              <button
                type="button"
                onClick={() => setShowNewGelanggang((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#967128] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showNewGelanggang ? 'Tutup' : 'Tambah Gelanggang'}</span>
              </button>
            </div>

            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {gelanggangs.map((g) => {
                const checked = selectedGelanggangIds.includes(g.id);
                return (
                  <label
                    key={g.id}
                    className={`min-h-[40px] px-3 py-2 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      checked
                        ? 'bg-white border-[#C29A48] text-[#171715]'
                        : 'bg-white/60 border-[#E5E3DC] text-[#5E5D55]'
                    }`}
                  >
                    <span className="text-xs font-semibold truncate">
                      {g.name}
                    </span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleGelanggang(g.id)}
                      className="w-4 h-4 accent-[#171715] rounded cursor-pointer shrink-0"
                    />
                  </label>
                );
              })}
            </div>

            {showNewGelanggang && (
              <div className="pt-2 border-t border-[#E5E3DC] flex gap-2">
                <input
                  type="text"
                  value={newGelanggangName}
                  onChange={(e) => setNewGelanggangName(e.target.value)}
                  placeholder="Nama gelanggang baharu..."
                  className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[#D9D6CC] bg-white text-xs text-[#171715] focus:outline-none focus:ring-2 focus:ring-[#C29A48]"
                />
                <button
                  type="button"
                  onClick={handleAddInlineGelanggang}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#C29A48] text-[#171715] text-xs font-bold hover:bg-[#B28B3A] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Tambah
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#171715] text-white text-sm font-semibold hover:bg-[#2C2B27] cursor-pointer"
            >
              {editingName ? 'Simpan Perubahan' : 'Tambah Gurulatih'}
            </button>
            {editingName && (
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

        {/* Coach Directory */}
        <section className="lg:col-span-7 rounded-2xl bg-white border border-[#E5E3DC] overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#ECEAE2] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#171715]">
                Senarai Gurulatih ({db.coachProfiles.length})
              </h2>
              <p className="text-xs text-[#6D6C65]">
                Gurulatih di {activeGelanggang.name} berserta senarai gelanggang yang diajar.
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#ECEAE2]">
            {db.coachProfiles.map((profile) => {
              const isCurrent = db.activeCoach === profile.name;
              const stats = coachStats.get(profile.name) || {
                sessions: 0,
                totalCollected: 0,
              };

              const teachingNames = (
                profile.gelanggangIds && profile.gelanggangIds.length > 0
                  ? profile.gelanggangIds
                  : [activeGelanggang.id]
              )
                .map((id) => gelanggangNameById.get(id))
                .filter((n): n is string => Boolean(n));

              return (
                <div
                  key={profile.id}
                  className={`px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isCurrent ? 'bg-[#FAF7EE]' : 'hover:bg-[#FAF9F6]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#171715] truncate">
                        {profile.name}
                      </span>
                      {isCurrent && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#967128]">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Aktif Semasa</span>
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#6D6C65] tabular-nums">
                      {profile.role || 'Gurulatih Gelanggang'}
                      {profile.phone ? ` · ${profile.phone}` : ''} ·{' '}
                      {stats.sessions} sesi · Kutipan direkod:{' '}
                      <strong className="text-[#171715]">
                        {formatRM(stats.totalCollected)}
                      </strong>
                    </p>
                    <p className="mt-1 text-xs text-[#4A4942]">
                      Mengajar di:{' '}
                      <span className="font-semibold text-[#171715]">
                        {teachingNames.length > 0
                          ? teachingNames.join(', ')
                          : activeGelanggang.name}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isCurrent && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectActiveCoach(profile.name);
                          onNotify(
                            `"${profile.name}" ditetapkan sebagai gurulatih aktif.`
                          );
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#171715] text-white text-xs font-semibold hover:bg-[#2C2B27] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 text-[#E6C77A]" />
                        <span>Pilih Aktif</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => startEdit(profile)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDDAD0] bg-white text-xs font-semibold text-[#171715] hover:bg-[#F5F4EF] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    {db.coaches.length > 1 && (
                      <button
                        type="button"
                        onClick={() => confirmDelete(profile.name)}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#E5E3DC] text-[#78766E] hover:text-[#B91C1C] hover:border-red-200 hover:bg-red-50 cursor-pointer"
                        aria-label={`Padam ${profile.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
