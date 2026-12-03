import {
  AttendanceSession,
  GelanggangRootDB,
  Student,
  todayISO,
} from '../types/silat';

export interface AttendanceExportRow {
  gelanggang: string;
  tarikh: string;
  gurulatih: string;
  namaPesilat: string;
  noTelefon: string;
  statusKehadiran: string;
  statusBayaran: string;
  jumlahRM: string;
  catatan: string;
}

const HEADERS = [
  'Gelanggang',
  'Tarikh',
  'Gurulatih',
  'Nama Pesilat',
  'No Telefon',
  'Status Kehadiran',
  'Status Bayaran',
  'Jumlah Bayaran (RM)',
  'Catatan Sesi',
];

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'gelanggang'
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildAttendanceRows(params: {
  gelanggangName: string;
  sessions: AttendanceSession[];
  students: Student[];
}): AttendanceExportRow[] {
  const { gelanggangName, sessions, students } = params;
  const studentMap = new Map(students.map((s) => [s.id, s]));

  const sortedSessions = [...sessions].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const rows: AttendanceExportRow[] = [];

  for (const session of sortedSessions) {
    for (const rec of session.records) {
      const student = studentMap.get(rec.studentId);
      const amt = rec.paid && (rec.amount ?? 0) > 0 ? Number(rec.amount) : 0;
      const paidText = amt > 0 ? 'Sudah Bayar' : 'Belum Bayar';

      rows.push({
        gelanggang: gelanggangName,
        tarikh: session.date,
        gurulatih: session.coach || '-',
        namaPesilat: student?.name || 'Pesilat Dipadam',
        noTelefon: student?.phone || '-',
        statusKehadiran: rec.status || 'Tidak hadir',
        statusBayaran: paidText,
        jumlahRM: amt.toFixed(2),
        catatan: session.note || '-',
      });
    }
  }

  return rows;
}

export function buildRootAttendanceRows(
  root: GelanggangRootDB
): AttendanceExportRow[] {
  const rows: AttendanceExportRow[] = [];
  for (const g of root.gelanggangs) {
    const gDb = root.dataByGelanggang[g.id];
    if (!gDb) continue;
    rows.push(
      ...buildAttendanceRows({
        gelanggangName: g.name,
        sessions: gDb.attendance,
        students: gDb.students,
      })
    );
  }
  return rows.sort((a, b) => b.tarikh.localeCompare(a.tarikh));
}

export function downloadAttendanceCSV(
  rows: AttendanceExportRow[],
  filenamePrefix: string
): number {
  const csvLines = [
    HEADERS,
    ...rows.map((r) => [
      r.gelanggang,
      r.tarikh,
      r.gurulatih,
      r.namaPesilat,
      r.noTelefon,
      r.statusKehadiran,
      r.statusBayaran,
      r.jumlahRM,
      r.catatan,
    ]),
  ];

  const csvContent =
    '\ufeff' +
    csvLines
      .map((line) =>
        line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\r\n');

  const blob = new Blob([csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  triggerDownload(blob, `${slugify(filenamePrefix)}-${todayISO()}.csv`);
  return rows.length;
}

export function downloadAttendanceExcel(
  rows: AttendanceExportRow[],
  title: string,
  filenamePrefix: string
): number {
  const headerCells = HEADERS.map(
    (h) =>
      `<th style="background-color:#171715;color:#E6C77A;font-weight:bold;padding:8px 10px;border:1px solid #D9D6CC;text-align:left;">${escapeHtml(
        h
      )}</th>`
  ).join('');

  const bodyRows = rows
    .map((r) => {
      const cells = [
        r.gelanggang,
        r.tarikh,
        r.gurulatih,
        r.namaPesilat,
        r.noTelefon,
        r.statusKehadiran,
        r.statusBayaran,
        r.jumlahRM,
        r.catatan,
      ];
      return `<tr>${cells
        .map((val, idx) => {
          const isNumeric = idx === 7;
          return `<td style="padding:6px 10px;border:1px solid #D9D6CC;${
            isNumeric ? 'text-align:right;mso-number-format:\\"0\\.00\\";' : 'mso-number-format:\\"\\@\\";'
          }">${escapeHtml(String(val))}</td>`;
        })
        .join('')}</tr>`;
    })
    .join('');

  const htmlWorkbook = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8" />
<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Rekod Kehadiran</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
</head>
<body>
  <table border="1" cellspacing="0" cellpadding="4">
    <thead>
      <tr>
        <th colspan="${HEADERS.length}" style="font-size:14pt;font-weight:bold;padding:10px;background-color:#FAF7EE;color:#171715;border:1px solid #D9D6CC;text-align:left;">
          ${escapeHtml(title)}
        </th>
      </tr>
      <tr>${headerCells}</tr>
    </thead>
    <tbody>
      ${bodyRows}
    </tbody>
  </table>
</body>
</html>`;

  const blob = new Blob(['\ufeff' + htmlWorkbook], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  triggerDownload(blob, `${slugify(filenamePrefix)}-${todayISO()}.xls`);
  return rows.length;
}
