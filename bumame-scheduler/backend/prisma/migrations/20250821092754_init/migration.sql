-- CreateTable
CREATE TABLE "Appointment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nama_pasien" TEXT NOT NULL,
    "no_telepon" TEXT NOT NULL,
    "tanggal_lahir" DATETIME,
    "identitas" TEXT,
    "email" TEXT,
    "tanggal_kunjungan" DATETIME NOT NULL,
    "jam_kunjungan" TEXT NOT NULL,
    "lokasi_klinik" TEXT NOT NULL,
    "jenis_pemeriksaan" TEXT NOT NULL,
    "status_pembayaran" TEXT,
    "catatan_medis" TEXT,
    "status_kunjungan" TEXT NOT NULL DEFAULT 'dijadwalkan',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "Appointment_tanggal_kunjungan_lokasi_klinik_idx" ON "Appointment"("tanggal_kunjungan", "lokasi_klinik");

-- CreateIndex
CREATE INDEX "Appointment_no_telepon_idx" ON "Appointment"("no_telepon");
