import { Router } from 'express';
import { prisma } from '../utils/prisma';
import { appointmentInputSchema } from '../utils/parser';
import { z } from 'zod';

export const router = Router();

// List with filters
router.get('/', async (req, res) => {
  try {
    const { lokasi, start, end, status, q, date } = req.query as Record<string, string | undefined>;
    const where: any = {};
    if (lokasi) where.lokasi_klinik = lokasi;
    if (status) where.status_kunjungan = status;
    if (date) {
      const d = new Date(date);
      const startOfDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0,0,0));
      const endOfDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23,59,59));
      where.tanggal_kunjungan = { gte: startOfDay, lte: endOfDay };
    } else if (start || end) {
      where.tanggal_kunjungan = {
        ...(start ? { gte: new Date(start) } : {}),
        ...(end ? { lte: new Date(end) } : {}),
      };
    }
    if (q) {
      where.OR = [
        { nama_pasien: { contains: q, mode: 'insensitive' } },
        { no_telepon: { contains: q } },
      ];
    }
    const items = await prisma.appointment.findMany({ where, orderBy: [{ tanggal_kunjungan: 'asc' }, { jam_kunjungan: 'asc' }] });
    res.json(items);
  } catch (e) {
    res.status(500).json({ error: 'failed to list' });
  }
});

// Get by id
router.get('/:id', async (req, res) => {
  const item = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!item) return res.status(404).json({ error: 'not found' });
  res.json(item);
});

// Create with duplicate detection
router.post('/', async (req, res) => {
  const parse = appointmentInputSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });
  const data = parse.data;
  // duplicate rule: same phone + same date + same time
  const dateOnly = new Date(data.tanggal_kunjungan + 'T00:00:00.000Z');
  const existing = await prisma.appointment.findFirst({
    where: {
      no_telepon: data.no_telepon,
      tanggal_kunjungan: { gte: dateOnly, lte: new Date(dateOnly.getTime() + 24*60*60*1000 - 1) },
      jam_kunjungan: data.jam_kunjungan,
    },
  });
  if (existing) {
    return res.status(409).json({ error: 'duplicate', existing });
  }
  const created = await prisma.appointment.create({
    data: {
      nama_pasien: data.nama_pasien,
      no_telepon: data.no_telepon,
      tanggal_lahir: data.tanggal_lahir ? new Date(data.tanggal_lahir) : null,
      identitas: data.identitas ?? null,
      email: data.email ?? null,
      tanggal_kunjungan: new Date(data.tanggal_kunjungan),
      jam_kunjungan: data.jam_kunjungan,
      lokasi_klinik: data.lokasi_klinik as any,
      jenis_pemeriksaan: data.jenis_pemeriksaan,
      status_pembayaran: data.status_pembayaran ?? null,
      catatan_medis: data.catatan_medis ?? null,
    },
  });
  res.status(201).json(created);
});

// Update
router.put('/:id', async (req, res) => {
  const body = req.body;
  const partialSchema = appointmentInputSchema.partial();
  const parse = partialSchema.safeParse(body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });
  const data = parse.data;
  const updated = await prisma.appointment.update({
    where: { id: req.params.id },
    data: {
      ...(data.nama_pasien ? { nama_pasien: data.nama_pasien } : {}),
      ...(data.no_telepon ? { no_telepon: data.no_telepon } : {}),
      ...(data.tanggal_lahir ? { tanggal_lahir: new Date(data.tanggal_lahir) } : {}),
      ...(data.identitas !== undefined ? { identitas: data.identitas ?? null } : {}),
      ...(data.email !== undefined ? { email: data.email ?? null } : {}),
      ...(data.tanggal_kunjungan ? { tanggal_kunjungan: new Date(data.tanggal_kunjungan) } : {}),
      ...(data.jam_kunjungan ? { jam_kunjungan: data.jam_kunjungan } : {}),
      ...(data.lokasi_klinik ? { lokasi_klinik: data.lokasi_klinik as any } : {}),
      ...(data.jenis_pemeriksaan ? { jenis_pemeriksaan: data.jenis_pemeriksaan } : {}),
      ...(data.status_pembayaran !== undefined ? { status_pembayaran: data.status_pembayaran ?? null } : {}),
      ...(data.catatan_medis !== undefined ? { catatan_medis: data.catatan_medis ?? null } : {}),
    },
  });
  res.json(updated);
});

// Delete
router.delete('/:id', async (req, res) => {
  await prisma.appointment.delete({ where: { id: req.params.id } });
  res.status(204).send();
});
