export type Gender = 'Lelaki' | 'Perempuan';
export type ActiveStatus = 'yes' | 'no';
export type AttendanceStatus = 'Hadir' | 'Tidak hadir' | 'Cuti';
export type PaymentType = 'class' | 'annual' | 'other';
export type PaymentMethod = 'Tunai' | 'Pindahan bank' | 'QR / DuitNow' | 'Lain-lain';

export interface Student {
  id: string;
  name: string;
  age: string;
  gender: Gender;
  phone: string;
  active: ActiveStatus;
}

export interface CoachProfile {
  id: string;
  name: string;
  phone?: string;
  role?: string;
  gelanggangIds?: string[];
}

export interface AttendanceRecord {
  studentId: string;
  status: AttendanceStatus;
  paid?: boolean;
  amount?: number;
}

export interface AttendanceSession {
  date: string;
  note: string;
  coach: string;
  records: AttendanceRecord[];
}

export interface Payment {
  id: string;
  studentId: string;
  amount: number;
  date: string;
  type: PaymentType;
  method: PaymentMethod | string;
  note: string;
  coach: string;
  sourceAttendanceDate?: string;
}

export interface AppSettings {
  classFee: number;
  annualFee: number;
}

export interface GelanggangDB {
  coaches: string[];
  coachProfiles: CoachProfile[];
  activeCoach: string;
  students: Student[];
  attendance: AttendanceSession[];
  payments: Payment[];
  settings: AppSettings;
}

export interface GelanggangInfo {
  id: string;
  name: string;
  branch?: string;
}

export interface GelanggangRootDB {
  version: 2;
  activeGelanggangId: string;
  gelanggangs: GelanggangInfo[];
  dataByGelanggang: Record<string, GelanggangDB>;
}

export type AppPage =
  | 'utama'
  | 'kehadiran'
  | 'bayaran'
  | 'pesilat'
  | 'jurulatih'
  | 'laporan'
  | 'tetapan';

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createUid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function formatRM(value: number | string | undefined): string {
  const num = Number(value || 0);
  return `RM${num.toFixed(2)}`;
}

export function formatRMCompact(value: number | string | undefined): string {
  const num = Number(value || 0);
  return Number.isInteger(num) ? `RM${num}` : `RM${num.toFixed(2)}`;
}

export function formatDateMY(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const months = [
    'Jan',
    'Feb',
    'Mac',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Ogos',
    'Sep',
    'Okt',
    'Nov',
    'Dis',
  ];
  const monthIdx = Number(m) - 1;
  return `${Number(d)} ${months[monthIdx] ?? m} ${y}`;
}

export function paymentTypeLabel(type: PaymentType): string {
  switch (type) {
    case 'class':
      return 'Bayaran Harian / Kelas';
    case 'annual':
      return 'Yuran Tahunan';
    default:
      return 'Lain-lain';
  }
}
