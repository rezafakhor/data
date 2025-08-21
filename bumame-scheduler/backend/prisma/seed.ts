import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  await prisma.appointment.deleteMany();
  const samples = [
    {
      nama_pasien: 'supichet leewongphan',
      no_telepon: '+6281299778688',
      tanggal_lahir: null,
      identitas: null,
      email: null,
      tanggal_kunjungan: new Date('2025-08-20T00:00:00.000Z'),
      jam_kunjungan: '19:00',
      lokasi_klinik: 'BSD' as any,
      jenis_pemeriksaan: 'Walk-in Bumame BSD',
      status_pembayaran: 'bayar di site BSD',
      catatan_medis: null,
    },
  ];
  for (const s of samples) {
    await prisma.appointment.create({ data: s });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
