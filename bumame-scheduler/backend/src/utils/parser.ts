import { z } from 'zod';

export const lokasiEnum = z.enum(['BSD', 'Cideng', 'TB_Simatupang']);
export const statusKunjunganEnum = z.enum(['dijadwalkan', 'selesai', 'dibatalkan']);

export const appointmentInputSchema = z.object({
  nama_pasien: z.string().min(2, 'Nama terlalu pendek'),
  no_telepon: z.string().min(6),
  tanggal_lahir: z.string().optional(),
  identitas: z.string().optional(),
  email: z.string().email().optional(),
  tanggal_kunjungan: z.string(), // normalized ISO date (yyyy-mm-dd)
  jam_kunjungan: z.string(), // HH:mm
  lokasi_klinik: lokasiEnum,
  jenis_pemeriksaan: z.string().min(2),
  status_pembayaran: z.string().optional(),
  catatan_medis: z.string().optional(),
});

export type AppointmentInput = z.infer<typeof appointmentInputSchema>;

const lokasiAliases: Record<string, 'BSD' | 'Cideng' | 'TB_Simatupang'> = {
  'bsd': 'BSD',
  'bumame bsd': 'BSD',
  'cideng': 'Cideng',
  'cideng bumame': 'Cideng',
  'tb simatupang': 'TB_Simatupang',
  'simatupang': 'TB_Simatupang',
  'tb_simatupang': 'TB_Simatupang',
};

function normalizePhone(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const digits = raw.replace(/[^0-9+]/g, '');
  if (digits.startsWith('0')) return '+62' + digits.slice(1);
  if (digits.startsWith('62')) return '+' + digits;
  if (!digits.startsWith('+') && digits.length >= 8) return '+62' + digits;
  return digits;
}

function normalizeTime(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const m = raw.trim().replace(/\./g, ':').match(/(\d{1,2}):(\d{2})/);
  if (!m) return undefined;
  const hh = String(parseInt(m[1], 10)).padStart(2, '0');
  const mm = m[2];
  return `${hh}:${mm}`;
}

function normalizeDate(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const text = raw.trim().toLowerCase();
  // Replace Indonesian month names if present
  const bulanMap: Record<string, string> = {
    'januari':'01','februari':'02','maret':'03','april':'04','mei':'05','juni':'06',
    'juli':'07','agustus':'08','september':'09','oktober':'10','november':'11','desember':'12'
  };
  let t = text.replace(/(senin|selasa|rabu|kamis|jumat|sabtu|minggu),?\s*/g, '');
  for (const [nama, num] of Object.entries(bulanMap)) {
    t = t.replace(new RegExp(`\\b${nama}\\b`, 'g'), num);
  }
  // Support dd-mm-yy(yy) or dd/mm/yy or yyyy-mm-dd
  const m1 = t.match(/(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/);
  if (m1) {
    let [ , d, m, y] = m1;
    if (y.length === 2) y = (parseInt(y,10) >= 70 ? '19' : '20') + y;
    const yyyy = y;
    const mm = String(parseInt(m,10)).padStart(2,'0');
    const dd = String(parseInt(d,10)).padStart(2,'0');
    return `${yyyy}-${mm}-${dd}`;
  }
  const m2 = t.match(/(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/);
  if (m2) {
    const [ , y, m, d] = m2;
    const yyyy = y;
    const mm = String(parseInt(m,10)).padStart(2,'0');
    const dd = String(parseInt(d,10)).padStart(2,'0');
    return `${yyyy}-${mm}-${dd}`;
  }
  return undefined;
}

function detectLokasi(raw: string | undefined): 'BSD' | 'Cideng' | 'TB_Simatupang' | undefined {
  if (!raw) return undefined;
  const key = raw.trim().toLowerCase();
  if (lokasiAliases[key]) return lokasiAliases[key];
  // fuzzy contains
  if (key.includes('bsd')) return 'BSD';
  if (key.includes('cideng')) return 'Cideng';
  if (key.includes('simatupang') || key.includes('tb simatupang')) return 'TB_Simatupang';
  return undefined;
}

export function parseWhatsappText(raw: string) {
  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const joined = lines.join('\n');

  const getField = (regexes: RegExp[]): string | undefined => {
    for (const r of regexes) {
      const m = joined.match(r);
      if (m && m[1]) return m[1].trim();
    }
    return undefined;
  };

  const nama = getField([
    /(?:^|\n)[0-9.\-\)]*\s*nama\s*[:\-]?\s*(.+)/i,
  ]);
  const telp = getField([
    /(?:^|\n)[0-9.\-\)]*\s*(?:no\s*hp|nomor(?:\s*telepon)?|telepon)\s*[:\-]?\s*([+0-9\s\-]+)/i,
  ]);
  const lahir = getField([
    /(?:^|\n)[0-9.\-\)]*\s*(?:tgl\s*lahir|tanggal\s*lahir|dob)\s*[:\-]?\s*([^\n]+)/i,
  ]);
  const identitas = getField([
    /(?:^|\n)[0-9.\-\)]*\s*(?:nik|paspor|passport|ktp)\s*[:\-]?\s*([^\n]+)/i,
  ]);
  const email = getField([
    /([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i,
  ]);
  const tanggalKunj = getField([
    /(?:^|\n)[0-9.\-\)]*\s*(?:hari\s*&?\s*tanggal\s*(?:pemesanan|kunjungan)?|tanggal\s*(?:kunjungan|janji|pemeriksaan)?)\s*[:\-]?\s*([^\n]+)/i,
    /(\d{1,2}[\-\/.]\d{1,2}[\-\/.]\d{2,4})/i,
  ]);
  const jamKunj = getField([
    /(?:^|\n)[0-9.\-\)]*\s*(?:jam(?:\s*pemesanan|\s*kunjungan)?)\s*[:\-]?\s*([^\n]+)/i,
    /(\d{1,2}[.:]\d{2})/,
  ]);
  const lokasiRaw = getField([
    /(?:^|\n).*\b(?:lokasi|site|di)\b[^\n]*\b(bsd|cideng|tb\s*simatupang|simatupang)\b[^\n]*/i,
    /(?:^|\n).*\b(?:walk-?in|layanan)\b[^\n]*\b(bsd|cideng|tb\s*simatupang|simatupang)\b[^\n]*/i,
    /(bsd|cideng|tb\s*simatupang|simatupang)/i,
  ]);
  const jenis = getField([
    /(?:^|\n)[0-9.\-\)]*\s*(?:tipe\s*layanan|jenis\s*(?:pemeriksaan|layanan))\s*[:\-]?\s*([^\n]+)/i,
    /walk-?in\s+bumame\s+(bsd|cideng|tb\s*simatupang)/i,
  ]);
  const statusBayar = getField([
    /(bayar\s*(?:langsung|on\s*-?site|di\s*site|cash)|lunas|belum\s*lunas)/i,
  ]);
  const catatan = getField([
    /(?:^|\n)[0-9.\-\)]*\s*(?:catatan|alergi|obat)\s*[:\-]?\s*([^\n]+)/i,
  ]);

  const normalized: AppointmentInput = {
    nama_pasien: (nama ?? '').trim(),
    no_telepon: normalizePhone(telp ?? '') ?? '',
    tanggal_lahir: normalizeDate(lahir ?? ''),
    identitas: identitas?.trim(),
    email: email?.trim(),
    tanggal_kunjungan: normalizeDate(tanggalKunj ?? '') ?? '',
    jam_kunjungan: normalizeTime(jamKunj ?? '') ?? '',
    lokasi_klinik: detectLokasi(lokasiRaw ?? jenis ?? '') ?? 'BSD',
    jenis_pemeriksaan: (jenis ?? 'Walk-in').toString().trim(),
    status_pembayaran: statusBayar?.trim(),
    catatan_medis: catatan?.trim(),
  };

  const result = appointmentInputSchema.safeParse(normalized);
  return { data: normalized, success: result.success, errors: result.success ? undefined : result.error.flatten() };
}
