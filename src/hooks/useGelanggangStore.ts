import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  CoachProfile,
  createUid,
  GelanggangDB,
  GelanggangInfo,
  GelanggangRootDB,
  Payment,
  PaymentMethod,
  PaymentType,
  Student,
  todayISO,
} from '../types/silat';
import {
  clearIndexedDB,
  readRootFromIndexedDB,
  requestPersistentStorage,
  writeRootToIndexedDB,
} from '../utils/localDb';

const STORAGE_KEY = 'gelanggangTPU_v1';
const STORAGE_TS_KEY = 'gelanggangTPU_v1_ts';
const DEFAULT_GELANGGANG_ID = 'gelanggang-tpu';

function createBlankDB(): GelanggangDB {
  return {
    coaches: ['Gurulatih 1'],
    coachProfiles: [
      {
        id: createUid(),
        name: 'Gurulatih 1',
        phone: '',
        role: 'Gurulatih Gelanggang',
      },
    ],
    activeCoach: 'Gurulatih 1',
    students: [],
    attendance: [],
    payments: [],
    settings: {
      classFee: 5,
      annualFee: 40,
    },
  };
}

function createBlankRootDB(): GelanggangRootDB {
  return {
    version: 2,
    activeGelanggangId: DEFAULT_GELANGGANG_ID,
    gelanggangs: [
      {
        id: DEFAULT_GELANGGANG_ID,
        name: 'Gelanggang TPU',
        branch: 'PSSGMK® Cawangan Kulim',
      },
    ],
    dataByGelanggang: {
      [DEFAULT_GELANGGANG_ID]: createBlankDB(),
    },
  };
}

function normalizeDB(raw: unknown): GelanggangDB {
  const base = createBlankDB();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<GelanggangDB>;

  const rawCoaches = Array.isArray(obj.coaches)
    ? obj.coaches.filter(
        (c): c is string => typeof c === 'string' && c.trim().length > 0
      )
    : [];
  const coaches =
    rawCoaches.length > 0 ? Array.from(new Set(rawCoaches)) : base.coaches;

  const existingProfiles = Array.isArray(obj.coachProfiles)
    ? obj.coachProfiles
    : [];
  const coachProfiles: CoachProfile[] = coaches.map((name) => {
    const matched = existingProfiles.find((p) => p && p.name === name);
    return {
      id: matched?.id || createUid(),
      name,
      phone: matched?.phone || '',
      role: matched?.role || 'Gurulatih Gelanggang',
      gelanggangIds: Array.isArray(matched?.gelanggangIds)
        ? matched.gelanggangIds.filter((id): id is string => typeof id === 'string')
        : undefined,
    };
  });

  const activeCoach =
    typeof obj.activeCoach === 'string' && coaches.includes(obj.activeCoach)
      ? obj.activeCoach
      : coaches[0];

  const students: Student[] = Array.isArray(obj.students)
    ? obj.students.map((s) => ({
        id: String(s.id || createUid()),
        name: String(s.name || 'Tanpa Nama'),
        age: String(s.age ?? ''),
        gender: s.gender === 'Perempuan' ? 'Perempuan' : 'Lelaki',
        phone: String(s.phone ?? ''),
        active: s.active === 'no' ? 'no' : 'yes',
      }))
    : [];

  const attendance: AttendanceSession[] = Array.isArray(obj.attendance)
    ? obj.attendance.map((a) => ({
        date: String(a.date || todayISO()),
        note: String(a.note || ''),
        coach: String(a.coach || activeCoach),
        records: Array.isArray(a.records)
          ? a.records.map((r): AttendanceRecord => {
              const status: AttendanceStatus =
                r.status === 'Hadir' || r.status === 'Cuti'
                  ? r.status
                  : 'Tidak hadir';
              return {
                studentId: String(r.studentId),
                status,
                paid: typeof r.paid === 'boolean' ? r.paid : undefined,
                amount: typeof r.amount === 'number' ? r.amount : undefined,
              };
            })
          : [],
      }))
    : [];

  const payments: Payment[] = Array.isArray(obj.payments)
    ? obj.payments.map((p) => ({
        id: String(p.id || createUid()),
        studentId: String(p.studentId || ''),
        amount: Number(p.amount || 0),
        date: String(p.date || todayISO()),
        type: p.type === 'annual' || p.type === 'other' ? p.type : 'class',
        method: String(p.method || 'Tunai'),
        note: String(p.note || ''),
        coach: String(p.coach || activeCoach),
        sourceAttendanceDate: p.sourceAttendanceDate
          ? String(p.sourceAttendanceDate)
          : undefined,
      }))
    : [];

  const settings = {
    classFee:
      typeof obj.settings?.classFee === 'number' && obj.settings.classFee >= 0
        ? obj.settings.classFee
        : 5,
    annualFee:
      typeof obj.settings?.annualFee === 'number' && obj.settings.annualFee >= 0
        ? obj.settings.annualFee
        : 40,
  };

  return {
    coaches,
    coachProfiles,
    activeCoach,
    students,
    attendance,
    payments,
    settings,
  };
}

function normalizeRootDB(raw: unknown): GelanggangRootDB {
  const base = createBlankRootDB();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<GelanggangRootDB>;

  // Multi-gelanggang v2 format
  if (obj.version === 2 && Array.isArray(obj.gelanggangs) && obj.gelanggangs.length > 0) {
    const gelanggangs: GelanggangInfo[] = obj.gelanggangs.map((g) => {
      const rawBranch = String(g.branch || 'PSSGMK® Cawangan Kulim');
      return {
        id: String(g.id || createUid()),
        name: String(g.name || 'Gelanggang'),
        branch:
          rawBranch === 'PSSGMK Cawangan Kulim' ||
          rawBranch === 'PSSGMK Cawangan Kulim®'
            ? 'PSSGMK® Cawangan Kulim'
            : rawBranch,
      };
    });

    const dataByGelanggang: Record<string, GelanggangDB> = {};
    for (const g of gelanggangs) {
      dataByGelanggang[g.id] = normalizeDB(obj.dataByGelanggang?.[g.id]);
    }

    const activeGelanggangId =
      typeof obj.activeGelanggangId === 'string' &&
      gelanggangs.some((g) => g.id === obj.activeGelanggangId)
        ? obj.activeGelanggangId
        : gelanggangs[0].id;

    return {
      version: 2,
      activeGelanggangId,
      gelanggangs,
      dataByGelanggang,
    };
  }

  // Legacy single-gelanggang v1 format -> migrate cleanly into DEFAULT_GELANGGANG_ID
  return {
    version: 2,
    activeGelanggangId: DEFAULT_GELANGGANG_ID,
    gelanggangs: base.gelanggangs,
    dataByGelanggang: {
      [DEFAULT_GELANGGANG_ID]: normalizeDB(raw),
    },
  };
}

function loadRootFromLocalStorage(): {
  root: GelanggangRootDB;
  hasData: boolean;
  savedAt: number;
} {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return { root: createBlankRootDB(), hasData: false, savedAt: 0 };
    }
    const ts = Number(localStorage.getItem(STORAGE_TS_KEY) || '0') || 0;
    return {
      root: normalizeRootDB(JSON.parse(saved)),
      hasData: true,
      savedAt: ts,
    };
  } catch {
    return { root: createBlankRootDB(), hasData: false, savedAt: 0 };
  }
}

export interface DailyAttendanceInput {
  studentId: string;
  hadir: boolean;
  paid: boolean;
  amount: number;
}

export function useGelanggangStore() {
  const initialLocalRef = useRef(loadRootFromLocalStorage());
  const [root, rawSetRoot] = useState<GelanggangRootDB>(
    () => initialLocalRef.current.root
  );
  const hasMutatedRef = useRef(false);
  const readyToPersistRef = useRef(false);

  const setRoot = useCallback(
    (
      updater:
        | GelanggangRootDB
        | ((prev: GelanggangRootDB) => GelanggangRootDB)
    ) => {
      hasMutatedRef.current = true;
      readyToPersistRef.current = true;
      rawSetRoot(updater);
    },
    []
  );

  // Hydrate from IndexedDB on mount if IndexedDB has newer or recovered data
  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      void requestPersistentStorage();
      const idbEnvelope = await readRootFromIndexedDB();
      if (cancelled) return;

      const localInfo = initialLocalRef.current;

      if (
        idbEnvelope &&
        !hasMutatedRef.current &&
        (!localInfo.hasData || idbEnvelope.savedAt > localInfo.savedAt)
      ) {
        const normalized = normalizeRootDB(idbEnvelope.data);
        rawSetRoot(normalized);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
          localStorage.setItem(STORAGE_TS_KEY, String(idbEnvelope.savedAt));
        } catch {
          // Storage quota guard
        }
      } else if (!idbEnvelope && localInfo.hasData) {
        // Seed IndexedDB from existing LocalStorage data on first upgrade
        await writeRootToIndexedDB(
          localInfo.root,
          localInfo.savedAt || Date.now()
        );
      }

      readyToPersistRef.current = true;
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist every change to both LocalStorage and IndexedDB
  useEffect(() => {
    if (!readyToPersistRef.current) return;
    const savedAt = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(root));
      localStorage.setItem(STORAGE_TS_KEY, String(savedAt));
    } catch {
      // Storage quota or private mode guard
    }
    void writeRootToIndexedDB(root, savedAt);
  }, [root]);

  const activeGelanggang: GelanggangInfo =
    root.gelanggangs.find((g) => g.id === root.activeGelanggangId) ||
    root.gelanggangs[0];

  const db: GelanggangDB =
    root.dataByGelanggang[activeGelanggang.id] || createBlankDB();

  const updateActiveDB = useCallback(
    (updater: (prev: GelanggangDB) => GelanggangDB) => {
      setRoot((prevRoot) => {
        const targetId = prevRoot.activeGelanggangId;
        const current = prevRoot.dataByGelanggang[targetId] || createBlankDB();
        return {
          ...prevRoot,
          dataByGelanggang: {
            ...prevRoot.dataByGelanggang,
            [targetId]: updater(current),
          },
        };
      });
    },
    []
  );

  const selectGelanggang = useCallback((id: string) => {
    setRoot((prev) => {
      if (!prev.gelanggangs.some((g) => g.id === id)) return prev;
      return {
        ...prev,
        activeGelanggangId: id,
      };
    });
  }, []);

  const addGelanggang = useCallback(
    (
      name: string,
      branch = 'PSSGMK® Cawangan Kulim',
      switchActive = true
    ): GelanggangInfo | null => {
      const trimmed = name.trim();
      if (!trimmed) return null;

      const existing = root.gelanggangs.find(
        (g) => g.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (existing) {
        if (switchActive) {
          setRoot((prev) => ({
            ...prev,
            activeGelanggangId: existing.id,
          }));
        }
        return existing;
      }

      const info: GelanggangInfo = {
        id: `g-${createUid()}`,
        name: trimmed,
        branch: branch.trim() || 'PSSGMK® Cawangan Kulim',
      };

      setRoot((prev) => {
        const dup = prev.gelanggangs.find(
          (g) => g.name.toLowerCase() === trimmed.toLowerCase()
        );
        if (dup) {
          return switchActive
            ? { ...prev, activeGelanggangId: dup.id }
            : prev;
        }
        return {
          ...prev,
          activeGelanggangId: switchActive ? info.id : prev.activeGelanggangId,
          gelanggangs: [...prev.gelanggangs, info],
          dataByGelanggang: {
            ...prev.dataByGelanggang,
            [info.id]: createBlankDB(),
          },
        };
      });

      return info;
    },
    [root.gelanggangs]
  );

  const renameGelanggang = useCallback(
    (id: string, name: string, branch?: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setRoot((prev) => ({
        ...prev,
        gelanggangs: prev.gelanggangs.map((g) =>
          g.id === id
            ? {
                ...g,
                name: trimmed,
                branch:
                  branch !== undefined
                    ? branch.trim() || 'PSSGMK® Cawangan Kulim'
                    : g.branch,
              }
            : g
        ),
      }));
    },
    []
  );

  const deleteGelanggang = useCallback((id: string) => {
    setRoot((prev) => {
      if (prev.gelanggangs.length <= 1) return prev;
      const nextGelanggangs = prev.gelanggangs.filter((g) => g.id !== id);
      const nextData = { ...prev.dataByGelanggang };
      delete nextData[id];
      const nextActiveId =
        prev.activeGelanggangId === id
          ? nextGelanggangs[0].id
          : prev.activeGelanggangId;
      return {
        ...prev,
        activeGelanggangId: nextActiveId,
        gelanggangs: nextGelanggangs,
        dataByGelanggang: nextData,
      };
    });
  }, []);

  const setActiveCoach = useCallback(
    (coachName: string) => {
      updateActiveDB((prev) => ({
        ...prev,
        activeCoach: coachName,
      }));
    },
    [updateActiveDB]
  );

  const addCoach = useCallback(
    (
      name: string,
      phone = '',
      role = 'Gurulatih Gelanggang',
      gelanggangIds?: string[]
    ) => {
      const trimmed = name.trim();
      if (!trimmed) return null;

      setRoot((prevRoot) => {
        const targetIds =
          gelanggangIds && gelanggangIds.length > 0
            ? Array.from(new Set(gelanggangIds))
            : [prevRoot.activeGelanggangId];

        const nextData = { ...prevRoot.dataByGelanggang };

        for (const gId of targetIds) {
          const gDb = nextData[gId] || createBlankDB();
          const exists = gDb.coaches.some(
            (c) => c.toLowerCase() === trimmed.toLowerCase()
          );

          if (exists) {
            const matchedName =
              gDb.coaches.find(
                (c) => c.toLowerCase() === trimmed.toLowerCase()
              ) || trimmed;
            nextData[gId] = {
              ...gDb,
              coachProfiles: gDb.coachProfiles.map((p) =>
                p.name === matchedName
                  ? {
                      ...p,
                      phone: phone.trim() || p.phone,
                      role: role.trim() || p.role,
                      gelanggangIds: Array.from(
                        new Set([...(p.gelanggangIds || [gId]), ...targetIds])
                      ),
                    }
                  : p
              ),
              activeCoach:
                gId === prevRoot.activeGelanggangId
                  ? matchedName
                  : gDb.activeCoach,
            };
          } else {
            nextData[gId] = {
              ...gDb,
              coaches: [...gDb.coaches, trimmed],
              coachProfiles: [
                ...gDb.coachProfiles,
                {
                  id: createUid(),
                  name: trimmed,
                  phone: phone.trim(),
                  role: role.trim() || 'Gurulatih Gelanggang',
                  gelanggangIds: targetIds,
                },
              ],
              activeCoach:
                gId === prevRoot.activeGelanggangId
                  ? trimmed
                  : gDb.activeCoach,
            };
          }
        }

        return {
          ...prevRoot,
          dataByGelanggang: nextData,
        };
      });

      return trimmed;
    },
    []
  );

  const updateCoach = useCallback(
    (
      oldName: string,
      nextName: string,
      phone = '',
      role = 'Gurulatih Gelanggang',
      gelanggangIds?: string[]
    ) => {
      const trimmed = nextName.trim();
      if (!trimmed) return;

      setRoot((prevRoot) => {
        const targetIds =
          gelanggangIds && gelanggangIds.length > 0
            ? Array.from(new Set(gelanggangIds))
            : [prevRoot.activeGelanggangId];

        const nextData = { ...prevRoot.dataByGelanggang };

        for (const g of prevRoot.gelanggangs) {
          const gDb = nextData[g.id] || createBlankDB();
          const hasOld = gDb.coaches.includes(oldName);
          const shouldHave = targetIds.includes(g.id);

          if (shouldHave) {
            const coaches = hasOld
              ? gDb.coaches.map((c) => (c === oldName ? trimmed : c))
              : [...gDb.coaches, trimmed];

            const coachProfiles = hasOld
              ? gDb.coachProfiles.map((p) =>
                  p.name === oldName
                    ? {
                        ...p,
                        name: trimmed,
                        phone: phone.trim(),
                        role: role.trim() || 'Gurulatih Gelanggang',
                        gelanggangIds: targetIds,
                      }
                    : p
                )
              : [
                  ...gDb.coachProfiles,
                  {
                    id: createUid(),
                    name: trimmed,
                    phone: phone.trim(),
                    role: role.trim() || 'Gurulatih Gelanggang',
                    gelanggangIds: targetIds,
                  },
                ];

            const activeCoach =
              gDb.activeCoach === oldName ? trimmed : gDb.activeCoach;
            const attendance = gDb.attendance.map((a) =>
              a.coach === oldName ? { ...a, coach: trimmed } : a
            );
            const payments = gDb.payments.map((p) =>
              p.coach === oldName ? { ...p, coach: trimmed } : p
            );

            nextData[g.id] = {
              ...gDb,
              coaches: Array.from(new Set(coaches)),
              coachProfiles,
              activeCoach,
              attendance,
              payments,
            };
          } else if (hasOld && gDb.coaches.length > 1) {
            const coaches = gDb.coaches.filter((c) => c !== oldName);
            const coachProfiles = gDb.coachProfiles.filter(
              (p) => p.name !== oldName
            );
            const activeCoach =
              gDb.activeCoach === oldName ? coaches[0] : gDb.activeCoach;
            nextData[g.id] = {
              ...gDb,
              coaches,
              coachProfiles,
              activeCoach,
            };
          } else if (hasOld) {
            // Last coach in this gelanggang: rename in place and ensure g.id stays in gelanggangIds
            const mergedIds = Array.from(new Set([...targetIds, g.id]));
            nextData[g.id] = {
              ...gDb,
              coaches: gDb.coaches.map((c) => (c === oldName ? trimmed : c)),
              coachProfiles: gDb.coachProfiles.map((p) =>
                p.name === oldName
                  ? {
                      ...p,
                      name: trimmed,
                      phone: phone.trim(),
                      role: role.trim() || 'Gurulatih Gelanggang',
                      gelanggangIds: mergedIds,
                    }
                  : p
              ),
              activeCoach:
                gDb.activeCoach === oldName ? trimmed : gDb.activeCoach,
            };
          }
        }

        return {
          ...prevRoot,
          dataByGelanggang: nextData,
        };
      });
    },
    []
  );

  const deleteCoach = useCallback(
    (coachName: string) => {
      updateActiveDB((prev) => {
        if (prev.coaches.length <= 1) return prev;
        const coaches = prev.coaches.filter((c) => c !== coachName);
        const coachProfiles = prev.coachProfiles.filter(
          (p) => p.name !== coachName
        );
        const activeCoach =
          prev.activeCoach === coachName ? coaches[0] : prev.activeCoach;
        return {
          ...prev,
          coaches,
          coachProfiles,
          activeCoach,
        };
      });
    },
    [updateActiveDB]
  );

  const saveStudent = useCallback(
    (student: Omit<Student, 'id'> & { id?: string }) => {
      const id = student.id || createUid();
      const record: Student = {
        id,
        name: student.name.trim(),
        age: student.age.trim(),
        gender: student.gender,
        phone: student.phone.trim(),
        active: student.active,
      };
      updateActiveDB((prev) => {
        const exists = prev.students.some((s) => s.id === id);
        return {
          ...prev,
          students: exists
            ? prev.students.map((s) => (s.id === id ? record : s))
            : [...prev.students, record],
        };
      });
      return record;
    },
    [updateActiveDB]
  );

  const deleteStudent = useCallback(
    (studentId: string) => {
      updateActiveDB((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== studentId),
      }));
    },
    [updateActiveDB]
  );

  const saveAttendanceAndPayments = useCallback(
    (
      date: string,
      coach: string,
      note: string,
      entries: DailyAttendanceInput[],
      method: PaymentMethod | string = 'Tunai'
    ) => {
      updateActiveDB((prev) => {
        const chosenCoach = coach || prev.activeCoach;
        const records: AttendanceRecord[] = entries.map((item) => ({
          studentId: item.studentId,
          status: item.hadir ? 'Hadir' : 'Tidak hadir',
          paid: item.paid && item.amount > 0,
          amount: item.paid && item.amount > 0 ? Number(item.amount) : 0,
        }));

        const session = {
          date,
          note: note.trim(),
          coach: chosenCoach,
          records,
        };

        const attIdx = prev.attendance.findIndex((a) => a.date === date);
        const nextAttendance =
          attIdx >= 0
            ? prev.attendance.map((a, idx) => (idx === attIdx ? session : a))
            : [...prev.attendance, session];

        const entryMap = new Map(entries.map((e) => [e.studentId, e]));
        const isLinkedDailyPayment = (p: Payment) =>
          p.type === 'class' &&
          (p.sourceAttendanceDate === date ||
            (p.date === date && p.note === `Kelas ${date}`));

        const preservedPayments: Payment[] = [];
        const updatedStudentIds = new Set<string>();

        for (const p of prev.payments) {
          if (isLinkedDailyPayment(p)) {
            const entry = entryMap.get(p.studentId);
            if (entry && entry.paid && entry.amount > 0) {
              preservedPayments.push({
                ...p,
                amount: Number(entry.amount),
                coach: chosenCoach,
                method: p.method || method,
                sourceAttendanceDate: date,
              });
              updatedStudentIds.add(p.studentId);
            }
          } else {
            preservedPayments.push(p);
          }
        }

        for (const entry of entries) {
          if (
            entry.paid &&
            entry.amount > 0 &&
            !updatedStudentIds.has(entry.studentId)
          ) {
            preservedPayments.push({
              id: createUid(),
              studentId: entry.studentId,
              amount: Number(entry.amount),
              date,
              type: 'class',
              method,
              note: `Kelas ${date}`,
              coach: chosenCoach,
              sourceAttendanceDate: date,
            });
          }
        }

        return {
          ...prev,
          activeCoach: chosenCoach,
          attendance: nextAttendance,
          payments: preservedPayments,
        };
      });
    },
    [updateActiveDB]
  );

  const addPayment = useCallback(
    (payload: {
      studentId: string;
      amount: number;
      date: string;
      type: PaymentType;
      method: PaymentMethod | string;
      note: string;
      coach: string;
    }): Payment => {
      const payment: Payment = {
        id: createUid(),
        studentId: payload.studentId,
        amount: Number(payload.amount),
        date: payload.date,
        type: payload.type,
        method: payload.method,
        note: payload.note.trim(),
        coach: payload.coach,
      };
      updateActiveDB((prev) => ({
        ...prev,
        activeCoach: payload.coach || prev.activeCoach,
        payments: [...prev.payments, payment],
      }));
      return payment;
    },
    [updateActiveDB]
  );

  const deletePayment = useCallback(
    (paymentId: string) => {
      updateActiveDB((prev) => {
        const target = prev.payments.find((p) => p.id === paymentId);
        const nextPayments = prev.payments.filter((p) => p.id !== paymentId);
        if (!target || !target.sourceAttendanceDate) {
          return { ...prev, payments: nextPayments };
        }
        const nextAttendance = prev.attendance.map((a) => {
          if (a.date !== target.sourceAttendanceDate) return a;
          return {
            ...a,
            records: a.records.map((r) =>
              r.studentId === target.studentId
                ? { ...r, paid: false, amount: 0 }
                : r
            ),
          };
        });
        return {
          ...prev,
          payments: nextPayments,
          attendance: nextAttendance,
        };
      });
    },
    [updateActiveDB]
  );

  const updateSettings = useCallback(
    (classFee: number, annualFee: number) => {
      updateActiveDB((prev) => ({
        ...prev,
        settings: {
          classFee: Math.max(0, Number(classFee) || 0),
          annualFee: Math.max(0, Number(annualFee) || 0),
        },
      }));
    },
    [updateActiveDB]
  );

  const importBackup = useCallback((rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson);
      if (!parsed || typeof parsed !== 'object') return false;

      if (
        parsed.version === 2 &&
        Array.isArray(parsed.gelanggangs) &&
        parsed.gelanggangs.length > 0
      ) {
        setRoot(normalizeRootDB(parsed));
        return true;
      }

      if (
        Array.isArray(parsed.students) &&
        Array.isArray(parsed.payments) &&
        Array.isArray(parsed.attendance) &&
        Array.isArray(parsed.coaches)
      ) {
        setRoot((prev) => ({
          ...prev,
          dataByGelanggang: {
            ...prev.dataByGelanggang,
            [prev.activeGelanggangId]: normalizeDB(parsed),
          },
        }));
        return true;
      }

      return false;
    } catch {
      return false;
    }
  }, []);

  const wipeData = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(STORAGE_TS_KEY);
    } catch {
      // Ignore storage errors
    }
    void clearIndexedDB();
    setRoot(createBlankRootDB());
  }, [setRoot]);

  const getStudentName = useCallback(
    (studentId: string) => {
      return (
        db.students.find((s) => s.id === studentId)?.name || 'Pesilat Dipadam'
      );
    },
    [db.students]
  );

  return {
    root,
    gelanggangs: root.gelanggangs,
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
  };
}
