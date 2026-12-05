/* =====================================================================
 * INTI SWIM ACADEMY — aturan bisnis & seluruh layanan (v1.4.0)
 * Satu sumber dipakai di dua tempat dengan isi IDENTIK:
 *   apps-script/Inti.gs → backend Google Apps Script (data di Google Sheets)
 *   js/inti.js          → mode demo di browser (data contoh di localStorage)
 * Lingkungan (penyimpanan, kunci, hash, email, Drive) disuntikkan lewat
 * objek `env`, jadi aturan di sini tidak tahu sedang jalan di mana.
 * ===================================================================== */
var Inti = (function () {
  'use strict';
  var VERSI_APP = '1.4.2';

  /* ---------- 1. Skema 28 sheet (PRD v1.1 + riwayat pengaturan + info kolam harian + wilayah v1.3) ---------- */
  var SKEMA = {
    Config_Terkunci: { id: 'key', kolom: ['key', 'value', 'updated_by', 'updated_at'] },
    /* v1.3: harga per wilayah + tier kolam; mode 'total' | 'per_peserta' | '' (lama: harga + biaya tambahan) */
    Harga_Paket: { id: 'harga_id', prefix: 'HRG', kolom: ['harga_id', 'paket_id', 'harga', 'biaya_tambahan_per_peserta', 'berlaku_mulai', 'updated_by', 'updated_at', 'wilayah_id', 'tier', 'mode'], angka: ['harga', 'biaya_tambahan_per_peserta'] },
    Tarif_Honor: { id: 'tarif_id', prefix: 'TRF', kolom: ['tarif_id', 'kategori_sesi', 'coach_id', 'tarif', 'berlaku_mulai', 'aktif', 'updated_by', 'updated_at', 'wilayah_id', 'program_type', 'location_type', 'class_type', 'paket_id'], angka: ['tarif'] },
    Aturan_Bisnis: { id: 'key', kolom: ['key', 'value', 'versi', 'updated_by', 'updated_at'], angka: ['versi'] },
    Hak_Akses: { id: 'kunci', kolom: ['kunci', 'peran', 'izin', 'aktif', 'versi', 'updated_by', 'updated_at'], angka: ['versi'] },
    Pengaturan: { id: 'key', kolom: ['key', 'value', 'versi', 'updated_by', 'updated_at'], angka: ['versi'] },
    Pengguna: { id: 'user_id', prefix: 'USR', kolom: ['user_id', 'nama', 'peran', 'username', 'hash_sandi', 'salt', 'versi_token', 'gagal_login', 'kunci_hingga', 'coach_id', 'siswa_ids', 'kontak', 'email', 'aktif', 'login_terakhir', 'dibuat_at', 'foto_url', 'foto_id', 'google_email'], angka: ['versi_token', 'gagal_login'] },
    Wilayah: { id: 'wilayah_id', prefix: 'WL', kolom: ['wilayah_id', 'nama', 'urutan', 'aktif', 'kode'], angka: ['urutan'] },
    /* v1.4: master klasifikasi (program_type, location_type, pool_tier per kota, class_type, sessions_count). Kota = sheet Wilayah. */
    Klasifikasi: { id: 'klas_id', prefix: 'KF', kolom: ['klas_id', 'dimensi', 'kode', 'label', 'wilayah_id', 'urutan', 'aktif', 'opsi_json', 'updated_by', 'updated_at'], angka: ['urutan'] },
    Pelatih: { id: 'coach_id', prefix: 'CO', kolom: ['coach_id', 'nama', 'jenis_kelamin', 'kontak', 'lisensi', 'aktif', 'wilayah_id'] },
    Kolam: { id: 'kolam_id', prefix: 'KL', kolom: ['kolam_id', 'nama_resmi', 'singkatan', 'alamat', 'aktif', 'wilayah_id', 'tier', 'tipe_air', 'tipe_lokasi'] },
    Paket: { id: 'paket_id', prefix: 'PK', kolom: ['paket_id', 'nama', 'jenis', 'lokasi', 'jumlah_sesi', 'peserta_termasuk', 'maks_peserta', 'durasi_menit', 'urutan', 'aktif', 'masa_berlaku_hari', 'program_type', 'class_type'], angka: ['jumlah_sesi', 'peserta_termasuk', 'maks_peserta', 'durasi_menit', 'urutan', 'masa_berlaku_hari'] },
    Siswa: { id: 'siswa_id', prefix: 'SW', kolom: ['siswa_id', 'nama', 'kategori', 'tgl_lahir', 'jenis_kelamin', 'nama_ortu', 'kontak_ortu', 'email_ortu', 'catatan', 'data_tambahan', 'kode_akses', 'aktif', 'dibuat_at', 'usia_tahun', 'usia_bulan', 'usia_dicatat', 'riwayat_penyakit', 'takut_air', 'alergi_dingin', 'pernah_les'] },
    Paket_Aktif: { id: 'enr_id', prefix: 'ENR', kolom: ['enr_id', 'paket_id', 'coach_id', 'kolam_id', 'jam', 'tgl_mulai', 'tgl_kedaluwarsa', 'tipe', 'induk_enr_id', 'sesi_bawaan', 'sesi_total', 'sesi_terpakai', 'sesi_lebih', 'status', 'alasan_habis', 'habis_at', 'aturan_json', 'dibuat_oleh', 'dibuat_at', 'selesai_at', 'wilayah_id'], angka: ['sesi_bawaan', 'sesi_total', 'sesi_terpakai', 'sesi_lebih'] },
    Paket_Peserta: { id: 'pp_id', kolom: ['pp_id', 'enr_id', 'siswa_id', 'aktif'] },
    Absensi_Sesi: { id: 'absen_id', prefix: 'ABS', kolom: ['absen_id', 'enr_id', 'pertemuan_ke', 'tanggal', 'coach_id', 'kategori_sesi', 'kolam_id', 'dihitung', 'sesi_lebih', 'dibuat_oleh', 'waktu_server', 'via_buka_kunci', 'status_rekam', 'koreksi_dari', 'catatan', 'wilayah_id', 'pengganti', 'catatan_latihan'], angka: ['pertemuan_ke'] },
    /* v1.4.1: catatan_latihan (sesi) & catatan (per anak) terlihat oleh orang tua; kolom catatan di Absensi_Sesi tetap internal (catatan lama & alasan koreksi) */
    Absensi_Peserta: { id: 'ap_id', kolom: ['ap_id', 'absen_id', 'siswa_id', 'status', 'catatan'] },
    Info_Kolam: { id: 'info_id', prefix: 'IK', kolom: ['info_id', 'tanggal', 'kolam_id', 'level', 'pesan', 'aktif', 'dibuat_oleh', 'dibuat_at'] },
    Jadwal: { id: 'jadwal_id', prefix: 'JD', kolom: ['jadwal_id', 'coach_id', 'hari', 'jam_mulai', 'jam_selesai', 'enr_id', 'kolam_id', 'status_slot', 'catatan', 'aktif', 'fleksibel'], angka: ['hari'] },
    Buka_Kunci: { id: 'id', prefix: 'BK', kolom: ['id', 'coach_id', 'tanggal', 'alasan', 'dibuat_oleh', 'dibuat_at', 'berlaku_hingga'] },
    Transaksi: { id: 'trx_id', prefix: 'TRX', kolom: ['trx_id', 'tanggal', 'tipe', 'kategori_id', 'nama', 'nominal', 'penjelasan', 'enr_id', 'bukti_file_id', 'status', 'alasan_batal', 'dibuat_oleh', 'dibuat_at', 'diubah_oleh', 'diubah_at', 'metode_bayar', 'sumber'], angka: ['nominal'] },
    /* v1.4: honor per pertemuan usai (coach_honors). absen_id unik; bonus bulanan memakai absen_id 'BONUS:<coach>:<YYYY-MM>' */
    Honor_Pelatih: { id: 'honor_id', prefix: 'HNR', kolom: ['honor_id', 'jenis', 'absen_id', 'coach_id', 'tanggal', 'periode', 'enr_id', 'paket_id', 'wilayah_id', 'program_type', 'location_type', 'class_type', 'kategori_sesi', 'klasifikasi', 'nominal', 'sumber_tarif', 'status', 'expense_id', 'diverifikasi_oleh', 'diverifikasi_at', 'dibayar_at', 'catatan', 'dibuat_at'], angka: ['nominal'] },
    /* v1.4: invoice & kwitansi terbit (nomor tetap, kode cek untuk QR, kunci lihat untuk link orang tua) */
    Dokumen: { id: 'dok_id', prefix: 'DOK', kolom: ['dok_id', 'jenis', 'ref_id', 'nomor', 'kode_cek', 'kunci_lihat', 'data_json', 'status', 'dibuat_oleh', 'dibuat_at', 'alasan_tarik', 'berkas_id'] },
    Kategori_Kas: { id: 'kategori_id', prefix: 'KK', kolom: ['kategori_id', 'nama', 'tipe', 'aktif', 'sistem'] },
    /* v1.4.1: untuk = pelatih | ortu | semua (kosong = pelatih, perilaku lama) */
    Materi: { id: 'materi_id', prefix: 'MT', kolom: ['materi_id', 'judul', 'kategori', 'jenis', 'link', 'drive_id', 'tag', 'deskripsi', 'aktif', 'dibuat_at', 'untuk'] },
    Form_Def: { id: 'form_id', prefix: 'FRM', kolom: ['form_id', 'versi', 'skema_json', 'status', 'updated_by', 'updated_at'], angka: ['versi'] },
    Link_Pendaftaran: { id: 'token', kolom: ['token', 'form_id', 'tipe', 'enr_id', 'kedaluwarsa', 'sekali_pakai', 'dipakai', 'catatan', 'dibuat_oleh', 'dibuat_at', 'reg_id', 'abadi', 'siswa_id', 'aktif'] },
    Pendaftaran_Masuk: { id: 'id', prefix: 'REG', kolom: ['id', 'token', 'tipe', 'enr_lama', 'form_versi', 'data_json', 'bukti_file_id', 'persetujuan_data_at', 'status', 'catatan', 'enr_baru', 'diverifikasi_oleh', 'diverifikasi_at', 'dibuat_at', 'wilayah_id', 'pembayaran_json', 'google_email'] },
    Tutup_Bulan: { id: 'periode', kolom: ['periode', 'ditutup_oleh', 'waktu', 'ringkasan_json'] },
    Log_Audit: { id: 'log_id', prefix: 'LOG', besar: true, kolom: ['log_id', 'waktu', 'user_id', 'peran', 'aksi', 'objek', 'nilai_lama', 'nilai_baru'] },
    Riwayat_Pengaturan: { id: 'rp_id', prefix: 'RP', kolom: ['rp_id', 'versi', 'bagian', 'data_json', 'oleh', 'waktu'], angka: ['versi'] }
  };

  /* ---------- 2. Konstanta bisnis ---------- */
  var NAMA_PERAN = { owner: 'Owner', admin: 'Admin', pelatih: 'Pelatih', ortu: 'Orang Tua' };
  var STATUS_HADIR = ['Hadir', 'Izin', 'Hangus'];
  var LOKASI = ['Kolam', 'Home Visit'];
  var NAMA_HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  var NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var FONT_KURASI = ['Plus Jakarta Sans', 'Inter', 'Manrope', 'DM Sans', 'Outfit', 'Poppins', 'Nunito Sans', 'Lexend', 'Sora', 'Sistem'];

  var ATURAN_BAWAAN = {
    sisa_sesi_perpanjangan: 'hangus',      // 'hangus' | 'dibawa'
    maks_sesi_dibawa: 2,
    masa_berlaku_hari: 0,                  // cadangan bila paket tidak punya masa berlaku sendiri (0 = tanpa batas)
    status_dihitung: ['Hadir', 'Hangus'],
    absensi_paket_habis: 'tolak',          // v1.3: selalu ditolak (sesi lebih dihapus)
    bonus_target: [{ min: 50, maks: 79, bonus: 100000 }, { min: 80, maks: 0, bonus: 150000 }]   // maks 0 = tanpa batas atas
  };
  var STATUS_SLOT = ['Terisi', 'Kosong', 'Libur'];            // 'Libur' tampil sebagai "OFF / Libur"
  var TIPE_AIR = ['Air Dingin', 'Air Hangat', 'Air Hangat dan Dingin'];
  var TAKUT_AIR = ['Tidak', 'Takut air', 'Trauma', 'Takut kedalaman'];
  var CATATAN_IZIN = 'Izin wajib sebelum hari H atau min. 2–3 jam sebelum sesi; izin mendadak (H-1 jam) dicatat Hangus.';

  var TEMA_BAWAAN = {
    font_judul: 'Plus Jakarta Sans', font_isi: 'Inter', animasi: 'normal',
    warna: {
      primer: '#0369A1', aksen: '#0284C7', sidebar: '#1E2A4A', menu: '#A8B4CF', banner: '#075985',
      latar: '#F1F5F9', permukaan: '#FFFFFF', primer_muda: '#E0F2FE', teks: '#1E293B', teks2: '#475569',
      sukses: '#15803D', peringatan: '#B45309', bahaya: '#B91C1C'
    }
  };
  /* Warna kategori sesi tetap di kode (lolos uji kontras PRD 7.3) */
  var WARNA_KATEGORI = { Privat: '#1D4ED8', Couple: '#C2410C', Kelas: '#6D28D9', Trial: '#0F766E', 'Baby Swim': '#BE185D', Hydrotherapy: '#0E7490' };

  var PENGATURAN_BAWAAN = {
    identitas: { nama_app: 'Swim Academy', tagline: 'Sistem Terpadu Pelatihan & Absensi Renang', logo: '', favicon: '', kontak_admin: '', email_owner: '', alamat: '' },
    tema: TEMA_BAWAAN,
    absensi: { jam_batas: '22:00', batas_aktif: true },
    jenis_paket: ['Privat', 'Couple', 'Kelas', 'Trial', 'Baby Swim', 'Hydrotherapy'],
    foto_profil: { owner: true, admin: true, pelatih: true, ortu: true },   /* saklar unggah foto profil sendiri per peran */
    sinkron: { status: 'Belum pernah', waktu: '', pesan: '', gagal_berturut: 0, versi: 0 },
    publik_versi: 1,
    hak_akses_versi: 1,
    /* Halaman masuk: slideshow kosong = ilustrasi bawaan di assets/ilustrasi/masuk-*.svg */
    /* v1.4: pencairan honor — per_session (bawaan) | batch_periodic; verifikasi opsional; mulai = sesi sejak tanggal ini dibuatkan honor */
    honor_pencairan: { mode: 'per_session', periode: 'mingguan', verifikasi: false, mulai: '' },
    /* v1.4: login Google opsional untuk orang tua (Client ID disimpan di Script Properties, bukan di sini) */
    login_google: { ortu: false, form: false },
    dokumen: null,   /* diisi DOKUMEN_BAWAAN (lihat bawah) */
    login: { slides: [], headline: 'Disiplin di air, percaya diri di daratan.', subjudul: 'Pantau jadwal, absensi, dan perkembangan latihan renang dalam satu tempat.', durasi: 5000 }
  };
  var LOGIN_MAKS_SLIDE = 6;
  /* v1.4.1: sasaran materi latihan */
  var MATERI_UNTUK = { pelatih: 'Pelatih saja', ortu: 'Orang tua saja', semua: 'Pelatih & orang tua' };
  var CATATAN_SESI_MAKS = 500, CATATAN_ANAK_MAKS = 300;

  /* Katalog izin (PRD 3.4) + tambahan: analitik */
  var IZIN = [
    ['siswa.lihat', 'Melihat data siswa (sesuai batas data)', 'Siswa & Pendaftaran', 'apo', 'apo'],
    ['siswa.kelola', 'Menambah, mengubah, menonaktifkan siswa dan paket aktif', 'Siswa & Pendaftaran', 'a', 'a'],
    ['pendaftaran.link', 'Membuat dan mengirim link pendaftaran/perpanjangan', 'Siswa & Pendaftaran', 'a', 'a'],
    ['pendaftaran.verifikasi', 'Memverifikasi pendaftaran masuk', 'Siswa & Pendaftaran', 'a', 'a'],
    ['jadwal.lihat', 'Melihat jadwal (sesuai batas data)', 'Jadwal & Absensi', 'apo', 'apo'],
    ['jadwal.kelola', 'Mengelola jadwal semua pelatih', 'Jadwal & Absensi', 'a', 'a'],
    ['absensi.input', 'Menginput absensi dalam batas waktu', 'Jadwal & Absensi', 'ap', 'ap'],
    ['absensi.koreksi', 'Mengoreksi absensi setelah batas waktu (alasan wajib)', 'Jadwal & Absensi', 'a', 'a'],
    ['absensi.riwayat', 'Melihat sisa sesi dan riwayat kehadiran', 'Jadwal & Absensi', 'apo', 'apo'],
    ['absensi.atur_batas', 'Mengatur jam batas dan mengaktifkan/menonaktifkannya', 'Jadwal & Absensi', 'a', 'a'],
    ['absensi.buka_kunci', 'Membuka kunci absensi per pelatih dan tanggal', 'Jadwal & Absensi', 'a', 'a'],
    ['materi.lihat', 'Mencari dan membuka materi (Pelatih & Orang Tua hanya melihat materi yang ditujukan untuknya)', 'Materi', 'apo', 'apo'],
    ['materi.kelola', 'Mengunggah dan mengatur materi', 'Materi', 'a', ''],
    ['kas.lihat', 'Melihat transaksi dan ringkasan kas', 'Keuangan', 'a', 'a'],
    ['kas.input', 'Menginput transaksi', 'Keuangan', 'a', 'a'],
    ['laporan.ekspor', 'Mengunduh Excel/PDF siswa, absensi, dan kas', 'Keuangan', 'a', 'a'],
    ['laporan.lihat', 'Melihat Laporan Rekapitulasi harian, bulanan, dan tahunan (bagian kas & honor tetap mengikuti izin masing-masing)', 'Keuangan', 'a', 'a'],
    ['analitik.lihat', 'Melihat menu Analitik (pendapatan & pertumbuhan)', 'Keuangan', 'a', 'a'],
    ['honor.rekap_lihat', 'Melihat rekap honor semua pelatih beserta nominal', 'Keuangan', 'a', ''],
    ['honor.rekap_sendiri', 'Melihat rekap jumlah sesi sendiri', 'Keuangan', 'p', 'p'],
    ['honor.nominal_sendiri', 'Melihat nominal honor sendiri', 'Keuangan', 'p', ''],
    ['honor.bayar', 'Membayar honor pelatih dari sesi usai (Input Pengeluaran)', 'Keuangan', 'a', 'a'],
    ['honor.atur', 'Mengatur pencairan honor & memverifikasi sesi usai', 'Keuangan', 'a', 'a'],
    ['tutup_bulan', 'Menutup bulan', 'Keuangan', 'a', 'a'],
    ['pengaturan.tampilan', 'Identitas dan tema', 'Pengaturan', 'a', 'a'],
    ['pengaturan.master', 'Paket tanpa harga, kategori kas, data master', 'Pengaturan', 'a', 'a'],
    ['pengaturan.form', 'Form builder', 'Pengaturan', 'a', 'a'],
    ['pengaturan.sinkron', 'Sinkron ulang ke GitHub', 'Pengaturan', 'a', 'a'],
    ['dokumen.atur', 'Mengatur tata letak & isian invoice dan kwitansi', 'Pengaturan', 'a', 'a'],
    ['akun.kelola', 'Mengelola akun Pelatih dan Orang Tua', 'Pengaturan', 'a', 'a']
  ].map(function (r) {
    var kode = { a: 'admin', p: 'pelatih', o: 'ortu' };
    return { k: r[0], arti: r[1], grup: r[2], boleh: r[3].split('').map(function (c) { return kode[c]; }), bawaan: r[4].split('').filter(Boolean).map(function (c) { return kode[c]; }) };
  });
  var IZIN_PETA = {}; IZIN.forEach(function (i) { IZIN_PETA[i.k] = i; });
  var INTI_OWNER = [
    'Mengubah rekening & e-wallet, harga paket per wilayah & tier', 'Mengubah matriks honor & bonus target sesi', 'Mengubah master klasifikasi (kota, program, lokasi, tier, tipe peserta, jumlah pertemuan)', 'Mengubah Aturan Bisnis & masa berlaku paket',
    'Mengubah atau membatalkan transaksi kas', 'Mengubah Hak Akses peran', 'Membaca log audit',
    'Mengelola akun Admin dan Owner', 'Token GitHub & rahasia lain', 'Blok rekening & persetujuan data di form'
  ];

  /* ---------- 3. Master klasifikasi (v1.4) — 6 variabel penentu harga & honor ----------
   * city (= sheet Wilayah, kolom kode) · program_type · location_type · pool_tier (per kota) · class_type · sessions_count
   * Kode tidak boleh diubah setelah dipakai (jadi kunci data); label, urutan, aktif, dan opsi bisa diubah Owner. */
  var DIMENSI = {
    city: { label: 'Kota', bantu: 'Wilayah layanan. Kolam & pelatih terhubung ke satu kota.' },
    program_type: { label: 'Kategori program', bantu: 'Reguler memakai nama tipe peserta (Privat/Couple/Kelas); program lain memakai namanya sendiri.' },
    location_type: { label: 'Lokasi layanan', bantu: 'Menentukan aturan Home Visit, jadi kodenya tetap; label bisa diganti.' },
    pool_tier: { label: 'Tier kolam', bantu: 'Per kota. Menentukan harga paket di kolam mitra.' },
    class_type: { label: 'Tipe peserta', bantu: 'Jumlah peserta per paket (min–maks).' },
    sessions_count: { label: 'Jumlah pertemuan', bantu: 'Masa berlaku bawaan dipakai saat membuat paket baru.' }
  };
  var KODE_KOTA = { 'WL-BDG': 'bandung_cimahi', 'WL-JKT': 'jakarta' };
  /* [dimensi, kode, label, wilayah_id, urutan, opsi] */
  var KLASIFIKASI_BAWAAN = [
    ['program_type', 'reguler', 'Reguler', '', 1, { nama_dari_kelas: true }], ['program_type', 'trial', 'Trial', '', 2, {}],
    ['program_type', 'baby_swim', 'Baby Swim', '', 3, {}], ['program_type', 'hydrotherapy', 'Hydrotherapy', '', 4, {}],
    ['location_type', 'pool', 'Di Kolam Mitra', '', 1, { lokasi: 'Kolam' }], ['location_type', 'home_visit', 'Home Visit (Ke Rumah/Kolam Klien)', '', 2, { lokasi: 'Home Visit' }],
    ['pool_tier', 'tier_1', 'Tier 1', 'WL-BDG', 1, { lokasi: 'pool' }], ['pool_tier', 'tier_2', 'Tier 2', 'WL-BDG', 2, { lokasi: 'pool' }], ['pool_tier', 'tier_3', 'Tier 3', 'WL-BDG', 3, { lokasi: 'pool' }],
    ['pool_tier', 'home_visit', 'Home Visit', 'WL-BDG', 4, { lokasi: 'home_visit' }],
    ['pool_tier', 'jakarta_umum', 'Jakarta Umum', 'WL-JKT', 1, { lokasi: 'pool' }], ['pool_tier', 'home_visit', 'Home Visit', 'WL-JKT', 2, { lokasi: 'home_visit' }],
    ['class_type', 'privat', 'Privat', '', 1, { min: 1, maks: 1 }], ['class_type', 'couple', 'Couple', '', 2, { min: 2, maks: 2 }], ['class_type', 'kelas', 'Kelas', '', 3, { min: 1, maks: 8 }],
    ['sessions_count', '1', 'Trial (1 pertemuan)', '', 1, { masa_berlaku_hari: 30 }], ['sessions_count', '4', '4 Pertemuan', '', 2, { masa_berlaku_hari: 42 }], ['sessions_count', '8', '8 Pertemuan', '', 3, { masa_berlaku_hari: 84 }]
  ];
  /* kategori sesi lama (label) → [program, lokasi, kelas('' = semua)] — dipakai migrasi tarif honor & paket lama */
  var PETA_KATEGORI = {
    'Privat': ['reguler', 'pool', 'privat'], 'Couple': ['reguler', 'pool', 'couple'], 'Kelas': ['reguler', 'pool', 'kelas'],
    'HV Privat': ['reguler', 'home_visit', 'privat'], 'HV Couple': ['reguler', 'home_visit', 'couple'], 'HV Kelas': ['reguler', 'home_visit', 'kelas'],
    'Trial': ['trial', 'pool', ''], 'HV Trial': ['trial', 'home_visit', ''], 'Baby Swim': ['baby_swim', 'pool', ''], 'HV Baby Swim': ['baby_swim', 'home_visit', ''],
    'Hydrotherapy': ['hydrotherapy', 'pool', ''], 'HV Hydrotherapy': ['hydrotherapy', 'home_visit', '']
  };

  /* ---------- 4. Katalog operasional klien v1.4 (Bandung & Cimahi + Jakarta) ----------
   * Dipakai saat database baru dibuat, dan oleh Owner lewat tombol "Terapkan katalog" (menambah yang belum ada +
   * pembaruan yang ditampilkan dulu di pratinjau). Semua nominal & mode tetap bisa diubah Owner. */
  var WILAYAH_BAWAAN = [['WL-BDG', 'Bandung & Cimahi', 1], ['WL-JKT', 'Jakarta', 2]];
  var REKENING_BAWAAN = [
    { id: 'RK-BNI', jenis: 'Bank', nama: 'BNI', nomor: '1477397802', atas_nama: 'Ujang Dede', aktif: true },
    { id: 'RK-DANA', jenis: 'E-Wallet', nama: 'DANA', nomor: '0813 1178 375', atas_nama: 'Ujang Dede', aktif: true }
  ];
  var KATEGORI_KAS_V13 = [['Tiket & Member Kolam', 'Pengeluaran', ['tiket kolam']], ['Reimburse', 'Pengeluaran'], ['Fee Admin', 'Pengeluaran'], ['Perlengkapan Latihan', 'Pengeluaran'], ['Lomba/Event', 'Pengeluaran'], ['Refund', 'Pengeluaran']];
  var KATALOG = (function () {
    /* kolam: [id, nama, singkatan, wilayah, tier, tipe_lokasi, nama lama v1.3 (untuk ganti nama)] */
    var kolam = [];
    [['Hotel Kytos', 'KYT', 'Kytos'], ['FPOK UPI', 'UPI'], ['Tongkeng Siliwangi', 'TGK', 'Tongkeng'], ['Hotel D Sovia', 'DSV', "D'Sovia"], ['Hotel Santika', 'SNT', 'Santika'], ['Hotel Savoy Homan', 'SVY', 'Savoy Homan'],
      ['Buah Batu Regensi', 'BBR'], ['BSD Bandung', 'BSD'], ['CS Pool Arcamanik', 'CSP'], ['Tirta Mulya', 'TML', 'Tirta Mulya Ujung Berung'], ['Cempaka Cimahi', 'CMP'], ['Watershall Cimahi', 'WTS']]
      .forEach(function (k, i) { kolam.push(['KL-B' + p2(i + 1), k[0], k[1], 'WL-BDG', 'tier_1', 'Kolam', k[2] || '']); });
    kolam.push(['KL-B19', 'Ujung Berung', 'UJB', 'WL-BDG', 'tier_1', 'Kolam', '']);   /* v1.4: dipisah dari Tirta Mulya */
    [['Setiabudi Regensi', 'SBR'], ['Pandiga', 'PDG'], ['Sari Ater Kamboti', 'SAK'], ['Saraga ITB', 'SRG']].forEach(function (k, i) { kolam.push(['KL-B' + p2(i + 13), k[0], k[1], 'WL-BDG', 'tier_2', 'Kolam', '']); });
    [['Sampoerna', 'SMP'], ['Cipaku Swimming', 'CPK']].forEach(function (k, i) { kolam.push(['KL-B' + p2(i + 17), k[0], k[1], 'WL-BDG', 'tier_3', 'Kolam', '']); });
    kolam.push(['KL-BHV', 'Home Visit Bandung & Cimahi', 'HVBDG', 'WL-BDG', 'home_visit', 'Home Visit', '']);
    kolam.push(['KL-J01', 'Arcici Sport Center', 'ARC', 'WL-JKT', 'jakarta_umum', 'Kolam', ''], ['KL-J02', 'Kolam Tirta Mas', 'TMS', 'WL-JKT', 'jakarta_umum', 'Kolam', ''], ['KL-JHV', 'Home Visit Jakarta', 'HVJKT', 'WL-JKT', 'home_visit', 'Home Visit', '']);
    /* paket: [kunci, nama, program, lokasi, kelas, sesi, termasuk, maks, masa] — jenis diturunkan dari program/kelas */
    var paket = [], KLS = { privat: [1, 1], couple: [2, 2], kelas: [1, 8] };
    function pk(kunci, nama, prog, lok, kelas, sesi) { var j = KLS[kelas], maks = lok === 'Home Visit' && kelas === 'kelas' ? 6 : j[1]; paket.push([kunci, nama, prog, lok, kelas, sesi, j[0], maks, sesi <= 1 ? 30 : sesi === 4 ? 42 : 84]); }
    [['P', 'privat', 'Privat'], ['C', 'couple', 'Couple'], ['K', 'kelas', 'Kelas']].forEach(function (k) {
      var awal = { P: 'PRV', C: 'CPL', K: 'KLS' }[k[0]];
      pk(awal + '4', k[2] + ' 4x', 'reguler', 'Kolam', k[1], 4); pk(awal + '8', k[2] + ' 8x', 'reguler', 'Kolam', k[1], 8);
      pk('HV' + k[0] + '4', 'Home Visit ' + k[2] + ' 4x', 'reguler', 'Home Visit', k[1], 4); pk('HV' + k[0] + '8', 'Home Visit ' + k[2] + ' 8x', 'reguler', 'Home Visit', k[1], 8);
      pk('TR' + k[0], 'Trial ' + k[2] + ' 1x', 'trial', 'Kolam', k[1], 1); pk('HT' + k[0], 'Trial Home Visit ' + k[2] + ' 1x', 'trial', 'Home Visit', k[1], 1);
    });
    pk('BBY4', 'Baby Swim 4x', 'baby_swim', 'Kolam', 'privat', 4); pk('BBY8', 'Baby Swim 8x', 'baby_swim', 'Kolam', 'privat', 8);
    pk('HYD4', 'Hydrotherapy 4x', 'hydrotherapy', 'Kolam', 'privat', 4); pk('HYD8', 'Hydrotherapy 8x', 'hydrotherapy', 'Kolam', 'privat', 8);
    pk('HBB4', 'Home Visit Baby Swim 4x', 'baby_swim', 'Home Visit', 'privat', 4); pk('HBB8', 'Home Visit Baby Swim 8x', 'baby_swim', 'Home Visit', 'privat', 8);
    pk('HHY4', 'Home Visit Hydrotherapy 4x', 'hydrotherapy', 'Home Visit', 'privat', 4); pk('HHY8', 'Home Visit Hydrotherapy 8x', 'hydrotherapy', 'Home Visit', 'privat', 8);
    /* v1.4: Baby Swim & Hydrotherapy Couple/Kelas — hanya diberi harga di Jakarta (Bandung khusus Privat) */
    [['BB', 'Baby Swim', 'baby_swim'], ['HY', 'Hydrotherapy', 'hydrotherapy']].forEach(function (g) {
      [['C', 'couple', 'Couple'], ['K', 'kelas', 'Kelas']].forEach(function (k) {
        pk(g[0] + k[0] + '4', g[1] + ' ' + k[2] + ' 4x', g[2], 'Kolam', k[1], 4); pk(g[0] + k[0] + '8', g[1] + ' ' + k[2] + ' 8x', g[2], 'Kolam', k[1], 8);
        pk('H' + g[0] + k[0] + '4', 'Home Visit ' + g[1] + ' ' + k[2] + ' 4x', g[2], 'Home Visit', k[1], 4); pk('H' + g[0] + k[0] + '8', 'Home Visit ' + g[1] + ' ' + k[2] + ' 8x', g[2], 'Home Visit', k[1], 8);
      });
    });
    /* harga: [kunci paket, wilayah, tier ('' = semua tier), harga, mode] */
    var harga = [], rb = 1000, T = 'total', P = 'per_peserta';
    [['tier_1', 375, 225, 175], ['tier_2', 425, 275, 225], ['tier_3', 500, 300, 250]].forEach(function (t) {
      harga.push(['PRV4', 'WL-BDG', t[0], t[1] * rb, T], ['CPL4', 'WL-BDG', t[0], t[2] * rb, P], ['KLS4', 'WL-BDG', t[0], t[3] * rb, P],
        ['PRV8', 'WL-BDG', t[0], t[1] * 2 * rb, T], ['CPL8', 'WL-BDG', t[0], t[2] * 2 * rb, P], ['KLS8', 'WL-BDG', t[0], t[3] * 2 * rb, P]);
    });
    harga.push(['HVP4', 'WL-BDG', '', 525 * rb, T], ['HVC4', 'WL-BDG', '', 325 * rb, P], ['HVK4', 'WL-BDG', '', 275 * rb, P],
      ['HVP8', 'WL-BDG', '', 1050 * rb, T], ['HVC8', 'WL-BDG', '', 650 * rb, P], ['HVK8', 'WL-BDG', '', 550 * rb, P],
      ['TRP', 'WL-BDG', '', 125 * rb, T], ['TRC', 'WL-BDG', '', 100 * rb, P], ['TRK', 'WL-BDG', '', 80 * rb, P],
      ['HTP', 'WL-BDG', '', 175 * rb, T], ['HTC', 'WL-BDG', '', 125 * rb, P], ['HTK', 'WL-BDG', '', 100 * rb, P],
      ['BBY4', 'WL-BDG', '', 500 * rb, T], ['BBY8', 'WL-BDG', '', 1000 * rb, T], ['HYD4', 'WL-BDG', '', 500 * rb, T], ['HYD8', 'WL-BDG', '', 1000 * rb, T],
      ['HBB4', 'WL-BDG', '', 600 * rb, T], ['HBB8', 'WL-BDG', '', 1200 * rb, T], ['HHY4', 'WL-BDG', '', 600 * rb, T], ['HHY8', 'WL-BDG', '', 1200 * rb, T]);
    /* Jakarta: harga total per paket (konfirmasi Navy 3 Des 2026) */
    harga.push(['PRV4', 'WL-JKT', '', 1000 * rb, T], ['CPL4', 'WL-JKT', '', 800 * rb, T], ['KLS4', 'WL-JKT', '', 600 * rb, T],
      ['PRV8', 'WL-JKT', '', 2000 * rb, T], ['CPL8', 'WL-JKT', '', 1600 * rb, T], ['KLS8', 'WL-JKT', '', 1200 * rb, T],
      ['HVP4', 'WL-JKT', '', 1200 * rb, T], ['HVC4', 'WL-JKT', '', 1000 * rb, T], ['HVK4', 'WL-JKT', '', 800 * rb, T],
      ['HVP8', 'WL-JKT', '', 2400 * rb, T], ['HVC8', 'WL-JKT', '', 2000 * rb, T], ['HVK8', 'WL-JKT', '', 1600 * rb, T],
      ['TRP', 'WL-JKT', '', 300 * rb, T], ['TRC', 'WL-JKT', '', 250 * rb, T], ['TRK', 'WL-JKT', '', 200 * rb, T],
      ['HTP', 'WL-JKT', '', 300 * rb, T], ['HTC', 'WL-JKT', '', 250 * rb, T], ['HTK', 'WL-JKT', '', 200 * rb, T]);
    /* v1.4 (konfirmasi Navy 4 Des 2026): Baby Swim & Hydrotherapy Jakarta ikut Reguler Home Visit — Privat/Couple/Kelas, kolam & HV */
    ['BB', 'HY', 'HBB', 'HHY'].forEach(function (g) {
      var p4 = { BB: 'BBY4', HY: 'HYD4', HBB: 'HBB4', HHY: 'HHY4' }[g], p8 = p4.slice(0, 3) + '8';
      harga.push([p4, 'WL-JKT', '', 1200 * rb, T], [p8, 'WL-JKT', '', 2400 * rb, T], [g + 'C4', 'WL-JKT', '', 1000 * rb, T], [g + 'C8', 'WL-JKT', '', 2000 * rb, T], [g + 'K4', 'WL-JKT', '', 800 * rb, T], [g + 'K8', 'WL-JKT', '', 1600 * rb, T]);
    });
    /* matriks honor per pertemuan usai: [program, lokasi, kelas ('' = semua), Bandung & Cimahi, Jakarta]
     * Tidak dipengaruhi tier kolam. Baby Swim & Hydrotherapy sama di kolam & Home Visit (konfirmasi Navy 4 Des 2026). */
    var tarif = [['reguler', 'pool', 'privat', 55, 150], ['reguler', 'pool', 'couple', 65, 200], ['reguler', 'pool', 'kelas', 75, 250],
      ['reguler', 'home_visit', 'privat', 80, 200], ['reguler', 'home_visit', 'couple', 90, 250], ['reguler', 'home_visit', 'kelas', 100, 300],
      ['trial', 'pool', '', 40, 150], ['trial', 'home_visit', '', 40, 150], ['baby_swim', 'pool', '', 60, 200], ['baby_swim', 'home_visit', '', 60, 200],
      ['hydrotherapy', 'pool', '', 60, 200], ['hydrotherapy', 'home_visit', '', 60, 200]].map(function (t) { return [t[0], t[1], t[2], t[3] * rb, t[4] * rb]; });
    /* nilai bawaan v1.3 yang diganti v1.4 bila Owner belum pernah mengubahnya: HV Baby/Hydro 80 rb → 60 rb, Jakarta 250 rb → 200 rb */
    var tarifLama = [['baby_swim', 'home_visit', 80 * rb, 250 * rb], ['hydrotherapy', 'home_visit', 80 * rb, 250 * rb]];
    return { kolam: kolam, paket: paket, harga: harga, tarif: tarif, tarifLama: tarifLama };
  })();

  /* ---------- 5. Dokumen invoice & kwitansi (v1.4) — bisa diubah Admin di Pengaturan → Dokumen ---------- */
  var DOKUMEN_BAWAAN = {
    umum: { kop_logo: true, kop_nama: '', kop_sub: '', kop_alamat: '', kop_kontak: '', kop_posisi: 'kiri', warna: '#0369A1', garis: 'ganda', huruf: 'sans', kertas: 'A4',
      ttd_kota: 'Bandung', ttd_nama: '', ttd_jabatan: 'Admin Keuangan', ttd_gambar: '', stempel_gambar: '', qr: true, catatan_kaki: 'Dokumen ini dibuat otomatis oleh sistem dan sah tanpa tanda tangan basah. Pindai QR untuk cek keaslian.' },
    invoice: { mode: 'bawaan', judul: 'INVOICE', format_nomor: 'INV/{TAHUN}/{BULAN}/{URUT}', tata_letak: 'klasik', jatuh_tempo_hari: 2,
      tampil: { peserta: true, kolam_jadwal: true, rincian_bayar: true, rekening: true, status: true, jatuh_tempo: true, terbilang: false },
      catatan: 'Pembayaran wajib lunas sebelum latihan dimulai (tanpa DP). Transfer hanya ke rekening resmi di atas, lalu unggah bukti lewat link yang dikirim Admin.', gdocs_id: '', gdocs_url: '', gdocs_kunci: [] },
    kwitansi: { mode: 'bawaan', judul: 'KWITANSI', format_nomor: 'KW/{TAHUN}/{BULAN}/{URUT}', tata_letak: 'klasik',
      tampil: { terbilang: true, metode: true, paket: true, peserta: true, cap_lunas: true },
      catatan: 'Terima kasih telah mempercayakan latihan renang kepada kami.', gdocs_id: '', gdocs_url: '', gdocs_kunci: [] }
  };
  PENGATURAN_BAWAAN.dokumen = DOKUMEN_BAWAAN;
  var METODE_BAYAR = ['Transfer Bank', 'E-Wallet', 'Tunai'];
  /* ---------- QR Code (pustaka qrcode-generator 1.4.4, MIT, (c) 2009 Kazuhiko Arase) ----------
   * Dipakai untuk QR cek keaslian invoice & kwitansi; berjalan sama di server (GAS) dan browser (demo).
   * Bagian UMD asli dihapus agar tetap berada di dalam lingkup Inti. */
  //---------------------------------------------------------------------
  //
  // QR Code Generator for JavaScript
  //
  // Copyright (c) 2009 Kazuhiko Arase
  //
  // URL: http://www.d-project.com/
  //
  // Licensed under the MIT license:
  //  http://www.opensource.org/licenses/mit-license.php
  //
  // The word 'QR Code' is registered trademark of
  // DENSO WAVE INCORPORATED
  //  http://www.denso-wave.com/qrcode/faqpatent-e.html
  //
  //---------------------------------------------------------------------
  
  var qrcode = function() {
  
    //---------------------------------------------------------------------
    // qrcode
    //---------------------------------------------------------------------
  
    /**
     * qrcode
     * @param typeNumber 1 to 40
     * @param errorCorrectionLevel 'L','M','Q','H'
     */
    var qrcode = function(typeNumber, errorCorrectionLevel) {
  
      var PAD0 = 0xEC;
      var PAD1 = 0x11;
  
      var _typeNumber = typeNumber;
      var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
      var _modules = null;
      var _moduleCount = 0;
      var _dataCache = null;
      var _dataList = [];
  
      var _this = {};
  
      var makeImpl = function(test, maskPattern) {
  
        _moduleCount = _typeNumber * 4 + 17;
        _modules = function(moduleCount) {
          var modules = new Array(moduleCount);
          for (var row = 0; row < moduleCount; row += 1) {
            modules[row] = new Array(moduleCount);
            for (var col = 0; col < moduleCount; col += 1) {
              modules[row][col] = null;
            }
          }
          return modules;
        }(_moduleCount);
  
        setupPositionProbePattern(0, 0);
        setupPositionProbePattern(_moduleCount - 7, 0);
        setupPositionProbePattern(0, _moduleCount - 7);
        setupPositionAdjustPattern();
        setupTimingPattern();
        setupTypeInfo(test, maskPattern);
  
        if (_typeNumber >= 7) {
          setupTypeNumber(test);
        }
  
        if (_dataCache == null) {
          _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
        }
  
        mapData(_dataCache, maskPattern);
      };
  
      var setupPositionProbePattern = function(row, col) {
  
        for (var r = -1; r <= 7; r += 1) {
  
          if (row + r <= -1 || _moduleCount <= row + r) continue;
  
          for (var c = -1; c <= 7; c += 1) {
  
            if (col + c <= -1 || _moduleCount <= col + c) continue;
  
            if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
                || (0 <= c && c <= 6 && (r == 0 || r == 6) )
                || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
              _modules[row + r][col + c] = true;
            } else {
              _modules[row + r][col + c] = false;
            }
          }
        }
      };
  
      var getBestMaskPattern = function() {
  
        var minLostPoint = 0;
        var pattern = 0;
  
        for (var i = 0; i < 8; i += 1) {
  
          makeImpl(true, i);
  
          var lostPoint = QRUtil.getLostPoint(_this);
  
          if (i == 0 || minLostPoint > lostPoint) {
            minLostPoint = lostPoint;
            pattern = i;
          }
        }
  
        return pattern;
      };
  
      var setupTimingPattern = function() {
  
        for (var r = 8; r < _moduleCount - 8; r += 1) {
          if (_modules[r][6] != null) {
            continue;
          }
          _modules[r][6] = (r % 2 == 0);
        }
  
        for (var c = 8; c < _moduleCount - 8; c += 1) {
          if (_modules[6][c] != null) {
            continue;
          }
          _modules[6][c] = (c % 2 == 0);
        }
      };
  
      var setupPositionAdjustPattern = function() {
  
        var pos = QRUtil.getPatternPosition(_typeNumber);
  
        for (var i = 0; i < pos.length; i += 1) {
  
          for (var j = 0; j < pos.length; j += 1) {
  
            var row = pos[i];
            var col = pos[j];
  
            if (_modules[row][col] != null) {
              continue;
            }
  
            for (var r = -2; r <= 2; r += 1) {
  
              for (var c = -2; c <= 2; c += 1) {
  
                if (r == -2 || r == 2 || c == -2 || c == 2
                    || (r == 0 && c == 0) ) {
                  _modules[row + r][col + c] = true;
                } else {
                  _modules[row + r][col + c] = false;
                }
              }
            }
          }
        }
      };
  
      var setupTypeNumber = function(test) {
  
        var bits = QRUtil.getBCHTypeNumber(_typeNumber);
  
        for (var i = 0; i < 18; i += 1) {
          var mod = (!test && ( (bits >> i) & 1) == 1);
          _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
        }
  
        for (var i = 0; i < 18; i += 1) {
          var mod = (!test && ( (bits >> i) & 1) == 1);
          _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
        }
      };
  
      var setupTypeInfo = function(test, maskPattern) {
  
        var data = (_errorCorrectionLevel << 3) | maskPattern;
        var bits = QRUtil.getBCHTypeInfo(data);
  
        // vertical
        for (var i = 0; i < 15; i += 1) {
  
          var mod = (!test && ( (bits >> i) & 1) == 1);
  
          if (i < 6) {
            _modules[i][8] = mod;
          } else if (i < 8) {
            _modules[i + 1][8] = mod;
          } else {
            _modules[_moduleCount - 15 + i][8] = mod;
          }
        }
  
        // horizontal
        for (var i = 0; i < 15; i += 1) {
  
          var mod = (!test && ( (bits >> i) & 1) == 1);
  
          if (i < 8) {
            _modules[8][_moduleCount - i - 1] = mod;
          } else if (i < 9) {
            _modules[8][15 - i - 1 + 1] = mod;
          } else {
            _modules[8][15 - i - 1] = mod;
          }
        }
  
        // fixed module
        _modules[_moduleCount - 8][8] = (!test);
      };
  
      var mapData = function(data, maskPattern) {
  
        var inc = -1;
        var row = _moduleCount - 1;
        var bitIndex = 7;
        var byteIndex = 0;
        var maskFunc = QRUtil.getMaskFunction(maskPattern);
  
        for (var col = _moduleCount - 1; col > 0; col -= 2) {
  
          if (col == 6) col -= 1;
  
          while (true) {
  
            for (var c = 0; c < 2; c += 1) {
  
              if (_modules[row][col - c] == null) {
  
                var dark = false;
  
                if (byteIndex < data.length) {
                  dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
                }
  
                var mask = maskFunc(row, col - c);
  
                if (mask) {
                  dark = !dark;
                }
  
                _modules[row][col - c] = dark;
                bitIndex -= 1;
  
                if (bitIndex == -1) {
                  byteIndex += 1;
                  bitIndex = 7;
                }
              }
            }
  
            row += inc;
  
            if (row < 0 || _moduleCount <= row) {
              row -= inc;
              inc = -inc;
              break;
            }
          }
        }
      };
  
      var createBytes = function(buffer, rsBlocks) {
  
        var offset = 0;
  
        var maxDcCount = 0;
        var maxEcCount = 0;
  
        var dcdata = new Array(rsBlocks.length);
        var ecdata = new Array(rsBlocks.length);
  
        for (var r = 0; r < rsBlocks.length; r += 1) {
  
          var dcCount = rsBlocks[r].dataCount;
          var ecCount = rsBlocks[r].totalCount - dcCount;
  
          maxDcCount = Math.max(maxDcCount, dcCount);
          maxEcCount = Math.max(maxEcCount, ecCount);
  
          dcdata[r] = new Array(dcCount);
  
          for (var i = 0; i < dcdata[r].length; i += 1) {
            dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
          }
          offset += dcCount;
  
          var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
          var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);
  
          var modPoly = rawPoly.mod(rsPoly);
          ecdata[r] = new Array(rsPoly.getLength() - 1);
          for (var i = 0; i < ecdata[r].length; i += 1) {
            var modIndex = i + modPoly.getLength() - ecdata[r].length;
            ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
          }
        }
  
        var totalCodeCount = 0;
        for (var i = 0; i < rsBlocks.length; i += 1) {
          totalCodeCount += rsBlocks[i].totalCount;
        }
  
        var data = new Array(totalCodeCount);
        var index = 0;
  
        for (var i = 0; i < maxDcCount; i += 1) {
          for (var r = 0; r < rsBlocks.length; r += 1) {
            if (i < dcdata[r].length) {
              data[index] = dcdata[r][i];
              index += 1;
            }
          }
        }
  
        for (var i = 0; i < maxEcCount; i += 1) {
          for (var r = 0; r < rsBlocks.length; r += 1) {
            if (i < ecdata[r].length) {
              data[index] = ecdata[r][i];
              index += 1;
            }
          }
        }
  
        return data;
      };
  
      var createData = function(typeNumber, errorCorrectionLevel, dataList) {
  
        var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);
  
        var buffer = qrBitBuffer();
  
        for (var i = 0; i < dataList.length; i += 1) {
          var data = dataList[i];
          buffer.put(data.getMode(), 4);
          buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
          data.write(buffer);
        }
  
        // calc num max data.
        var totalDataCount = 0;
        for (var i = 0; i < rsBlocks.length; i += 1) {
          totalDataCount += rsBlocks[i].dataCount;
        }
  
        if (buffer.getLengthInBits() > totalDataCount * 8) {
          throw 'code length overflow. ('
            + buffer.getLengthInBits()
            + '>'
            + totalDataCount * 8
            + ')';
        }
  
        // end code
        if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
          buffer.put(0, 4);
        }
  
        // padding
        while (buffer.getLengthInBits() % 8 != 0) {
          buffer.putBit(false);
        }
  
        // padding
        while (true) {
  
          if (buffer.getLengthInBits() >= totalDataCount * 8) {
            break;
          }
          buffer.put(PAD0, 8);
  
          if (buffer.getLengthInBits() >= totalDataCount * 8) {
            break;
          }
          buffer.put(PAD1, 8);
        }
  
        return createBytes(buffer, rsBlocks);
      };
  
      _this.addData = function(data, mode) {
  
        mode = mode || 'Byte';
  
        var newData = null;
  
        switch(mode) {
        case 'Numeric' :
          newData = qrNumber(data);
          break;
        case 'Alphanumeric' :
          newData = qrAlphaNum(data);
          break;
        case 'Byte' :
          newData = qr8BitByte(data);
          break;
        case 'Kanji' :
          newData = qrKanji(data);
          break;
        default :
          throw 'mode:' + mode;
        }
  
        _dataList.push(newData);
        _dataCache = null;
      };
  
      _this.isDark = function(row, col) {
        if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
          throw row + ',' + col;
        }
        return _modules[row][col];
      };
  
      _this.getModuleCount = function() {
        return _moduleCount;
      };
  
      _this.make = function() {
        if (_typeNumber < 1) {
          var typeNumber = 1;
  
          for (; typeNumber < 40; typeNumber++) {
            var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
            var buffer = qrBitBuffer();
  
            for (var i = 0; i < _dataList.length; i++) {
              var data = _dataList[i];
              buffer.put(data.getMode(), 4);
              buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
              data.write(buffer);
            }
  
            var totalDataCount = 0;
            for (var i = 0; i < rsBlocks.length; i++) {
              totalDataCount += rsBlocks[i].dataCount;
            }
  
            if (buffer.getLengthInBits() <= totalDataCount * 8) {
              break;
            }
          }
  
          _typeNumber = typeNumber;
        }
  
        makeImpl(false, getBestMaskPattern() );
      };
  
      _this.createTableTag = function(cellSize, margin) {
  
        cellSize = cellSize || 2;
        margin = (typeof margin == 'undefined')? cellSize * 4 : margin;
  
        var qrHtml = '';
  
        qrHtml += '<table style="';
        qrHtml += ' border-width: 0px; border-style: none;';
        qrHtml += ' border-collapse: collapse;';
        qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
        qrHtml += '">';
        qrHtml += '<tbody>';
  
        for (var r = 0; r < _this.getModuleCount(); r += 1) {
  
          qrHtml += '<tr>';
  
          for (var c = 0; c < _this.getModuleCount(); c += 1) {
            qrHtml += '<td style="';
            qrHtml += ' border-width: 0px; border-style: none;';
            qrHtml += ' border-collapse: collapse;';
            qrHtml += ' padding: 0px; margin: 0px;';
            qrHtml += ' width: ' + cellSize + 'px;';
            qrHtml += ' height: ' + cellSize + 'px;';
            qrHtml += ' background-color: ';
            qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
            qrHtml += ';';
            qrHtml += '"/>';
          }
  
          qrHtml += '</tr>';
        }
  
        qrHtml += '</tbody>';
        qrHtml += '</table>';
  
        return qrHtml;
      };
  
      _this.createSvgTag = function(cellSize, margin, alt, title) {
  
        var opts = {};
        if (typeof arguments[0] == 'object') {
          // Called by options.
          opts = arguments[0];
          // overwrite cellSize and margin.
          cellSize = opts.cellSize;
          margin = opts.margin;
          alt = opts.alt;
          title = opts.title;
        }
  
        cellSize = cellSize || 2;
        margin = (typeof margin == 'undefined')? cellSize * 4 : margin;
  
        // Compose alt property surrogate
        alt = (typeof alt === 'string') ? {text: alt} : alt || {};
        alt.text = alt.text || null;
        alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;
  
        // Compose title property surrogate
        title = (typeof title === 'string') ? {text: title} : title || {};
        title.text = title.text || null;
        title.id = (title.text) ? title.id || 'qrcode-title' : null;
  
        var size = _this.getModuleCount() * cellSize + margin * 2;
        var c, mc, r, mr, qrSvg='', rect;
  
        rect = 'l' + cellSize + ',0 0,' + cellSize +
          ' -' + cellSize + ',0 0,-' + cellSize + 'z ';
  
        qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
        qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
        qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
        qrSvg += ' preserveAspectRatio="xMinYMin meet"';
        qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
            escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
        qrSvg += '>';
        qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
            escapeXml(title.text) + '</title>' : '';
        qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
            escapeXml(alt.text) + '</description>' : '';
        qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
        qrSvg += '<path d="';
  
        for (r = 0; r < _this.getModuleCount(); r += 1) {
          mr = r * cellSize + margin;
          for (c = 0; c < _this.getModuleCount(); c += 1) {
            if (_this.isDark(r, c) ) {
              mc = c*cellSize+margin;
              qrSvg += 'M' + mc + ',' + mr + rect;
            }
          }
        }
  
        qrSvg += '" stroke="transparent" fill="black"/>';
        qrSvg += '</svg>';
  
        return qrSvg;
      };
  
      _this.createDataURL = function(cellSize, margin) {
  
        cellSize = cellSize || 2;
        margin = (typeof margin == 'undefined')? cellSize * 4 : margin;
  
        var size = _this.getModuleCount() * cellSize + margin * 2;
        var min = margin;
        var max = size - margin;
  
        return createDataURL(size, size, function(x, y) {
          if (min <= x && x < max && min <= y && y < max) {
            var c = Math.floor( (x - min) / cellSize);
            var r = Math.floor( (y - min) / cellSize);
            return _this.isDark(r, c)? 0 : 1;
          } else {
            return 1;
          }
        } );
      };
  
      _this.createImgTag = function(cellSize, margin, alt) {
  
        cellSize = cellSize || 2;
        margin = (typeof margin == 'undefined')? cellSize * 4 : margin;
  
        var size = _this.getModuleCount() * cellSize + margin * 2;
  
        var img = '';
        img += '<img';
        img += '\u0020src="';
        img += _this.createDataURL(cellSize, margin);
        img += '"';
        img += '\u0020width="';
        img += size;
        img += '"';
        img += '\u0020height="';
        img += size;
        img += '"';
        if (alt) {
          img += '\u0020alt="';
          img += escapeXml(alt);
          img += '"';
        }
        img += '/>';
  
        return img;
      };
  
      var escapeXml = function(s) {
        var escaped = '';
        for (var i = 0; i < s.length; i += 1) {
          var c = s.charAt(i);
          switch(c) {
          case '<': escaped += '&lt;'; break;
          case '>': escaped += '&gt;'; break;
          case '&': escaped += '&amp;'; break;
          case '"': escaped += '&quot;'; break;
          default : escaped += c; break;
          }
        }
        return escaped;
      };
  
      var _createHalfASCII = function(margin) {
        var cellSize = 1;
        margin = (typeof margin == 'undefined')? cellSize * 2 : margin;
  
        var size = _this.getModuleCount() * cellSize + margin * 2;
        var min = margin;
        var max = size - margin;
  
        var y, x, r1, r2, p;
  
        var blocks = {
          '██': '█',
          '█ ': '▀',
          ' █': '▄',
          '  ': ' '
        };
  
        var blocksLastLineNoMargin = {
          '██': '▀',
          '█ ': '▀',
          ' █': ' ',
          '  ': ' '
        };
  
        var ascii = '';
        for (y = 0; y < size; y += 2) {
          r1 = Math.floor((y - min) / cellSize);
          r2 = Math.floor((y + 1 - min) / cellSize);
          for (x = 0; x < size; x += 1) {
            p = '█';
  
            if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
              p = ' ';
            }
  
            if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
              p += ' ';
            }
            else {
              p += '█';
            }
  
            // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
            ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
          }
  
          ascii += '\n';
        }
  
        if (size % 2 && margin > 0) {
          return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
        }
  
        return ascii.substring(0, ascii.length-1);
      };
  
      _this.createASCII = function(cellSize, margin) {
        cellSize = cellSize || 1;
  
        if (cellSize < 2) {
          return _createHalfASCII(margin);
        }
  
        cellSize -= 1;
        margin = (typeof margin == 'undefined')? cellSize * 2 : margin;
  
        var size = _this.getModuleCount() * cellSize + margin * 2;
        var min = margin;
        var max = size - margin;
  
        var y, x, r, p;
  
        var white = Array(cellSize+1).join('██');
        var black = Array(cellSize+1).join('  ');
  
        var ascii = '';
        var line = '';
        for (y = 0; y < size; y += 1) {
          r = Math.floor( (y - min) / cellSize);
          line = '';
          for (x = 0; x < size; x += 1) {
            p = 1;
  
            if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
              p = 0;
            }
  
            // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
            line += p ? white : black;
          }
  
          for (r = 0; r < cellSize; r += 1) {
            ascii += line + '\n';
          }
        }
  
        return ascii.substring(0, ascii.length-1);
      };
  
      _this.renderTo2dContext = function(context, cellSize) {
        cellSize = cellSize || 2;
        var length = _this.getModuleCount();
        for (var row = 0; row < length; row++) {
          for (var col = 0; col < length; col++) {
            context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
            context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
          }
        }
      }
  
      return _this;
    };
  
    //---------------------------------------------------------------------
    // qrcode.stringToBytes
    //---------------------------------------------------------------------
  
    qrcode.stringToBytesFuncs = {
      'default' : function(s) {
        var bytes = [];
        for (var i = 0; i < s.length; i += 1) {
          var c = s.charCodeAt(i);
          bytes.push(c & 0xff);
        }
        return bytes;
      }
    };
  
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];
  
    //---------------------------------------------------------------------
    // qrcode.createStringToBytes
    //---------------------------------------------------------------------
  
    /**
     * @param unicodeData base64 string of byte array.
     * [16bit Unicode],[16bit Bytes], ...
     * @param numChars
     */
    qrcode.createStringToBytes = function(unicodeData, numChars) {
  
      // create conversion map.
  
      var unicodeMap = function() {
  
        var bin = base64DecodeInputStream(unicodeData);
        var read = function() {
          var b = bin.read();
          if (b == -1) throw 'eof';
          return b;
        };
  
        var count = 0;
        var unicodeMap = {};
        while (true) {
          var b0 = bin.read();
          if (b0 == -1) break;
          var b1 = read();
          var b2 = read();
          var b3 = read();
          var k = String.fromCharCode( (b0 << 8) | b1);
          var v = (b2 << 8) | b3;
          unicodeMap[k] = v;
          count += 1;
        }
        if (count != numChars) {
          throw count + ' != ' + numChars;
        }
  
        return unicodeMap;
      }();
  
      var unknownChar = '?'.charCodeAt(0);
  
      return function(s) {
        var bytes = [];
        for (var i = 0; i < s.length; i += 1) {
          var c = s.charCodeAt(i);
          if (c < 128) {
            bytes.push(c);
          } else {
            var b = unicodeMap[s.charAt(i)];
            if (typeof b == 'number') {
              if ( (b & 0xff) == b) {
                // 1byte
                bytes.push(b);
              } else {
                // 2bytes
                bytes.push(b >>> 8);
                bytes.push(b & 0xff);
              }
            } else {
              bytes.push(unknownChar);
            }
          }
        }
        return bytes;
      };
    };
  
    //---------------------------------------------------------------------
    // QRMode
    //---------------------------------------------------------------------
  
    var QRMode = {
      MODE_NUMBER :    1 << 0,
      MODE_ALPHA_NUM : 1 << 1,
      MODE_8BIT_BYTE : 1 << 2,
      MODE_KANJI :     1 << 3
    };
  
    //---------------------------------------------------------------------
    // QRErrorCorrectionLevel
    //---------------------------------------------------------------------
  
    var QRErrorCorrectionLevel = {
      L : 1,
      M : 0,
      Q : 3,
      H : 2
    };
  
    //---------------------------------------------------------------------
    // QRMaskPattern
    //---------------------------------------------------------------------
  
    var QRMaskPattern = {
      PATTERN000 : 0,
      PATTERN001 : 1,
      PATTERN010 : 2,
      PATTERN011 : 3,
      PATTERN100 : 4,
      PATTERN101 : 5,
      PATTERN110 : 6,
      PATTERN111 : 7
    };
  
    //---------------------------------------------------------------------
    // QRUtil
    //---------------------------------------------------------------------
  
    var QRUtil = function() {
  
      var PATTERN_POSITION_TABLE = [
        [],
        [6, 18],
        [6, 22],
        [6, 26],
        [6, 30],
        [6, 34],
        [6, 22, 38],
        [6, 24, 42],
        [6, 26, 46],
        [6, 28, 50],
        [6, 30, 54],
        [6, 32, 58],
        [6, 34, 62],
        [6, 26, 46, 66],
        [6, 26, 48, 70],
        [6, 26, 50, 74],
        [6, 30, 54, 78],
        [6, 30, 56, 82],
        [6, 30, 58, 86],
        [6, 34, 62, 90],
        [6, 28, 50, 72, 94],
        [6, 26, 50, 74, 98],
        [6, 30, 54, 78, 102],
        [6, 28, 54, 80, 106],
        [6, 32, 58, 84, 110],
        [6, 30, 58, 86, 114],
        [6, 34, 62, 90, 118],
        [6, 26, 50, 74, 98, 122],
        [6, 30, 54, 78, 102, 126],
        [6, 26, 52, 78, 104, 130],
        [6, 30, 56, 82, 108, 134],
        [6, 34, 60, 86, 112, 138],
        [6, 30, 58, 86, 114, 142],
        [6, 34, 62, 90, 118, 146],
        [6, 30, 54, 78, 102, 126, 150],
        [6, 24, 50, 76, 102, 128, 154],
        [6, 28, 54, 80, 106, 132, 158],
        [6, 32, 58, 84, 110, 136, 162],
        [6, 26, 54, 82, 110, 138, 166],
        [6, 30, 58, 86, 114, 142, 170]
      ];
      var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
      var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
      var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);
  
      var _this = {};
  
      var getBCHDigit = function(data) {
        var digit = 0;
        while (data != 0) {
          digit += 1;
          data >>>= 1;
        }
        return digit;
      };
  
      _this.getBCHTypeInfo = function(data) {
        var d = data << 10;
        while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
          d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
        }
        return ( (data << 10) | d) ^ G15_MASK;
      };
  
      _this.getBCHTypeNumber = function(data) {
        var d = data << 12;
        while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
          d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
        }
        return (data << 12) | d;
      };
  
      _this.getPatternPosition = function(typeNumber) {
        return PATTERN_POSITION_TABLE[typeNumber - 1];
      };
  
      _this.getMaskFunction = function(maskPattern) {
  
        switch (maskPattern) {
  
        case QRMaskPattern.PATTERN000 :
          return function(i, j) { return (i + j) % 2 == 0; };
        case QRMaskPattern.PATTERN001 :
          return function(i, j) { return i % 2 == 0; };
        case QRMaskPattern.PATTERN010 :
          return function(i, j) { return j % 3 == 0; };
        case QRMaskPattern.PATTERN011 :
          return function(i, j) { return (i + j) % 3 == 0; };
        case QRMaskPattern.PATTERN100 :
          return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
        case QRMaskPattern.PATTERN101 :
          return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
        case QRMaskPattern.PATTERN110 :
          return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
        case QRMaskPattern.PATTERN111 :
          return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };
  
        default :
          throw 'bad maskPattern:' + maskPattern;
        }
      };
  
      _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
        var a = qrPolynomial([1], 0);
        for (var i = 0; i < errorCorrectLength; i += 1) {
          a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
        }
        return a;
      };
  
      _this.getLengthInBits = function(mode, type) {
  
        if (1 <= type && type < 10) {
  
          // 1 - 9
  
          switch(mode) {
          case QRMode.MODE_NUMBER    : return 10;
          case QRMode.MODE_ALPHA_NUM : return 9;
          case QRMode.MODE_8BIT_BYTE : return 8;
          case QRMode.MODE_KANJI     : return 8;
          default :
            throw 'mode:' + mode;
          }
  
        } else if (type < 27) {
  
          // 10 - 26
  
          switch(mode) {
          case QRMode.MODE_NUMBER    : return 12;
          case QRMode.MODE_ALPHA_NUM : return 11;
          case QRMode.MODE_8BIT_BYTE : return 16;
          case QRMode.MODE_KANJI     : return 10;
          default :
            throw 'mode:' + mode;
          }
  
        } else if (type < 41) {
  
          // 27 - 40
  
          switch(mode) {
          case QRMode.MODE_NUMBER    : return 14;
          case QRMode.MODE_ALPHA_NUM : return 13;
          case QRMode.MODE_8BIT_BYTE : return 16;
          case QRMode.MODE_KANJI     : return 12;
          default :
            throw 'mode:' + mode;
          }
  
        } else {
          throw 'type:' + type;
        }
      };
  
      _this.getLostPoint = function(qrcode) {
  
        var moduleCount = qrcode.getModuleCount();
  
        var lostPoint = 0;
  
        // LEVEL1
  
        for (var row = 0; row < moduleCount; row += 1) {
          for (var col = 0; col < moduleCount; col += 1) {
  
            var sameCount = 0;
            var dark = qrcode.isDark(row, col);
  
            for (var r = -1; r <= 1; r += 1) {
  
              if (row + r < 0 || moduleCount <= row + r) {
                continue;
              }
  
              for (var c = -1; c <= 1; c += 1) {
  
                if (col + c < 0 || moduleCount <= col + c) {
                  continue;
                }
  
                if (r == 0 && c == 0) {
                  continue;
                }
  
                if (dark == qrcode.isDark(row + r, col + c) ) {
                  sameCount += 1;
                }
              }
            }
  
            if (sameCount > 5) {
              lostPoint += (3 + sameCount - 5);
            }
          }
        };
  
        // LEVEL2
  
        for (var row = 0; row < moduleCount - 1; row += 1) {
          for (var col = 0; col < moduleCount - 1; col += 1) {
            var count = 0;
            if (qrcode.isDark(row, col) ) count += 1;
            if (qrcode.isDark(row + 1, col) ) count += 1;
            if (qrcode.isDark(row, col + 1) ) count += 1;
            if (qrcode.isDark(row + 1, col + 1) ) count += 1;
            if (count == 0 || count == 4) {
              lostPoint += 3;
            }
          }
        }
  
        // LEVEL3
  
        for (var row = 0; row < moduleCount; row += 1) {
          for (var col = 0; col < moduleCount - 6; col += 1) {
            if (qrcode.isDark(row, col)
                && !qrcode.isDark(row, col + 1)
                &&  qrcode.isDark(row, col + 2)
                &&  qrcode.isDark(row, col + 3)
                &&  qrcode.isDark(row, col + 4)
                && !qrcode.isDark(row, col + 5)
                &&  qrcode.isDark(row, col + 6) ) {
              lostPoint += 40;
            }
          }
        }
  
        for (var col = 0; col < moduleCount; col += 1) {
          for (var row = 0; row < moduleCount - 6; row += 1) {
            if (qrcode.isDark(row, col)
                && !qrcode.isDark(row + 1, col)
                &&  qrcode.isDark(row + 2, col)
                &&  qrcode.isDark(row + 3, col)
                &&  qrcode.isDark(row + 4, col)
                && !qrcode.isDark(row + 5, col)
                &&  qrcode.isDark(row + 6, col) ) {
              lostPoint += 40;
            }
          }
        }
  
        // LEVEL4
  
        var darkCount = 0;
  
        for (var col = 0; col < moduleCount; col += 1) {
          for (var row = 0; row < moduleCount; row += 1) {
            if (qrcode.isDark(row, col) ) {
              darkCount += 1;
            }
          }
        }
  
        var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
        lostPoint += ratio * 10;
  
        return lostPoint;
      };
  
      return _this;
    }();
  
    //---------------------------------------------------------------------
    // QRMath
    //---------------------------------------------------------------------
  
    var QRMath = function() {
  
      var EXP_TABLE = new Array(256);
      var LOG_TABLE = new Array(256);
  
      // initialize tables
      for (var i = 0; i < 8; i += 1) {
        EXP_TABLE[i] = 1 << i;
      }
      for (var i = 8; i < 256; i += 1) {
        EXP_TABLE[i] = EXP_TABLE[i - 4]
          ^ EXP_TABLE[i - 5]
          ^ EXP_TABLE[i - 6]
          ^ EXP_TABLE[i - 8];
      }
      for (var i = 0; i < 255; i += 1) {
        LOG_TABLE[EXP_TABLE[i] ] = i;
      }
  
      var _this = {};
  
      _this.glog = function(n) {
  
        if (n < 1) {
          throw 'glog(' + n + ')';
        }
  
        return LOG_TABLE[n];
      };
  
      _this.gexp = function(n) {
  
        while (n < 0) {
          n += 255;
        }
  
        while (n >= 256) {
          n -= 255;
        }
  
        return EXP_TABLE[n];
      };
  
      return _this;
    }();
  
    //---------------------------------------------------------------------
    // qrPolynomial
    //---------------------------------------------------------------------
  
    function qrPolynomial(num, shift) {
  
      if (typeof num.length == 'undefined') {
        throw num.length + '/' + shift;
      }
  
      var _num = function() {
        var offset = 0;
        while (offset < num.length && num[offset] == 0) {
          offset += 1;
        }
        var _num = new Array(num.length - offset + shift);
        for (var i = 0; i < num.length - offset; i += 1) {
          _num[i] = num[i + offset];
        }
        return _num;
      }();
  
      var _this = {};
  
      _this.getAt = function(index) {
        return _num[index];
      };
  
      _this.getLength = function() {
        return _num.length;
      };
  
      _this.multiply = function(e) {
  
        var num = new Array(_this.getLength() + e.getLength() - 1);
  
        for (var i = 0; i < _this.getLength(); i += 1) {
          for (var j = 0; j < e.getLength(); j += 1) {
            num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
          }
        }
  
        return qrPolynomial(num, 0);
      };
  
      _this.mod = function(e) {
  
        if (_this.getLength() - e.getLength() < 0) {
          return _this;
        }
  
        var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );
  
        var num = new Array(_this.getLength() );
        for (var i = 0; i < _this.getLength(); i += 1) {
          num[i] = _this.getAt(i);
        }
  
        for (var i = 0; i < e.getLength(); i += 1) {
          num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
        }
  
        // recursive call
        return qrPolynomial(num, 0).mod(e);
      };
  
      return _this;
    };
  
    //---------------------------------------------------------------------
    // QRRSBlock
    //---------------------------------------------------------------------
  
    var QRRSBlock = function() {
  
      var RS_BLOCK_TABLE = [
  
        // L
        // M
        // Q
        // H
  
        // 1
        [1, 26, 19],
        [1, 26, 16],
        [1, 26, 13],
        [1, 26, 9],
  
        // 2
        [1, 44, 34],
        [1, 44, 28],
        [1, 44, 22],
        [1, 44, 16],
  
        // 3
        [1, 70, 55],
        [1, 70, 44],
        [2, 35, 17],
        [2, 35, 13],
  
        // 4
        [1, 100, 80],
        [2, 50, 32],
        [2, 50, 24],
        [4, 25, 9],
  
        // 5
        [1, 134, 108],
        [2, 67, 43],
        [2, 33, 15, 2, 34, 16],
        [2, 33, 11, 2, 34, 12],
  
        // 6
        [2, 86, 68],
        [4, 43, 27],
        [4, 43, 19],
        [4, 43, 15],
  
        // 7
        [2, 98, 78],
        [4, 49, 31],
        [2, 32, 14, 4, 33, 15],
        [4, 39, 13, 1, 40, 14],
  
        // 8
        [2, 121, 97],
        [2, 60, 38, 2, 61, 39],
        [4, 40, 18, 2, 41, 19],
        [4, 40, 14, 2, 41, 15],
  
        // 9
        [2, 146, 116],
        [3, 58, 36, 2, 59, 37],
        [4, 36, 16, 4, 37, 17],
        [4, 36, 12, 4, 37, 13],
  
        // 10
        [2, 86, 68, 2, 87, 69],
        [4, 69, 43, 1, 70, 44],
        [6, 43, 19, 2, 44, 20],
        [6, 43, 15, 2, 44, 16],
  
        // 11
        [4, 101, 81],
        [1, 80, 50, 4, 81, 51],
        [4, 50, 22, 4, 51, 23],
        [3, 36, 12, 8, 37, 13],
  
        // 12
        [2, 116, 92, 2, 117, 93],
        [6, 58, 36, 2, 59, 37],
        [4, 46, 20, 6, 47, 21],
        [7, 42, 14, 4, 43, 15],
  
        // 13
        [4, 133, 107],
        [8, 59, 37, 1, 60, 38],
        [8, 44, 20, 4, 45, 21],
        [12, 33, 11, 4, 34, 12],
  
        // 14
        [3, 145, 115, 1, 146, 116],
        [4, 64, 40, 5, 65, 41],
        [11, 36, 16, 5, 37, 17],
        [11, 36, 12, 5, 37, 13],
  
        // 15
        [5, 109, 87, 1, 110, 88],
        [5, 65, 41, 5, 66, 42],
        [5, 54, 24, 7, 55, 25],
        [11, 36, 12, 7, 37, 13],
  
        // 16
        [5, 122, 98, 1, 123, 99],
        [7, 73, 45, 3, 74, 46],
        [15, 43, 19, 2, 44, 20],
        [3, 45, 15, 13, 46, 16],
  
        // 17
        [1, 135, 107, 5, 136, 108],
        [10, 74, 46, 1, 75, 47],
        [1, 50, 22, 15, 51, 23],
        [2, 42, 14, 17, 43, 15],
  
        // 18
        [5, 150, 120, 1, 151, 121],
        [9, 69, 43, 4, 70, 44],
        [17, 50, 22, 1, 51, 23],
        [2, 42, 14, 19, 43, 15],
  
        // 19
        [3, 141, 113, 4, 142, 114],
        [3, 70, 44, 11, 71, 45],
        [17, 47, 21, 4, 48, 22],
        [9, 39, 13, 16, 40, 14],
  
        // 20
        [3, 135, 107, 5, 136, 108],
        [3, 67, 41, 13, 68, 42],
        [15, 54, 24, 5, 55, 25],
        [15, 43, 15, 10, 44, 16],
  
        // 21
        [4, 144, 116, 4, 145, 117],
        [17, 68, 42],
        [17, 50, 22, 6, 51, 23],
        [19, 46, 16, 6, 47, 17],
  
        // 22
        [2, 139, 111, 7, 140, 112],
        [17, 74, 46],
        [7, 54, 24, 16, 55, 25],
        [34, 37, 13],
  
        // 23
        [4, 151, 121, 5, 152, 122],
        [4, 75, 47, 14, 76, 48],
        [11, 54, 24, 14, 55, 25],
        [16, 45, 15, 14, 46, 16],
  
        // 24
        [6, 147, 117, 4, 148, 118],
        [6, 73, 45, 14, 74, 46],
        [11, 54, 24, 16, 55, 25],
        [30, 46, 16, 2, 47, 17],
  
        // 25
        [8, 132, 106, 4, 133, 107],
        [8, 75, 47, 13, 76, 48],
        [7, 54, 24, 22, 55, 25],
        [22, 45, 15, 13, 46, 16],
  
        // 26
        [10, 142, 114, 2, 143, 115],
        [19, 74, 46, 4, 75, 47],
        [28, 50, 22, 6, 51, 23],
        [33, 46, 16, 4, 47, 17],
  
        // 27
        [8, 152, 122, 4, 153, 123],
        [22, 73, 45, 3, 74, 46],
        [8, 53, 23, 26, 54, 24],
        [12, 45, 15, 28, 46, 16],
  
        // 28
        [3, 147, 117, 10, 148, 118],
        [3, 73, 45, 23, 74, 46],
        [4, 54, 24, 31, 55, 25],
        [11, 45, 15, 31, 46, 16],
  
        // 29
        [7, 146, 116, 7, 147, 117],
        [21, 73, 45, 7, 74, 46],
        [1, 53, 23, 37, 54, 24],
        [19, 45, 15, 26, 46, 16],
  
        // 30
        [5, 145, 115, 10, 146, 116],
        [19, 75, 47, 10, 76, 48],
        [15, 54, 24, 25, 55, 25],
        [23, 45, 15, 25, 46, 16],
  
        // 31
        [13, 145, 115, 3, 146, 116],
        [2, 74, 46, 29, 75, 47],
        [42, 54, 24, 1, 55, 25],
        [23, 45, 15, 28, 46, 16],
  
        // 32
        [17, 145, 115],
        [10, 74, 46, 23, 75, 47],
        [10, 54, 24, 35, 55, 25],
        [19, 45, 15, 35, 46, 16],
  
        // 33
        [17, 145, 115, 1, 146, 116],
        [14, 74, 46, 21, 75, 47],
        [29, 54, 24, 19, 55, 25],
        [11, 45, 15, 46, 46, 16],
  
        // 34
        [13, 145, 115, 6, 146, 116],
        [14, 74, 46, 23, 75, 47],
        [44, 54, 24, 7, 55, 25],
        [59, 46, 16, 1, 47, 17],
  
        // 35
        [12, 151, 121, 7, 152, 122],
        [12, 75, 47, 26, 76, 48],
        [39, 54, 24, 14, 55, 25],
        [22, 45, 15, 41, 46, 16],
  
        // 36
        [6, 151, 121, 14, 152, 122],
        [6, 75, 47, 34, 76, 48],
        [46, 54, 24, 10, 55, 25],
        [2, 45, 15, 64, 46, 16],
  
        // 37
        [17, 152, 122, 4, 153, 123],
        [29, 74, 46, 14, 75, 47],
        [49, 54, 24, 10, 55, 25],
        [24, 45, 15, 46, 46, 16],
  
        // 38
        [4, 152, 122, 18, 153, 123],
        [13, 74, 46, 32, 75, 47],
        [48, 54, 24, 14, 55, 25],
        [42, 45, 15, 32, 46, 16],
  
        // 39
        [20, 147, 117, 4, 148, 118],
        [40, 75, 47, 7, 76, 48],
        [43, 54, 24, 22, 55, 25],
        [10, 45, 15, 67, 46, 16],
  
        // 40
        [19, 148, 118, 6, 149, 119],
        [18, 75, 47, 31, 76, 48],
        [34, 54, 24, 34, 55, 25],
        [20, 45, 15, 61, 46, 16]
      ];
  
      var qrRSBlock = function(totalCount, dataCount) {
        var _this = {};
        _this.totalCount = totalCount;
        _this.dataCount = dataCount;
        return _this;
      };
  
      var _this = {};
  
      var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {
  
        switch(errorCorrectionLevel) {
        case QRErrorCorrectionLevel.L :
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
        case QRErrorCorrectionLevel.M :
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
        case QRErrorCorrectionLevel.Q :
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
        case QRErrorCorrectionLevel.H :
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
        default :
          return undefined;
        }
      };
  
      _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
  
        var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
  
        if (typeof rsBlock == 'undefined') {
          throw 'bad rs block @ typeNumber:' + typeNumber +
              '/errorCorrectionLevel:' + errorCorrectionLevel;
        }
  
        var length = rsBlock.length / 3;
  
        var list = [];
  
        for (var i = 0; i < length; i += 1) {
  
          var count = rsBlock[i * 3 + 0];
          var totalCount = rsBlock[i * 3 + 1];
          var dataCount = rsBlock[i * 3 + 2];
  
          for (var j = 0; j < count; j += 1) {
            list.push(qrRSBlock(totalCount, dataCount) );
          }
        }
  
        return list;
      };
  
      return _this;
    }();
  
    //---------------------------------------------------------------------
    // qrBitBuffer
    //---------------------------------------------------------------------
  
    var qrBitBuffer = function() {
  
      var _buffer = [];
      var _length = 0;
  
      var _this = {};
  
      _this.getBuffer = function() {
        return _buffer;
      };
  
      _this.getAt = function(index) {
        var bufIndex = Math.floor(index / 8);
        return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
      };
  
      _this.put = function(num, length) {
        for (var i = 0; i < length; i += 1) {
          _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
        }
      };
  
      _this.getLengthInBits = function() {
        return _length;
      };
  
      _this.putBit = function(bit) {
  
        var bufIndex = Math.floor(_length / 8);
        if (_buffer.length <= bufIndex) {
          _buffer.push(0);
        }
  
        if (bit) {
          _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
        }
  
        _length += 1;
      };
  
      return _this;
    };
  
    //---------------------------------------------------------------------
    // qrNumber
    //---------------------------------------------------------------------
  
    var qrNumber = function(data) {
  
      var _mode = QRMode.MODE_NUMBER;
      var _data = data;
  
      var _this = {};
  
      _this.getMode = function() {
        return _mode;
      };
  
      _this.getLength = function(buffer) {
        return _data.length;
      };
  
      _this.write = function(buffer) {
  
        var data = _data;
  
        var i = 0;
  
        while (i + 2 < data.length) {
          buffer.put(strToNum(data.substring(i, i + 3) ), 10);
          i += 3;
        }
  
        if (i < data.length) {
          if (data.length - i == 1) {
            buffer.put(strToNum(data.substring(i, i + 1) ), 4);
          } else if (data.length - i == 2) {
            buffer.put(strToNum(data.substring(i, i + 2) ), 7);
          }
        }
      };
  
      var strToNum = function(s) {
        var num = 0;
        for (var i = 0; i < s.length; i += 1) {
          num = num * 10 + chatToNum(s.charAt(i) );
        }
        return num;
      };
  
      var chatToNum = function(c) {
        if ('0' <= c && c <= '9') {
          return c.charCodeAt(0) - '0'.charCodeAt(0);
        }
        throw 'illegal char :' + c;
      };
  
      return _this;
    };
  
    //---------------------------------------------------------------------
    // qrAlphaNum
    //---------------------------------------------------------------------
  
    var qrAlphaNum = function(data) {
  
      var _mode = QRMode.MODE_ALPHA_NUM;
      var _data = data;
  
      var _this = {};
  
      _this.getMode = function() {
        return _mode;
      };
  
      _this.getLength = function(buffer) {
        return _data.length;
      };
  
      _this.write = function(buffer) {
  
        var s = _data;
  
        var i = 0;
  
        while (i + 1 < s.length) {
          buffer.put(
            getCode(s.charAt(i) ) * 45 +
            getCode(s.charAt(i + 1) ), 11);
          i += 2;
        }
  
        if (i < s.length) {
          buffer.put(getCode(s.charAt(i) ), 6);
        }
      };
  
      var getCode = function(c) {
  
        if ('0' <= c && c <= '9') {
          return c.charCodeAt(0) - '0'.charCodeAt(0);
        } else if ('A' <= c && c <= 'Z') {
          return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
        } else {
          switch (c) {
          case ' ' : return 36;
          case '$' : return 37;
          case '%' : return 38;
          case '*' : return 39;
          case '+' : return 40;
          case '-' : return 41;
          case '.' : return 42;
          case '/' : return 43;
          case ':' : return 44;
          default :
            throw 'illegal char :' + c;
          }
        }
      };
  
      return _this;
    };
  
    //---------------------------------------------------------------------
    // qr8BitByte
    //---------------------------------------------------------------------
  
    var qr8BitByte = function(data) {
  
      var _mode = QRMode.MODE_8BIT_BYTE;
      var _data = data;
      var _bytes = qrcode.stringToBytes(data);
  
      var _this = {};
  
      _this.getMode = function() {
        return _mode;
      };
  
      _this.getLength = function(buffer) {
        return _bytes.length;
      };
  
      _this.write = function(buffer) {
        for (var i = 0; i < _bytes.length; i += 1) {
          buffer.put(_bytes[i], 8);
        }
      };
  
      return _this;
    };
  
    //---------------------------------------------------------------------
    // qrKanji
    //---------------------------------------------------------------------
  
    var qrKanji = function(data) {
  
      var _mode = QRMode.MODE_KANJI;
      var _data = data;
  
      var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
      if (!stringToBytes) {
        throw 'sjis not supported.';
      }
      !function(c, code) {
        // self test for sjis support.
        var test = stringToBytes(c);
        if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
          throw 'sjis not supported.';
        }
      }('\u53cb', 0x9746);
  
      var _bytes = stringToBytes(data);
  
      var _this = {};
  
      _this.getMode = function() {
        return _mode;
      };
  
      _this.getLength = function(buffer) {
        return ~~(_bytes.length / 2);
      };
  
      _this.write = function(buffer) {
  
        var data = _bytes;
  
        var i = 0;
  
        while (i + 1 < data.length) {
  
          var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);
  
          if (0x8140 <= c && c <= 0x9FFC) {
            c -= 0x8140;
          } else if (0xE040 <= c && c <= 0xEBBF) {
            c -= 0xC140;
          } else {
            throw 'illegal char at ' + (i + 1) + '/' + c;
          }
  
          c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);
  
          buffer.put(c, 13);
  
          i += 2;
        }
  
        if (i < data.length) {
          throw 'illegal char at ' + (i + 1);
        }
      };
  
      return _this;
    };
  
    //=====================================================================
    // GIF Support etc.
    //
  
    //---------------------------------------------------------------------
    // byteArrayOutputStream
    //---------------------------------------------------------------------
  
    var byteArrayOutputStream = function() {
  
      var _bytes = [];
  
      var _this = {};
  
      _this.writeByte = function(b) {
        _bytes.push(b & 0xff);
      };
  
      _this.writeShort = function(i) {
        _this.writeByte(i);
        _this.writeByte(i >>> 8);
      };
  
      _this.writeBytes = function(b, off, len) {
        off = off || 0;
        len = len || b.length;
        for (var i = 0; i < len; i += 1) {
          _this.writeByte(b[i + off]);
        }
      };
  
      _this.writeString = function(s) {
        for (var i = 0; i < s.length; i += 1) {
          _this.writeByte(s.charCodeAt(i) );
        }
      };
  
      _this.toByteArray = function() {
        return _bytes;
      };
  
      _this.toString = function() {
        var s = '';
        s += '[';
        for (var i = 0; i < _bytes.length; i += 1) {
          if (i > 0) {
            s += ',';
          }
          s += _bytes[i];
        }
        s += ']';
        return s;
      };
  
      return _this;
    };
  
    //---------------------------------------------------------------------
    // base64EncodeOutputStream
    //---------------------------------------------------------------------
  
    var base64EncodeOutputStream = function() {
  
      var _buffer = 0;
      var _buflen = 0;
      var _length = 0;
      var _base64 = '';
  
      var _this = {};
  
      var writeEncoded = function(b) {
        _base64 += String.fromCharCode(encode(b & 0x3f) );
      };
  
      var encode = function(n) {
        if (n < 0) {
          // error.
        } else if (n < 26) {
          return 0x41 + n;
        } else if (n < 52) {
          return 0x61 + (n - 26);
        } else if (n < 62) {
          return 0x30 + (n - 52);
        } else if (n == 62) {
          return 0x2b;
        } else if (n == 63) {
          return 0x2f;
        }
        throw 'n:' + n;
      };
  
      _this.writeByte = function(n) {
  
        _buffer = (_buffer << 8) | (n & 0xff);
        _buflen += 8;
        _length += 1;
  
        while (_buflen >= 6) {
          writeEncoded(_buffer >>> (_buflen - 6) );
          _buflen -= 6;
        }
      };
  
      _this.flush = function() {
  
        if (_buflen > 0) {
          writeEncoded(_buffer << (6 - _buflen) );
          _buffer = 0;
          _buflen = 0;
        }
  
        if (_length % 3 != 0) {
          // padding
          var padlen = 3 - _length % 3;
          for (var i = 0; i < padlen; i += 1) {
            _base64 += '=';
          }
        }
      };
  
      _this.toString = function() {
        return _base64;
      };
  
      return _this;
    };
  
    //---------------------------------------------------------------------
    // base64DecodeInputStream
    //---------------------------------------------------------------------
  
    var base64DecodeInputStream = function(str) {
  
      var _str = str;
      var _pos = 0;
      var _buffer = 0;
      var _buflen = 0;
  
      var _this = {};
  
      _this.read = function() {
  
        while (_buflen < 8) {
  
          if (_pos >= _str.length) {
            if (_buflen == 0) {
              return -1;
            }
            throw 'unexpected end of file./' + _buflen;
          }
  
          var c = _str.charAt(_pos);
          _pos += 1;
  
          if (c == '=') {
            _buflen = 0;
            return -1;
          } else if (c.match(/^\s$/) ) {
            // ignore if whitespace.
            continue;
          }
  
          _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
          _buflen += 6;
        }
  
        var n = (_buffer >>> (_buflen - 8) ) & 0xff;
        _buflen -= 8;
        return n;
      };
  
      var decode = function(c) {
        if (0x41 <= c && c <= 0x5a) {
          return c - 0x41;
        } else if (0x61 <= c && c <= 0x7a) {
          return c - 0x61 + 26;
        } else if (0x30 <= c && c <= 0x39) {
          return c - 0x30 + 52;
        } else if (c == 0x2b) {
          return 62;
        } else if (c == 0x2f) {
          return 63;
        } else {
          throw 'c:' + c;
        }
      };
  
      return _this;
    };
  
    //---------------------------------------------------------------------
    // gifImage (B/W)
    //---------------------------------------------------------------------
  
    var gifImage = function(width, height) {
  
      var _width = width;
      var _height = height;
      var _data = new Array(width * height);
  
      var _this = {};
  
      _this.setPixel = function(x, y, pixel) {
        _data[y * _width + x] = pixel;
      };
  
      _this.write = function(out) {
  
        //---------------------------------
        // GIF Signature
  
        out.writeString('GIF87a');
  
        //---------------------------------
        // Screen Descriptor
  
        out.writeShort(_width);
        out.writeShort(_height);
  
        out.writeByte(0x80); // 2bit
        out.writeByte(0);
        out.writeByte(0);
  
        //---------------------------------
        // Global Color Map
  
        // black
        out.writeByte(0x00);
        out.writeByte(0x00);
        out.writeByte(0x00);
  
        // white
        out.writeByte(0xff);
        out.writeByte(0xff);
        out.writeByte(0xff);
  
        //---------------------------------
        // Image Descriptor
  
        out.writeString(',');
        out.writeShort(0);
        out.writeShort(0);
        out.writeShort(_width);
        out.writeShort(_height);
        out.writeByte(0);
  
        //---------------------------------
        // Local Color Map
  
        //---------------------------------
        // Raster Data
  
        var lzwMinCodeSize = 2;
        var raster = getLZWRaster(lzwMinCodeSize);
  
        out.writeByte(lzwMinCodeSize);
  
        var offset = 0;
  
        while (raster.length - offset > 255) {
          out.writeByte(255);
          out.writeBytes(raster, offset, 255);
          offset += 255;
        }
  
        out.writeByte(raster.length - offset);
        out.writeBytes(raster, offset, raster.length - offset);
        out.writeByte(0x00);
  
        //---------------------------------
        // GIF Terminator
        out.writeString(';');
      };
  
      var bitOutputStream = function(out) {
  
        var _out = out;
        var _bitLength = 0;
        var _bitBuffer = 0;
  
        var _this = {};
  
        _this.write = function(data, length) {
  
          if ( (data >>> length) != 0) {
            throw 'length over';
          }
  
          while (_bitLength + length >= 8) {
            _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
            length -= (8 - _bitLength);
            data >>>= (8 - _bitLength);
            _bitBuffer = 0;
            _bitLength = 0;
          }
  
          _bitBuffer = (data << _bitLength) | _bitBuffer;
          _bitLength = _bitLength + length;
        };
  
        _this.flush = function() {
          if (_bitLength > 0) {
            _out.writeByte(_bitBuffer);
          }
        };
  
        return _this;
      };
  
      var getLZWRaster = function(lzwMinCodeSize) {
  
        var clearCode = 1 << lzwMinCodeSize;
        var endCode = (1 << lzwMinCodeSize) + 1;
        var bitLength = lzwMinCodeSize + 1;
  
        // Setup LZWTable
        var table = lzwTable();
  
        for (var i = 0; i < clearCode; i += 1) {
          table.add(String.fromCharCode(i) );
        }
        table.add(String.fromCharCode(clearCode) );
        table.add(String.fromCharCode(endCode) );
  
        var byteOut = byteArrayOutputStream();
        var bitOut = bitOutputStream(byteOut);
  
        // clear code
        bitOut.write(clearCode, bitLength);
  
        var dataIndex = 0;
  
        var s = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;
  
        while (dataIndex < _data.length) {
  
          var c = String.fromCharCode(_data[dataIndex]);
          dataIndex += 1;
  
          if (table.contains(s + c) ) {
  
            s = s + c;
  
          } else {
  
            bitOut.write(table.indexOf(s), bitLength);
  
            if (table.size() < 0xfff) {
  
              if (table.size() == (1 << bitLength) ) {
                bitLength += 1;
              }
  
              table.add(s + c);
            }
  
            s = c;
          }
        }
  
        bitOut.write(table.indexOf(s), bitLength);
  
        // end code
        bitOut.write(endCode, bitLength);
  
        bitOut.flush();
  
        return byteOut.toByteArray();
      };
  
      var lzwTable = function() {
  
        var _map = {};
        var _size = 0;
  
        var _this = {};
  
        _this.add = function(key) {
          if (_this.contains(key) ) {
            throw 'dup key:' + key;
          }
          _map[key] = _size;
          _size += 1;
        };
  
        _this.size = function() {
          return _size;
        };
  
        _this.indexOf = function(key) {
          return _map[key];
        };
  
        _this.contains = function(key) {
          return typeof _map[key] != 'undefined';
        };
  
        return _this;
      };
  
      return _this;
    };
  
    var createDataURL = function(width, height, getPixel) {
      var gif = gifImage(width, height);
      for (var y = 0; y < height; y += 1) {
        for (var x = 0; x < width; x += 1) {
          gif.setPixel(x, y, getPixel(x, y) );
        }
      }
  
      var b = byteArrayOutputStream();
      gif.write(b);
  
      var base64 = base64EncodeOutputStream();
      var bytes = b.toByteArray();
      for (var i = 0; i < bytes.length; i += 1) {
        base64.writeByte(bytes[i]);
      }
      base64.flush();
  
      return 'data:image/gif;base64,' + base64;
    };
  
    //---------------------------------------------------------------------
    // returns qrcode function.
  
    return qrcode;
  }();
  
  // multibyte support
  !function() {
  
    qrcode.stringToBytesFuncs['UTF-8'] = function (s) {
      // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
      function toUTF8Array(str) {
        var utf8 = [];
        for (var i=0; i < str.length; i++) {
          var charcode = str.charCodeAt(i);
          if (charcode < 0x80) utf8.push(charcode);
          else if (charcode < 0x800) {
            utf8.push(0xc0 | (charcode >> 6),
                0x80 | (charcode & 0x3f));
          }
          else if (charcode < 0xd800 || charcode >= 0xe000) {
            utf8.push(0xe0 | (charcode >> 12),
                0x80 | ((charcode>>6) & 0x3f),
                0x80 | (charcode & 0x3f));
          }
          // surrogate pair
          else {
            i++;
            // UTF-16 encodes 0x10000-0x10FFFF by
            // subtracting 0x10000 and splitting the
            // 20 bits of 0x0-0xFFFFF into two halves
            charcode = 0x10000 + (((charcode & 0x3ff)<<10)
              | (str.charCodeAt(i) & 0x3ff));
            utf8.push(0xf0 | (charcode >>18),
                0x80 | ((charcode>>12) & 0x3f),
                0x80 | ((charcode>>6) & 0x3f),
                0x80 | (charcode & 0x3f));
          }
        }
        return utf8;
      }
      return toUTF8Array(s);
    };
  
  }();
  /** QR → data URL GIF hitam-putih. ukuran = piksel per modul. */
  function qrDataUrl(teks, ukuran) {
    try { var q = qrcode(0, 'M'); q.addData(String(teks || ''), 'Byte'); q.make(); return q.createDataURL(ukuran || 4, 2); } catch (e) { return ''; }
  }

  /* ---------- 3. Utilitas umum ---------- */
  function Gagal(pesan, code, fields) { var e = new Error(pesan); e.__inti = true; e.code = code || 'VALIDATION'; e.fields = fields || null; return e; }
  function s(v) { return v == null ? '' : String(v).trim(); }
  function num(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function rp(v) { if (typeof v === 'number') return Math.round(v); var t = String(v == null ? '' : v), neg = /^\s*-/.test(t), d = t.replace(/[^\d]/g, ''); return d ? (neg ? -1 : 1) * Number(d) : 0; }
  function salin(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function gabung(dasar, atas) {
    var o = salin(dasar) || {};
    Object.keys(atas || {}).forEach(function (k) {
      if (atas[k] && typeof atas[k] === 'object' && !Array.isArray(atas[k]) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) o[k] = gabung(o[k], atas[k]);
      else o[k] = atas[k];
    });
    return o;
  }
  function jsonAman(t, d) { try { return t ? JSON.parse(t) : d; } catch (e) { return d; } }
  function unik(a) { var m = {}, o = []; a.forEach(function (x) { if (!m[x]) { m[x] = 1; o.push(x); } }); return o; }
  function jumlah(a, f) { return a.reduce(function (t, x) { return t + (f ? f(x) : x); }, 0); }
  function kelompok(a, f) { var m = {}; a.forEach(function (x) { var k = f(x); (m[k] = m[k] || []).push(x); }); return m; }
  function urut(a, f, turun) { return a.slice().sort(function (x, y) { var p = f(x), q = f(y); return (p < q ? -1 : p > q ? 1 : 0) * (turun ? -1 : 1); }); }
  function rupiah(v) { var x = Math.round(num(v)), t = String(Math.abs(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (x < 0 ? '-Rp' : 'Rp') + t; }
  function samaAman(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

  /* Waktu: semua perhitungan memakai WIB (UTC+7) dari jam SERVER, bukan jam perangkat */
  var JAM7 = 7 * 3600e3;
  function p2(x) { return (x < 10 ? '0' : '') + x; }
  function bagWIB(ms) { var d = new Date(ms + JAM7); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), H: d.getUTCHours(), M: d.getUTCMinutes(), S: d.getUTCSeconds(), w: d.getUTCDay() }; }
  function tglWIB(ms) { var b = bagWIB(ms); return b.y + '-' + p2(b.m) + '-' + p2(b.d); }
  function waktuWIB(ms) { var b = bagWIB(ms); return tglWIB(ms) + ' ' + p2(b.H) + ':' + p2(b.M) + ':' + p2(b.S); }
  function msWIB(tgl, jam) {
    var a = String(tgl).split('-').map(Number), j = String(jam || '00:00:00').split(':').map(Number);
    return Date.UTC(a[0], (a[1] || 1) - 1, a[2] || 1, j[0] || 0, j[1] || 0, j[2] || 0) - JAM7;
  }
  function msDariWaktu(w) { if (!w) return 0; var p = String(w).split(/[ T]/); return msWIB(p[0], (p[1] || '00:00:00').slice(0, 8)); }
  function geserTgl(tgl, h) { return tglWIB(msWIB(tgl, '12:00:00') + h * 864e5); }
  function hariKe(tgl) { var w = new Date(msWIB(tgl, '12:00:00') + JAM7).getUTCDay(); return w === 0 ? 7 : w; }
  function tglValid(t) { return /^\d{4}-\d{2}-\d{2}$/.test(String(t)) && tglWIB(msWIB(t, '12:00:00')) === t; }
  function jamValid(j) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(j)); }
  function bulanValid(b) { return /^\d{4}-(0[1-9]|1[0-2])$/.test(String(b)); }
  function bulanDari(t) { return String(t || '').slice(0, 7); }
  function geserBulan(b, k) { var a = b.split('-').map(Number), x = a[0] * 12 + (a[1] - 1) + k; return Math.floor(x / 12) + '-' + p2(x % 12 + 1); }
  function selisihHari(a, b) { return Math.round((msWIB(b, '12:00:00') - msWIB(a, '12:00:00')) / 864e5); }
  function tglIndo(t) { if (!tglValid(t)) return s(t); var a = t.split('-'); return Number(a[2]) + ' ' + NAMA_BULAN[Number(a[1]) - 1] + ' ' + a[0]; }
  function namaBulan(b) { var a = String(b).split('-'); return NAMA_BULAN[Number(a[1]) - 1] + ' ' + a[0]; }
  function usia(tglLahir, hariIni) {
    if (!tglValid(tglLahir)) return null;
    var a = tglLahir.split('-').map(Number), b = hariIni.split('-').map(Number), u = b[0] - a[0];
    if (b[1] < a[1] || (b[1] === a[1] && b[2] < a[2])) u--;
    return u;
  }
  function menitDari(j) { var a = String(j).split(':'); return Number(a[0]) * 60 + Number(a[1] || 0); }

  /* Nomor HP: simpan & tampil 08…, kirim 62… */
  function hp08(v) {
    var t = String(v == null ? '' : v).trim().replace(/\.0+$/, '').replace(/[^0-9+]/g, '').replace(/^\+/, '');
    if (!t) return '';
    if (t.indexOf('62') === 0) t = '0' + t.substring(2); else if (t.indexOf('8') === 0) t = '0' + t;
    return t;
  }
  function hp62(v) { var t = hp08(v); return t ? (t[0] === '0' ? '62' + t.substring(1) : t) : ''; }
  function hpValid(v) { return /^08\d{8,12}$/.test(hp08(v)); }
  function emailValid(e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(e || '').trim()); }
  function isiTemplate(tpl, v) { return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] == null ? '' : String(v[k]); }); }

  /* Kontras WCAG */
  function luminans(hex) {
    var h = String(hex || '').replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    var c = [0, 2, 4].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function kontras(a, b) { var x = luminans(a), y = luminans(b); if (x == null || y == null) return 0; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  /* Pasangan wajib (PRD 7.3) — ambang 4,5:1 */
  function ujiKontras(w) {
    var p = [
      ['Teks utama di latar', w.teks, w.latar], ['Teks utama di kartu', w.teks, w.permukaan], ['Teks utama di primer muda', w.teks, w.primer_muda],
      ['Teks sekunder di latar', w.teks2, w.latar], ['Teks sekunder di kartu', w.teks2, w.permukaan], ['Teks sekunder di primer muda', w.teks2, w.primer_muda],
      ['Teks putih di primer', '#FFFFFF', w.primer], ['Teks putih di sidebar', '#FFFFFF', w.sidebar], ['Teks putih di sukses', '#FFFFFF', w.sukses],
      ['Teks putih di peringatan', '#FFFFFF', w.peringatan], ['Teks putih di bahaya', '#FFFFFF', w.bahaya],
      ['Teks menu di sidebar', w.menu, w.sidebar], ['Teks putih di banner', '#FFFFFF', w.banner]
    ];
    Object.keys(WARNA_KATEGORI).forEach(function (k) { p.push(['Teks putih di lencana ' + k, '#FFFFFF', WARNA_KATEGORI[k]]); });
    return p.map(function (x) { var r = kontras(x[1], x[2]); return { pasangan: x[0], a: x[1], b: x[2], rasio: Math.round(r * 100) / 100, lolos: r >= 4.5 }; });
  }

  /* base64url untuk token (teks ASCII/UTF-8) */
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function b64e(str) {
    var b = unescape(encodeURIComponent(str)), o = '', i;
    for (i = 0; i < b.length; i += 3) {
      var n1 = b.charCodeAt(i), n2 = b.charCodeAt(i + 1), n3 = b.charCodeAt(i + 2), t = (n1 << 16) | ((n2 || 0) << 8) | (n3 || 0);
      o += B64[(t >> 18) & 63] + B64[(t >> 12) & 63] + (i + 1 < b.length ? B64[(t >> 6) & 63] : '') + (i + 2 < b.length ? B64[t & 63] : '');
    }
    return o;
  }
  function b64d(str) {
    var o = '', bits = 0, val = 0;
    for (var i = 0; i < str.length; i++) { var c = B64.indexOf(str[i]); if (c < 0) continue; val = (val << 6) | c; bits += 6; if (bits >= 8) { bits -= 8; o += String.fromCharCode((val >> bits) & 255); } }
    return decodeURIComponent(escape(o));
  }

  var POLA_RAHASIA = /(token|password|sandi|secret|rahasia|api[_-]?key|hash|salt|pin|no_rekening)/i;
  function redaksi(o, d) {
    d = d || 0; if (o === null || typeof o !== 'object' || d > 4) return o;
    if (Array.isArray(o)) return o.map(function (x) { return redaksi(x, d + 1); });
    var out = {}; Object.keys(o).forEach(function (k) { out[k] = POLA_RAHASIA.test(k) ? (k === 'no_rekening' ? samarRek(o[k]) : '[DISAMARKAN]') : redaksi(o[k], d + 1); });
    return out;
  }
  function samarRek(v) { var t = String(v || '').replace(/\D/g, ''); return t.length <= 4 ? '••••' : t.slice(0, 2) + '•'.repeat(Math.max(2, t.length - 4)) + t.slice(-2); }
  function samarkan(v) { v = String(v || ''); return !v ? '' : v.length <= 8 ? '••••••' : v.slice(0, 4) + '••••••' + v.slice(-3); }

  /* ---------- 4. Konteks & akses data ---------- */
  function buatKonteks(env, now) { return { env: env, db: env.db, now: now, hariIni: tglWIB(now), me: null, _peta: {}, _matriks: null, _email: [] }; }
  function semua(ctx, t, o) { return ctx.db.semua(t, o) || []; }
  function aktif(rows) { return rows.filter(function (r) { return r.aktif !== 'T'; }); }
  function petaDari(rows, k) { var m = {}; rows.forEach(function (r) { m[r[k]] = r; }); return m; }
  function peta(ctx, t) { return ctx._peta[t] || (ctx._peta[t] = petaDari(semua(ctx, t), SKEMA[t].id)); }
  function cari(ctx, t, id) { return id == null || id === '' ? null : peta(ctx, t)[id] || null; }
  function wajibAda(ctx, t, id, label) { var r = cari(ctx, t, id); if (!r) throw Gagal((label || 'Data') + ' tidak ditemukan.', 'NOT_FOUND'); return r; }
  function tambah(ctx, t, rows) { delete ctx._peta[t]; if (rows.length) ctx.db.tambah(t, rows); return rows; }
  function ubah(ctx, t, rows) { delete ctx._peta[t]; if (rows.length) ctx.db.ubah(t, rows); return rows; }
  function ganti(ctx, t, rows) { delete ctx._peta[t]; ctx.db.ganti(t, rows); return rows; }
  function idBaru(ctx, t) { var b = bagWIB(ctx.now); return (SKEMA[t].prefix || 'ID') + '-' + String(b.y).slice(2) + p2(b.m) + p2(b.d) + '-' + ctx.env.acak(5).toUpperCase(); }
  function kini(ctx) { return waktuWIB(ctx.now); }
  function oleh(ctx) { return ctx.me ? ctx.me.user_id : 'sistem'; }

  function audit(ctx, aksi, objek, lama, baru) {
    function r(v) { if (v == null || v === '') return ''; var x = typeof v === 'string' ? v : JSON.stringify(redaksi(v)); return x.length > 900 ? x.slice(0, 897) + '…' : x; }
    tambah(ctx, 'Log_Audit', [{ log_id: idBaru(ctx, 'Log_Audit'), waktu: kini(ctx), user_id: ctx.me ? ctx.me.user_id : '-', peran: ctx.me ? ctx.me.peran : 'publik', aksi: aksi, objek: objek || '', nilai_lama: r(lama), nilai_baru: r(baru) }]);
  }

  /* Pengaturan (key → JSON) */
  function atur(ctx, key) {
    var r = peta(ctx, 'Pengaturan')[key], b = PENGATURAN_BAWAAN[key];
    if (!r) return salin(b);
    var v = jsonAman(r.value, null);
    if (v == null) return salin(b);
    return b && typeof b === 'object' && !Array.isArray(b) ? gabung(b, v) : v;
  }
  function setAtur(ctx, key, val) {
    var ada = peta(ctx, 'Pengaturan')[key];
    var row = { key: key, value: JSON.stringify(val), versi: (ada ? num(ada.versi) : 0) + 1, updated_by: oleh(ctx), updated_at: kini(ctx) };
    if (ada) ubah(ctx, 'Pengaturan', [row]); else tambah(ctx, 'Pengaturan', [row]);
    return row.versi;
  }
  function aturan(ctx) {
    var m = peta(ctx, 'Aturan_Bisnis'), a = salin(ATURAN_BAWAAN), v = 0;
    Object.keys(a).forEach(function (k) { if (m[k]) { var x = jsonAman(m[k].value, null); if (x != null) a[k] = x; v = Math.max(v, num(m[k].versi)); } });
    a.versi = v || 1; return a;
  }
  /* Rekening & e-wallet (v1.3: banyak). Data lama (bank/no_rekening/atas_nama) tetap terbaca sebagai entri pertama. */
  function configTerkunci(ctx) {
    var m = peta(ctx, 'Config_Terkunci'), lama = { bank: m.bank ? m.bank.value : '', no_rekening: m.no_rekening ? m.no_rekening.value : '', atas_nama: m.atas_nama ? m.atas_nama.value : '' };
    var list = m.rekening_list ? jsonAman(m.rekening_list.value, null) : null;
    if (!Array.isArray(list)) list = lama.no_rekening ? [{ id: 'RK-LAMA', jenis: 'Bank', nama: lama.bank, nomor: lama.no_rekening, atas_nama: lama.atas_nama, aktif: true }] : [];
    lama.list = list.map(function (r) { return { id: s(r.id), jenis: r.jenis === 'E-Wallet' ? 'E-Wallet' : 'Bank', nama: s(r.nama), nomor: s(r.nomor), atas_nama: s(r.atas_nama), aktif: r.aktif !== false }; });
    var utama = lama.list.filter(function (r) { return r.aktif; })[0];
    if (utama) { lama.bank = utama.nama; lama.no_rekening = utama.nomor; lama.atas_nama = utama.atas_nama; }
    return lama;
  }
  function rekeningAktif(ctx) { return configTerkunci(ctx).list.filter(function (r) { return r.aktif; }); }
  function labelRekening(r) { return r ? r.nama + ' ' + r.nomor + ' a.n. ' + r.atas_nama : ''; }

  /* ---------- 5. Hak akses (RBAC) ---------- */
  function matriks(ctx) {
    if (ctx._matriks) return ctx._matriks;
    var rows = semua(ctx, 'Hak_Akses'), m = { admin: {}, pelatih: {}, ortu: {} };
    if (!rows.length) IZIN.forEach(function (i) { i.bawaan.forEach(function (p) { m[p][i.k] = true; }); });
    else rows.forEach(function (r) { if (m[r.peran] && r.aktif === 'Y') m[r.peran][r.izin] = true; });
    /* batas peran ditegakkan saat BACA juga: sel yang tidak boleh diberikan selalu mati */
    Object.keys(m).forEach(function (p) { Object.keys(m[p]).forEach(function (k) { var d = IZIN_PETA[k]; if (!d || d.boleh.indexOf(p) < 0) delete m[p][k]; }); });
    return (ctx._matriks = m);
  }
  function punya(ctx, izin) { if (!ctx.me) return false; if (ctx.me.peran === 'owner') return true; return !!(matriks(ctx)[ctx.me.peran] || {})[izin]; }
  function wajibIzin(ctx, izin) { if (!punya(ctx, izin)) throw Gagal('Anda tidak memiliki izin untuk tindakan ini.', 'FORBIDDEN'); }
  function daftarIzin(ctx) { if (!ctx.me) return []; if (ctx.me.peran === 'owner') return IZIN.map(function (i) { return i.k; }); return Object.keys(matriks(ctx)[ctx.me.peran] || {}); }
  function wajibOwner(ctx) { if (!ctx.me || ctx.me.peran !== 'owner') throw Gagal('Hanya Owner yang dapat melakukan ini (Inti Owner).', 'FORBIDDEN'); }

  /* ---------- 6. Autentikasi ---------- */
  function hashRahasia(ctx, rahasia, salt) {
    var pep = ctx.env.rahasia('PEPPER') || 'swim-academy', h = String(rahasia);
    for (var i = 0; i < 300; i++) h = ctx.env.sha256(h + '|' + salt + '|' + pep);
    return h;
  }
  /* v1.3: apakah peran ini boleh mengganti foto profilnya sendiri (Owner selalu boleh) */
  function fotoBoleh(ctx) { return !!ctx.me && (ctx.me.peran === 'owner' || (atur(ctx, 'foto_profil') || {})[ctx.me.peran] !== false); }
  function profil(u) {
    return { user_id: u.user_id, nama: u.nama, peran: u.peran, username: u.username, coach_id: u.coach_id || '', siswa_ids: s(u.siswa_ids) ? s(u.siswa_ids).split(',') : [], kontak: u.kontak || '', foto_url: u.foto_url || '', google_email: u.peran === 'ortu' ? s(u.google_email) : '' };
  }
  function tokenBaru(ctx, u) {
    var body = b64e(JSON.stringify({ u: u.user_id, p: u.peran, v: num(u.versi_token), i: ctx.now, x: ctx.now + 12 * 3600e3 }));
    return body + '.' + ctx.env.hmac(body);
  }
  function verifikasiToken(ctx, token) {
    try {
      var parts = String(token || '').split('.');
      if (parts.length !== 2 || !samaAman(ctx.env.hmac(parts[0]), parts[1])) return null;
      var p = JSON.parse(b64d(parts[0]));
      if (!p.x || p.x < ctx.now) return null;
      var u = cari(ctx, 'Pengguna', p.u);
      if (!u || u.aktif === 'T' || u.peran !== p.p || num(u.versi_token) !== num(p.v)) return null;   // versi_token: cabut seketika
      return profil(u);
    } catch (e) { return null; }
  }
  function sesiDari(ctx, u) {
    ctx.me = profil(u);
    return { token: tokenBaru(ctx, u), me: ctx.me, izin: daftarIzin(ctx), hakVersi: atur(ctx, 'hak_akses_versi'), fotoBoleh: fotoBoleh(ctx), kedaluwarsa: ctx.now + 12 * 3600e3 };
  }
  function prosesLogin(ctx, u, rahasia, pesanSalah) {
    if (!u || u.aktif === 'T') { hashRahasia(ctx, rahasia, 'x'); throw Gagal(pesanSalah, 'AUTH_FAIL'); }
    var kunci = msDariWaktu(u.kunci_hingga);
    if (kunci > ctx.now) throw Gagal('Akses terkunci sementara karena 5 kali gagal. Coba lagi dalam ' + Math.ceil((kunci - ctx.now) / 60000) + ' menit.', 'LOCKED');
    if (!samaAman(hashRahasia(ctx, rahasia, u.salt), u.hash_sandi)) {
      var g = num(u.gagal_login) + 1, patch = { user_id: u.user_id, gagal_login: g };
      if (g >= 5) { patch.gagal_login = 0; patch.kunci_hingga = waktuWIB(ctx.now + 15 * 60000); }
      ubah(ctx, 'Pengguna', [patch]);
      throw Gagal(g >= 5 ? 'Terlalu banyak percobaan. Akses dikunci 15 menit.' : pesanSalah + (g >= 3 ? ' Sisa percobaan: ' + (5 - g) + '.' : ''), g >= 5 ? 'LOCKED' : 'AUTH_FAIL');
    }
    ubah(ctx, 'Pengguna', [{ user_id: u.user_id, gagal_login: 0, kunci_hingga: '', login_terakhir: kini(ctx) }]);
    var hasil = sesiDari(ctx, u);
    if (u.peran === 'owner' || u.peran === 'admin') audit(ctx, 'LOGIN', 'Pengguna:' + u.user_id, '', '');
    return hasil;
  }
  function svcMasuk(ctx, d) {
    var un = s(d.username).toLowerCase();
    if (!un || !d.sandi) throw Gagal('Isi username dan sandi.', 'VALIDATION', { username: !un ? 'Wajib diisi' : undefined, sandi: !d.sandi ? 'Wajib diisi' : undefined });
    var u = semua(ctx, 'Pengguna').filter(function (r) { return s(r.username).toLowerCase() === un && r.peran !== 'ortu'; })[0];
    return prosesLogin(ctx, u, String(d.sandi), 'Username atau sandi salah.');
  }
  function svcMasukOrtu(ctx, d) {
    var kode = s(d.kode).toUpperCase(), pin = s(d.pin);
    if (!kode || !/^\d{6}$/.test(pin)) throw Gagal('Isi kode akses dan PIN 6 angka.', 'VALIDATION', { kode: !kode ? 'Wajib diisi' : undefined, pin: !/^\d{6}$/.test(pin) ? 'PIN 6 angka' : undefined });
    var sw = semua(ctx, 'Siswa').filter(function (r) { return s(r.kode_akses).toUpperCase() === kode; })[0];
    var u = sw ? semua(ctx, 'Pengguna').filter(function (r) { return r.peran === 'ortu' && (',' + r.siswa_ids + ',').indexOf(',' + sw.siswa_id + ',') >= 0; })[0] : null;
    return prosesLogin(ctx, u, pin, 'Kode akses atau PIN salah.');
  }
  /* ---------- v1.4: masuk dengan Google untuk orang tua (opsional) ----------
   * Client ID disimpan di Script Properties (GOOGLE_CLIENT_ID), token Google diverifikasi di server. */
  function googleAktif(ctx) {
    var g = atur(ctx, 'login_google'), cid = ctx.env.rahasia ? s(ctx.env.rahasia('GOOGLE_CLIENT_ID')) : '';
    return { ortu: !!g.ortu && !!cid, form: !!g.form && !!cid, client_id: (g.ortu || g.form) && cid ? cid : '' };
  }
  function verifGoogle(ctx, credential) {
    var cid = ctx.env.rahasia ? s(ctx.env.rahasia('GOOGLE_CLIENT_ID')) : '';
    if (!cid || !ctx.env.verifikasiGoogle) throw Gagal('Masuk dengan Google belum dikonfigurasi Owner.', 'SETUP');
    var gg = null; try { gg = ctx.env.verifikasiGoogle(s(credential), cid); } catch (e) { gg = null; }
    if (!gg || !gg.email) throw Gagal('Verifikasi akun Google gagal. Coba lagi.', 'AUTH_FAIL');
    return { email: s(gg.email).toLowerCase(), nama: s(gg.nama), foto: s(gg.foto) };
  }
  function ortuDariGoogle(ctx, email) {
    var o = semua(ctx, 'Pengguna').filter(function (u) { return u.peran === 'ortu' && u.aktif !== 'T'; });
    return o.filter(function (u) { return s(u.google_email).toLowerCase() === email; })[0] || o.filter(function (u) { return !s(u.google_email) && s(u.email).toLowerCase() === email; })[0] || null;
  }
  function svcPubGoogle(ctx) { return googleAktif(ctx); }
  function svcMasukGoogle(ctx, d) {
    if (!googleAktif(ctx).ortu) throw Gagal('Masuk dengan Google untuk orang tua belum diaktifkan.', 'FORBIDDEN');
    var gg = verifGoogle(ctx, d.credential), u = ortuDariGoogle(ctx, gg.email);
    if (!u) throw Gagal('Akun Google ' + gg.email + ' belum terhubung ke akun orang tua. Masuk dengan Kode Akses + PIN lalu hubungkan dari Akun Saya, atau pakai email yang sama dengan formulir pendaftaran.', 'AUTH_FAIL');
    var kunci = msDariWaktu(u.kunci_hingga); if (kunci > ctx.now) throw Gagal('Akses terkunci sementara. Coba lagi dalam ' + Math.ceil((kunci - ctx.now) / 60000) + ' menit.', 'LOCKED');
    var patch = { user_id: u.user_id, login_terakhir: kini(ctx), gagal_login: 0 }; if (!s(u.google_email)) patch.google_email = gg.email;
    ubah(ctx, 'Pengguna', [patch]);
    return sesiDari(ctx, cari(ctx, 'Pengguna', u.user_id));
  }
  function svcAkunGoogle(ctx, d) {
    var u = wajibAda(ctx, 'Pengguna', ctx.me.user_id, 'Akun');
    if (u.peran !== 'ortu') throw Gagal('Login Google saat ini khusus akun orang tua.', 'FORBIDDEN');
    if (d.hapus) { ubah(ctx, 'Pengguna', [{ user_id: u.user_id, google_email: '' }]); audit(ctx, 'GOOGLE_PUTUS', 'Pengguna:' + u.user_id, s(u.google_email), ''); return { google_email: '' }; }
    var gg = verifGoogle(ctx, d.credential);
    if (semua(ctx, 'Pengguna').some(function (x) { return x.user_id !== u.user_id && s(x.google_email).toLowerCase() === gg.email; })) throw Gagal('Akun Google ini sudah terhubung ke akun orang tua lain.', 'DUPLIKAT');
    ubah(ctx, 'Pengguna', [{ user_id: u.user_id, google_email: gg.email }]);
    audit(ctx, 'GOOGLE_HUBUNG', 'Pengguna:' + u.user_id, s(u.google_email), gg.email);
    return { google_email: gg.email };
  }
  /* Owner: saklar + Client ID (Kelas B, disimpan di Script Properties lewat allowlist env) */
  function svcGoogleAtur(ctx, d) {
    var cid = s(d.client_id), lamaCid = ctx.env.rahasia ? s(ctx.env.rahasia('GOOGLE_CLIENT_ID')) : '';
    if (cid && cid !== lamaCid) {
      if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(cid)) throw Gagal('Client ID harus berakhiran .apps.googleusercontent.com', 'VALIDATION', { client_id: 'Format tidak valid' });
      if (!ctx.env.setRahasia) throw Gagal('Server ini tidak bisa menyimpan Client ID.');
      ctx.env.setRahasia('GOOGLE_CLIENT_ID', cid);
    }
    if (d.hapus_client_id && ctx.env.setRahasia) ctx.env.setRahasia('GOOGLE_CLIENT_ID', '');
    var baru = { ortu: !!d.ortu, form: !!d.form }, lama = atur(ctx, 'login_google');
    setAtur(ctx, 'login_google', baru);
    audit(ctx, 'GOOGLE_ATUR', 'login_google', lama, { ortu: baru.ortu, form: baru.form, client_id: cid ? 'diperbarui' : (d.hapus_client_id ? 'dihapus' : 'tetap') });
    return googleAktif(ctx);
  }
  function svcSaya(ctx) {
    var u = cari(ctx, 'Pengguna', ctx.me.user_id);
    return { me: ctx.me, izin: daftarIzin(ctx), hakVersi: atur(ctx, 'hak_akses_versi'), fotoBoleh: fotoBoleh(ctx), publik: snapshotPublik(ctx), versiData: versiData(ctx), login_terakhir: u ? u.login_terakhir : '' };
  }
  function svcGantiSandi(ctx, d) {
    var u = wajibAda(ctx, 'Pengguna', ctx.me.user_id, 'Akun');
    if (u.peran === 'ortu') throw Gagal('PIN orang tua diatur oleh Admin.', 'FORBIDDEN');
    if (!samaAman(hashRahasia(ctx, String(d.lama || ''), u.salt), u.hash_sandi)) throw Gagal('Sandi lama salah.', 'VALIDATION', { lama: 'Sandi lama salah' });
    validasiSandi(d.baru);
    var salt = ctx.env.acak(16);
    ubah(ctx, 'Pengguna', [{ user_id: u.user_id, salt: salt, hash_sandi: hashRahasia(ctx, String(d.baru), salt), versi_token: num(u.versi_token) + 1 }]);
    audit(ctx, 'GANTI_SANDI', 'Pengguna:' + u.user_id, '', '');
    u = cari(ctx, 'Pengguna', u.user_id);
    return sesiDari(ctx, u);
  }
  function validasiSandi(p) { p = String(p || ''); if (p.length < 8 || !/[A-Za-z]/.test(p) || !/\d/.test(p)) throw Gagal('Sandi minimal 8 karakter berisi huruf dan angka.', 'VALIDATION', { baru: 'Minimal 8 karakter, huruf + angka' }); }
  function sandiAcak(ctx) { var t = ctx.env.acak(10); return /\d/.test(t) && /[A-Za-z]/.test(t) ? t : t.slice(0, 8) + '7k'; }
  function pinAcak(ctx) { var t = ''; while (t.length < 6) { var c = ctx.env.acak(4).replace(/\D/g, ''); t += c; } return t.slice(0, 6); }

  /* ---------- 7. Master, pengaturan, form builder, snapshot publik ---------- */
  var FORM_BAWAAN = [
    { kunci: 'nama', label: 'Nama lengkap siswa', tipe: 'teks', wajib: true, inti: true },
    { kunci: 'tgl_lahir', label: 'Tanggal lahir', tipe: 'tanggal', wajib: true, inti: true },
    { kunci: 'kategori', label: 'Kategori', tipe: 'pilihan', opsi: ['Anak', 'Dewasa'], wajib: true, inti: true, bantu: 'Terisi otomatis dari tanggal lahir (15 tahun ke atas = Dewasa), boleh diubah.' },
    { kunci: 'jenis_kelamin', label: 'Jenis kelamin', tipe: 'pilihan', opsi: ['Laki-laki', 'Perempuan'], wajib: true, inti: true },
    { kunci: 'nama_ortu', label: 'Nama orang tua / wali', tipe: 'teks', wajib: true, inti: true, bantu: 'Untuk peserta dewasa, isi nama sendiri.' },
    { kunci: 'kontak', label: 'No. WhatsApp orang tua / wali', tipe: 'teks', wajib: true, inti: true, bantu: 'Kode akses portal orang tua dikirim ke nomor ini.' },
    { kunci: 'email', label: 'Email', tipe: 'teks', wajib: false, inti: true },
    { kunci: 'riwayat_penyakit', label: 'Riwayat penyakit', tipe: 'area', wajib: false, inti: true, bantu: 'Mis. asma, epilepsi, jantung. Tulis "Tidak ada" bila tidak ada.' },
    { kunci: 'takut_air', label: 'Takut air / trauma / kedalaman', tipe: 'pilihan', opsi: TAKUT_AIR, wajib: false, inti: true },
    { kunci: 'alergi_dingin', label: 'Alergi dingin', tipe: 'pilihan', opsi: ['Tidak', 'Ya'], wajib: false, inti: true },
    { kunci: 'pernah_les', label: 'Pernah les renang sebelumnya', tipe: 'pilihan', opsi: ['Tidak', 'Ya'], wajib: false, inti: true },
    { kunci: 'wilayah', label: 'Wilayah', tipe: 'dropdown', sumber: 'wilayah', wajib: true, inti: true },
    { kunci: 'paket', label: 'Paket latihan', tipe: 'dropdown', sumber: 'paket', wajib: true, inti: true },
    { kunci: 'kolam', label: 'Lokasi kolam', tipe: 'dropdown', sumber: 'kolam', wajib: true, inti: true, bantu: 'Untuk Home Visit, pilih "Home Visit" di wilayah Anda.' },
    { kunci: 'jam', label: 'Hari & jam yang diinginkan', tipe: 'teks', wajib: true, inti: true, bantu: 'Contoh: Sabtu 08:00' },
    { kunci: 'catatan_kesehatan', label: 'Catatan kesehatan / hal yang perlu diketahui pelatih', tipe: 'area', wajib: false },
    { kunci: '_harga', tipe: 'blok_harga', tetap: true, label: 'Ringkasan biaya' },
    { kunci: '_rekening', tipe: 'blok_rekening', tetap: true, label: 'Rekening resmi' },
    { kunci: 'bukti', label: 'Bukti transfer', tipe: 'berkas', wajib: false, inti: true, bantu: 'JPG, PNG, atau PDF, maksimal 5 MB.' },
    { kunci: '_persetujuan', tipe: 'blok_persetujuan', tetap: true, label: 'Persetujuan orang tua / wali' }
  ];
  var TEKS_PERSETUJUAN = 'Saya sebagai orang tua/wali menyetujui data anak saya (nama, tanggal lahir, kontak, catatan kesehatan, dan kehadiran) disimpan dan digunakan oleh {institusi} untuk pendaftaran, penjadwalan, absensi, dan komunikasi latihan.';
  var TIPE_FIELD = ['teks', 'angka', 'tanggal', 'pilihan', 'dropdown', 'berkas', 'area'];

  function kategoriSesi(p) { return p ? (p.lokasi === 'Home Visit' ? 'HV ' : '') + p.jenis : ''; }

  /* ---------- v1.4: master klasifikasi ---------- */
  function klasifikasi(ctx, dimensi, wilayahId) {
    return urut(semua(ctx, 'Klasifikasi').filter(function (r) { return r.dimensi === dimensi && (wilayahId === undefined || s(r.wilayah_id) === s(wilayahId)); }), function (r) { return num(r.urutan); })
      .map(function (r) { var o = salin(r); o.opsi = jsonAman(r.opsi_json, {}); return o; });
  }
  function petaKlas(ctx, dimensi, wilayahId) { var o = {}; klasifikasi(ctx, dimensi, wilayahId).forEach(function (r) { o[r.kode] = r; }); return o; }
  function labelKlas(ctx, dimensi, kode, wilayahId) {
    if (!kode) return '';
    var r = semua(ctx, 'Klasifikasi').filter(function (x) { return x.dimensi === dimensi && x.kode === kode && (!wilayahId || !s(x.wilayah_id) || s(x.wilayah_id) === s(wilayahId)); })[0];
    return r ? r.label : kode;
  }
  function kodeLokasi(lokasi) { return lokasi === 'Home Visit' ? 'home_visit' : 'pool'; }
  /* Klasifikasi sebuah paket: kolom eksplisit (v1.4) atau ditebak dari jenis/nama (paket lama) */
  function klasPaket(p) {
    if (!p) return { program: '', lokasi: '', kelas: '', sesi: 0 };
    var prog = s(p.program_type), kelas = s(p.class_type), j = s(p.jenis), nm = s(p.nama).toLowerCase();
    if (!prog) prog = /^(privat|couple|kelas)$/i.test(j) ? 'reguler' : j === 'Trial' ? 'trial' : j === 'Baby Swim' ? 'baby_swim' : j === 'Hydrotherapy' ? 'hydrotherapy' : j.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    if (!kelas) kelas = /^(privat|couple|kelas)$/i.test(j) ? j.toLowerCase() : /couple/.test(nm) ? 'couple' : /kelas/.test(nm) ? 'kelas' : 'privat';
    return { program: prog, lokasi: kodeLokasi(p.lokasi), kelas: kelas, sesi: num(p.jumlah_sesi) };
  }
  /* jenis (label lama yang dipakai lencana/warna/analitik) diturunkan dari program + tipe peserta */
  function jenisDariKlas(ctx, program, kelas) {
    var pr = petaKlas(ctx, 'program_type')[program];
    if (!pr || (pr.opsi || {}).nama_dari_kelas) return labelKlas(ctx, 'class_type', kelas) || 'Privat';
    return pr.label;
  }
  function daftarKategori(ctx) {
    var j = atur(ctx, 'jenis_paket'), o = j.slice();
    j.forEach(function (x) { o.push('HV ' + x); });   /* v1.3: Trial Home Visit didukung */
    return o;
  }
  /* Masa berlaku bawaan dari master jumlah pertemuan (1 = 30, 4 = 42, 8 = 84 hari), cadangan ≈ 10,5 hari per sesi */
  function masaBawaan(p, ctx) {
    var n = num(p.jumlah_sesi);
    if (ctx) { var r = petaKlas(ctx, 'sessions_count')[String(n)]; if (r && num((r.opsi || {}).masa_berlaku_hari)) return num(r.opsi.masa_berlaku_hari); }
    return p.jenis === 'Trial' || n <= 1 ? 30 : Math.round(n * 10.5);
  }
  function wilayahKolam(ctx, kolamId) { var k = cari(ctx, 'Kolam', kolamId); return k ? s(k.wilayah_id) : ''; }
  function namaWilayah(ctx, id) { var w = cari(ctx, 'Wilayah', id); return w ? w.nama : ''; }
  /* v1.4: tier kolam memakai kode master (tier_1 … / jakarta_umum / home_visit) */
  function tierKolam(k) { return k ? s(k.tier) : ''; }
  function paketUrut(ctx) { return urut(aktif(semua(ctx, 'Paket')), function (p) { return num(p.urutan) * 1000 + 0; }); }
  /* Harga berlaku: (wilayah + tier) → (wilayah, semua tier) → baris lama tanpa wilayah. Mode: total | per_peserta | '' (lama). */
  function hargaBerlaku(ctx, paketId, tgl, wilayahId, tier) {
    var rows = semua(ctx, 'Harga_Paket').filter(function (r) { return r.paket_id === paketId && s(r.berlaku_mulai) <= tgl; });
    var w = s(wilayahId), t = s(tier), calon = [[w, t], [w, ''], ['', '']], r = null;
    for (var i = 0; i < calon.length && !r; i++) {
      if (i === 0 && (!w || !t)) continue;
      if (i === 1 && !w) continue;
      r = urut(rows.filter(function (x) { return s(x.wilayah_id) === calon[i][0] && s(x.tier) === calon[i][1]; }), function (x) { return x.berlaku_mulai + x.updated_at; }, true)[0] || null;
    }
    return r ? { harga: num(r.harga), biaya_tambahan: num(r.biaya_tambahan_per_peserta), mode: s(r.mode), berlaku_mulai: r.berlaku_mulai, wilayah_id: s(r.wilayah_id), tier: s(r.tier) } : null;
  }
  /* Tagihan paket untuk n peserta + pembagian per peserta (untuk bayar terpisah) */
  function tagihanPaket(ctx, p, kolamId, n, tgl) {
    var k = cari(ctx, 'Kolam', kolamId), h = hargaBerlaku(ctx, p.paket_id, tgl || ctx.hariIni, k ? k.wilayah_id : '', tierKolam(k));
    n = Math.max(1, num(n));
    if (!h) return { ada: false, total: 0, per: [], mode: '', harga: 0 };
    var total, per = [];
    if (h.mode === 'per_peserta') { total = h.harga * n; for (var i = 0; i < n; i++) per.push(h.harga); }
    else {
      total = h.mode === 'total' ? h.harga : h.harga + Math.max(0, n - (num(p.peserta_termasuk) || 1)) * h.biaya_tambahan;
      var dasar = Math.floor(total / n / 100) * 100;
      for (var j = 0; j < n; j++) per.push(j === n - 1 ? total - dasar * (n - 1) : dasar);
    }
    return { ada: true, total: total, per: per, mode: h.mode || 'lama', harga: h.harga, biaya_tambahan: h.biaya_tambahan, wilayah_id: k ? s(k.wilayah_id) : '', tier: tierKolam(k) };
  }
  /* ---------- v1.4: matriks honor per pertemuan usai ----------
   * Kunci: kota + program + lokasi + tipe peserta (tier kolam tidak berpengaruh). Urutan menang:
   * tarif khusus pelatih → khusus paket → matriks kota (kelas tepat → semua kelas) → matriks umum → baris lama per kategori. */
  function klasTarif(r) {
    if (s(r.program_type)) return { program: s(r.program_type), lokasi: s(r.location_type), kelas: s(r.class_type) };
    var m = PETA_KATEGORI[r.kategori_sesi]; return m ? { program: m[0], lokasi: m[1], kelas: m[2] } : null;
  }
  function pencariHonor(ctx) {
    var rows = semua(ctx, 'Tarif_Honor').filter(function (r) { return r.aktif !== 'T'; }).map(function (r) { return { r: r, k: klasTarif(r) }; });
    return function (q) {
      var terbaik = null, skor = -1, tgl = q.tgl || ctx.hariIni, wil = s(q.wilayah);
      rows.forEach(function (x) {
        var r = x.r, k = x.k; if (s(r.berlaku_mulai) > tgl) return;
        if (r.coach_id && r.coach_id !== q.coach) return;
        if (s(r.paket_id) && r.paket_id !== q.paket_id) return;
        if (s(r.wilayah_id) && s(r.wilayah_id) !== wil) return;
        var cocok;
        if (k) cocok = k.program === q.program && (!k.lokasi || k.lokasi === q.lokasi) && (!k.kelas || k.kelas === q.kelas);
        else cocok = q.kategori && r.kategori_sesi === q.kategori;
        if (!cocok) return;
        var n = (r.coach_id ? 16 : 0) + (s(r.paket_id) ? 8 : 0) + (s(r.wilayah_id) ? 4 : 0) + (k && k.kelas ? 2 : 0) + (k ? 1 : 0);
        if (n > skor || (n === skor && s(r.berlaku_mulai) + s(r.updated_at) > s(terbaik.berlaku_mulai) + s(terbaik.updated_at))) { terbaik = r; skor = n; }
      });
      if (!terbaik) return { tarif: 0, khusus: false, sumber: 'kosong', tarif_id: '' };
      return { tarif: num(terbaik.tarif), khusus: !!terbaik.coach_id, sumber: terbaik.coach_id ? 'khusus' : s(terbaik.paket_id) ? 'paket' : s(terbaik.wilayah_id) ? 'matriks' : 'umum', tarif_id: terbaik.tarif_id };
    };
  }
  /* kompatibel v1.3: cari berdasarkan label kategori sesi ("HV Privat") */
  function pencariTarif(ctx) {
    var cari = pencariHonor(ctx);
    return function (kategori, coachId, tgl, wilayahId, info) {
      var m = PETA_KATEGORI[kategori] || [];
      var q = info || { program: m[0] || '', lokasi: m[1] || '', kelas: m[2] || '' };
      q.kategori = kategori; q.coach = coachId; q.tgl = tgl; q.wilayah = wilayahId;
      return cari(q);
    };
  }
  /* Bonus target sesi bulanan per pelatih */
  function bonusTarget(ctx, sesi) {
    var tier = (aturan(ctx).bonus_target || []).filter(function (t) { return num(t.bonus) > 0 && sesi >= num(t.min) && (!num(t.maks) || sesi <= num(t.maks)); });
    return tier.length ? urut(tier, function (t) { return num(t.min); }, true)[0] : null;
  }

  function formAktif(ctx) {
    var r = urut(semua(ctx, 'Form_Def').filter(function (x) { return x.status === 'aktif'; }), function (x) { return num(x.versi); }, true)[0];
    return r ? { form_id: r.form_id, versi: num(r.versi), skema: normalisasiForm(jsonAman(r.skema_json, FORM_BAWAAN)) } : { form_id: 'FRM-BAWAAN', versi: 1, skema: salin(FORM_BAWAAN) };
  }
  /* Blok tetap (rekening, harga, persetujuan) & kolom inti tidak bisa dihapus/disembunyikan/diubah lewat builder */
  function normalisasiForm(skema) {
    if (!Array.isArray(skema)) throw Gagal('Format form tidak valid.');
    var bawaan = petaDari(FORM_BAWAAN, 'kunci'), lihat = {}, out = [];
    skema.forEach(function (f) {
      if (!f || typeof f !== 'object') return;
      var k = s(f.kunci).toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 40);
      if (!k || lihat[k]) return; lihat[k] = 1;
      var b = bawaan[k];
      if (b && b.tetap) { out.push(salin(b)); return; }
      if (b && b.inti) {
        out.push({ kunci: k, label: s(f.label).slice(0, 80) || b.label, tipe: b.tipe, opsi: b.opsi, sumber: b.sumber, inti: true,
          wajib: b.wajib ? true : !!f.wajib, bantu: s(f.bantu).slice(0, 200) });
        return;
      }
      var tipe = TIPE_FIELD.indexOf(f.tipe) >= 0 ? f.tipe : 'teks';
      var o = { kunci: k, label: s(f.label).slice(0, 80) || k, tipe: tipe, wajib: !!f.wajib, bantu: s(f.bantu).slice(0, 200) };
      if (tipe === 'pilihan' || tipe === 'dropdown') { o.opsi = (Array.isArray(f.opsi) ? f.opsi : String(f.opsi || '').split('\n')).map(s).filter(Boolean).slice(0, 30); if (!o.opsi.length) throw Gagal('Kolom "' + o.label + '" butuh minimal satu pilihan.'); }
      out.push(o);
    });
    FORM_BAWAAN.forEach(function (b, i) { if ((b.tetap || b.inti) && !lihat[b.kunci]) out.splice(Math.min(i, out.length), 0, salin(b)); });
    return out;
  }

  function snapshotPublik(ctx) {
    var id = atur(ctx, 'identitas'), tema = atur(ctx, 'tema'), f = formAktif(ctx);
    return {
      versi: num(atur(ctx, 'publik_versi')),
      nama_app: id.nama_app, tagline: id.tagline, logo: id.logo, favicon: id.favicon, kontak_admin: id.kontak_admin,
      tema: { font_judul: tema.font_judul, font_isi: tema.font_isi, animasi: tema.animasi, warna: tema.warna },
      jenis_paket: atur(ctx, 'jenis_paket'),
      paket: paketUrut(ctx).map(function (p) { return { paket_id: p.paket_id, nama: p.nama, jenis: p.jenis, lokasi: p.lokasi, jumlah_sesi: num(p.jumlah_sesi), maks_peserta: num(p.maks_peserta) || 1, kategori: kategoriSesi(p) }; }),
      form: { versi: f.versi, skema: f.skema.map(function (x) { return x.tetap ? { kunci: x.kunci, tipe: x.tipe, tetap: true, label: x.label } : x; }) },
      login: (function (l) { return { headline: l.headline, subjudul: l.subjudul, durasi: num(l.durasi) || 5000, slides: (l.slides || []).slice(0, LOGIN_MAKS_SLIDE) }; })(atur(ctx, 'login'))
    };
  }
  var KUNCI_PUBLIK = ['versi', 'nama_app', 'tagline', 'logo', 'favicon', 'kontak_admin', 'tema', 'jenis_paket', 'paket', 'form', 'login'];
  var KATA_TERLARANG = /(rekening|harga|tarif|nominal|honor)/i;
  /* Pengaman sebelum dispatch: kunci di luar whitelist / nilai rekening / nominal harga → tolak */
  function cekSnapshot(ctx, snap) {
    var luar = Object.keys(snap).filter(function (k) { return KUNCI_PUBLIK.indexOf(k) < 0; });
    if (luar.length) return { ok: false, pesan: 'Kunci di luar whitelist: ' + luar.join(', ') };
    var reks = configTerkunci(ctx).list.map(function (r) { return r.nomor.replace(/\D/g, ''); }).filter(function (x) { return x.length >= 5; }), harga = {};
    semua(ctx, 'Harga_Paket').forEach(function (r) { if (num(r.harga) >= 1000) harga[num(r.harga)] = 1; if (num(r.biaya_tambahan_per_peserta) >= 1000) harga[num(r.biaya_tambahan_per_peserta)] = 1; });
    var masalah = null;
    (function jelajah(o, jalur) {
      if (masalah || o == null) return;
      if (typeof o === 'object') { Object.keys(o).forEach(function (k) { if (!Array.isArray(o) && KATA_TERLARANG.test(k)) masalah = 'Nama kunci terlarang: ' + jalur + k; jelajah(o[k], jalur + k + '.'); }); return; }
      var t = String(o), d = t.replace(/\D/g, '');
      if (d.length >= 5 && reks.some(function (rek) { return d.indexOf(rek) >= 0; })) masalah = 'Nilai sama dengan nomor rekening di ' + jalur;
      if (typeof o === 'number' && harga[o]) masalah = 'Nilai sama dengan nominal harga di ' + jalur;
    })(snap, '');
    return masalah ? { ok: false, pesan: masalah } : { ok: true };
  }
  function naikkanPublik(ctx) { var v = num(atur(ctx, 'publik_versi')) + 1; setAtur(ctx, 'publik_versi', v); return v; }
  function picuSinkron(ctx, alasan) {
    var st = atur(ctx, 'sinkron'), snap = snapshotPublik(ctx), cek = cekSnapshot(ctx, snap);
    st.waktu = kini(ctx); st.versi = snap.versi;
    if (!cek.ok) { st.status = 'Gagal'; st.pesan = 'Ditolak server: ' + cek.pesan; audit(ctx, 'SINKRON_DITOLAK', 'Snapshot', '', cek.pesan); setAtur(ctx, 'sinkron', st); return st; }
    var r = ctx.env.dispatchGitHub ? ctx.env.dispatchGitHub({ versi: snap.versi, alasan: alasan }) : { belumAtur: true };
    if (r.belumAtur) { st.status = 'Belum dikonfigurasi'; st.pesan = 'Isi GITHUB_TOKEN & GITHUB_REPO di Script Properties. Pengaturan tetap dipakai langsung dari backend.'; }
    else if (!r.ok) {
      st.status = 'Gagal'; st.pesan = r.pesan || 'Dispatch gagal'; st.gagal_berturut = num(st.gagal_berturut) + 1;
      if (st.gagal_berturut > 3) emailOwner(ctx, 'Sinkron GitHub gagal', 'Sinkron pengaturan ke GitHub gagal ' + st.gagal_berturut + ' kali berturut-turut. Pesan terakhir: ' + st.pesan);
    } else if (r.langsung) { st.status = 'Tersinkron'; st.pesan = 'Snapshot v' + snap.versi + ' dipublikasikan.'; st.gagal_berturut = 0; }
    else { st.status = 'Menunggu publikasi'; st.pesan = alasan || 'Menunggu GitHub Actions'; }
    setAtur(ctx, 'sinkron', st);
    return st;
  }
  function svcSyncAck(ctx, d) {
    var rahasia = ctx.env.rahasia('SYNC_SECRET');
    if (!rahasia || !samaAman(String(d.secret || ''), rahasia)) throw Gagal('Secret sinkron tidak cocok.', 'FORBIDDEN');
    var st = atur(ctx, 'sinkron'), okk = d.status === 'success';
    st.status = okk ? 'Tersinkron' : 'Gagal'; st.waktu = kini(ctx); st.pesan = s(d.pesan).slice(0, 300) || (okk ? 'Deploy selesai.' : 'Workflow gagal.');
    st.gagal_berturut = okk ? 0 : num(st.gagal_berturut) + 1;
    if (!okk && st.gagal_berturut > 3) emailOwner(ctx, 'Sinkron GitHub gagal', 'Sinkron pengaturan ke GitHub gagal ' + st.gagal_berturut + ' kali berturut-turut. Pesan terakhir: ' + st.pesan);
    setAtur(ctx, 'sinkron', st);
    return { status: st.status };
  }
  function svcPubConfig(ctx) { return snapshotPublik(ctx); }

  function bisaAtur(ctx) { return { tampilan: punya(ctx, 'pengaturan.tampilan'), master: punya(ctx, 'pengaturan.master'), form: punya(ctx, 'pengaturan.form'), sinkron: punya(ctx, 'pengaturan.sinkron'), batas: punya(ctx, 'absensi.atur_batas'), owner: ctx.me.peran === 'owner' }; }
  function svcAturAmbil(ctx) {
    var b = bisaAtur(ctx);
    if (!b.tampilan && !b.master && !b.form && !b.sinkron && !b.batas && !punya(ctx, 'dokumen.atur')) throw Gagal('Anda tidak memiliki izin pengaturan.', 'FORBIDDEN');
    var tema = atur(ctx, 'tema'), f = formAktif(ctx);
    return {
      bisa: b, identitas: atur(ctx, 'identitas'), tema: tema, temaBawaan: TEMA_BAWAAN, kontras: ujiKontras(tema.warna), fontKurasi: FONT_KURASI,
      absensi: atur(ctx, 'absensi'), jenis_paket: atur(ctx, 'jenis_paket'), login: atur(ctx, 'login'), loginMaks: LOGIN_MAKS_SLIDE, sinkron: atur(ctx, 'sinkron'), publik_versi: atur(ctx, 'publik_versi'),
      foto_profil: atur(ctx, 'foto_profil'), tipe_air: TIPE_AIR, klasifikasi: semuaKlas(ctx), login_google: atur(ctx, 'login_google'), google_client_id: b.owner && ctx.env.rahasia ? ctx.env.rahasia('GOOGLE_CLIENT_ID') : '', bisaSimpanGoogle: !!ctx.env.setRahasia, kunci_dokumen: KUNCI_DOK,
      dokumen: punya(ctx, 'dokumen.atur') ? aturDokumen(ctx) : null, bisaDokumen: punya(ctx, 'dokumen.atur'), mode_env: ctx.env.mode || 'gas',
      master: {
        wilayah: urut(semua(ctx, 'Wilayah'), function (w) { return num(w.urutan); }),
        kolam: semua(ctx, 'Kolam'), pelatih: semua(ctx, 'Pelatih'), kategori_kas: semua(ctx, 'Kategori_Kas'),
        paket: urut(semua(ctx, 'Paket'), function (p) { return num(p.urutan); }).map(function (p) { var o = salin(p), k = klasPaket(p); o.kategori = kategoriSesi(p); o.masa_berlaku_hari = num(p.masa_berlaku_hari); o.program_type = k.program; o.class_type = k.kelas; o.location_type = k.lokasi; return o; })
      },
      form: { versi: f.versi, skema: f.skema, teks_persetujuan: isiTemplate(TEKS_PERSETUJUAN.replace('{institusi}', '{nama}'), { nama: atur(ctx, 'identitas').nama_app }), tipe: TIPE_FIELD },
      riwayat: urut(semua(ctx, 'Riwayat_Pengaturan'), function (r) { return r.waktu; }, true).slice(0, 10).map(function (r) { return { rp_id: r.rp_id, versi: r.versi, bagian: r.bagian, oleh: namaPengguna(ctx, r.oleh), waktu: r.waktu }; })
    };
  }
  function namaPengguna(ctx, id) { var u = cari(ctx, 'Pengguna', id); return u ? u.nama : (id || '-'); }
  function catatRiwayat(ctx, bagian, data) {
    tambah(ctx, 'Riwayat_Pengaturan', [{ rp_id: idBaru(ctx, 'Riwayat_Pengaturan'), versi: num(atur(ctx, 'publik_versi')), bagian: bagian, data_json: JSON.stringify(data), oleh: oleh(ctx), waktu: kini(ctx) }]);
  }
  function validasiIdentitas(ctx, v, lama) {
    var o = gabung(lama, {}), f = {};
    o.nama_app = s(v.nama_app).slice(0, 60); if (!o.nama_app) f.nama_app = 'Nama aplikasi wajib diisi';
    o.tagline = s(v.tagline).slice(0, 120); o.alamat = s(v.alamat).slice(0, 200);
    o.kontak_admin = v.kontak_admin ? hp08(v.kontak_admin) : ''; if (o.kontak_admin && !hpValid(o.kontak_admin)) f.kontak_admin = 'Nomor WA tidak valid';
    if (ctx.me.peran === 'owner') { o.email_owner = s(v.email_owner); if (o.email_owner && !emailValid(o.email_owner)) f.email_owner = 'Email tidak valid'; }
    if (v.logo !== undefined && (v.logo === '' || lama.logo === v.logo)) o.logo = v.logo;
    if (v.favicon !== undefined && (v.favicon === '' || lama.favicon === v.favicon)) o.favicon = v.favicon;
    if (Object.keys(f).length) throw Gagal('Periksa kembali isian identitas.', 'VALIDATION', f);
    return o;
  }
  function validasiTema(v) {
    var o = salin(TEMA_BAWAAN), f = {};
    if (FONT_KURASI.indexOf(v.font_judul) >= 0) o.font_judul = v.font_judul; else f.font_judul = 'Pilih dari daftar';
    if (FONT_KURASI.indexOf(v.font_isi) >= 0) o.font_isi = v.font_isi; else f.font_isi = 'Pilih dari daftar';
    o.animasi = ['normal', 'kurang', 'mati'].indexOf(v.animasi) >= 0 ? v.animasi : 'normal';
    Object.keys(o.warna).forEach(function (k) { var w = s((v.warna || {})[k]).toUpperCase(); if (/^#[0-9A-F]{6}$/.test(w)) o.warna[k] = w; else f['warna_' + k] = 'Kode warna #RRGGBB'; });
    if (Object.keys(f).length) throw Gagal('Periksa kembali isian tema.', 'VALIDATION', f);
    var uji = ujiKontras(o.warna).filter(function (x) { return !x.lolos; });
    if (uji.length) {
      var e = Gagal('Kontras warna kurang dari 4,5:1 (WCAG AA): ' + uji.map(function (x) { return x.pasangan + ' ' + String(x.rasio).replace('.', ',') + ':1'; }).join('; ') + '.', 'VALIDATION');
      e.data = uji; throw e;
    }
    return o;
  }
  function svcAturSimpan(ctx, d) {
    var bagian = d.bagian, lama, baru;
    if (bagian === 'identitas') { wajibIzin(ctx, 'pengaturan.tampilan'); lama = atur(ctx, 'identitas'); baru = validasiIdentitas(ctx, d.nilai || {}, lama); }
    else if (bagian === 'login') { wajibIzin(ctx, 'pengaturan.tampilan'); lama = atur(ctx, 'login'); baru = validasiLogin(ctx, d.nilai || {}); }
    else if (bagian === 'tema') { wajibIzin(ctx, 'pengaturan.tampilan'); lama = atur(ctx, 'tema'); baru = d.bawaan ? salin(TEMA_BAWAAN) : validasiTema(d.nilai || {}); }
    else if (bagian === 'foto_profil') {
      wajibIzin(ctx, 'pengaturan.tampilan'); lama = atur(ctx, 'foto_profil'); baru = {};
      ['owner', 'admin', 'pelatih', 'ortu'].forEach(function (k) { baru[k] = !!(d.nilai || {})[k]; });
      setAtur(ctx, bagian, baru); audit(ctx, 'PENGATURAN', bagian, lama, baru);
      return { bagian: bagian, nilai: baru };   /* bukan data publik: tanpa sinkron GitHub */
    }
    else if (bagian === 'jenis_paket') {
      wajibIzin(ctx, 'pengaturan.master'); lama = atur(ctx, 'jenis_paket');
      baru = unik((d.nilai || []).map(function (x) { return s(x).slice(0, 24); }).filter(Boolean));
      lama.forEach(function (j) { if (baru.indexOf(j) < 0 && aktif(semua(ctx, 'Paket')).some(function (p) { return p.jenis === j; })) throw Gagal('Jenis "' + j + '" masih dipakai paket aktif. Nonaktifkan paketnya dulu.'); });
      if (!baru.length) throw Gagal('Minimal satu jenis paket.');
    } else throw Gagal('Bagian pengaturan tidak dikenal.');
    setAtur(ctx, bagian, baru);
    var v = naikkanPublik(ctx);
    catatRiwayat(ctx, bagian, baru);
    audit(ctx, 'PENGATURAN', bagian, lama, baru);
    var st = picuSinkron(ctx, 'Perubahan ' + bagian);
    return { bagian: bagian, nilai: baru, versi: v, sinkron: st, kontras: bagian === 'tema' ? ujiKontras(baru.warna) : null };
  }
  function svcUnggahIdentitas(ctx, d) {
    wajibIzin(ctx, 'pengaturan.tampilan');
    var b = d.berkas || {}, jenis = d.jenis === 'favicon' ? 'favicon' : 'logo';
    var okMime = ['image/png', 'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon'];
    if (okMime.indexOf(b.mime) < 0 || !/\.(png|svg|ico)$/i.test(s(b.nama))) throw Gagal('Format harus PNG, SVG, atau ICO.', 'VALIDATION', { [jenis]: 'PNG/SVG/ICO' });
    if (Math.floor(String(b.base64 || '').length * 3 / 4) > 1024 * 1024) throw Gagal('Ukuran maksimal 1 MB.', 'VALIDATION', { [jenis]: 'Maks 1 MB' });
    var f = ctx.env.simpanBerkas({ nama: jenis + '-' + Date.now() + '.' + s(b.nama).split('.').pop().toLowerCase(), mime: b.mime, base64: b.base64, folder: 'Logo', publik: true });
    var id = atur(ctx, 'identitas'), lama = id[jenis]; id[jenis] = f.url;
    setAtur(ctx, 'identitas', id); naikkanPublik(ctx); catatRiwayat(ctx, 'identitas', id);
    audit(ctx, 'PENGATURAN', 'identitas.' + jenis, lama, f.url);
    return { url: f.url, sinkron: picuSinkron(ctx, 'Perubahan ' + jenis) };
  }
  function svcAturKembalikan(ctx, d) {
    var r = wajibAda(ctx, 'Riwayat_Pengaturan', d.rp_id, 'Versi');
    return svcAturSimpan(ctx, { bagian: r.bagian, nilai: jsonAman(r.data_json, {}) });
  }
  function svcSinkronUlang(ctx) { wajibIzin(ctx, 'pengaturan.sinkron'); return picuSinkron(ctx, 'Sinkron ulang manual'); }

  var MASTER_FIELD = {
    Wilayah: ['nama', 'urutan', 'aktif', 'kode'],
    Kolam: ['nama_resmi', 'singkatan', 'alamat', 'aktif', 'wilayah_id', 'tier', 'tipe_air', 'tipe_lokasi'],
    Pelatih: ['nama', 'jenis_kelamin', 'kontak', 'lisensi', 'aktif', 'wilayah_id'],
    Paket: ['nama', 'jenis', 'lokasi', 'jumlah_sesi', 'peserta_termasuk', 'maks_peserta', 'durasi_menit', 'urutan', 'aktif', 'masa_berlaku_hari', 'program_type', 'class_type'],
    Kategori_Kas: ['nama', 'tipe', 'aktif']
  };
  function svcMasterSimpan(ctx, d) {
    wajibIzin(ctx, 'pengaturan.master');
    var t = d.tabel, fields = MASTER_FIELD[t]; if (!fields) throw Gagal('Tabel master tidak dikenal.');
    var x = d.baris || {}, idk = SKEMA[t].id, lama = x[idk] ? wajibAda(ctx, t, x[idk], 'Data') : null, o = {}, f = {};
    fields.forEach(function (k) { if (x[k] !== undefined) o[k] = typeof x[k] === 'string' ? s(x[k]) : x[k]; });
    o.aktif = o.aktif === 'T' || o.aktif === false ? 'T' : 'Y';
    if (t === 'Wilayah') {
      o.nama = s(o.nama).slice(0, 40); if (!o.nama) f.nama = 'Wajib';
      else if (semua(ctx, 'Wilayah').some(function (w) { return w.wilayah_id !== (lama || {}).wilayah_id && s(w.nama).toLowerCase() === o.nama.toLowerCase(); })) f.nama = 'Wilayah sudah ada';
      o.urutan = Math.round(num(o.urutan)) || semua(ctx, 'Wilayah').length + 1;
      /* kode kota (city) = kunci master v1.4; sekali dipakai tidak diubah */
      if (lama && s(lama.kode)) o.kode = lama.kode;
      else { o.kode = s(o.kode || o.nama).toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30); if (!o.kode) f.kode = 'Wajib'; else if (semua(ctx, 'Wilayah').some(function (w) { return w.wilayah_id !== (lama || {}).wilayah_id && s(w.kode) === o.kode; })) f.kode = 'Kode kota sudah dipakai'; }
      if (ctx.me.peran !== 'owner') throw Gagal('Master kota hanya bisa diubah Owner.', 'FORBIDDEN');
    }
    if (t === 'Kolam') {
      if (!o.nama_resmi) f.nama_resmi = 'Wajib'; o.singkatan = s(o.singkatan).toUpperCase().slice(0, 8); if (!o.singkatan) f.singkatan = 'Wajib (maks 8)';
      if (o.wilayah_id !== undefined && o.wilayah_id && !cari(ctx, 'Wilayah', o.wilayah_id)) f.wilayah_id = 'Pilih wilayah';
      if (o.tipe_lokasi !== undefined) o.tipe_lokasi = o.tipe_lokasi === 'Home Visit' ? 'Home Visit' : 'Kolam';
      if (o.tipe_air !== undefined && o.tipe_air && TIPE_AIR.indexOf(o.tipe_air) < 0) f.tipe_air = 'Pilih tipe air';
      /* v1.4: tier dari master pool_tier kota itu; Home Visit memakai tier home_visit */
      if (o.tier !== undefined || o.tipe_lokasi !== undefined || o.wilayah_id !== undefined) {
        var wilK = o.wilayah_id !== undefined ? o.wilayah_id : (lama || {}).wilayah_id, lokK = o.tipe_lokasi || (lama || {}).tipe_lokasi || 'Kolam', tiers = petaKlas(ctx, 'pool_tier', s(wilK));
        var tierMinta = String(o.tier !== undefined ? o.tier : (lama || {}).tier || '');
        if (lokK === 'Home Visit') o.tier = tiers.home_visit ? 'home_visit' : '';
        else if (!tierMinta) o.tier = '';
        else if (tiers[tierMinta] && (tiers[tierMinta].opsi || {}).lokasi !== 'home_visit') o.tier = tierMinta;
        else f.tier = 'Pilih tier kolam kota ini';
      }
    }
    if (t === 'Pelatih') {
      if (!o.nama) f.nama = 'Wajib'; if (['L', 'P'].indexOf(o.jenis_kelamin) < 0) f.jenis_kelamin = 'Pilih L/P'; if (o.kontak) { o.kontak = hp08(o.kontak); if (!hpValid(o.kontak)) f.kontak = 'Nomor tidak valid'; }
      if (o.wilayah_id && !cari(ctx, 'Wilayah', o.wilayah_id)) f.wilayah_id = 'Pilih wilayah';
    }
    if (t === 'Paket') {
      if (!o.nama) f.nama = 'Wajib';
      /* v1.4: paket = kombinasi master program × lokasi × tipe peserta × jumlah pertemuan */
      var kl0 = lama ? klasPaket(lama) : {}, prog = s(x.program_type || kl0.program), kel = s(x.class_type || kl0.kelas);
      var pp = petaKlas(ctx, 'program_type'), pk = petaKlas(ctx, 'class_type'), ps = petaKlas(ctx, 'sessions_count');
      if (!pp[prog]) f.program_type = 'Pilih program'; else o.program_type = prog;
      if (!pk[kel]) f.class_type = 'Pilih tipe peserta'; else o.class_type = kel;
      if (x.location_type) o.lokasi = x.location_type === 'home_visit' ? 'Home Visit' : 'Kolam';
      if (!o.lokasi && lama) o.lokasi = lama.lokasi;
      if (LOKASI.indexOf(o.lokasi) < 0) f.lokasi = 'Pilih lokasi';
      if (o.jumlah_sesi !== undefined && !ps[String(Math.round(num(o.jumlah_sesi)))]) f.jumlah_sesi = 'Pilih dari master jumlah pertemuan';
      if (pp[prog] && pk[kel]) {
        o.jenis = jenisDariKlas(ctx, prog, kel);
        var batas = pk[kel].opsi || {};
        if (x.maks_peserta === undefined || x.maks_peserta === '') o.maks_peserta = num(batas.maks) || 1;
        if (x.peserta_termasuk === undefined || x.peserta_termasuk === '') o.peserta_termasuk = Math.max(1, num(batas.min) || 1);
      }
      if (o.jenis && atur(ctx, 'jenis_paket').indexOf(o.jenis) < 0) setAtur(ctx, 'jenis_paket', unik(atur(ctx, 'jenis_paket').concat([o.jenis])));
      ['jumlah_sesi', 'peserta_termasuk', 'maks_peserta', 'durasi_menit', 'urutan'].forEach(function (k) { o[k] = Math.round(num(o[k])); });
      /* Masa berlaku = aturan bisnis → hanya Owner. Admin: nilai lama dipertahankan / bawaan dari jumlah sesi. */
      var masaMinta = x.masa_berlaku_hari === undefined || x.masa_berlaku_hari === '' ? null : Math.max(0, Math.min(730, Math.round(num(x.masa_berlaku_hari))));
      if (ctx.me.peran === 'owner' && masaMinta != null) o.masa_berlaku_hari = masaMinta;
      else o.masa_berlaku_hari = lama && s(lama.masa_berlaku_hari) !== '' ? num(lama.masa_berlaku_hari) : masaBawaan(o, ctx);
      if (ctx.me.peran !== 'owner' && masaMinta != null && lama && masaMinta !== num(lama.masa_berlaku_hari)) throw Gagal('Masa berlaku paket hanya bisa diubah Owner.', 'FORBIDDEN');
      if (o.jumlah_sesi < 1 || o.jumlah_sesi > 100) f.jumlah_sesi = '1–100';
      if (o.peserta_termasuk < 1) o.peserta_termasuk = 1;
      if (o.maks_peserta < o.peserta_termasuk) o.maks_peserta = o.peserta_termasuk;
      if (!o.durasi_menit) o.durasi_menit = 60;
      if (x.harga !== undefined || x.biaya_tambahan !== undefined) throw Gagal('Harga hanya bisa diubah Owner di halaman Harga, Tarif & Aturan.', 'FORBIDDEN');
    }
    if (t === 'Kategori_Kas') {
      if (!o.nama) f.nama = 'Wajib'; if (['Pemasukan', 'Pengeluaran'].indexOf(o.tipe) < 0) f.tipe = 'Pilih tipe';
      if (lama && lama.sistem === 'Y') { o.nama = lama.nama; o.tipe = lama.tipe; o.aktif = 'Y'; }
      else if (o.nama && semua(ctx, 'Kategori_Kas').some(function (k) { return k.kategori_id !== (lama || {}).kategori_id && k.tipe === o.tipe && s(k.nama).toLowerCase() === o.nama.toLowerCase(); })) f.nama = 'Kategori "' + o.nama + '" sudah ada';
      o.nama = s(o.nama).slice(0, 40);
    }
    if (Object.keys(f).length) throw Gagal('Periksa kembali isian.', 'VALIDATION', f);
    if (lama) { o[idk] = lama[idk]; ubah(ctx, t, [o]); } else { o[idk] = idBaru(ctx, t); if (t === 'Kategori_Kas') o.sistem = 'T'; tambah(ctx, t, [o]); }
    audit(ctx, lama ? 'MASTER_UBAH' : 'MASTER_TAMBAH', t + ':' + o[idk], lama, o);
    var st = null; if (t === 'Paket') { naikkanPublik(ctx); st = picuSinkron(ctx, 'Perubahan paket'); }
    if (t === 'Wilayah' && o.aktif === 'T' && semua(ctx, 'Kolam').some(function (k) { return k.wilayah_id === o.wilayah_id && k.aktif !== 'T'; })) audit(ctx, 'MASTER_CATATAN', 'Wilayah:' + o.wilayah_id, '', 'Dinonaktifkan; kolam di wilayah ini masih aktif');
    return { baris: cari(ctx, t, o[idk]), sinkron: st };
  }
  /* ---------- v1.4: Master klasifikasi (Owner) ---------- */
  function semuaKlas(ctx) {
    var o = { dimensi: DIMENSI, kota: urut(semua(ctx, 'Wilayah'), function (w) { return num(w.urutan); }).map(function (w) { return { wilayah_id: w.wilayah_id, kode: s(w.kode), label: w.nama, aktif: w.aktif, urutan: num(w.urutan) }; }) };
    Object.keys(DIMENSI).forEach(function (d) { if (d !== 'city') o[d] = klasifikasi(ctx, d); });
    return o;
  }
  function klasDipakai(ctx, r) {
    var n = 0;
    if (r.dimensi === 'program_type') n = semua(ctx, 'Paket').filter(function (p) { return klasPaket(p).program === r.kode; }).length;
    if (r.dimensi === 'class_type') n = semua(ctx, 'Paket').filter(function (p) { return klasPaket(p).kelas === r.kode; }).length;
    if (r.dimensi === 'sessions_count') n = semua(ctx, 'Paket').filter(function (p) { return String(num(p.jumlah_sesi)) === r.kode; }).length;
    if (r.dimensi === 'pool_tier') n = semua(ctx, 'Kolam').filter(function (k) { return s(k.tier) === r.kode && s(k.wilayah_id) === s(r.wilayah_id); }).length;
    if (r.dimensi === 'location_type') n = 1;
    return n;
  }
  function svcKlasifikasiAmbil(ctx) {
    var o = semuaKlas(ctx); o.bolehUbah = ctx.me.peran === 'owner';
    Object.keys(DIMENSI).forEach(function (d) { if (d !== 'city') o[d].forEach(function (r) { r.dipakai = klasDipakai(ctx, r); }); });
    o.kota.forEach(function (k) { k.dipakai = semua(ctx, 'Kolam').filter(function (x) { return x.wilayah_id === k.wilayah_id; }).length; });
    o.paket = urut(semua(ctx, 'Paket'), function (p) { return num(p.urutan); }).map(function (p) { var k = klasPaket(p); return { paket_id: p.paket_id, nama: p.nama, aktif: p.aktif, program_type: k.program, location_type: k.lokasi, class_type: k.kelas, sessions_count: String(k.sesi) }; });
    return o;
  }
  function svcKlasifikasiSimpan(ctx, d) {
    if (ctx.me.peran !== 'owner') throw Gagal('Master klasifikasi hanya bisa diubah Owner.', 'FORBIDDEN');
    var x = d.baris || {}, dim = s(x.dimensi), f = {};
    if (!DIMENSI[dim] || dim === 'city') throw Gagal('Dimensi tidak dikenal.');
    var lama = x.klas_id ? wajibAda(ctx, 'Klasifikasi', x.klas_id, 'Klasifikasi') : null, o = { dimensi: dim };
    o.label = s(x.label).slice(0, 60); if (!o.label) f.label = 'Wajib';
    o.wilayah_id = dim === 'pool_tier' ? s(lama ? lama.wilayah_id : x.wilayah_id) : '';
    if (dim === 'pool_tier' && !cari(ctx, 'Wilayah', o.wilayah_id)) f.wilayah_id = 'Pilih kota';
    if (lama) o.kode = lama.kode;
    else {
      o.kode = dim === 'sessions_count' ? String(Math.round(num(x.kode))) : s(x.kode || x.label).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30);
      if (dim === 'sessions_count' && !(num(o.kode) >= 1 && num(o.kode) <= 100)) f.kode = 'Angka 1–100';
      else if (!o.kode) f.kode = 'Wajib';
      else if (klasifikasi(ctx, dim, dim === 'pool_tier' ? o.wilayah_id : undefined).some(function (r) { return r.kode === o.kode; })) f.kode = 'Kode sudah ada';
      if (dim === 'location_type') f.kode = 'Lokasi layanan tetap dua: Di Kolam Mitra & Home Visit';
    }
    o.urutan = Math.round(num(x.urutan)) || (lama ? num(lama.urutan) : klasifikasi(ctx, dim, dim === 'pool_tier' ? o.wilayah_id : undefined).length + 1);
    o.aktif = x.aktif === 'T' || x.aktif === false ? 'T' : 'Y';
    var op = salin(lama ? jsonAman(lama.opsi_json, {}) : {}), xi = x.opsi || {};
    if (dim === 'class_type') { op.min = Math.max(1, Math.round(num(xi.min)) || 1); op.maks = Math.max(op.min, Math.round(num(xi.maks)) || op.min); }
    if (dim === 'sessions_count') op.masa_berlaku_hari = Math.max(0, Math.min(730, Math.round(num(xi.masa_berlaku_hari))));
    if (dim === 'program_type') op.nama_dari_kelas = !!xi.nama_dari_kelas;
    if (dim === 'pool_tier') op.lokasi = (lama && (op.lokasi === 'home_visit')) ? 'home_visit' : (xi.lokasi === 'home_visit' ? 'home_visit' : 'pool');
    if (dim === 'location_type') op.lokasi = lama ? op.lokasi : 'Kolam';
    o.opsi_json = JSON.stringify(op);
    if (lama && o.aktif === 'T' && lama.aktif !== 'T' && klasDipakai(ctx, lama) && dim === 'location_type') f.aktif = 'Lokasi layanan tidak bisa dinonaktifkan';
    if (Object.keys(f).length) throw Gagal('Periksa kembali isian.', 'VALIDATION', f);
    o.updated_by = oleh(ctx); o.updated_at = kini(ctx);
    if (lama) { o.klas_id = lama.klas_id; ubah(ctx, 'Klasifikasi', [o]); } else { o.klas_id = idBaru(ctx, 'Klasifikasi'); tambah(ctx, 'Klasifikasi', [o]); }
    /* label program/tipe peserta berubah → jenis paket (label lencana) ikut diselaraskan */
    if (dim === 'program_type' || dim === 'class_type') selaraskanJenis(ctx);
    audit(ctx, lama ? 'KLASIFIKASI_UBAH' : 'KLASIFIKASI_TAMBAH', DIMENSI[dim].label + ':' + o.kode, lama ? { label: lama.label, aktif: lama.aktif, opsi: lama.opsi_json } : '', { label: o.label, aktif: o.aktif, opsi: o.opsi_json });
    naikkanPublik(ctx); var st = picuSinkron(ctx, 'Master klasifikasi');
    return { baris: cari(ctx, 'Klasifikasi', o.klas_id), sinkron: st };
  }
  function selaraskanJenis(ctx) {
    var ub = [];
    semua(ctx, 'Paket').forEach(function (p) { var k = klasPaket(p), j = jenisDariKlas(ctx, k.program, k.kelas); if (j && j !== p.jenis) ub.push({ paket_id: p.paket_id, jenis: j }); });
    if (ub.length) ubah(ctx, 'Paket', ub);
    var jenis = unik(aktif(semua(ctx, 'Paket')).map(function (p) { return p.jenis; }).concat(atur(ctx, 'jenis_paket')));
    setAtur(ctx, 'jenis_paket', jenis);
  }
  /* Buat paket dari kombinasi yang belum ada (Owner memilih) */
  function svcKlasifikasiPaket(ctx, d) {
    if (ctx.me.peran !== 'owner') throw Gagal('Hanya Owner.', 'FORBIDDEN');
    var ada = {}, baru = [], urutan = semua(ctx, 'Paket').length;
    semua(ctx, 'Paket').forEach(function (p) { var k = klasPaket(p); ada[[k.program, k.lokasi, k.kelas, k.sesi].join('|')] = p.paket_id; });
    var pp = petaKlas(ctx, 'program_type'), pl = petaKlas(ctx, 'location_type'), pk = petaKlas(ctx, 'class_type'), ps = petaKlas(ctx, 'sessions_count');
    (d.kombinasi || []).slice(0, 60).forEach(function (c) {
      if (!pp[c.program_type] || !pl[c.location_type] || !pk[c.class_type] || !ps[String(c.sessions_count)]) return;
      var kk = [c.program_type, c.location_type, c.class_type, num(c.sessions_count)].join('|'); if (ada[kk]) return;
      var jenis = jenisDariKlas(ctx, c.program_type, c.class_type), hv = c.location_type === 'home_visit', n = num(c.sessions_count), bt = pk[c.class_type].opsi || {};
      var nama = (hv ? 'Home Visit ' : '') + ((pp[c.program_type].opsi || {}).nama_dari_kelas ? jenis : pp[c.program_type].label + (c.class_type !== 'privat' ? ' ' + pk[c.class_type].label : '')) + ' ' + n + 'x';
      var o = { paket_id: idBaru(ctx, 'Paket'), nama: nama, jenis: jenis, lokasi: hv ? 'Home Visit' : 'Kolam', jumlah_sesi: n, peserta_termasuk: Math.max(1, num(bt.min) || 1), maks_peserta: num(bt.maks) || 1, durasi_menit: 60, urutan: ++urutan, aktif: 'Y',
        masa_berlaku_hari: num((ps[String(n)].opsi || {}).masa_berlaku_hari) || masaBawaan({ jumlah_sesi: n }), program_type: c.program_type, class_type: c.class_type };
      tambah(ctx, 'Paket', [o]); ada[kk] = o.paket_id; baru.push(o.nama);
    });
    if (baru.length) { selaraskanJenis(ctx); audit(ctx, 'PAKET_KOMBINASI', 'Paket', '', baru.join(', ')); naikkanPublik(ctx); picuSinkron(ctx, 'Paket dari kombinasi'); }
    return { dibuat: baru };
  }
  function svcFormSimpan(ctx, d) {
    wajibIzin(ctx, 'pengaturan.form');
    var skema = d.bawaan ? salin(FORM_BAWAAN) : normalisasiForm(d.skema), lama = formAktif(ctx);
    var rows = semua(ctx, 'Form_Def').filter(function (r) { return r.status === 'aktif'; }).map(function (r) { return { form_id: r.form_id, status: 'arsip' }; });
    ubah(ctx, 'Form_Def', rows);
    var baru = { form_id: idBaru(ctx, 'Form_Def'), versi: lama.versi + 1, skema_json: JSON.stringify(skema), status: 'aktif', updated_by: oleh(ctx), updated_at: kini(ctx) };
    tambah(ctx, 'Form_Def', [baru]);
    naikkanPublik(ctx); catatRiwayat(ctx, 'form', skema);
    audit(ctx, 'FORM_BUILDER', 'Form v' + baru.versi, 'v' + lama.versi, skema.map(function (x) { return x.kunci; }).join(','));
    return { versi: baru.versi, skema: skema, sinkron: picuSinkron(ctx, 'Perubahan form pendaftaran') };
  }

  /* ---------- 8. Halaman Owner: Harga, Tarif & Aturan; Hak Akses; Akun; Log ---------- */
  function svcHargaAmbil(ctx) {
    var owner = ctx.me.peran === 'owner';
    if (!owner && ctx.me.peran !== 'admin') throw Gagal('Tidak diizinkan.', 'FORBIDDEN');
    var hariIni = ctx.hariIni, wil = urut(aktif(semua(ctx, 'Wilayah')), function (w) { return num(w.urutan); });
    /* v1.4: tier per kota dari master pool_tier (hanya tier kolam mitra; Home Visit memakai kolom "Semua tier") */
    var tierPer = {}; wil.forEach(function (w) { tierPer[w.wilayah_id] = klasifikasi(ctx, 'pool_tier', w.wilayah_id).filter(function (t) { return t.aktif !== 'T' && (t.opsi || {}).lokasi !== 'home_visit'; }); });
    var paket = urut(semua(ctx, 'Paket'), function (p) { return num(p.urutan); });
    var harga = [];
    paket.forEach(function (p) {
      wil.forEach(function (w) {
        var tiers = p.lokasi === 'Kolam' ? tierPer[w.wilayah_id].map(function (t) { return t.kode; }) : [];
        [''].concat(tiers).forEach(function (t) {
          var rows = semua(ctx, 'Harga_Paket').filter(function (r) { return r.paket_id === p.paket_id && s(r.wilayah_id) === w.wilayah_id && s(r.tier) === t && r.berlaku_mulai <= hariIni; });
          var r = urut(rows, function (x) { return x.berlaku_mulai + x.updated_at; }, true)[0];
          if (r || t === '' || tiers.length) harga.push({ paket_id: p.paket_id, wilayah_id: w.wilayah_id, tier: t, ada: !!r, harga: r ? num(r.harga) : 0, mode: r ? (s(r.mode) || 'lama') : (num(p.maks_peserta) > 1 ? 'per_peserta' : 'total'), biaya_tambahan: r ? num(r.biaya_tambahan_per_peserta) : 0, berlaku_mulai: r ? r.berlaku_mulai : '' });
        });
      });
    });
    var o = {
      bolehUbah: owner, rekening: configTerkunci(ctx), aturan: aturan(ctx), aturanBawaan: ATURAN_BAWAAN,
      wilayah: wil.map(function (w) { return { wilayah_id: w.wilayah_id, nama: w.nama, kode: s(w.kode), tier: tierPer[w.wilayah_id].map(function (t) { return t.kode; }), tierLabel: tierPer[w.wilayah_id].map(function (t) { return t.label; }) }; }),
      paket: paket.map(function (p) {
        var h = hargaBerlaku(ctx, p.paket_id, hariIni) || { harga: 0, biaya_tambahan: 0, berlaku_mulai: '' }, k = klasPaket(p);
        return { paket_id: p.paket_id, nama: p.nama, kategori: kategoriSesi(p), jenis: p.jenis, lokasi: p.lokasi, jumlah_sesi: num(p.jumlah_sesi), peserta_termasuk: num(p.peserta_termasuk) || 1, maks_peserta: num(p.maks_peserta) || 1, masa_berlaku_hari: num(p.masa_berlaku_hari), aktif: p.aktif, harga: h.harga, biaya_tambahan: h.biaya_tambahan, berlaku_mulai: h.berlaku_mulai, program_type: k.program, class_type: k.kelas, location_type: k.lokasi };
      }),
      harga: harga, katalog: statusKatalog(ctx), klasifikasi: semuaKlas(ctx),
      riwayatVersi: urut(semua(ctx, 'Log_Audit', { ekor: 1500 }).filter(function (r) { return /^(REKENING|HARGA|TARIF|ATURAN|KATALOG|KLASIFIKASI)/.test(r.aksi); }), function (r) { return r.waktu; }, true).slice(0, 10)
        .map(function (r) { return { waktu: r.waktu, aksi: r.aksi, oleh: namaPengguna(ctx, r.user_id), objek: r.objek }; })
    };
    if (owner) {
      /* Matriks honor: baris = program × lokasi, kolom = tipe peserta; nilai berlaku hari ini per kota (+ "Umum") */
      var cariH = pencariHonor(ctx), progs = aktif(klasifikasi(ctx, 'program_type')), loks = klasifikasi(ctx, 'location_type'), kels = aktif(klasifikasi(ctx, 'class_type'));
      o.matriks = { program: progs.map(function (x) { return { kode: x.kode, label: x.label }; }), lokasi: loks.map(function (x) { return { kode: x.kode, label: x.label }; }), kelas: kels.map(function (x) { return { kode: x.kode, label: x.label }; }), sel: [] };
      [''].concat(wil.map(function (w) { return w.wilayah_id; })).forEach(function (wid) {
        progs.forEach(function (pr) { loks.forEach(function (lk) { kels.forEach(function (kl) {
          var r = cariH({ program: pr.kode, lokasi: lk.kode, kelas: kl.kode, wilayah: wid, tgl: hariIni, coach: '', paket_id: '' });
          var sendiri = r.tarif_id ? cari(ctx, 'Tarif_Honor', r.tarif_id) : null;
          o.matriks.sel.push({ wilayah_id: wid, program_type: pr.kode, location_type: lk.kode, class_type: kl.kode, tarif: r.tarif, sumber: r.sumber, sendiri: !!(sendiri && s(sendiri.wilayah_id) === wid) });
        }); }); });
      });
      o.tarifKhusus = semua(ctx, 'Tarif_Honor').filter(function (r) { return (r.coach_id || s(r.paket_id)) && r.aktif !== 'T'; }).map(function (r) {
        var c = r.coach_id ? cari(ctx, 'Pelatih', r.coach_id) : null, pk = s(r.paket_id) ? cari(ctx, 'Paket', r.paket_id) : null, k = klasTarif(r) || {};
        return { tarif_id: r.tarif_id, jenis: r.coach_id ? 'pelatih' : 'paket', kategori_sesi: r.kategori_sesi, coach_id: s(r.coach_id), nama_pelatih: c ? c.nama : s(r.coach_id), paket_id: s(r.paket_id), nama_paket: pk ? pk.nama : '', program_type: k.program || '', location_type: k.lokasi || '', class_type: k.kelas || '', tarif: num(r.tarif), berlaku_mulai: r.berlaku_mulai, wilayah_id: s(r.wilayah_id), wilayah: s(r.wilayah_id) ? namaWilayah(ctx, r.wilayah_id) : 'Semua kota' };
      });
      o.pelatih = aktif(semua(ctx, 'Pelatih')).map(function (c) { return { coach_id: c.coach_id, nama: c.nama, wilayah_id: s(c.wilayah_id) }; });
    }
    return o;
  }
  function svcRekeningSimpan(ctx, d) {
    var lama = configTerkunci(ctx), list = Array.isArray(d.list) ? d.list : null, f = {}, out = [];
    if (!list) list = [{ id: 'RK-LAMA', jenis: 'Bank', nama: d.bank, nomor: d.no_rekening, atas_nama: d.atas_nama, aktif: true }];   /* klien lama */
    if (list.length > 10) throw Gagal('Maksimal 10 rekening/e-wallet.');
    list.forEach(function (r, i) {
      var o = { id: /^RK-[\w-]{2,20}$/.test(s(r.id)) ? s(r.id) : 'RK-' + ctx.env.acak(5).toUpperCase(), jenis: r.jenis === 'E-Wallet' ? 'E-Wallet' : 'Bank', nama: s(r.nama).slice(0, 40), nomor: s(r.nomor).replace(/[^\d -]/g, '').trim().slice(0, 30), atas_nama: s(r.atas_nama).slice(0, 80), aktif: r.aktif !== false };
      if (!o.nama) f['nama_' + i] = 'Wajib'; if (o.nomor.replace(/\D/g, '').length < 6) f['nomor_' + i] = 'Minimal 6 digit'; if (!o.atas_nama) f['atas_nama_' + i] = 'Wajib';
      out.push(o);
    });
    if (!out.some(function (r) { return r.aktif; })) f.list = 'Minimal satu rekening aktif';
    if (Object.keys(f).length) throw Gagal('Periksa kembali isian rekening.', 'VALIDATION', f);
    var m = peta(ctx, 'Config_Terkunci'), utama = out.filter(function (r) { return r.aktif; })[0];
    var baru = { rekening_list: JSON.stringify(out), bank: utama.nama, no_rekening: utama.nomor, atas_nama: utama.atas_nama };
    Object.keys(baru).forEach(function (k) { var row = { key: k, value: baru[k], updated_by: oleh(ctx), updated_at: kini(ctx) }; if (m[k]) ubah(ctx, 'Config_Terkunci', [row]); else tambah(ctx, 'Config_Terkunci', [row]); });
    audit(ctx, 'REKENING', 'Config_Terkunci', lama.list.map(labelRekening).join('; '), out.map(function (r) { return labelRekening(r) + (r.aktif ? '' : ' (nonaktif)'); }).join('; '));
    return { rekening: configTerkunci(ctx) };
  }
  function svcHargaSimpan(ctx, d) {
    var berubah = [];
    (d.baris || []).forEach(function (b) {
      var p = wajibAda(ctx, 'Paket', b.paket_id, 'Paket'), mulai = tglValid(b.berlaku_mulai) ? b.berlaku_mulai : ctx.hariIni;
      var wil = s(b.wilayah_id), tier = s(b.tier), harga = rp(b.harga), tam = rp(b.biaya_tambahan), mode = ['total', 'per_peserta'].indexOf(b.mode) >= 0 ? b.mode : (b.mode === 'lama' ? '' : 'total');
      if (wil) wajibAda(ctx, 'Wilayah', wil, 'Wilayah');
      if (tier && !klasifikasi(ctx, 'pool_tier', wil).some(function (t) { return t.kode === tier; })) throw Gagal('Tier tidak dikenal untuk kota ini: ' + tier);
      if (harga < 0 || tam < 0) throw Gagal('Harga tidak boleh negatif.');
      var rowsKunci = semua(ctx, 'Harga_Paket').filter(function (r) { return r.paket_id === p.paket_id && s(r.wilayah_id) === wil && s(r.tier) === tier; });
      var lama = urut(rowsKunci.filter(function (r) { return r.berlaku_mulai <= mulai; }), function (x) { return x.berlaku_mulai + x.updated_at; }, true)[0];
      if (lama && num(lama.harga) === harga && num(lama.biaya_tambahan_per_peserta) === tam && s(lama.mode) === mode) return;
      var sama = rowsKunci.filter(function (r) { return r.berlaku_mulai === mulai; })[0];
      var row = { paket_id: p.paket_id, harga: harga, biaya_tambahan_per_peserta: mode ? 0 : tam, berlaku_mulai: mulai, updated_by: oleh(ctx), updated_at: kini(ctx), wilayah_id: wil, tier: tier, mode: mode };
      if (sama) { row.harga_id = sama.harga_id; ubah(ctx, 'Harga_Paket', [row]); } else { row.harga_id = idBaru(ctx, 'Harga_Paket'); tambah(ctx, 'Harga_Paket', [row]); }
      var label = p.nama + (wil ? ' · ' + namaWilayah(ctx, wil) : '') + (tier ? ' · ' + labelKlas(ctx, 'pool_tier', tier, wil) : '');
      berubah.push({ paket: label, lama: lama ? num(lama.harga) + (s(lama.mode) === 'per_peserta' ? '/org' : '') : '-', baru: harga + (mode === 'per_peserta' ? '/org' : ''), mulai: mulai });
    });
    if (berubah.length) audit(ctx, 'HARGA', 'Harga_Paket', berubah.map(function (x) { return x.paket + ': ' + x.lama; }).join('; '), berubah.map(function (x) { return x.paket + ': ' + x.baru + ' (mulai ' + x.mulai + ')'; }).join('; '));
    return { berubah: berubah.length };
  }
  /* v1.4: baris tarif = { program_type, location_type, class_type ('' = semua), wilayah_id ('' = umum), coach_id?, paket_id?, tarif, berlaku_mulai }
     Klien lama (v1.3) masih boleh mengirim kategori_sesi ("HV Privat") — dipetakan ke klasifikasi. */
  function svcTarifSimpan(ctx, d) {
    var berubah = [], cariH = pencariHonor(ctx), pp = petaKlas(ctx, 'program_type'), pl = petaKlas(ctx, 'location_type'), pk = petaKlas(ctx, 'class_type');
    (d.baris || []).forEach(function (b) {
      var coach = s(b.coach_id), wil = s(b.wilayah_id), paketId = s(b.paket_id), mulai = tglValid(b.berlaku_mulai) ? b.berlaku_mulai : ctx.hariIni;
      if (b.hapus && b.tarif_id) {
        var x0 = wajibAda(ctx, 'Tarif_Honor', b.tarif_id, 'Tarif');
        ubah(ctx, 'Tarif_Honor', [{ tarif_id: x0.tarif_id, aktif: 'T', updated_by: oleh(ctx), updated_at: kini(ctx) }]); berubah.push((x0.kategori_sesi || x0.tarif_id) + ': dinonaktifkan'); return;
      }
      var prog = s(b.program_type), lok = s(b.location_type), kel = s(b.class_type);
      if (!prog && b.kategori_sesi) { var m = PETA_KATEGORI[s(b.kategori_sesi)]; if (!m) throw Gagal('Kategori sesi tidak dikenal: ' + b.kategori_sesi); prog = m[0]; lok = m[1]; kel = m[2]; }
      if (paketId) { var pkt = wajibAda(ctx, 'Paket', paketId, 'Paket'), kp = klasPaket(pkt); prog = kp.program; lok = kp.lokasi; kel = kp.kelas; }
      if (!pp[prog]) throw Gagal('Program tidak dikenal: ' + prog);
      if (!pl[lok]) throw Gagal('Lokasi layanan tidak dikenal: ' + lok);
      if (kel && !pk[kel]) throw Gagal('Tipe peserta tidak dikenal: ' + kel);
      if (coach) wajibAda(ctx, 'Pelatih', coach, 'Pelatih');
      if (wil) wajibAda(ctx, 'Wilayah', wil, 'Wilayah');
      var kat = (lok === 'home_visit' ? 'HV ' : '') + jenisDariKlas(ctx, prog, kel || 'privat');
      var label = [pp[prog].label, pl[lok].label, kel ? pk[kel].label : 'semua tipe'].join(' · ') + (wil ? ' · ' + namaWilayah(ctx, wil) : ' · Umum') + (coach ? ' (' + coach + ')' : '') + (paketId ? ' (paket ' + paketId + ')' : '');
      var tarif = rp(b.tarif); if (tarif < 0) throw Gagal('Tarif tidak boleh negatif.');
      var sama = function (r) { var k = klasTarif(r) || {}; return k.program === prog && k.lokasi === lok && s(k.kelas) === kel && s(r.coach_id) === coach && s(r.wilayah_id) === wil && s(r.paket_id) === paketId && r.aktif !== 'T'; };
      var sendiri = semua(ctx, 'Tarif_Honor').filter(function (r) { return sama(r) && r.berlaku_mulai <= mulai; }).sort(function (a, c) { return a.berlaku_mulai < c.berlaku_mulai ? 1 : -1; })[0];
      var nilaiLama = sendiri ? num(sendiri.tarif) : (coach || paketId ? null : cariH({ program: prog, lokasi: lok, kelas: kel, wilayah: wil, tgl: mulai, coach: '', paket_id: '' }).tarif);
      if (nilaiLama === tarif && sendiri) return;
      var hariSama = semua(ctx, 'Tarif_Honor').filter(function (r) { return sama(r) && r.berlaku_mulai === mulai; })[0];
      var row = { kategori_sesi: kat, coach_id: coach, tarif: tarif, berlaku_mulai: mulai, aktif: 'Y', updated_by: oleh(ctx), updated_at: kini(ctx), wilayah_id: wil, program_type: prog, location_type: lok, class_type: kel, paket_id: paketId };
      if (hariSama) { row.tarif_id = hariSama.tarif_id; ubah(ctx, 'Tarif_Honor', [row]); } else { row.tarif_id = idBaru(ctx, 'Tarif_Honor'); tambah(ctx, 'Tarif_Honor', [row]); }
      berubah.push(label + ': ' + (nilaiLama == null ? '-' : nilaiLama) + ' → ' + tarif + ' mulai ' + mulai);
    });
    if (berubah.length) audit(ctx, 'TARIF', 'Tarif_Honor', '', berubah.join('; '));
    return { berubah: berubah.length };
  }
  function svcAturanSimpan(ctx, d) {
    var a = d.aturan || {}, f = {}, lama = aturan(ctx), baru = {};
    baru.sisa_sesi_perpanjangan = a.sisa_sesi_perpanjangan === 'dibawa' ? 'dibawa' : 'hangus';
    baru.maks_sesi_dibawa = Math.max(0, Math.min(50, Math.round(num(a.maks_sesi_dibawa))));
    if (baru.sisa_sesi_perpanjangan === 'dibawa' && baru.maks_sesi_dibawa < 1) f.maks_sesi_dibawa = 'Minimal 1 sesi';
    baru.masa_berlaku_hari = a.masa_berlaku_hari === undefined ? num(lama.masa_berlaku_hari) : Math.max(0, Math.min(730, Math.round(num(a.masa_berlaku_hari))));
    baru.status_dihitung = (Array.isArray(a.status_dihitung) ? a.status_dihitung : []).filter(function (x) { return STATUS_HADIR.indexOf(x) >= 0; });
    if (!baru.status_dihitung.length) f.status_dihitung = 'Pilih minimal satu status';
    baru.absensi_paket_habis = 'tolak';
    /* Bonus target sesi bulanan: tingkatan tidak boleh tumpang tindih */
    var tier = (Array.isArray(a.bonus_target) ? a.bonus_target : lama.bonus_target || []).map(function (t) { return { min: Math.max(1, Math.round(num(t.min))), maks: Math.max(0, Math.round(num(t.maks))), bonus: Math.max(0, rp(t.bonus)) }; })
      .filter(function (t) { return t.bonus > 0; }).sort(function (x, y) { return x.min - y.min; }).slice(0, 6);
    tier.forEach(function (t, i) {
      if (t.maks && t.maks < t.min) f['bonus_' + i] = 'Batas atas lebih kecil dari batas bawah';
      var lanjut = tier[i + 1]; if (lanjut && (!t.maks || t.maks >= lanjut.min)) f['bonus_' + i] = 'Tumpang tindih dengan tingkatan berikutnya';
    });
    baru.bonus_target = tier;
    if (Object.keys(f).length) throw Gagal('Periksa kembali Aturan Bisnis.', 'VALIDATION', f);
    var m = peta(ctx, 'Aturan_Bisnis'), v = (lama.versi || 0) + 1;
    Object.keys(baru).forEach(function (k) { var row = { key: k, value: JSON.stringify(baru[k]), versi: v, updated_by: oleh(ctx), updated_at: kini(ctx) }; if (m[k]) ubah(ctx, 'Aturan_Bisnis', [row]); else tambah(ctx, 'Aturan_Bisnis', [row]); });
    delete lama.versi; audit(ctx, 'ATURAN_BISNIS', 'Aturan_Bisnis v' + v, lama, baru);
    baru.versi = v; return { aturan: baru };
  }

  /* ---------- 8b. Katalog operasional klien (v1.3): hanya MENAMBAH yang belum ada ---------- */
  function kunciPaket(p) { var k = klasPaket(p); return [k.program, k.lokasi, k.kelas, k.sesi].join('|'); }
  /* Rencana katalog v1.4: TAMBAH yang belum ada + UBAH yang aman (nama kolam bawaan v1.3, tarif HV Baby/Hydro bawaan v1.3) */
  function rencanaKatalog(ctx) {
    var r = { wilayah: [], kolam: [], paket: [], harga: [], tarif: [], ubah: [], petaPaket: {} };
    var wilAda = {}; semua(ctx, 'Wilayah').forEach(function (w) { wilAda[w.wilayah_id] = 1; wilAda['n:' + s(w.nama).toLowerCase()] = w.wilayah_id; });
    WILAYAH_BAWAAN.forEach(function (w) { if (!wilAda[w[0]] && !wilAda['n:' + w[1].toLowerCase()]) r.wilayah.push({ wilayah_id: w[0], nama: w[1], urutan: w[2], aktif: 'Y', kode: KODE_KOTA[w[0]] || '' }); });
    function idWil(id) { var nm = WILAYAH_BAWAAN.filter(function (w) { return w[0] === id; })[0]; return wilAda[id] ? id : (nm && wilAda['n:' + nm[1].toLowerCase()]) || id; }
    var kolAda = {}; semua(ctx, 'Kolam').forEach(function (k) { kolAda[k.kolam_id] = k; kolAda['n:' + s(k.nama_resmi).toLowerCase()] = k; });
    KATALOG.kolam.forEach(function (k) {
      var ada = kolAda[k[0]] || kolAda['n:' + k[1].toLowerCase()] || (k[6] && kolAda['n:' + k[6].toLowerCase()]);
      if (!ada) { r.kolam.push({ kolam_id: kolAda[k[0]] ? idBaru(ctx, 'Kolam') : k[0], nama_resmi: k[1], singkatan: k[2], alamat: '', aktif: 'Y', wilayah_id: idWil(k[3]), tier: k[4], tipe_air: '', tipe_lokasi: k[5] }); return; }
      if (k[6] && s(ada.nama_resmi) === k[6] && k[6] !== k[1]) r.ubah.push({ tabel: 'Kolam', id: ada.kolam_id, kolom: { nama_resmi: k[1], singkatan: k[2] }, label: 'Ganti nama kolam: ' + k[6] + ' → ' + k[1] });
    });
    var pakAda = {}; aktif(semua(ctx, 'Paket')).forEach(function (p) { var kk = kunciPaket(p); if (!pakAda[kk]) pakAda[kk] = p.paket_id; });
    var urutan = semua(ctx, 'Paket').length;
    KATALOG.paket.forEach(function (x) {
      var calon = { program_type: x[2], lokasi: x[3], class_type: x[4], jumlah_sesi: x[5] }, kk = kunciPaket(calon);
      if (pakAda[kk]) { r.petaPaket[x[0]] = pakAda[kk]; return; }
      var id = cari(ctx, 'Paket', 'PK-' + x[0]) ? idBaru(ctx, 'Paket') : 'PK-' + x[0]; r.petaPaket[x[0]] = id; pakAda[kk] = id;
      r.paket.push({ paket_id: id, nama: x[1], jenis: '', lokasi: x[3], jumlah_sesi: x[5], peserta_termasuk: x[6], maks_peserta: x[7], durasi_menit: 60, urutan: ++urutan, aktif: 'Y', masa_berlaku_hari: x[8], program_type: x[2], class_type: x[4] });
    });
    var hargaAda = {}; semua(ctx, 'Harga_Paket').forEach(function (h) { if (s(h.wilayah_id)) hargaAda[h.paket_id + '|' + h.wilayah_id + '|' + s(h.tier)] = 1; });
    KATALOG.harga.forEach(function (h) { var pid = r.petaPaket[h[0]], w = idWil(h[1]), kk = pid + '|' + w + '|' + h[2]; if (pid && !hargaAda[kk]) { hargaAda[kk] = 1; r.harga.push({ paket_id: pid, wilayah_id: w, tier: h[2], harga: h[3], mode: h[4] }); } });
    /* matriks honor: sel yang belum punya baris kota sendiri ditambah; nilai bawaan v1.3 yang belum diubah Owner diperbarui */
    var tarifKota = {}; semua(ctx, 'Tarif_Honor').forEach(function (t) { if (t.aktif === 'T' || t.coach_id || s(t.paket_id) || !s(t.wilayah_id)) return; var k = klasTarif(t); if (k) { var kk = k.program + '|' + k.lokasi + '|' + s(k.kelas) + '|' + t.wilayah_id; if (!tarifKota[kk] || t.berlaku_mulai > tarifKota[kk].berlaku_mulai) tarifKota[kk] = t; } });
    var adaKelas = function (prog, lok, w) { return Object.keys(tarifKota).some(function (k) { var a = k.split('|'); return a[0] === prog && a[1] === lok && a[3] === w; }); };
    KATALOG.tarif.forEach(function (t) { [['WL-BDG', t[3]], ['WL-JKT', t[4]]].forEach(function (x) {
      var w = idWil(x[0]), kk = t[0] + '|' + t[1] + '|' + t[2] + '|' + w;
      if (!tarifKota[kk] && !(t[2] === '' && adaKelas(t[0], t[1], w))) r.tarif.push({ program_type: t[0], location_type: t[1], class_type: t[2], wilayah_id: w, tarif: x[1] });
    }); });
    KATALOG.tarifLama.forEach(function (t) { [['WL-BDG', t[2], 0], ['WL-JKT', t[3], 1]].forEach(function (x) {
      var w = idWil(x[0]), cur = tarifKota[t[0] + '|' + t[1] + '||' + w], baru = KATALOG.tarif.filter(function (y) { return y[0] === t[0] && y[1] === t[1]; })[0];
      if (cur && num(cur.tarif) === x[1] && baru) r.ubah.push({ tabel: 'Tarif_Honor', tarif: { program_type: t[0], location_type: t[1], class_type: '', wilayah_id: w, tarif: baru[3 + x[2]] }, label: 'Honor ' + (t[0] === 'baby_swim' ? 'Baby Swim' : 'Hydrotherapy') + ' Home Visit ' + namaWilayah(ctx, w) + ': ' + rupiah(x[1]) + ' → ' + rupiah(baru[3 + x[2]]) });
    }); });
    return r;
  }
  function statusKatalog(ctx) { var r = rencanaKatalog(ctx); return { wilayah: r.wilayah.length, kolam: r.kolam.length, paket: r.paket.length, harga: r.harga.length, tarif: r.tarif.length, ubah: r.ubah.length, lengkap: !(r.wilayah.length + r.kolam.length + r.paket.length + r.harga.length + r.tarif.length + r.ubah.length) }; }
  function terapkanKatalog(ctx, mulai) {
    var r = rencanaKatalog(ctx), waktu = kini(ctx);
    tambah(ctx, 'Wilayah', r.wilayah);
    tambah(ctx, 'Kolam', r.kolam);
    r.paket.forEach(function (p) { p.jenis = jenisDariKlas(ctx, p.program_type, p.class_type); });
    tambah(ctx, 'Paket', r.paket);
    var jenis = atur(ctx, 'jenis_paket'), jb = unik(jenis.concat(r.paket.map(function (p) { return p.jenis; })));
    if (jb.length !== jenis.length) setAtur(ctx, 'jenis_paket', jb);
    tambah(ctx, 'Harga_Paket', r.harga.map(function (h) { return { harga_id: idBaru(ctx, 'Harga_Paket'), paket_id: h.paket_id, harga: h.harga, biaya_tambahan_per_peserta: 0, berlaku_mulai: mulai, updated_by: oleh(ctx), updated_at: waktu, wilayah_id: h.wilayah_id, tier: h.tier, mode: h.mode }; }));
    var barisTarif = r.tarif.concat(r.ubah.filter(function (u) { return u.tabel === 'Tarif_Honor'; }).map(function (u) { return u.tarif; }));
    tambah(ctx, 'Tarif_Honor', barisTarif.map(function (t) { return { tarif_id: idBaru(ctx, 'Tarif_Honor'), kategori_sesi: (t.location_type === 'home_visit' ? 'HV ' : '') + jenisDariKlas(ctx, t.program_type, t.class_type || 'privat'), coach_id: '', tarif: t.tarif, berlaku_mulai: mulai, aktif: 'Y', updated_by: oleh(ctx), updated_at: waktu, wilayah_id: t.wilayah_id, program_type: t.program_type, location_type: t.location_type, class_type: t.class_type, paket_id: '' }; }));
    r.ubah.filter(function (u) { return u.tabel === 'Kolam'; }).forEach(function (u) { var o = salin(u.kolom); o.kolam_id = u.id; ubah(ctx, 'Kolam', [o]); });
    return { wilayah: r.wilayah.length, kolam: r.kolam.length, paket: r.paket.length, harga: r.harga.length, tarif: r.tarif.length, ubah: r.ubah.length };
  }
  function svcKatalog(ctx, d) {
    if (d.pratinjau) { var r = rencanaKatalog(ctx); return { pratinjau: true, wilayah: r.wilayah, kolam: r.kolam.map(function (k) { return k.nama_resmi; }), paket: r.paket.map(function (p) { return p.nama; }), harga: r.harga.length, tarif: r.tarif.length, ubah: r.ubah.map(function (u) { return u.label; }) }; }
    var mulai = tglValid(d.berlaku_mulai) ? d.berlaku_mulai : ctx.hariIni, h = terapkanKatalog(ctx, mulai);
    audit(ctx, 'KATALOG_V14', 'Katalog klien', '', h);
    if (h.paket || h.ubah) { naikkanPublik(ctx); picuSinkron(ctx, 'Katalog paket v1.4'); }
    return h;
  }

  function svcHakAmbil(ctx) {
    var m = matriks(ctx), rows = semua(ctx, 'Hak_Akses');
    return { katalog: IZIN, matriks: m, versi: atur(ctx, 'hak_akses_versi'), intiOwner: INTI_OWNER, terakhir: rows.length ? urut(rows, function (r) { return r.updated_at; }, true)[0].updated_at : '',
      jumlahAdmin: semua(ctx, 'Pengguna').filter(function (u) { return u.peran === 'admin' && u.aktif !== 'T'; }).length };
  }
  function tulisMatriks(ctx, m, alasan) {
    var lama = matriks(ctx), v = num(atur(ctx, 'hak_akses_versi')) + 1, rows = [], beda = [];
    IZIN.forEach(function (i) { i.boleh.forEach(function (p) {
      var on = !!(m[p] || {})[i.k];
      if (!!lama[p][i.k] !== on) beda.push(NAMA_PERAN[p] + ' · ' + i.k + ': ' + (on ? 'ON' : 'OFF'));
      rows.push({ kunci: p + ':' + i.k, peran: p, izin: i.k, aktif: on ? 'Y' : 'T', versi: v, updated_by: oleh(ctx), updated_at: kini(ctx) });
    }); });
    ganti(ctx, 'Hak_Akses', rows); setAtur(ctx, 'hak_akses_versi', v); ctx._matriks = null;
    audit(ctx, 'HAK_AKSES', 'Matriks v' + v, alasan || '', beda.join('; ') || 'tanpa perubahan');
    return { versi: v, perubahan: beda };
  }
  function svcHakSimpan(ctx, d) {
    var m = salin(matriks(ctx));
    (d.perubahan || []).forEach(function (c) {
      var i = IZIN_PETA[c.izin];
      if (!i) throw Gagal('Izin tidak dikenal: ' + c.izin, 'FORBIDDEN');
      if (!m[c.peran]) throw Gagal('Peran tidak dapat diatur: ' + c.peran, 'FORBIDDEN');
      if (i.boleh.indexOf(c.peran) < 0) throw Gagal('Izin "' + c.izin + '" tidak dapat diberikan ke ' + NAMA_PERAN[c.peran] + ' (batas peran).', 'FORBIDDEN');
      if (c.aktif) m[c.peran][c.izin] = true; else delete m[c.peran][c.izin];
    });
    var r = tulisMatriks(ctx, m); r.matriks = matriks(ctx); return r;
  }
  function svcHakReset(ctx) { var m = { admin: {}, pelatih: {}, ortu: {} }; IZIN.forEach(function (i) { i.bawaan.forEach(function (p) { m[p][i.k] = true; }); }); var r = tulisMatriks(ctx, m, 'Kembalikan ke bawaan'); r.matriks = matriks(ctx); return r; }

  function bolehKelolaAkun(ctx, peran) { if (ctx.me.peran === 'owner') return true; return punya(ctx, 'akun.kelola') && (peran === 'pelatih' || peran === 'ortu'); }
  function svcAkunList(ctx) {
    if (ctx.me.peran !== 'owner' && !punya(ctx, 'akun.kelola')) throw Gagal('Tidak diizinkan.', 'FORBIDDEN');
    var sw = peta(ctx, 'Siswa'), co = peta(ctx, 'Pelatih');
    return { akun: semua(ctx, 'Pengguna').filter(function (u) { return bolehKelolaAkun(ctx, u.peran); }).map(function (u) {
      return { user_id: u.user_id, nama: u.nama, peran: u.peran, username: u.username, coach_id: u.coach_id, nama_pelatih: co[u.coach_id] ? co[u.coach_id].nama : '',
        anak: s(u.siswa_ids).split(',').filter(Boolean).map(function (id) { return sw[id] ? { siswa_id: id, nama: sw[id].nama, kode_akses: sw[id].kode_akses } : null; }).filter(Boolean),
        kontak: u.kontak, email: u.email, aktif: u.aktif, login_terakhir: u.login_terakhir, terkunci: msDariWaktu(u.kunci_hingga) > ctx.now, foto_url: u.foto_url || '' };
    }), pelatih: aktif(semua(ctx, 'Pelatih')).map(function (c) { return { coach_id: c.coach_id, nama: c.nama }; }), bolehAdmin: ctx.me.peran === 'owner' };
  }
  function svcAkunSimpan(ctx, d) {
    var lama = d.user_id ? wajibAda(ctx, 'Pengguna', d.user_id, 'Akun') : null, peran = lama && d.peran === undefined ? lama.peran : d.peran;
    if (['owner', 'admin', 'pelatih'].indexOf(peran) < 0) throw Gagal('Peran tidak valid. Akun orang tua dibuat otomatis saat verifikasi pendaftaran.');
    if (!bolehKelolaAkun(ctx, peran) || (lama && !bolehKelolaAkun(ctx, lama.peran))) throw Gagal('Mengelola akun ' + NAMA_PERAN[peran] + ' hanya bisa dilakukan Owner.', 'FORBIDDEN');
    if (lama && lama.user_id === ctx.me.user_id && (peran !== lama.peran || d.aktif === 'T')) throw Gagal('Anda tidak dapat menurunkan peran atau menonaktifkan akun sendiri.');
    var f = {}, nama = s(d.nama).slice(0, 80), un = s(d.username).toLowerCase();
    if (!nama) f.nama = 'Wajib'; if (!/^[a-z0-9._-]{3,30}$/.test(un)) f.username = '3–30 huruf kecil/angka/titik';
    if (semua(ctx, 'Pengguna').some(function (u) { return s(u.username).toLowerCase() === un && (!lama || u.user_id !== lama.user_id); })) f.username = 'Sudah dipakai';
    if (peran === 'pelatih') { if (!d.coach_id || !cari(ctx, 'Pelatih', d.coach_id)) f.coach_id = 'Pilih data pelatih'; }
    if (d.email && !emailValid(d.email)) f.email = 'Email tidak valid';
    if (Object.keys(f).length) throw Gagal('Periksa kembali isian akun.', 'VALIDATION', f);
    var row = { nama: nama, peran: peran, username: un, coach_id: peran === 'pelatih' ? d.coach_id : '', kontak: d.kontak ? hp08(d.kontak) : '', email: s(d.email), aktif: d.aktif === 'T' ? 'T' : 'Y' }, sandi = null;
    if (lama) {
      row.user_id = lama.user_id;
      if (lama.peran !== peran || lama.aktif !== row.aktif || lama.username !== un) row.versi_token = num(lama.versi_token) + 1;
      ubah(ctx, 'Pengguna', [row]);
    } else {
      sandi = sandiAcak(ctx); var salt = ctx.env.acak(16);
      row.user_id = idBaru(ctx, 'Pengguna'); row.salt = salt; row.hash_sandi = hashRahasia(ctx, sandi, salt); row.versi_token = 1; row.gagal_login = 0; row.siswa_ids = ''; row.dibuat_at = kini(ctx);
      tambah(ctx, 'Pengguna', [row]);
    }
    audit(ctx, lama ? 'AKUN_UBAH' : 'AKUN_TAMBAH', 'Pengguna:' + row.user_id, lama ? { peran: lama.peran, aktif: lama.aktif, username: lama.username } : '', { peran: peran, aktif: row.aktif, username: un });
    return { user_id: row.user_id, sandi_awal: sandi };
  }
  function svcAkunReset(ctx, d) {
    var u = wajibAda(ctx, 'Pengguna', d.user_id, 'Akun');
    if (!bolehKelolaAkun(ctx, u.peran)) throw Gagal('Tidak diizinkan.', 'FORBIDDEN');
    var baru = u.peran === 'ortu' ? pinAcak(ctx) : sandiAcak(ctx), salt = ctx.env.acak(16);
    ubah(ctx, 'Pengguna', [{ user_id: u.user_id, salt: salt, hash_sandi: hashRahasia(ctx, baru, salt), versi_token: num(u.versi_token) + 1, gagal_login: 0, kunci_hingga: '' }]);
    audit(ctx, u.peran === 'ortu' ? 'RESET_PIN' : 'RESET_SANDI', 'Pengguna:' + u.user_id, '', '');
    var anak = s(u.siswa_ids).split(',').filter(Boolean).map(function (id) { var x = cari(ctx, 'Siswa', id); return x ? x.kode_akses : ''; }).filter(Boolean);
    return { user_id: u.user_id, peran: u.peran, rahasia: baru, kode_akses: anak, kontak: u.kontak, nama: u.nama };
  }
  /* Foto profil (opsional): sendiri (bila saklar peran aktif) atau dikelola Owner/Admin lewat Akun Pengguna.
     Browser sudah mengompres ke maks. 400×400 JPEG; server tetap membatasi tipe & ukuran. */
  function svcAkunFoto(ctx, d) {
    var target = d.user_id && d.user_id !== ctx.me.user_id ? wajibAda(ctx, 'Pengguna', d.user_id, 'Akun') : cari(ctx, 'Pengguna', ctx.me.user_id);
    if (!target) throw Gagal('Akun tidak ditemukan.');
    if (target.user_id === ctx.me.user_id) { if (!fotoBoleh(ctx)) throw Gagal('Unggah foto profil sedang dinonaktifkan untuk peran Anda. Hubungi Admin.', 'FORBIDDEN'); }
    else if (!(ctx.me.peran === 'owner' || ctx.me.peran === 'admin') || !bolehKelolaAkun(ctx, target.peran)) throw Gagal('Tidak diizinkan mengubah foto akun ini.', 'FORBIDDEN');
    var row = { user_id: target.user_id };
    if (d.hapus) { row.foto_url = ''; row.foto_id = ''; }
    else {
      var b = d.berkas || {}, mime = s(b.mime).toLowerCase();
      if (['image/jpeg', 'image/png', 'image/webp'].indexOf(mime) < 0) throw Gagal('Format foto harus JPG, PNG, atau WEBP.', 'VALIDATION', { foto: 'JPG/PNG/WEBP' });
      if (Math.floor(String(b.base64 || '').length * 3 / 4) > 2 * 1024 * 1024) throw Gagal('Ukuran foto maksimal 2 MB.', 'VALIDATION', { foto: 'Maks 2 MB' });
      var f = ctx.env.simpanBerkas({ nama: 'foto-' + target.user_id + '-' + ctx.env.acak(4) + '.' + (mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg'), mime: mime, base64: b.base64, folder: 'FotoProfil', publik: true, lebar: 400 });
      row.foto_url = f.url; row.foto_id = f.id;
    }
    /* foto lama dibuang ke Sampah Drive agar folder FotoProfil tidak menumpuk (gagal = diabaikan) */
    if (s(target.foto_id) && s(target.foto_id) !== row.foto_id && ctx.env.buangBerkas) { try { ctx.env.buangBerkas(s(target.foto_id)); } catch (e) { } }
    ubah(ctx, 'Pengguna', [row]);
    audit(ctx, d.hapus ? 'FOTO_HAPUS' : 'FOTO_UBAH', 'Pengguna:' + target.user_id, '', '');
    return { user_id: target.user_id, foto_url: row.foto_url, me: target.user_id === ctx.me.user_id ? profil(cari(ctx, 'Pengguna', target.user_id)) : null };
  }
  function svcLogList(ctx, d) {
    var q = s(d.q).toLowerCase(), aksi = s(d.aksi), rows = semua(ctx, 'Log_Audit', { ekor: 3000 });
    rows = urut(rows, function (r) { return r.waktu + r.log_id; }, true).filter(function (r) {
      if (aksi && r.aksi !== aksi) return false;
      return !q || (r.aksi + ' ' + r.objek + ' ' + r.nilai_lama + ' ' + r.nilai_baru + ' ' + namaPengguna(ctx, r.user_id)).toLowerCase().indexOf(q) >= 0;
    });
    var hal = Math.max(1, num(d.halaman) || 1), per = 50;
    return { total: rows.length, halaman: hal, per: per, aksiList: unik(semua(ctx, 'Log_Audit', { ekor: 3000 }).map(function (r) { return r.aksi; })).sort(),
      rows: rows.slice((hal - 1) * per, hal * per).map(function (r) { var o = salin(r); o.nama = namaPengguna(ctx, r.user_id); return o; }) };
  }

  /* ---------- 9. Siswa, paket aktif, pendaftaran ---------- */
  function pesertaPeta(ctx) {
    if (ctx._pp && ctx._ppV === ctx._peta.Paket_Peserta) return ctx._pp;
    var m = {}, bySiswa = {};
    semua(ctx, 'Paket_Peserta').forEach(function (r) { if (r.aktif === 'T') return; (m[r.enr_id] = m[r.enr_id] || []).push(r.siswa_id); (bySiswa[r.siswa_id] = bySiswa[r.siswa_id] || []).push(r.enr_id); });
    ctx._pp = { enr: m, siswa: bySiswa }; ctx._ppV = peta(ctx, 'Paket_Peserta');
    return ctx._pp;
  }
  function pesertaDari(ctx, enrId) { var sw = peta(ctx, 'Siswa'); return (pesertaPeta(ctx).enr[enrId] || []).map(function (id) { return sw[id]; }).filter(Boolean); }
  function statusEfektif(ctx, e) {
    if (e.status === 'Aktif' && e.tgl_kedaluwarsa && e.tgl_kedaluwarsa < ctx.hariIni) return { status: 'HABIS', alasan: 'kedaluwarsa' };
    return { status: e.status, alasan: e.alasan_habis };
  }
  /* Usia: dari tanggal lahir; bila belum ada, dari usia tahun+bulan yang dicatat Admin (bertambah seiring waktu) */
  function usiaSiswa(ctx, sw) {
    if (!sw) return { tahun: null, bulan: null, teks: '', perkiraan: false };
    if (tglValid(sw.tgl_lahir)) {
      var a = sw.tgl_lahir.split('-').map(Number), b = ctx.hariIni.split('-').map(Number), bl = (b[0] - a[0]) * 12 + (b[1] - a[1]) - (b[2] < a[2] ? 1 : 0);
      return { tahun: Math.floor(bl / 12), bulan: bl % 12, teks: Math.floor(bl / 12) + ' th ' + (bl % 12) + ' bln', perkiraan: false };
    }
    if (s(sw.usia_tahun) === '' && s(sw.usia_bulan) === '') return { tahun: null, bulan: null, teks: '', perkiraan: false };
    var tot = num(sw.usia_tahun) * 12 + num(sw.usia_bulan), sejak = tglValid(sw.usia_dicatat) ? sw.usia_dicatat : ctx.hariIni;
    var x = sejak.split('-').map(Number), y = ctx.hariIni.split('-').map(Number); tot += Math.max(0, (y[0] - x[0]) * 12 + (y[1] - x[1]) - (y[2] < x[2] ? 1 : 0));
    return { tahun: Math.floor(tot / 12), bulan: tot % 12, teks: Math.floor(tot / 12) + ' th ' + (tot % 12) + ' bln', perkiraan: true };
  }
  function infoKesehatan(sw) { return { riwayat_penyakit: s(sw.riwayat_penyakit), takut_air: s(sw.takut_air), alergi_dingin: s(sw.alergi_dingin), pernah_les: s(sw.pernah_les), catatan: s(sw.catatan) }; }
  function ringkasEnr(ctx, e) {
    if (!e) return null;
    var p = cari(ctx, 'Paket', e.paket_id) || {}, c = cari(ctx, 'Pelatih', e.coach_id) || {}, k = cari(ctx, 'Kolam', e.kolam_id) || {}, st = statusEfektif(ctx, e), wid = s(e.wilayah_id) || s(k.wilayah_id);
    var total = num(e.sesi_total), pakai = num(e.sesi_terpakai);
    return {
      enr_id: e.enr_id, paket_id: e.paket_id, paket: p.nama || '-', jenis: p.jenis || '', lokasi: p.lokasi || '', kategori: kategoriSesi(p),
      coach_id: e.coach_id, pelatih: c.nama || '-', kolam_id: e.kolam_id, kolam: k.nama_resmi || '-', kolam_singkat: k.singkatan || '', tipe_air: k.tipe_air || '', wilayah_id: wid, wilayah: wid ? namaWilayah(ctx, wid) : '', jam: e.jam,
      masa_berlaku_hari: num(p.masa_berlaku_hari),
      tgl_mulai: e.tgl_mulai, tgl_kedaluwarsa: e.tgl_kedaluwarsa, tipe: e.tipe, induk_enr_id: e.induk_enr_id, sesi_bawaan: num(e.sesi_bawaan),
      sesi_total: total, sesi_terpakai: pakai, sisa: Math.max(0, total - pakai), sesi_lebih: num(e.sesi_lebih), status: st.status, alasan_habis: st.alasan,
      habis_at: e.habis_at, hari_habis: st.status === 'HABIS' && e.habis_at ? selisihHari(String(e.habis_at).slice(0, 10), ctx.hariIni) : (st.alasan === 'kedaluwarsa' ? selisihHari(e.tgl_kedaluwarsa, ctx.hariIni) : 0),
      aturan: jsonAman(e.aturan_json, {}), peserta: pesertaDari(ctx, e.enr_id).map(function (x) { return { siswa_id: x.siswa_id, nama: x.nama, kategori: x.kategori, usia: usiaSiswa(ctx, x).teks, kesehatan: infoKesehatan(x) }; })
    };
  }
  function enrTerbaruSiswa(ctx, siswaId) {
    var ids = pesertaPeta(ctx).siswa[siswaId] || [], pe = peta(ctx, 'Paket_Aktif');
    var list = ids.map(function (i) { return pe[i]; }).filter(Boolean);
    var hidup = list.filter(function (e) { return e.status !== 'Selesai'; });
    return urut(hidup.length ? hidup : list, function (e) { return e.dibuat_at + e.enr_id; }, true)[0] || null;
  }
  function siswaTerlihat(ctx) {
    var me = ctx.me;
    if (me.peran === 'owner' || me.peran === 'admin') return null; // semua
    var set = {};
    if (me.peran === 'ortu') me.siswa_ids.forEach(function (id) { set[id] = 1; });
    if (me.peran === 'pelatih') semua(ctx, 'Paket_Aktif').forEach(function (e) { if (e.coach_id === me.coach_id && e.status !== 'Selesai') (pesertaPeta(ctx).enr[e.enr_id] || []).forEach(function (id) { set[id] = 1; }); });
    return set;
  }
  function wajibLihatSiswa(ctx, siswaId) { var set = siswaTerlihat(ctx); if (set && !set[siswaId]) throw Gagal('Data siswa ini di luar akses Anda.', 'FORBIDDEN'); }
  function wajibEnrSendiri(ctx, e) {
    if (ctx.me.peran === 'pelatih' && e.coach_id !== ctx.me.coach_id) throw Gagal('Paket ini bukan milik sesi Anda.', 'FORBIDDEN');
    if (ctx.me.peran === 'ortu' && !(pesertaPeta(ctx).enr[e.enr_id] || []).some(function (id) { return ctx.me.siswa_ids.indexOf(id) >= 0; })) throw Gagal('Data ini di luar akses Anda.', 'FORBIDDEN');
  }

  function kategoriKasId(ctx, nama, tipe) {
    var k = semua(ctx, 'Kategori_Kas').filter(function (r) { return r.nama === nama; })[0];
    if (k) return k.kategori_id;
    var row = { kategori_id: idBaru(ctx, 'Kategori_Kas'), nama: nama, tipe: tipe || 'Pemasukan', aktif: 'Y', sistem: 'Y' };
    tambah(ctx, 'Kategori_Kas', [row]); return row.kategori_id;
  }
  function kodeAksesBaru(ctx) {
    var ada = {}; semua(ctx, 'Siswa').forEach(function (r) { ada[s(r.kode_akses).toUpperCase()] = 1; });
    for (var i = 0; i < 50; i++) { var d = ctx.env.acak(8).replace(/\D/g, ''); if (d.length < 4) continue; var k = 'SA-' + d.slice(0, 4); if (!ada[k]) return k; }
    return 'SA-' + ctx.env.acak(6).toUpperCase();
  }
  function akunOrtu(ctx, kontak, namaOrtu, email, siswaIds) {
    var hp = hp08(kontak), u = hp ? semua(ctx, 'Pengguna').filter(function (r) { return r.peran === 'ortu' && hp08(r.kontak) === hp; })[0] : null;
    if (u) {
      var ids = unik(s(u.siswa_ids).split(',').filter(Boolean).concat(siswaIds));
      ubah(ctx, 'Pengguna', [{ user_id: u.user_id, siswa_ids: ids.join(','), email: u.email || s(email) }]);
      return { user_id: u.user_id, pin: null, baru: false };
    }
    var pin = pinAcak(ctx), salt = ctx.env.acak(16), id = idBaru(ctx, 'Pengguna');
    tambah(ctx, 'Pengguna', [{ user_id: id, nama: s(namaOrtu) || 'Orang Tua', peran: 'ortu', username: 'ortu.' + ctx.env.acak(6).toLowerCase(), hash_sandi: hashRahasia(ctx, pin, salt), salt: salt, versi_token: 1, gagal_login: 0, kunci_hingga: '', coach_id: '', siswa_ids: siswaIds.join(','), kontak: hp, email: s(email), aktif: 'Y', login_terakhir: '', dibuat_at: kini(ctx) }]);
    return { user_id: id, pin: pin, baru: true };
  }
  function bulanTertutup(ctx, tgl) { return !!cari(ctx, 'Tutup_Bulan', bulanDari(tgl)); }
  function wajibBulanTerbuka(ctx, tgl, alasan) {
    if (!bulanTertutup(ctx, tgl)) return;
    if (ctx.me.peran !== 'owner') throw Gagal('Bulan ' + namaBulan(bulanDari(tgl)) + ' sudah ditutup. Perubahan hanya oleh Owner dengan alasan.', 'FORBIDDEN');
    if (s(alasan).length < 5) throw Gagal('Bulan sudah ditutup: alasan wajib diisi (min. 5 karakter).', 'VALIDATION', { alasan: 'Wajib diisi' });
  }

  /* Satu pintu pembuatan paket aktif: verifikasi pendaftaran, perpanjangan, atau input manual Admin */
  function buatPaketAktif(ctx, o) {
    var p = wajibAda(ctx, 'Paket', o.paket_id, 'Paket'), a = aturan(ctx), bawaan = 0, induk = o.induk || null;
    if (p.aktif === 'T') throw Gagal('Paket "' + p.nama + '" sudah nonaktif.');
    if (!o.siswa_ids.length) throw Gagal('Minimal satu peserta.');
    if (o.siswa_ids.length > (num(p.maks_peserta) || 1)) throw Gagal('Paket ' + p.nama + ' maksimal ' + (num(p.maks_peserta) || 1) + ' peserta.');
    if (o.coach_id) wajibAda(ctx, 'Pelatih', o.coach_id, 'Pelatih');
    var kolam = wajibAda(ctx, 'Kolam', o.kolam_id, 'Kolam');
    var mulai = tglValid(o.tgl_mulai) ? o.tgl_mulai : ctx.hariIni, masa = num(p.masa_berlaku_hari);   /* per paket (diatur Owner); 0 = tanpa batas */
    if (induk) {
      /* Lewat masa berlaku → sisa sesi hangus (tidak dibawa). Belum lewat → ikut Aturan Bisnis Owner. */
      var sisa = Math.max(0, num(induk.sesi_total) - num(induk.sesi_terpakai)), lewat = (induk.tgl_kedaluwarsa && induk.tgl_kedaluwarsa < ctx.hariIni) || induk.alasan_habis === 'kedaluwarsa';
      bawaan = a.sisa_sesi_perpanjangan === 'dibawa' && !lewat ? Math.min(sisa, num(a.maks_sesi_dibawa)) : 0;
      ubah(ctx, 'Paket_Aktif', [{ enr_id: induk.enr_id, status: 'Selesai', selesai_at: kini(ctx) }]);
    }
    var e = {
      enr_id: idBaru(ctx, 'Paket_Aktif'), paket_id: p.paket_id, coach_id: o.coach_id || '', kolam_id: o.kolam_id, jam: s(o.jam).slice(0, 40), tgl_mulai: mulai,
      tgl_kedaluwarsa: masa > 0 ? geserTgl(mulai, masa) : '', tipe: induk ? 'Perpanjangan' : (o.tipe || 'Pendaftaran'), induk_enr_id: induk ? induk.enr_id : '',
      sesi_bawaan: bawaan, sesi_total: num(p.jumlah_sesi) + bawaan, sesi_terpakai: 0, sesi_lebih: 0, status: 'Aktif', alasan_habis: '', habis_at: '',
      aturan_json: JSON.stringify({ sisa_sesi_perpanjangan: a.sisa_sesi_perpanjangan, maks_sesi_dibawa: a.maks_sesi_dibawa, masa_berlaku_hari: masa, versi: a.versi }),
      dibuat_oleh: oleh(ctx), dibuat_at: kini(ctx), selesai_at: '', wilayah_id: s(kolam.wilayah_id)
    };
    tambah(ctx, 'Paket_Aktif', [e]);
    tambah(ctx, 'Paket_Peserta', o.siswa_ids.map(function (id) { return { pp_id: e.enr_id + ':' + id, enr_id: e.enr_id, siswa_id: id, aktif: 'Y' }; }));
    if (induk) {   // jadwal paket lama pindah ke paket baru
      var jd = semua(ctx, 'Jadwal').filter(function (j) { return j.enr_id === induk.enr_id && j.aktif !== 'T'; });
      ubah(ctx, 'Jadwal', jd.map(function (j) { return { jadwal_id: j.jadwal_id, enr_id: e.enr_id, coach_id: e.coach_id || j.coach_id }; }));
    }
    var trx = [];
    if (o.catatKas !== false) {
      var namaP = o.nama_pembayar || pesertaDari(ctx, e.enr_id).map(function (x) { return x.nama; }).join(' & ');
      var kat = e.tipe === 'Perpanjangan' ? 'Perpanjangan' : (p.jenis === 'Trial' ? 'Trial' : 'Pendaftaran'), katId = kategoriKasId(ctx, kat, 'Pemasukan');
      var baris = function (nominal, nama, uraian, bukti, kid) { return { trx_id: idBaru(ctx, 'Transaksi') + (trx.length ? String.fromCharCode(65 + trx.length) : ''), tanggal: ctx.hariIni, tipe: 'Pemasukan', kategori_id: kid || katId, nama: nama, nominal: nominal, penjelasan: uraian, enr_id: e.enr_id, bukti_file_id: bukti || '', status: 'aktif', alasan_batal: '', dibuat_oleh: oleh(ctx), dibuat_at: kini(ctx), diubah_oleh: '', diubah_at: '' }; };
      if (o.pembayaran && o.pembayaran.length) {
        /* v1.3: satu transaksi per pembayaran yang sudah divalidasi (bukti per peserta / gabungan) */
        o.pembayaran.forEach(function (b) { trx.push(baris(num(b.nominal), b.nama || namaP, e.tipe + ' ' + p.nama + (b.untuk ? ' · ' + b.untuk : '') + (b.metode ? ' · via ' + b.metode : ''), b.bukti_file_id)); });
      } else {
        var tg = tagihanPaket(ctx, p, o.kolam_id, o.siswa_ids.length);
        if (tg.mode === 'lama') {
          trx.push(baris(tg.harga, namaP, e.tipe + ' ' + p.nama, o.bukti_file_id));
          var ekstra = Math.max(0, o.siswa_ids.length - (num(p.peserta_termasuk) || 1));
          if (ekstra && tg.biaya_tambahan) trx.push(baris(ekstra * tg.biaya_tambahan, namaP, 'Biaya tambahan ' + ekstra + ' peserta · ' + p.nama, '', kategoriKasId(ctx, 'Penambahan Biaya', 'Pemasukan')));
        } else trx.push(baris(tg.total, namaP, e.tipe + ' ' + p.nama + (tg.mode === 'per_peserta' && o.siswa_ids.length > 1 ? ' (' + o.siswa_ids.length + ' × ' + rupiah(tg.harga) + ')' : ''), o.bukti_file_id));
      }
      tambah(ctx, 'Transaksi', trx);
    }
    return { enr: e, trx: trx, sesi_bawaan: bawaan };
  }

  function svcSiswaList(ctx, d) {
    var set = siswaTerlihat(ctx), q = s(d.q).toLowerCase(), rows = [];
    semua(ctx, 'Siswa').forEach(function (sw) {
      if (set && !set[sw.siswa_id]) return;
      var e = ringkasEnr(ctx, enrTerbaruSiswa(ctx, sw.siswa_id)), st = sw.aktif === 'T' ? 'Nonaktif' : (e ? e.status : 'Tanpa paket');
      if (q && (sw.nama + ' ' + sw.kode_akses + ' ' + sw.nama_ortu + ' ' + sw.kontak_ortu).toLowerCase().indexOf(q) < 0) return;
      if (d.status && d.status !== st) return;
      if (d.kategori && sw.kategori !== d.kategori) return;
      if (d.kolam_id && (!e || e.kolam_id !== d.kolam_id)) return;
      if (d.coach_id && (!e || e.coach_id !== d.coach_id)) return;
      if (d.jenis && (!e || e.jenis !== d.jenis)) return;
      if (d.wilayah_id && (!e || e.wilayah_id !== d.wilayah_id)) return;
      var u = usiaSiswa(ctx, sw), o = { siswa_id: sw.siswa_id, nama: sw.nama, kategori: sw.kategori, usia: u.tahun, usia_teks: u.teks, usia_perkiraan: u.perkiraan, jenis_kelamin: sw.jenis_kelamin, status: st, paket: e, aktif: sw.aktif };
      if (ctx.me.peran !== 'pelatih') { o.kode_akses = sw.kode_akses; o.nama_ortu = sw.nama_ortu; o.kontak_ortu = sw.kontak_ortu; }
      rows.push(o);
    });
    rows = urut(rows, function (r) { return (r.status === 'HABIS' ? '0' : r.status === 'Aktif' ? '1' : '2') + r.nama.toLowerCase(); });
    var facet = { status: {}, kategori: {} }; rows.forEach(function (r) { facet.status[r.status] = (facet.status[r.status] || 0) + 1; facet.kategori[r.kategori] = (facet.kategori[r.kategori] || 0) + 1; });
    return { rows: rows, total: rows.length, facet: facet, wilayah: aktif(semua(ctx, 'Wilayah')).map(function (w) { return { wilayah_id: w.wilayah_id, nama: w.nama }; }), kolam: aktif(semua(ctx, 'Kolam')).map(function (k) { return { kolam_id: k.kolam_id, nama: k.nama_resmi, singkatan: k.singkatan, wilayah_id: s(k.wilayah_id), tipe_lokasi: k.tipe_lokasi || 'Kolam' }; }), pelatih: aktif(semua(ctx, 'Pelatih')).map(function (c) { return { coach_id: c.coach_id, nama: c.nama, jenis_kelamin: c.jenis_kelamin }; }), jenis: atur(ctx, 'jenis_paket') };
  }
  function riwayatEnr(ctx, enrId) {
    var ap = kelompok(semua(ctx, 'Absensi_Peserta'), function (r) { return r.absen_id; }), sw = peta(ctx, 'Siswa'), co = peta(ctx, 'Pelatih'), kl = peta(ctx, 'Kolam');
    return urut(semua(ctx, 'Absensi_Sesi').filter(function (a) { return a.enr_id === enrId && a.status_rekam !== 'dikoreksi'; }), function (a) { return a.tanggal + a.waktu_server; }, true).map(function (a) {
      return { absen_id: a.absen_id, pertemuan_ke: num(a.pertemuan_ke), tanggal: a.tanggal, pelatih: (co[a.coach_id] || {}).nama || '-', pengganti: s(a.pengganti), kolam: (kl[a.kolam_id] || {}).nama_resmi || '-', kategori: a.kategori_sesi, dihitung: a.dihitung === 'Y', sesi_lebih: a.sesi_lebih === 'Y', via_buka_kunci: a.via_buka_kunci === 'Y', catatan: a.catatan, catatan_latihan: s(a.catatan_latihan), waktu_server: a.waktu_server, koreksi: !!a.koreksi_dari,
        peserta: (ap[a.absen_id] || []).map(function (p) { return { siswa_id: p.siswa_id, nama: (sw[p.siswa_id] || {}).nama || p.siswa_id, status: p.status, catatan: s(p.catatan) }; }) };
    });
  }
  function svcSiswaDetail(ctx, d) {
    var sw = wajibAda(ctx, 'Siswa', d.siswa_id, 'Siswa'); wajibLihatSiswa(ctx, sw.siswa_id);
    var pe = peta(ctx, 'Paket_Aktif'), enrs = urut((pesertaPeta(ctx).siswa[sw.siswa_id] || []).map(function (i) { return pe[i]; }).filter(Boolean), function (e) { return e.dibuat_at; }, true);
    var u0 = usiaSiswa(ctx, sw), o = { siswa: salin(sw), usia: u0.tahun, usia_teks: u0.teks, usia_perkiraan: u0.perkiraan, kesehatan: infoKesehatan(sw), paket: enrs.map(function (e) { var r = ringkasEnr(ctx, e); r.riwayat = punya(ctx, 'absensi.riwayat') ? riwayatEnr(ctx, e.enr_id) : []; return r; }) };
    o.siswa.data_tambahan = jsonAman(sw.data_tambahan, {});
    if (ctx.me.peran === 'pelatih') { delete o.siswa.kontak_ortu; delete o.siswa.email_ortu; delete o.siswa.kode_akses; delete o.siswa.nama_ortu; }
    else {
      var u = semua(ctx, 'Pengguna').filter(function (x) { return x.peran === 'ortu' && (',' + x.siswa_ids + ',').indexOf(',' + sw.siswa_id + ',') >= 0; })[0];
      o.ortu = u ? { user_id: u.user_id, nama: u.nama, kontak: u.kontak, login_terakhir: u.login_terakhir, aktif: u.aktif } : null;
    }
    var cur = enrs.filter(function (e) { return e.status !== 'Selesai'; })[0];
    o.jadwal = cur ? jadwalEnr(ctx, cur.enr_id) : [];
    o.berikutnya = cur ? kejadianMendatang(ctx, cur.enr_id, 14).slice(0, 3) : [];   /* untuk pesan pengingat H-1 */
    o.nama_app = atur(ctx, 'identitas').nama_app;
    o.bisa = { kelola: punya(ctx, 'siswa.kelola'), akun: punya(ctx, 'akun.kelola'), link: punya(ctx, 'pendaftaran.link') };
    return o;
  }
  function jadwalEnr(ctx, enrId) {
    var co = peta(ctx, 'Pelatih'), kl = peta(ctx, 'Kolam');
    return urut(semua(ctx, 'Jadwal').filter(function (j) { return j.enr_id === enrId && j.aktif !== 'T'; }), function (j) { return num(j.hari) * 10000 + (j.jam_mulai ? menitDari(j.jam_mulai) : 9999); })
      .map(function (j) { return { jadwal_id: j.jadwal_id, hari: num(j.hari), nama_hari: NAMA_HARI[num(j.hari)], jam_mulai: j.jam_mulai, jam_selesai: j.jam_selesai, fleksibel: j.fleksibel === 'Y', pelatih: (co[j.coach_id] || {}).nama || '-', kolam: (kl[j.kolam_id] || {}).nama_resmi || '-', status_slot: j.status_slot }; });
  }
  function validasiSiswa(ctx, x) {
    var f = {}, o = {};
    o.nama = s(x.nama).slice(0, 80); if (o.nama.length < 2) f.nama = 'Wajib diisi';
    o.tgl_lahir = s(x.tgl_lahir); if (o.tgl_lahir && (!tglValid(o.tgl_lahir) || o.tgl_lahir > ctx.hariIni)) f.tgl_lahir = 'Tanggal tidak valid';
    /* v1.3: usia tahun + bulan bila tanggal lahir pasti belum ada (input/migrasi Admin) */
    if (!o.tgl_lahir && (s(x.usia_tahun) !== '' || s(x.usia_bulan) !== '')) {
      o.usia_tahun = Math.round(num(x.usia_tahun)); o.usia_bulan = Math.round(num(x.usia_bulan)); o.usia_dicatat = tglValid(x.usia_dicatat) ? x.usia_dicatat : ctx.hariIni;
      if (o.usia_tahun < 0 || o.usia_tahun > 99) f.usia_tahun = '0–99 tahun'; if (o.usia_bulan < 0 || o.usia_bulan > 11) f.usia_bulan = '0–11 bulan';
    } else if (o.tgl_lahir) { o.usia_tahun = ''; o.usia_bulan = ''; o.usia_dicatat = ''; }
    var u = o.tgl_lahir ? usia(o.tgl_lahir, ctx.hariIni) : (o.usia_tahun !== undefined && o.usia_tahun !== '' ? o.usia_tahun : null);
    o.kategori = ['Anak', 'Dewasa'].indexOf(x.kategori) >= 0 ? x.kategori : (u != null && u >= 15 ? 'Dewasa' : 'Anak');
    o.jenis_kelamin = ['Laki-laki', 'Perempuan'].indexOf(x.jenis_kelamin) >= 0 ? x.jenis_kelamin : '';
    if (x.riwayat_penyakit !== undefined) o.riwayat_penyakit = s(x.riwayat_penyakit).slice(0, 300);
    if (x.takut_air !== undefined) o.takut_air = TAKUT_AIR.indexOf(x.takut_air) >= 0 ? x.takut_air : '';
    if (x.alergi_dingin !== undefined) o.alergi_dingin = ['Ya', 'Tidak'].indexOf(x.alergi_dingin) >= 0 ? x.alergi_dingin : '';
    if (x.pernah_les !== undefined) o.pernah_les = ['Ya', 'Tidak'].indexOf(x.pernah_les) >= 0 ? x.pernah_les : '';
    return { o: o, f: f };
  }
  function svcSiswaSimpan(ctx, d) {
    var x = d.siswa || {}, lama = x.siswa_id ? wajibAda(ctx, 'Siswa', x.siswa_id, 'Siswa') : null, v = validasiSiswa(ctx, x), o = v.o, f = v.f;
    o.nama_ortu = s(x.nama_ortu).slice(0, 80); o.kontak_ortu = hp08(x.kontak_ortu); o.email_ortu = s(x.email_ortu); o.catatan = s(x.catatan).slice(0, 500);
    if (!o.kontak_ortu || !hpValid(o.kontak_ortu)) f.kontak_ortu = 'Nomor WhatsApp tidak valid';
    if (o.email_ortu && !emailValid(o.email_ortu)) f.email_ortu = 'Email tidak valid';
    if (Object.keys(f).length) throw Gagal('Periksa kembali data siswa.', 'VALIDATION', f);
    if (lama) { o.siswa_id = lama.siswa_id; if (x.aktif === 'T' || x.aktif === 'Y') o.aktif = x.aktif; if (o.usia_tahun !== undefined && o.usia_tahun !== '' && num(o.usia_tahun) === num(lama.usia_tahun) && num(o.usia_bulan) === num(lama.usia_bulan) && lama.usia_dicatat && !x.usia_dicatat) o.usia_dicatat = lama.usia_dicatat; ubah(ctx, 'Siswa', [o]); audit(ctx, 'SISWA_UBAH', 'Siswa:' + o.siswa_id, { nama: lama.nama, tgl_lahir: lama.tgl_lahir }, { nama: o.nama, tgl_lahir: o.tgl_lahir }); return { siswa_id: o.siswa_id }; }
    o.siswa_id = idBaru(ctx, 'Siswa'); o.kode_akses = kodeAksesBaru(ctx); o.aktif = 'Y'; o.dibuat_at = kini(ctx); o.data_tambahan = '{}';
    tambah(ctx, 'Siswa', [o]);
    var akun = akunOrtu(ctx, o.kontak_ortu, o.nama_ortu, o.email_ortu, [o.siswa_id]);
    audit(ctx, 'SISWA_TAMBAH', 'Siswa:' + o.siswa_id, '', { nama: o.nama });
    return { siswa_id: o.siswa_id, kode_akses: o.kode_akses, pin: akun.pin, kontak: o.kontak_ortu };
  }
  function svcPaketBuat(ctx, d) {
    var ids = (d.siswa_ids || []).filter(function (id) { return wajibAda(ctx, 'Siswa', id, 'Siswa'); });
    var induk = d.induk_enr_id ? wajibAda(ctx, 'Paket_Aktif', d.induk_enr_id, 'Paket lama') : null;
    if (!d.paket_id) throw Gagal('Pilih paket.', 'VALIDATION', { paket_id: 'Wajib' });
    if (!d.kolam_id) throw Gagal('Pilih kolam.', 'VALIDATION', { kolam_id: 'Wajib' });
    var r = buatPaketAktif(ctx, { paket_id: d.paket_id, siswa_ids: ids, coach_id: d.coach_id, kolam_id: d.kolam_id, jam: d.jam, tgl_mulai: d.tgl_mulai, induk: induk, catatKas: d.catat_kas !== false });
    if (d.jadwal && d.jadwal.hari) simpanJadwalBaris(ctx, { coach_id: r.enr.coach_id, hari: d.jadwal.hari, jam_mulai: d.jadwal.jam_mulai, jam_selesai: d.jadwal.jam_selesai, enr_id: r.enr.enr_id, kolam_id: r.enr.kolam_id, status_slot: 'Terisi' });
    r.trx.forEach(function (t) { audit(ctx, 'KAS_INPUT', 'Transaksi:' + t.trx_id, '', { nominal: t.nominal, penjelasan: t.penjelasan }); });
    return { enr: ringkasEnr(ctx, cari(ctx, 'Paket_Aktif', r.enr.enr_id)), trx: r.trx.length, sesi_bawaan: r.sesi_bawaan };
  }
  function svcPaketUbah(ctx, d) {
    var e = wajibAda(ctx, 'Paket_Aktif', d.enr_id, 'Paket'), o = { enr_id: e.enr_id };
    if (d.coach_id !== undefined) { if (d.coach_id) wajibAda(ctx, 'Pelatih', d.coach_id, 'Pelatih'); o.coach_id = d.coach_id; }
    if (d.kolam_id) { var kb = wajibAda(ctx, 'Kolam', d.kolam_id, 'Kolam'); o.kolam_id = d.kolam_id; o.wilayah_id = s(kb.wilayah_id); }
    if (d.jam !== undefined) o.jam = s(d.jam).slice(0, 40);
    ubah(ctx, 'Paket_Aktif', [o]);
    if (o.coach_id) ubah(ctx, 'Jadwal', semua(ctx, 'Jadwal').filter(function (j) { return j.enr_id === e.enr_id; }).map(function (j) { return { jadwal_id: j.jadwal_id, coach_id: o.coach_id }; }));
    audit(ctx, 'PAKET_UBAH', 'Paket_Aktif:' + e.enr_id, { coach_id: e.coach_id, kolam_id: e.kolam_id, jam: e.jam }, o);
    return { enr: ringkasEnr(ctx, cari(ctx, 'Paket_Aktif', e.enr_id)) };
  }
  /* v1.3: Admin mengubah jumlah & nama peserta paket berjalan (tambah siswa lama / siswa baru, lepas peserta) */
  function svcPaketPeserta(ctx, d) {
    var e = wajibAda(ctx, 'Paket_Aktif', d.enr_id, 'Paket'), p = wajibAda(ctx, 'Paket', e.paket_id, 'Paket');
    if (e.status === 'Selesai') throw Gagal('Paket sudah selesai.');
    var lama = pesertaDari(ctx, e.enr_id), contoh = lama[0] || {}, ids = [], baru = [];
    (d.siswa_ids || []).forEach(function (id) { if (ids.indexOf(id) < 0) { wajibAda(ctx, 'Siswa', id, 'Siswa'); ids.push(id); } });
    (d.baru || []).forEach(function (x, i) {
      var v = validasiSiswa(ctx, x); if (Object.keys(v.f).length) throw Gagal('Periksa data peserta baru ' + (i + 1) + '.', 'VALIDATION', v.f);
      var sw = v.o; sw.siswa_id = idBaru(ctx, 'Siswa') + (i ? i : ''); sw.kode_akses = kodeAksesBaru(ctx); sw.aktif = 'Y'; sw.dibuat_at = kini(ctx); sw.data_tambahan = '{}';
      sw.nama_ortu = s(x.nama_ortu) || contoh.nama_ortu || ''; sw.kontak_ortu = hp08(x.kontak_ortu) || contoh.kontak_ortu || ''; sw.email_ortu = s(x.email_ortu) || contoh.email_ortu || ''; sw.catatan = '';
      if (!hpValid(sw.kontak_ortu)) throw Gagal('Nomor WhatsApp orang tua peserta baru tidak valid.', 'VALIDATION', { kontak_ortu: 'Tidak valid' });
      tambah(ctx, 'Siswa', [sw]); akunOrtu(ctx, sw.kontak_ortu, sw.nama_ortu, sw.email_ortu, [sw.siswa_id]); ids.push(sw.siswa_id); baru.push({ nama: sw.nama, kode_akses: sw.kode_akses });
    });
    var maks = num(p.maks_peserta) || 1;
    if (!ids.length) throw Gagal('Minimal satu peserta.');
    if (ids.length > maks) throw Gagal('Paket ' + p.nama + ' maksimal ' + maks + ' peserta. Ubah batas peserta paket di Pengaturan bila perlu.', 'VALIDATION');
    var semuaPP = semua(ctx, 'Paket_Peserta').filter(function (r) { return r.enr_id === e.enr_id; }), ada = {};
    semuaPP.forEach(function (r) { ada[r.siswa_id] = r; });
    ubah(ctx, 'Paket_Peserta', semuaPP.filter(function (r) { return r.aktif !== 'T' && ids.indexOf(r.siswa_id) < 0; }).map(function (r) { return { pp_id: r.pp_id, aktif: 'T' }; })
      .concat(ids.filter(function (id) { return ada[id] && ada[id].aktif === 'T'; }).map(function (id) { return { pp_id: ada[id].pp_id, aktif: 'Y' }; })));
    tambah(ctx, 'Paket_Peserta', ids.filter(function (id) { return !ada[id]; }).map(function (id) { return { pp_id: e.enr_id + ':' + id, enr_id: e.enr_id, siswa_id: id, aktif: 'Y' }; }));
    ctx._pp = null;
    var akhir = pesertaDari(ctx, e.enr_id);
    audit(ctx, 'PAKET_PESERTA', 'Paket_Aktif:' + e.enr_id, lama.map(function (x) { return x.nama; }).join(', '), akhir.map(function (x) { return x.nama; }).join(', ') + (s(d.alasan) ? ' · alasan: ' + s(d.alasan) : ''));
    return { enr: ringkasEnr(ctx, cari(ctx, 'Paket_Aktif', e.enr_id)), baru: baru };
  }
  function svcPaketSelesai(ctx, d) {
    var e = wajibAda(ctx, 'Paket_Aktif', d.enr_id, 'Paket');
    if (e.status === 'Selesai') throw Gagal('Paket sudah selesai.');
    ubah(ctx, 'Paket_Aktif', [{ enr_id: e.enr_id, status: 'Selesai', selesai_at: kini(ctx) }]);
    ubah(ctx, 'Jadwal', semua(ctx, 'Jadwal').filter(function (j) { return j.enr_id === e.enr_id && j.aktif !== 'T'; }).map(function (j) { return { jadwal_id: j.jadwal_id, aktif: 'T' }; }));
    audit(ctx, 'PAKET_SELESAI', 'Paket_Aktif:' + e.enr_id, e.status, 'Selesai — ' + s(d.alasan || 'tidak lanjut'));
    return { ok: true };
  }

  /* Link pendaftaran resmi */
  /* v1.4: link abadi — tidak kedaluwarsa & bisa dipakai berulang. Perpanjangan: umum (orang tua memasukkan Kode Akses + PIN
     atau masuk Google) atau per siswa (selalu memakai paket terbaru siswa itu). */
  function svcLinkBuat(ctx, d) {
    var tipe = d.tipe === 'perpanjangan' ? 'perpanjangan' : 'baru', e = null, sw = null, abadi = d.abadi === true;
    if (tipe === 'perpanjangan' && d.siswa_id) { sw = wajibAda(ctx, 'Siswa', d.siswa_id, 'Siswa'); abadi = true; }
    else if (tipe === 'perpanjangan' && !d.umum) e = wajibAda(ctx, 'Paket_Aktif', d.enr_id, 'Paket');
    if (tipe === 'perpanjangan' && d.umum) abadi = true;
    if (sw) {   /* satu link abadi per siswa — pakai ulang yang masih aktif */
      var ada = semua(ctx, 'Link_Pendaftaran').filter(function (l) { return l.abadi === 'Y' && l.siswa_id === sw.siswa_id && l.aktif !== 'T'; })[0];
      if (ada) return infoLinkBaru(ctx, ada, sw);
    }
    var hari = Math.max(1, Math.min(30, Math.round(num(d.hari) || 7)));
    var row = { token: (abadi ? 'A' : '') + ctx.env.acak(12), form_id: formAktif(ctx).form_id, tipe: tipe, enr_id: e ? e.enr_id : '', kedaluwarsa: abadi ? '' : waktuWIB(ctx.now + hari * 864e5), sekali_pakai: abadi || d.sekali_pakai === false ? 'T' : 'Y', dipakai: 'T',
      catatan: s(d.catatan).slice(0, 120) || (abadi && d.umum ? 'Link perpanjangan umum' : abadi && sw ? 'Link perpanjangan ' + sw.nama : abadi ? 'Link pendaftaran abadi' : ''), dibuat_oleh: oleh(ctx), dibuat_at: kini(ctx), reg_id: '', abadi: abadi ? 'Y' : 'T', siswa_id: sw ? sw.siswa_id : '', aktif: 'Y' };
    tambah(ctx, 'Link_Pendaftaran', [row]);
    if (abadi) audit(ctx, 'LINK_ABADI', 'Link:' + row.token, '', { tipe: tipe, umum: !!d.umum, siswa: sw ? sw.nama : '' });
    return infoLinkBaru(ctx, row, sw);
  }
  function infoLinkBaru(ctx, row, sw) {
    var untuk = null, e = row.enr_id ? cari(ctx, 'Paket_Aktif', row.enr_id) : (sw ? enrTerbaruSiswa(ctx, sw.siswa_id) : null);
    if (e) { var r = ringkasEnr(ctx, e), ps = pesertaDari(ctx, e.enr_id)[0] || {}; untuk = { nama: sw ? sw.nama : r.peserta.map(function (x) { return x.nama; }).join(' & '), nama_ortu: ps.nama_ortu, kontak: ps.kontak_ortu, paket: r.paket, terpakai: r.sesi_terpakai, total: r.sesi_total }; }
    else if (sw) untuk = { nama: sw.nama, nama_ortu: sw.nama_ortu, kontak: sw.kontak_ortu };
    return { token: row.token, tipe: row.tipe, kedaluwarsa: row.kedaluwarsa, sekali_pakai: row.sekali_pakai, abadi: row.abadi === 'Y', umum: row.abadi === 'Y' && row.tipe === 'perpanjangan' && !row.siswa_id && !row.enr_id, untuk: untuk, nama_app: atur(ctx, 'identitas').nama_app };
  }
  function statusLink(ctx, l) {
    if (l.aktif === 'T') return 'Nonaktif';
    if (l.tipe === 'pelunasan') { var rg = cari(ctx, 'Pendaftaran_Masuk', l.reg_id); if (!rg || rg.status !== 'Baru') return 'Terpakai'; }
    if (l.abadi === 'Y') return 'Aktif';
    if (l.sekali_pakai === 'Y' && l.dipakai === 'Y') return 'Terpakai'; if (msDariWaktu(l.kedaluwarsa) < ctx.now) return 'Kedaluwarsa'; return 'Aktif';
  }
  function svcLinkList(ctx) {
    var pakai = {}; semua(ctx, 'Pendaftaran_Masuk').forEach(function (r) { pakai[r.token] = (pakai[r.token] || 0) + 1; });
    var semuaL = semua(ctx, 'Link_Pendaftaran'), abadiL = semuaL.filter(function (l) { return l.abadi === 'Y'; }), lain = urut(semuaL.filter(function (l) { return l.abadi !== 'Y'; }), function (l) { return l.dibuat_at; }, true).slice(0, 60);
    return { rows: urut(abadiL, function (l) { return l.dibuat_at; }, true).concat(lain).map(function (l) {
      var sw = l.siswa_id ? cari(ctx, 'Siswa', l.siswa_id) : null, e = l.enr_id ? ringkasEnr(ctx, cari(ctx, 'Paket_Aktif', l.enr_id)) : null, rg = l.reg_id ? cari(ctx, 'Pendaftaran_Masuk', l.reg_id) : null;
      var untuk = sw ? sw.nama : e ? e.peserta.map(function (x) { return x.nama; }).join(' & ') : (rg ? namaPesertaReg(jsonAman(rg.data_json, {})).join(' & ') : '');
      return { token: l.token, tipe: l.tipe, status: statusLink(ctx, l), kedaluwarsa: l.kedaluwarsa, sekali_pakai: l.sekali_pakai, abadi: l.abadi === 'Y', umum: l.abadi === 'Y' && l.tipe === 'perpanjangan' && !l.siswa_id && !l.enr_id, siswa_id: s(l.siswa_id), untuk: untuk, catatan: l.catatan, dibuat_at: l.dibuat_at, reg_id: l.reg_id || '', dipakai_kali: pakai[l.token] || 0 };
    }) };
  }
  function svcLinkAtur(ctx, d) {
    var l = wajibAda(ctx, 'Link_Pendaftaran', d.token, 'Link');
    var aktifBaru = d.aktif === false ? 'T' : 'Y';
    ubah(ctx, 'Link_Pendaftaran', [{ token: l.token, aktif: aktifBaru }]);
    audit(ctx, aktifBaru === 'Y' ? 'LINK_AKTIF' : 'LINK_NONAKTIF', 'Link:' + l.token, l.aktif || 'Y', aktifBaru);
    return { token: l.token, status: statusLink(ctx, cari(ctx, 'Link_Pendaftaran', l.token)) };
  }
  function cekLink(ctx, token) {
    var l = cari(ctx, 'Link_Pendaftaran', s(token));
    if (!l) throw Gagal('Link pendaftaran tidak dikenal. Minta link resmi ke Admin.', 'LINK');
    if (l.tipe === 'pelunasan') throw Gagal('Link ini untuk pelunasan pembayaran, bukan pendaftaran.', 'LINK');
    var st = statusLink(ctx, l);
    if (st === 'Nonaktif') throw Gagal('Link ini sudah dinonaktifkan Admin. Minta link terbaru ke Admin.', 'LINK');
    if (st === 'Terpakai') throw Gagal('Link ini sudah dipakai. Minta link baru ke Admin.', 'LINK');
    if (st === 'Kedaluwarsa') throw Gagal('Link ini sudah kedaluwarsa. Minta link baru ke Admin.', 'LINK');
    return l;
  }
  function linkUmumPerpanjangan(l) { return l.tipe === 'perpanjangan' && l.abadi === 'Y' && !l.siswa_id && !l.enr_id; }
  /* Tiket perpanjangan umum: bukti orang tua sudah memasukkan Kode Akses + PIN / Google (berlaku 2 jam, ditandatangani HMAC) */
  function buatTiket(ctx, token, userId, enrIds) { var body = b64e(JSON.stringify({ t: token, u: userId, e: enrIds, x: ctx.now + 2 * 3600e3 })); return body + '.' + ctx.env.hmac('tiket|' + body); }
  function bacaTiket(ctx, tiket, token) {
    var a = s(tiket).split('.'); if (a.length !== 2 || !samaAman(ctx.env.hmac('tiket|' + a[0]), a[1])) throw Gagal('Sesi perpanjangan tidak valid. Masukkan ulang Kode Akses & PIN.', 'LINK');
    var o = jsonAman(b64d(a[0]), {}); if (o.t !== token || !(o.x > ctx.now)) throw Gagal('Sesi perpanjangan sudah berakhir. Masukkan ulang Kode Akses & PIN.', 'LINK');
    return o;
  }
  /* enr yang dipakai link: tetap (link biasa), terbaru milik siswa (abadi per siswa), atau pilihan dari tiket (umum) */
  function enrDariLink(ctx, l, d) {
    if (l.enr_id) return cari(ctx, 'Paket_Aktif', l.enr_id);
    if (l.siswa_id) return enrTerbaruSiswa(ctx, l.siswa_id);
    if (linkUmumPerpanjangan(l)) {
      if (!d.tiket) return null;
      var t = bacaTiket(ctx, d.tiket, l.token), enr = s(d.enr_id);
      if (t.e.indexOf(enr) < 0) throw Gagal('Paket yang dipilih tidak sesuai akun Anda.', 'FORBIDDEN');
      return cari(ctx, 'Paket_Aktif', enr);
    }
    return null;
  }
  function svcPubPerpanjanganCek(ctx, d) {
    var l = cekLink(ctx, d.token);
    if (!linkUmumPerpanjangan(l)) throw Gagal('Link ini bukan link perpanjangan umum.', 'LINK');
    var u = null;
    if (d.credential) { if (!googleAktif(ctx).ortu) throw Gagal('Masuk dengan Google belum diaktifkan.', 'FORBIDDEN'); u = ortuDariGoogle(ctx, verifGoogle(ctx, d.credential).email); if (!u) throw Gagal('Akun Google ini belum terhubung ke akun orang tua. Gunakan Kode Akses + PIN.', 'AUTH_FAIL'); }
    else {
      var kode = s(d.kode).toUpperCase(), pin = s(d.pin);
      if (!kode || !/^\d{6}$/.test(pin)) throw Gagal('Isi kode akses dan PIN 6 angka.', 'VALIDATION', { kode: !kode ? 'Wajib diisi' : undefined, pin: !/^\d{6}$/.test(pin) ? 'PIN 6 angka' : undefined });
      var sw0 = semua(ctx, 'Siswa').filter(function (r) { return s(r.kode_akses).toUpperCase() === kode; })[0];
      u = sw0 ? semua(ctx, 'Pengguna').filter(function (r) { return r.peran === 'ortu' && (',' + r.siswa_ids + ',').indexOf(',' + sw0.siswa_id + ',') >= 0; })[0] : null;
      prosesLogin(ctx, u, pin, 'Kode akses atau PIN salah.');   /* memakai penguncian 5x salah yang sama dengan portal */
    }
    var lihat = {}, pilihan = [];
    s(u.siswa_ids).split(',').filter(Boolean).forEach(function (sid) {
      var e = enrTerbaruSiswa(ctx, sid); if (!e || lihat[e.enr_id]) return; lihat[e.enr_id] = 1;
      var r = ringkasEnr(ctx, e); pilihan.push({ enr_id: e.enr_id, peserta: r.peserta.map(function (x) { return x.nama; }).join(' & '), paket: r.paket, status: r.status, sisa: r.sisa, tgl_kedaluwarsa: r.tgl_kedaluwarsa || '' });
    });
    if (!pilihan.length) throw Gagal('Belum ada paket yang bisa diperpanjang. Hubungi Admin.', 'LINK');
    return { tiket: buatTiket(ctx, l.token, u.user_id, pilihan.map(function (x) { return x.enr_id; })), pilihan: pilihan, nama_ortu: u.nama };
  }
  function daftarPaketPublik(ctx) {
    return paketUrut(ctx).map(function (p) { var h = hargaBerlaku(ctx, p.paket_id, ctx.hariIni) || { harga: 0, biaya_tambahan: 0 };
      return { paket_id: p.paket_id, nama: p.nama, jenis: p.jenis, lokasi: p.lokasi, kategori: kategoriSesi(p), jumlah_sesi: num(p.jumlah_sesi), peserta_termasuk: num(p.peserta_termasuk) || 1, maks_peserta: num(p.maks_peserta) || 1, durasi_menit: num(p.durasi_menit), masa_berlaku_hari: num(p.masa_berlaku_hari), harga: h.harga, biaya_tambahan: h.biaya_tambahan }; });
  }
  /* Harga berlaku hari ini per paket × wilayah × tier — hanya untuk form resmi (bukan snapshot publik GitHub) */
  function hargaPublik(ctx) {
    var out = {};
    semua(ctx, 'Harga_Paket').forEach(function (r) {
      if (r.berlaku_mulai > ctx.hariIni) return;
      var k = r.paket_id + '|' + s(r.wilayah_id) + '|' + s(r.tier), l = out[k];
      if (!l || r.berlaku_mulai + r.updated_at > l.berlaku_mulai + l.updated_at) out[k] = r;
    });
    return Object.keys(out).map(function (k) { var r = out[k]; return { paket_id: r.paket_id, wilayah_id: s(r.wilayah_id), tier: s(r.tier), harga: num(r.harga), mode: s(r.mode) || 'lama', biaya_tambahan: num(r.biaya_tambahan_per_peserta) }; });
  }
  function kolamPublik(ctx) { return aktif(semua(ctx, 'Kolam')).map(function (k) { return { kolam_id: k.kolam_id, nama: k.nama_resmi, singkatan: k.singkatan, wilayah_id: s(k.wilayah_id), tier: tierKolam(k), tipe_air: s(k.tipe_air), tipe_lokasi: k.tipe_lokasi === 'Home Visit' ? 'Home Visit' : 'Kolam' }; }); }
  function wilayahPublik(ctx) { return urut(aktif(semua(ctx, 'Wilayah')), function (w) { return num(w.urutan); }).map(function (w) { return { wilayah_id: w.wilayah_id, nama: w.nama }; }); }
  function rekeningPublik(ctx) { return rekeningAktif(ctx).map(function (r) { return { id: r.id, jenis: r.jenis, nama: r.nama, nomor: r.nomor, atas_nama: r.atas_nama }; }); }
  var KUNCI_KESEHATAN = ['riwayat_penyakit', 'takut_air', 'alergi_dingin', 'pernah_les'];
  function svcPubFormDaftar(ctx, d) {
    var l = cekLink(ctx, d.token), id = atur(ctx, 'identitas'), f = formAktif(ctx), prefill = null, e = enrDariLink(ctx, l, d);
    if (e) {
      var ps = pesertaDari(ctx, e.enr_id);
      if (e && ps.length) {
        prefill = { nama: ps[0].nama, tgl_lahir: ps[0].tgl_lahir, kategori: ps[0].kategori, jenis_kelamin: ps[0].jenis_kelamin, nama_ortu: ps[0].nama_ortu, kontak: ps[0].kontak_ortu, email: ps[0].email_ortu, paket: e.paket_id, kolam: e.kolam_id, jam: e.jam, wilayah: s(e.wilayah_id) || wilayahKolam(ctx, e.kolam_id),
          peserta_tambahan: ps.slice(1).map(function (x) { var o = { nama: x.nama, tgl_lahir: x.tgl_lahir, kategori: x.kategori, jenis_kelamin: x.jenis_kelamin }; KUNCI_KESEHATAN.forEach(function (k) { o[k] = s(x[k]); }); return o; }) };
        KUNCI_KESEHATAN.forEach(function (k) { prefill[k] = s(ps[0][k]); });
      }
    }
    var rek = configTerkunci(ctx);
    return { tipe: l.tipe, kedaluwarsa: l.kedaluwarsa, abadi: l.abadi === 'Y', perlu_identitas: linkUmumPerpanjangan(l) && !e, enr_id: e ? e.enr_id : '', google: googleAktif(ctx), identitas: { nama_app: id.nama_app, logo: id.logo, kontak_admin: id.kontak_admin, tagline: id.tagline },
      form: f, teks_persetujuan: TEKS_PERSETUJUAN.replace('{institusi}', id.nama_app), rekening: { bank: rek.bank, no_rekening: rek.no_rekening, atas_nama: rek.atas_nama, list: rekeningPublik(ctx) },
      paket: daftarPaketPublik(ctx), harga: hargaPublik(ctx), wilayah: wilayahPublik(ctx), kolam: kolamPublik(ctx), tipe_air: TIPE_AIR, prefill: prefill };
  }
  function validasiBerkas(b, maksMB, tipe) {
    var mime = s(b.mime).toLowerCase(), okMime = { 'image/jpeg': 1, 'image/jpg': 1, 'image/png': 1, 'image/webp': 1, 'application/pdf': 1 };
    if (!okMime[mime] || !/\.(jpe?g|png|webp|pdf)$/i.test(s(b.nama))) throw Gagal('Bukti transfer harus JPG, PNG, WEBP, atau PDF.', 'VALIDATION', { bukti: 'Format JPG/PNG/PDF' });
    if (Math.floor(String(b.base64 || '').length * 3 / 4) > maksMB * 1024 * 1024) throw Gagal('Ukuran berkas maksimal ' + maksMB + ' MB.', 'VALIDATION', { bukti: 'Maksimal ' + maksMB + ' MB' });
  }
  function simpanBukti(ctx, bukti, awalan) { var b = bagWIB(ctx.now); return ctx.env.simpanBerkas({ nama: (awalan || 'bukti') + '-' + ctx.env.acak(6) + '.' + s(bukti.nama).split('.').pop().toLowerCase(), mime: bukti.mime, base64: bukti.base64, folder: 'BuktiBayar/' + b.y + '-' + p2(b.m) }).id; }
  function namaPesertaReg(data) { return [data.nama].concat((data.peserta_tambahan || []).map(function (t) { return t.nama; })).filter(Boolean); }
  /* Pembayaran pendaftaran (v1.3): satu bukti gabungan atau bukti per peserta; status belum → menunggu → valid/ditolak */
  function bacaPembayaran(ctx, r) {
    var pb = jsonAman(r.pembayaran_json, null);
    if (pb && Array.isArray(pb.rincian)) return pb;
    var data = jsonAman(r.data_json, {}), p = cari(ctx, 'Paket', data.paket), n = namaPesertaReg(data).length || 1;
    var tg = p ? tagihanPaket(ctx, p, data.kolam, n, String(r.dibuat_at).slice(0, 10)) : { total: 0 };
    return { versi: 0, mode: 'semua', total: tg.total, rincian: [{ idx: 0, untuk: 'Semua peserta', peserta: [], nominal: tg.total, rekening_id: '', bukti_file_id: r.bukti_file_id || '', status: r.status === 'Diverifikasi' ? 'valid' : r.bukti_file_id ? 'menunggu' : 'belum', sumber: 'form', dikirim_at: r.dibuat_at, diperiksa_at: r.status === 'Diverifikasi' ? s(r.diverifikasi_at) : '' }] };   /* data lama: terverifikasi = lunas */
  }
  function pembayaranTampil(ctx, pb) {
    var rek = petaDari(configTerkunci(ctx).list, 'id'), o = salin(pb);
    o.rincian.forEach(function (x) { x.bukti_url = x.bukti_file_id ? ctx.env.urlBerkas(x.bukti_file_id) : ''; x.rekening = x.metode === 'Tunai' ? 'Tunai' : (rek[x.rekening_id] ? labelRekening(rek[x.rekening_id]) : ''); x.rekening_nama = x.metode === 'Tunai' ? 'Tunai' : (rek[x.rekening_id] ? rek[x.rekening_id].nama : ''); x.oleh = x.diperiksa_oleh ? namaPengguna(ctx, x.diperiksa_oleh) : ''; });
    o.lunas = o.rincian.length > 0 && o.rincian.every(function (x) { return x.status === 'valid'; });
    o.terbayar = jumlah(o.rincian.filter(function (x) { return x.status === 'valid'; }), function (x) { return num(x.nominal); });
    o.sisa = o.rincian.filter(function (x) { return x.status === 'belum' || x.status === 'ditolak'; }).length;
    return o;
  }
  function svcPubKirimDaftar(ctx, d) {
    var l = cekLink(ctx, d.token), f = formAktif(ctx), x = d.data || {}, err = {}, data = {}, kolamP = peta(ctx, 'Kolam'), paketP = peta(ctx, 'Paket'), wilP = peta(ctx, 'Wilayah');
    var enrLink = enrDariLink(ctx, l, d); if (linkUmumPerpanjangan(l) && !enrLink) throw Gagal('Masukkan Kode Akses & PIN lalu pilih paket yang diperpanjang.', 'LINK');
    var gEmail = ''; if (d.google_credential && googleAktif(ctx).form) { try { gEmail = verifGoogle(ctx, d.google_credential).email; } catch (eG) { gEmail = ''; } }
    var adaWilayah = aktif(semua(ctx, 'Wilayah')).length > 0;
    f.skema.forEach(function (fd) {
      if (fd.tetap || fd.tipe === 'berkas') return;
      var v = x[fd.kunci], t = typeof v === 'string' ? s(v) : v;
      if ((t === '' || t == null) && fd.wajib && !(fd.sumber === 'wilayah' && !adaWilayah)) { err[fd.kunci] = 'Wajib diisi'; return; }
      if (t === '' || t == null) return;
      if (fd.tipe === 'tanggal' && (!tglValid(t) || t > ctx.hariIni)) err[fd.kunci] = 'Tanggal tidak valid';
      else if (fd.tipe === 'angka' && !isFinite(Number(t))) err[fd.kunci] = 'Harus angka';
      else if (fd.tipe === 'pilihan' && fd.opsi && fd.opsi.indexOf(t) < 0) err[fd.kunci] = 'Pilihan tidak valid';
      else if (fd.sumber === 'paket' && (!paketP[t] || paketP[t].aktif === 'T')) err[fd.kunci] = 'Paket tidak valid';
      else if (fd.sumber === 'kolam' && (!kolamP[t] || kolamP[t].aktif === 'T')) err[fd.kunci] = 'Kolam tidak valid';
      else if (fd.sumber === 'wilayah' && (!wilP[t] || wilP[t].aktif === 'T')) err[fd.kunci] = 'Wilayah tidak valid';
      else if (fd.tipe === 'dropdown' && !fd.sumber && fd.opsi && fd.opsi.indexOf(t) < 0) err[fd.kunci] = 'Pilihan tidak valid';
      data[fd.kunci] = typeof t === 'string' ? t.slice(0, 500) : t;
    });
    if (data.kontak && !hpValid(data.kontak)) err.kontak = 'Nomor WhatsApp tidak valid'; else if (data.kontak) data.kontak = hp08(data.kontak);
    if (data.email && !emailValid(data.email)) err.email = 'Email tidak valid';
    if (d.setuju !== true) err._persetujuan = 'Centang persetujuan wajib';
    var p = paketP[data.paket], k = kolamP[data.kolam], tambahan = [];
    /* Kolam harus di wilayah yang dipilih dan sesuai lokasi paket (Kolam / Home Visit) */
    if (k && data.wilayah && s(k.wilayah_id) && k.wilayah_id !== data.wilayah) err.kolam = 'Lokasi ini bukan di wilayah yang dipilih';
    else if (k && p && p.lokasi === 'Kolam' && k.tipe_lokasi === 'Home Visit') err.kolam = 'Paket ini di kolam — pilih nama kolam';
    else if (k && p && p.lokasi === 'Home Visit' && k.tipe_lokasi !== 'Home Visit' && aktif(semua(ctx, 'Kolam')).some(function (z) { return z.tipe_lokasi === 'Home Visit' && (!data.wilayah || z.wilayah_id === data.wilayah); })) err.kolam = 'Paket Home Visit — pilih "Home Visit" di wilayah Anda';
    (Array.isArray(d.peserta_tambahan) ? d.peserta_tambahan : []).forEach(function (t, i) {
      var v = validasiSiswa(ctx, t); if (!v.o.nama || v.o.nama.length < 2) return;
      if (Object.keys(v.f).length || !v.o.tgl_lahir) err['peserta_' + i] = 'Lengkapi nama & tanggal lahir peserta ' + (i + 2);
      tambahan.push(v.o);
    });
    if (p && tambahan.length + 1 > (num(p.maks_peserta) || 1)) err.paket = 'Paket ini maksimal ' + (num(p.maks_peserta) || 1) + ' peserta';
    /* Pembayaran: wajib lunas sebelum latihan; bukti boleh gabungan atau per peserta (sebagian boleh menyusul lewat link pelunasan) */
    var namaPs = [s(data.nama)].concat(tambahan.map(function (t) { return t.nama; })), n = namaPs.length;
    var tg = p && k ? tagihanPaket(ctx, p, k.kolam_id, n) : { total: 0, per: [] };
    var by = d.bayar || null, perPeserta = by && by.mode === 'per_peserta' && n > 1, reks = rekeningAktif(ctx), rekP = petaDari(reks, 'id'), rincian = [];
    function rekValid(id, kunci) { if (!reks.length) return ''; if (!id && !by) return reks[0].id; if (!rekP[id]) { err[kunci] = 'Pilih rekening tujuan transfer'; return ''; } return id; }
    if (perPeserta) {
      namaPs.forEach(function (nm, i) {
        var rc = (by.rincian || [])[i] || {}, bk = rc.bukti && rc.bukti.base64 ? rc.bukti : null;
        if (bk) validasiBerkas(bk, 5);
        rincian.push({ idx: i, untuk: nm, peserta: [i], nominal: tg.per[i] || 0, rekening_id: bk ? rekValid(rc.rekening_id, 'bayar_rek_' + i) : s(rc.rekening_id), _bukti: bk });
      });
    } else {
      var bk0 = d.bukti && d.bukti.base64 ? d.bukti : (by && by.bukti && by.bukti.base64 ? by.bukti : null);
      if (bk0) validasiBerkas(bk0, 5);
      rincian.push({ idx: 0, untuk: n > 1 ? 'Semua peserta' : namaPs[0], peserta: namaPs.map(function (z, i) { return i; }), nominal: tg.total, rekening_id: bk0 ? rekValid(by ? by.rekening_id : '', 'bayar_rek') : s(by && by.rekening_id), _bukti: bk0 });
    }
    var wajibBukti = f.skema.some(function (fd) { return fd.kunci === 'bukti' && fd.wajib; });
    if (wajibBukti && !rincian.some(function (r0) { return r0._bukti; })) err.bukti = 'Wajib diunggah';
    if (Object.keys(err).length) throw Gagal('Periksa kembali isian yang ditandai.', 'VALIDATION', err);
    var waktu = kini(ctx);
    rincian.forEach(function (r0) { r0.bukti_file_id = r0._bukti ? simpanBukti(ctx, r0._bukti) : ''; r0.status = r0._bukti ? 'menunggu' : 'belum'; r0.sumber = 'form'; r0.dikirim_at = r0._bukti ? waktu : ''; delete r0._bukti; });
    data.peserta_tambahan = tambahan;
    var pb = { versi: 1, mode: perPeserta ? 'per_peserta' : 'semua', total: tg.total, harga_mode: tg.mode || '', rincian: rincian };
    var row = { id: idBaru(ctx, 'Pendaftaran_Masuk'), token: l.token, tipe: l.tipe, enr_lama: enrLink ? enrLink.enr_id : '', google_email: gEmail, form_versi: f.versi, data_json: JSON.stringify(data), bukti_file_id: (rincian.filter(function (r0) { return r0.bukti_file_id; })[0] || {}).bukti_file_id || '', persetujuan_data_at: waktu, status: 'Baru', catatan: '', enr_baru: '', diverifikasi_oleh: '', diverifikasi_at: '', dibuat_at: waktu, wilayah_id: s(data.wilayah) || (k ? s(k.wilayah_id) : ''), pembayaran_json: JSON.stringify(pb) };
    tambah(ctx, 'Pendaftaran_Masuk', [row]);
    if (l.sekali_pakai === 'Y' && l.abadi !== 'Y') ubah(ctx, 'Link_Pendaftaran', [{ token: l.token, dipakai: 'Y' }]);
    var belum = rincian.filter(function (r0) { return r0.status === 'belum'; }).length;
    var inv = terbitkanDokumen(ctx, 'invoice', row.id);   /* v1.4: invoice langsung terbit — orang tua bisa melihat & mengunduh */
    return { id: row.id, total: tg.total, belum_bayar: belum, invoice: inv ? { nomor: inv.nomor, kunci: inv.kunci_lihat } : null, pesan: 'Pendaftaran terkirim. Admin akan memverifikasi pembayaran dan mengirim kode akses portal lewat WhatsApp.' + (belum ? ' Pembayaran yang belum diunggah bisa menyusul lewat link pelunasan dari Admin — paket aktif setelah semua lunas.' : '') };
  }
  /* Perpanjangan: peserta paket lama memang sudah terdaftar — bukan duplikat */
  function duplikatPendaftaran(ctx, data, enrLama) {
    var hasil = [], sw = semua(ctx, 'Siswa'), lewati = {};
    if (enrLama) (pesertaPeta(ctx).enr[enrLama] || []).forEach(function (id) { lewati[id] = 1; });
    [{ nama: data.nama, tgl_lahir: data.tgl_lahir }].concat(data.peserta_tambahan || []).forEach(function (ps) {
      sw.forEach(function (x) {
        if (lewati[x.siswa_id]) return;
        if (s(x.nama).toLowerCase() !== s(ps.nama).toLowerCase() || x.tgl_lahir !== ps.tgl_lahir) return;
        var e = enrTerbaruSiswa(ctx, x.siswa_id), samaPaket = e && e.paket_id === data.paket && statusEfektif(ctx, e).status === 'Aktif';
        hasil.push({ siswa_id: x.siswa_id, nama: x.nama, kode_akses: x.kode_akses, paket_aktif_sama: !!samaPaket, pesan: samaPaket ? 'Nama, tanggal lahir, dan paket aktif sama dengan siswa ' + x.kode_akses : 'Mirip siswa terdaftar ' + x.kode_akses });
      });
    });
    return hasil;
  }
  function linkLunasAktif(ctx, regId) { return semua(ctx, 'Link_Pendaftaran').filter(function (l) { return l.tipe === 'pelunasan' && l.reg_id === regId && statusLink(ctx, l) === 'Aktif'; })[0] || null; }
  function svcMasukList(ctx, d) {
    var st = d.status || 'Baru', pk = peta(ctx, 'Paket'), kl = peta(ctx, 'Kolam'), semuaRow = semua(ctx, 'Pendaftaran_Masuk'), hitung = { Baru: 0, Diverifikasi: 0, Ditolak: 0 };
    semuaRow.forEach(function (r) { hitung[r.status] = (hitung[r.status] || 0) + 1; });
    var rows = urut(semuaRow.filter(function (r) { return r.status === st; }), function (r) { return r.dibuat_at; }, true).slice(0, 100).map(function (r) {
      var data = jsonAman(r.data_json, {}), p = pk[data.paket], lama = r.enr_lama ? cari(ctx, 'Paket_Aktif', r.enr_lama) : null, k = kl[data.kolam];
      var pb = pembayaranTampil(ctx, bacaPembayaran(ctx, r)), ll = r.status === 'Baru' ? linkLunasAktif(ctx, r.id) : null, wid = s(r.wilayah_id) || s(data.wilayah) || (k ? s(k.wilayah_id) : '');
      return { id: r.id, tipe: r.tipe, status: r.status, dibuat_at: r.dibuat_at, persetujuan_data_at: r.persetujuan_data_at, data: data, bukti_file_id: r.bukti_file_id, bukti_url: r.bukti_file_id ? ctx.env.urlBerkas(r.bukti_file_id) : '',
        paket: p ? { paket_id: p.paket_id, nama: p.nama, kategori: kategoriSesi(p), jumlah_sesi: num(p.jumlah_sesi), lokasi: p.lokasi, masa_berlaku_hari: num(p.masa_berlaku_hari) } : null, kolam: k ? k.nama_resmi : '-', tipe_air: k ? s(k.tipe_air) : '', wilayah: wid ? namaWilayah(ctx, wid) : '',
        tagihan: pb.total, pembayaran: pb, link_lunas: ll ? ll.token : '', ekstra: 0, duplikat: r.status === 'Baru' ? duplikatPendaftaran(ctx, data, r.enr_lama) : [], catatan: r.catatan, enr_baru: r.enr_baru,
        lama: lama ? ringkasEnr(ctx, lama) : null, diverifikasi_oleh: namaPengguna(ctx, r.diverifikasi_oleh), diverifikasi_at: r.diverifikasi_at };
    });
    return { rows: rows, hitung: hitung, pelatih: aktif(semua(ctx, 'Pelatih')).map(function (c) { return { coach_id: c.coach_id, nama: c.nama, wilayah_id: s(c.wilayah_id) }; }), kolam: kolamPublik(ctx), rekening: rekeningPublik(ctx), aturan: aturan(ctx), rataMenit: rataVerifikasi(ctx, semuaRow) };
  }
  function rataVerifikasi(ctx, rows) { var v = rows.filter(function (r) { return r.status === 'Diverifikasi' && r.diverifikasi_at; }).slice(-30); if (!v.length) return 0; return Math.round(jumlah(v, function (r) { return (msDariWaktu(r.diverifikasi_at) - msDariWaktu(r.dibuat_at)) / 60000; }) / v.length); }
  /* Admin memeriksa pembayaran per bukti: valid / tolak / unggah bukti susulan / tandai tunai / reset */
  function svcBayar(ctx, d) {
    var r = wajibAda(ctx, 'Pendaftaran_Masuk', d.id, 'Pendaftaran');
    if (r.status !== 'Baru') throw Gagal('Pendaftaran ini sudah ' + r.status.toLowerCase() + '.');
    var pb = bacaPembayaran(ctx, r), x = pb.rincian.filter(function (z) { return num(z.idx) === num(d.idx); })[0], aksi = s(d.aksi);
    if (!x) throw Gagal('Rincian pembayaran tidak ditemukan.');
    var lamaStatus = x.status;
    if (aksi === 'valid') { if (!x.bukti_file_id && x.metode !== 'Tunai') throw Gagal('Belum ada bukti untuk divalidasi. Unggah bukti atau tandai tunai.'); x.status = 'valid'; x.catatan = ''; }
    else if (aksi === 'tolak') { if (s(d.alasan).length < 3) throw Gagal('Alasan penolakan bukti wajib diisi.', 'VALIDATION', { alasan: 'Wajib' }); x.status = 'ditolak'; x.catatan = s(d.alasan).slice(0, 200); }
    else if (aksi === 'reset') { x.status = x.bukti_file_id || x.metode === 'Tunai' ? 'menunggu' : 'belum'; x.catatan = ''; }
    else if (aksi === 'unggah') {
      var bk = d.bukti || {}; if (!bk.base64) throw Gagal('Pilih berkas bukti transfer.', 'VALIDATION', { bukti: 'Wajib' });
      validasiBerkas(bk, 5); var rek = petaDari(rekeningAktif(ctx), 'id');
      if (!rek[s(d.rekening_id)]) throw Gagal('Pilih rekening tujuan transfer.', 'VALIDATION', { rekening_id: 'Wajib' });
      x.bukti_file_id = simpanBukti(ctx, bk); x.rekening_id = s(d.rekening_id); x.metode = ''; x.sumber = 'admin'; x.dikirim_at = kini(ctx); x.status = 'valid'; x.catatan = '';
    } else if (aksi === 'tunai') { x.metode = 'Tunai'; x.rekening_id = ''; x.sumber = 'admin'; x.dikirim_at = kini(ctx); x.status = 'valid'; x.catatan = s(d.alasan).slice(0, 200); }
    else throw Gagal('Aksi pembayaran tidak dikenal.');
    x.diperiksa_oleh = oleh(ctx); x.diperiksa_at = kini(ctx);
    var bukti0 = (pb.rincian.filter(function (z) { return z.bukti_file_id; })[0] || {}).bukti_file_id || '';
    ubah(ctx, 'Pendaftaran_Masuk', [{ id: r.id, pembayaran_json: JSON.stringify(pb), bukti_file_id: bukti0 }]);
    if (x.status === 'valid' && num(x.nominal) > 0) terbitkanDokumen(ctx, 'kwitansi', r.id + '#' + num(x.idx));
    if (lamaStatus === 'valid' && x.status !== 'valid') tarikDokumen(ctx, 'kwitansi', r.id + '#' + num(x.idx), 'Pembayaran ' + x.status);
    audit(ctx, 'BAYAR_' + aksi.toUpperCase(), 'Pendaftaran:' + r.id + ' · ' + x.untuk, lamaStatus, x.status + ' · ' + rupiah(x.nominal) + (x.catatan ? ' · ' + x.catatan : ''));
    return { pembayaran: pembayaranTampil(ctx, pb) };
  }
  function svcLinkLunas(ctx, d) {
    var r = wajibAda(ctx, 'Pendaftaran_Masuk', d.id, 'Pendaftaran');
    if (r.status !== 'Baru') throw Gagal('Pendaftaran ini sudah ' + r.status.toLowerCase() + '.');
    var pb = bacaPembayaran(ctx, r), sisa = pb.rincian.filter(function (x) { return x.status === 'belum' || x.status === 'ditolak'; });
    if (!sisa.length) throw Gagal('Tidak ada pembayaran yang perlu dilunasi.');
    var l = linkLunasAktif(ctx, r.id), hari = Math.max(1, Math.min(30, Math.round(num(d.hari) || 7)));
    if (!l) { l = { token: 'L' + ctx.env.acak(12), form_id: '', tipe: 'pelunasan', enr_id: '', kedaluwarsa: waktuWIB(ctx.now + hari * 864e5), sekali_pakai: 'T', dipakai: 'T', catatan: 'Pelunasan ' + r.id, dibuat_oleh: oleh(ctx), dibuat_at: kini(ctx), reg_id: r.id }; tambah(ctx, 'Link_Pendaftaran', [l]); audit(ctx, 'LINK_PELUNASAN', 'Pendaftaran:' + r.id, '', l.token); }
    var data = jsonAman(r.data_json, {});
    return { token: l.token, kedaluwarsa: l.kedaluwarsa, untuk: sisa.map(function (x) { return { untuk: x.untuk, nominal: num(x.nominal) }; }), nama_ortu: data.nama_ortu, kontak: data.kontak, nama_app: atur(ctx, 'identitas').nama_app };
  }
  function cekLinkLunas(ctx, token) {
    var l = cari(ctx, 'Link_Pendaftaran', s(token));
    if (!l || l.tipe !== 'pelunasan') throw Gagal('Link pelunasan tidak dikenal. Minta link resmi ke Admin.', 'LINK');
    var r = cari(ctx, 'Pendaftaran_Masuk', l.reg_id);
    if (!r || r.status !== 'Baru') throw Gagal('Pendaftaran ini sudah diproses Admin. Tidak ada pembayaran yang perlu dikirim.', 'LINK');
    if (msDariWaktu(l.kedaluwarsa) < ctx.now) throw Gagal('Link pelunasan sudah kedaluwarsa. Minta link baru ke Admin.', 'LINK');
    return { l: l, r: r };
  }
  function svcPubLunasInfo(ctx, d) {
    var c = cekLinkLunas(ctx, d.token), data = jsonAman(c.r.data_json, {}), p = cari(ctx, 'Paket', data.paket), k = cari(ctx, 'Kolam', data.kolam), id = atur(ctx, 'identitas'), pb = bacaPembayaran(ctx, c.r);
    return { identitas: { nama_app: id.nama_app, logo: id.logo, kontak_admin: id.kontak_admin, tagline: id.tagline }, reg_id: c.r.id, kedaluwarsa: c.l.kedaluwarsa, paket: p ? p.nama : '-', kolam: k ? k.nama_resmi : '-', peserta: namaPesertaReg(data),
      total: pb.total, rincian: pb.rincian.map(function (x) { return { idx: x.idx, untuk: x.untuk, nominal: num(x.nominal), status: x.status, bisa: x.status === 'belum' || x.status === 'ditolak', catatan: x.status === 'ditolak' ? x.catatan : '' }; }), rekening: rekeningPublik(ctx) };
  }
  function svcPubLunasKirim(ctx, d) {
    var c = cekLinkLunas(ctx, d.token), pb = bacaPembayaran(ctx, c.r), pilih = (Array.isArray(d.idx) ? d.idx : [d.idx]).map(num), err = {};
    var target = pb.rincian.filter(function (x) { return pilih.indexOf(num(x.idx)) >= 0 && (x.status === 'belum' || x.status === 'ditolak'); });
    if (!target.length) err.idx = 'Pilih peserta yang dibayar';
    var rek = petaDari(rekeningAktif(ctx), 'id'); if (!rek[s(d.rekening_id)]) err.rekening_id = 'Pilih rekening tujuan transfer';
    var bk = d.bukti || {}; if (!bk.base64) err.bukti = 'Unggah bukti transfer'; else validasiBerkas(bk, 5);
    if (Object.keys(err).length) throw Gagal('Periksa kembali isian yang ditandai.', 'VALIDATION', err);
    var fid = simpanBukti(ctx, bk, 'lunas'), waktu = kini(ctx);
    target.forEach(function (x) { x.bukti_file_id = fid; x.rekening_id = s(d.rekening_id); x.metode = ''; x.status = 'menunggu'; x.sumber = 'link'; x.dikirim_at = waktu; x.catatan = ''; });
    ubah(ctx, 'Pendaftaran_Masuk', [{ id: c.r.id, pembayaran_json: JSON.stringify(pb), bukti_file_id: c.r.bukti_file_id || fid }]);
    return { terkirim: target.length, pesan: 'Bukti pembayaran terkirim. Admin akan memeriksa dan mengaktifkan paket setelah semua peserta lunas.' };
  }
  function svcVerifikasi(ctx, d) {
    var r = wajibAda(ctx, 'Pendaftaran_Masuk', d.id, 'Pendaftaran');
    if (r.status !== 'Baru') throw Gagal('Pendaftaran ini sudah ' + r.status.toLowerCase() + '.');
    /* Wajib lunas: semua rincian pembayaran valid (boleh ditandai valid sekaligus di langkah ini) */
    var pb = bacaPembayaran(ctx, r), validkan = d.valid === undefined ? pb.rincian.map(function (x) { return num(x.idx); }) : (d.valid || []).map(num);   /* klien lama: verifikasi = terima bukti */
    pb.rincian.forEach(function (x) { if (validkan.indexOf(num(x.idx)) >= 0 && x.status === 'menunggu') { x.status = 'valid'; x.diperiksa_oleh = oleh(ctx); x.diperiksa_at = kini(ctx); } });
    var belum = pb.rincian.filter(function (x) { return x.status !== 'valid'; });
    if (belum.length) throw Gagal('Pembayaran belum lunas: ' + belum.map(function (x) { return x.untuk + ' (' + ({ belum: 'belum bayar', menunggu: 'bukti belum dicek', ditolak: 'bukti ditolak' }[x.status] || x.status) + ')'; }).join(', ') + '. Paket hanya bisa diaktifkan setelah semua lunas.', 'BELUM_LUNAS');
    var data = jsonAman(r.data_json, {}), lamaNama = data.nama, lamaTgl = data.tgl_lahir, k = d.koreksi || {};
    if (k.nama && s(k.nama) !== data.nama) data.nama = s(k.nama).slice(0, 80);
    if (k.tgl_lahir && k.tgl_lahir !== data.tgl_lahir) { if (!tglValid(k.tgl_lahir)) throw Gagal('Tanggal lahir koreksi tidak valid.', 'VALIDATION', { tgl_lahir: 'Tidak valid' }); data.tgl_lahir = k.tgl_lahir; }
    if (data.nama !== lamaNama || data.tgl_lahir !== lamaTgl) audit(ctx, 'KOREKSI_PENDAFTARAN', 'Pendaftaran:' + r.id, { nama: lamaNama, tgl_lahir: lamaTgl }, { nama: data.nama, tgl_lahir: data.tgl_lahir });
    var kolam = d.kolam_id || data.kolam, coach = d.coach_id || '';
    if (!coach) throw Gagal('Pilih pelatih untuk paket ini.', 'VALIDATION', { coach_id: 'Wajib' });
    var induk = r.enr_lama ? cari(ctx, 'Paket_Aktif', r.enr_lama) : null;
    if (induk && induk.status === 'Selesai') induk = null;
    var lamaPeserta = induk ? pesertaDari(ctx, induk.enr_id) : [], ids = [], kodeBaru = [], pertama = {};
    KUNCI_KESEHATAN.forEach(function (kk) { if (data[kk] !== undefined) pertama[kk] = data[kk]; });
    [gabung({ nama: data.nama, tgl_lahir: data.tgl_lahir, kategori: data.kategori, jenis_kelamin: data.jenis_kelamin }, pertama)].concat(data.peserta_tambahan || []).forEach(function (ps, i) {
      var sehat = {}; KUNCI_KESEHATAN.forEach(function (kk) { if (s(ps[kk]) !== '') sehat[kk] = s(ps[kk]); });
      var ada = lamaPeserta.filter(function (x) { return s(x.nama).toLowerCase() === s(ps.nama).toLowerCase(); })[0] || (i === 0 && lamaPeserta[0]) || null;
      if (ada) { ubah(ctx, 'Siswa', [gabung({ siswa_id: ada.siswa_id, nama: ps.nama, tgl_lahir: ps.tgl_lahir || ada.tgl_lahir, kontak_ortu: data.kontak || ada.kontak_ortu }, sehat)]); ids.push(ada.siswa_id); kodeBaru.push({ nama: ps.nama, kode_akses: ada.kode_akses }); return; }
      var v = validasiSiswa(ctx, ps).o, tam = {};
      if (i === 0) Object.keys(data).forEach(function (kk) { if (['nama', 'tgl_lahir', 'kategori', 'jenis_kelamin', 'nama_ortu', 'kontak', 'email', 'paket', 'kolam', 'wilayah', 'jam', 'peserta_tambahan', 'bukti'].concat(KUNCI_KESEHATAN).indexOf(kk) < 0) tam[kk] = data[kk]; });
      var sw = gabung({ siswa_id: idBaru(ctx, 'Siswa') + (i ? i : ''), nama: v.nama, kategori: v.kategori, tgl_lahir: v.tgl_lahir, jenis_kelamin: v.jenis_kelamin, nama_ortu: s(data.nama_ortu), kontak_ortu: data.kontak, email_ortu: s(data.email), catatan: s(data.catatan_kesehatan), data_tambahan: JSON.stringify(tam), kode_akses: kodeAksesBaru(ctx), aktif: 'Y', dibuat_at: kini(ctx) }, sehat);
      tambah(ctx, 'Siswa', [sw]); ids.push(sw.siswa_id); kodeBaru.push({ nama: sw.nama, kode_akses: sw.kode_akses });
    });
    var akun = akunOrtu(ctx, data.kontak, data.nama_ortu, data.email, ids);
    if (s(r.google_email)) { var ua = cari(ctx, 'Pengguna', akun.user_id); if (ua && !s(ua.google_email) && !semua(ctx, 'Pengguna').some(function (x) { return x.user_id !== ua.user_id && s(x.google_email).toLowerCase() === s(r.google_email).toLowerCase(); })) ubah(ctx, 'Pengguna', [{ user_id: ua.user_id, google_email: s(r.google_email).toLowerCase() }]); }
    var rekP = petaDari(configTerkunci(ctx).list, 'id');
    var bayar = pb.rincian.filter(function (x) { return num(x.nominal) > 0; }).map(function (x) { return { nominal: num(x.nominal), nama: pb.mode === 'per_peserta' ? x.untuk : (s(data.nama_ortu) || data.nama), untuk: pb.rincian.length > 1 ? x.untuk : '', metode: x.metode === 'Tunai' ? 'Tunai' : (rekP[x.rekening_id] ? rekP[x.rekening_id].nama : ''), bukti_file_id: x.bukti_file_id }; });
    var hasil = buatPaketAktif(ctx, { paket_id: data.paket, siswa_ids: ids, coach_id: coach, kolam_id: kolam, jam: d.jam || data.jam, tgl_mulai: d.tgl_mulai, induk: induk, bukti_file_id: r.bukti_file_id, nama_pembayar: s(data.nama_ortu) || data.nama, pembayaran: pb.versi ? bayar : null });
    if (d.jadwal && (d.jadwal.hari || d.jadwal.fleksibel) && !(induk && jadwalEnr(ctx, hasil.enr.enr_id).length)) simpanJadwalBaris(ctx, { coach_id: coach, hari: d.jadwal.hari, jam_mulai: d.jadwal.jam_mulai, jam_selesai: d.jadwal.jam_selesai, fleksibel: d.jadwal.fleksibel, enr_id: hasil.enr.enr_id, kolam_id: kolam, status_slot: 'Terisi' });
    pb.rincian.forEach(function (x) { if (x.status === 'valid' && num(x.nominal) > 0) terbitkanDokumen(ctx, 'kwitansi', r.id + '#' + num(x.idx), { reg: gabung(r, { pembayaran_json: JSON.stringify(pb) }) }); });
    ubah(ctx, 'Pendaftaran_Masuk', [{ id: r.id, status: 'Diverifikasi', enr_baru: hasil.enr.enr_id, diverifikasi_oleh: oleh(ctx), diverifikasi_at: kini(ctx), data_json: JSON.stringify(data), pembayaran_json: JSON.stringify(pb) }]);
    hasil.trx.forEach(function (t) { audit(ctx, 'KAS_INPUT', 'Transaksi:' + t.trx_id, '', { nominal: t.nominal, penjelasan: t.penjelasan, sumber: 'verifikasi ' + r.id }); });
    audit(ctx, 'VERIFIKASI_PENDAFTARAN', 'Pendaftaran:' + r.id, '', { enr: hasil.enr.enr_id, siswa: ids.join(','), lunas: rupiah(jumlah(bayar, function (b) { return b.nominal; })) });
    var p = cari(ctx, 'Paket', data.paket), id = atur(ctx, 'identitas'), peserta = kodeBaru.map(function (x) { return x.nama; }).join(' & ');
    var linkPortal = /^https?:\/\/[^\s]{4,200}$/.test(s(d.portal)) ? s(d.portal) : '';   /* alamat situs dikirim frontend */
    var e0 = cari(ctx, 'Paket_Aktif', hasil.enr.enr_id);
    var teks = 'Halo ' + (data.nama_ortu || '') + ', pendaftaran *' + peserta + '* di ' + id.nama_app + ' sudah aktif.\nPaket: ' + (p ? p.nama : '') + (e0 && e0.tgl_kedaluwarsa ? '\nBerlaku sampai: ' + tglIndo(e0.tgl_kedaluwarsa) : '') + '\n' + kodeBaru.map(function (x) { return 'Kode akses ' + x.nama + ': *' + x.kode_akses + '*'; }).join('\n') + (akun.pin ? '\nPIN portal: *' + akun.pin + '*' : '\nPIN: gunakan PIN yang sudah Anda miliki.') + (linkPortal ? '\nPortal: ' + linkPortal : '');
    return { enr_id: hasil.enr.enr_id, siswa: kodeBaru, pin: akun.pin, ortu_baru: akun.baru, sesi_bawaan: hasil.sesi_bawaan, trx: hasil.trx.map(function (t) { return { trx_id: t.trx_id, nominal: t.nominal, penjelasan: t.penjelasan }; }), wa: { nomor: hp62(data.kontak), teks: teks } };
  }
  function svcTolak(ctx, d) {
    var r = wajibAda(ctx, 'Pendaftaran_Masuk', d.id, 'Pendaftaran');
    if (r.status !== 'Baru') throw Gagal('Pendaftaran ini sudah ' + r.status.toLowerCase() + '.');
    if (s(d.alasan).length < 3) throw Gagal('Alasan penolakan wajib diisi.', 'VALIDATION', { alasan: 'Wajib' });
    ubah(ctx, 'Pendaftaran_Masuk', [{ id: r.id, status: 'Ditolak', catatan: s(d.alasan).slice(0, 300), diverifikasi_oleh: oleh(ctx), diverifikasi_at: kini(ctx) }]);
    audit(ctx, 'TOLAK_PENDAFTARAN', 'Pendaftaran:' + r.id, '', s(d.alasan));
    var data = jsonAman(r.data_json, {});
    return { ok: true, wa: { nomor: hp62(data.kontak), teks: 'Halo ' + (data.nama_ortu || '') + ', mohon maaf pendaftaran ' + data.nama + ' belum dapat kami proses: ' + s(d.alasan) + '. Silakan hubungi Admin.' } };
  }

  /* ---------- 10. Jadwal pelatih ---------- */
  function jadwalBentrok(ctx, row, semuaRows) {
    if (row.status_slot === 'Libur' || row.aktif === 'T' || row.fleksibel === 'Y' || !jamValid(row.jam_mulai)) return [];
    var a = menitDari(row.jam_mulai), b = menitDari(row.jam_selesai);
    return (semuaRows || semua(ctx, 'Jadwal')).filter(function (j) {
      if (j.jadwal_id === row.jadwal_id || j.aktif === 'T' || j.status_slot === 'Libur' || j.fleksibel === 'Y' || j.coach_id !== row.coach_id || num(j.hari) !== num(row.hari)) return false;
      return menitDari(j.jam_mulai) < b && a < menitDari(j.jam_selesai);
    });
  }
  function simpanJadwalBaris(ctx, x) {
    var flek = x.fleksibel === 'Y' || x.fleksibel === true;
    var f = {}, o = { coach_id: s(x.coach_id), hari: Math.round(num(x.hari)), jam_mulai: s(x.jam_mulai), jam_selesai: s(x.jam_selesai), enr_id: s(x.enr_id), kolam_id: s(x.kolam_id), status_slot: STATUS_SLOT.indexOf(x.status_slot) >= 0 ? x.status_slot : (x.enr_id ? 'Terisi' : 'Kosong'), catatan: s(x.catatan).slice(0, 200), aktif: x.aktif === 'T' ? 'T' : 'Y', fleksibel: flek ? 'Y' : 'T' };
    if (!cari(ctx, 'Pelatih', o.coach_id)) f.coach_id = 'Pilih pelatih';
    if (o.hari < 1 || o.hari > 7) f.hari = 'Pilih hari';
    /* Jam "Fleksibel": hari tetap, jam disepakati per minggu → jam boleh kosong */
    if (flek) { if (o.jam_mulai && !jamValid(o.jam_mulai)) f.jam_mulai = 'Format HH:MM'; if (o.jam_selesai && !jamValid(o.jam_selesai)) f.jam_selesai = 'Format HH:MM'; if (!o.jam_mulai || !o.jam_selesai) { o.jam_mulai = ''; o.jam_selesai = ''; } }
    else { if (!jamValid(o.jam_mulai)) f.jam_mulai = 'Format HH:MM'; if (!jamValid(o.jam_selesai)) f.jam_selesai = 'Format HH:MM'; }
    if (o.jam_mulai && o.jam_selesai && !f.jam_mulai && !f.jam_selesai && menitDari(o.jam_selesai) <= menitDari(o.jam_mulai)) f.jam_selesai = 'Harus setelah jam mulai';
    if (o.status_slot === 'Terisi') { var e = cari(ctx, 'Paket_Aktif', o.enr_id); if (!e) f.enr_id = 'Pilih paket siswa'; else if (!o.kolam_id) o.kolam_id = e.kolam_id; }
    else o.enr_id = '';
    if (o.kolam_id && !cari(ctx, 'Kolam', o.kolam_id)) f.kolam_id = 'Kolam tidak valid';
    if (Object.keys(f).length) throw Gagal('Periksa kembali jadwal.', 'VALIDATION', f);
    if (x.jadwal_id) { wajibAda(ctx, 'Jadwal', x.jadwal_id, 'Jadwal'); o.jadwal_id = x.jadwal_id; ubah(ctx, 'Jadwal', [o]); }
    else { o.jadwal_id = idBaru(ctx, 'Jadwal'); tambah(ctx, 'Jadwal', [o]); }
    return { jadwal: o, bentrok: jadwalBentrok(ctx, o) };
  }
  function itemJadwal(ctx, j, semuaRows) {
    var e = j.enr_id ? cari(ctx, 'Paket_Aktif', j.enr_id) : null, r = e ? ringkasEnr(ctx, e) : null, c = cari(ctx, 'Pelatih', j.coach_id) || {}, k = cari(ctx, 'Kolam', j.kolam_id) || {};
    return { jadwal_id: j.jadwal_id, coach_id: j.coach_id, pelatih: c.nama || '-', jenis_kelamin: c.jenis_kelamin, hari: num(j.hari), nama_hari: NAMA_HARI[num(j.hari)], jam_mulai: j.jam_mulai, jam_selesai: j.jam_selesai, fleksibel: j.fleksibel === 'Y',
      kolam_id: j.kolam_id, kolam: k.nama_resmi || '-', kolam_singkat: k.singkatan || '', tipe_air: k.tipe_air || '', wilayah_id: s(k.wilayah_id) || s(c.wilayah_id), status_slot: j.status_slot, catatan: j.catatan, enr: r, bentrok: jadwalBentrok(ctx, j, semuaRows).map(function (b) { return b.jadwal_id; }) };
  }
  function svcJadwalList(ctx, d) {
    var rows = semua(ctx, 'Jadwal').filter(function (j) { return j.aktif !== 'T'; }), me = ctx.me;
    if (me.peran === 'pelatih') rows = rows.filter(function (j) { return j.coach_id === me.coach_id; });
    else if (me.peran === 'ortu') { var enrs = {}; me.siswa_ids.forEach(function (id) { (pesertaPeta(ctx).siswa[id] || []).forEach(function (x) { enrs[x] = 1; }); }); rows = rows.filter(function (j) { return enrs[j.enr_id]; }); }
    var semuaJ = semua(ctx, 'Jadwal');
    var items = rows.map(function (j) { return itemJadwal(ctx, j, semuaJ); }).filter(function (x) {
      if (x.enr && x.enr.status === 'Selesai') return false;
      if (d.coach_id && x.coach_id !== d.coach_id) return false;
      if (d.jenis_kelamin && x.jenis_kelamin !== d.jenis_kelamin) return false;
      if (d.kolam_id && x.kolam_id !== d.kolam_id) return false;
      return true;
    });
    if (d.wilayah_id) items = items.filter(function (x) { return x.wilayah_id === d.wilayah_id; });
    items = urut(items, function (x) { return x.hari * 10000 + (x.jam_mulai ? menitDari(x.jam_mulai) : 9999); });
    var beban = {}, co = aktif(semua(ctx, 'Pelatih'));
    co.forEach(function (c) { beban[c.coach_id] = { coach_id: c.coach_id, nama: c.nama, jenis_kelamin: c.jenis_kelamin, sesi: 0, bentrok: 0 }; });
    items.forEach(function (x) { if (beban[x.coach_id] && x.status_slot === 'Terisi') beban[x.coach_id].sesi++; if (beban[x.coach_id] && x.bentrok.length) beban[x.coach_id].bentrok++; });
    var o = { rows: items, ringkas: { sesi: items.filter(function (x) { return x.status_slot === 'Terisi'; }).length, kosong: items.filter(function (x) { return x.status_slot === 'Kosong'; }).length, bentrok: items.filter(function (x) { return x.bentrok.length; }).length,
      pelatih: unik(items.filter(function (x) { return x.status_slot === 'Terisi'; }).map(function (x) { return x.coach_id; })).length }, hariIni: hariKe(ctx.hariIni), tanggal: ctx.hariIni };
    if (me.peran === 'owner' || me.peran === 'admin') {
      o.beban = Object.keys(beban).map(function (k) { return beban[k]; });
      o.pelatih = co.map(function (c) { return { coach_id: c.coach_id, nama: c.nama, jenis_kelamin: c.jenis_kelamin }; });
      o.kolam = aktif(semua(ctx, 'Kolam')).map(function (k) { return { kolam_id: k.kolam_id, nama: k.nama_resmi, singkatan: k.singkatan, wilayah_id: s(k.wilayah_id), tipe_air: s(k.tipe_air) }; });
      o.wilayah = wilayahPublik(ctx);
      o.paket = semua(ctx, 'Paket_Aktif').filter(function (e) { return e.status !== 'Selesai'; }).map(function (e) { var r = ringkasEnr(ctx, e); return { enr_id: e.enr_id, label: r.peserta.map(function (p) { return p.nama; }).join(' & ') + ' · ' + r.paket, coach_id: e.coach_id, kolam_id: e.kolam_id }; });
      o.bolehKelola = punya(ctx, 'jadwal.kelola');
    }
    return o;
  }
  function svcJadwalSimpan(ctx, d) {
    var lama = d.jadwal && d.jadwal.jadwal_id ? cari(ctx, 'Jadwal', d.jadwal.jadwal_id) : null;
    var r = simpanJadwalBaris(ctx, d.jadwal || {});
    audit(ctx, lama ? 'JADWAL_UBAH' : 'JADWAL_TAMBAH', 'Jadwal:' + r.jadwal.jadwal_id, lama, r.jadwal);
    return { jadwal: itemJadwal(ctx, cari(ctx, 'Jadwal', r.jadwal.jadwal_id)), peringatan: r.bentrok.length ? 'Bentrok: pelatih ini sudah dijadwalkan pada jam yang sama (' + r.bentrok.map(function (b) { return NAMA_HARI[num(b.hari)] + ' ' + b.jam_mulai + '–' + b.jam_selesai; }).join(', ') + ').' : '' };
  }
  function svcJadwalHapus(ctx, d) { var j = wajibAda(ctx, 'Jadwal', d.jadwal_id, 'Jadwal'); ubah(ctx, 'Jadwal', [{ jadwal_id: j.jadwal_id, aktif: 'T' }]); audit(ctx, 'JADWAL_HAPUS', 'Jadwal:' + j.jadwal_id, j, ''); return { ok: true }; }

  /* ---------- 11. Absensi & batas waktu (jam server WIB) ---------- */
  function infoBatas(ctx, tanggal, coachId) {
    var cfg = atur(ctx, 'absensi'), o = { tanggal: tanggal, jam_batas: cfg.jam_batas, batas_aktif: !!cfg.batas_aktif, sekarang_ms: ctx.now, boleh: false };
    if (!tglValid(tanggal)) { o.alasan = 'Tanggal tidak valid.'; return o; }
    o.batas_ms = msWIB(tanggal, cfg.jam_batas + ':00');
    if (tanggal > ctx.hariIni) { o.alasan = 'Tanggal di masa depan tidak dapat diabsen.'; return o; }
    var detik = Math.floor(ctx.now / 1000) * 1000;              // 22:00:00 masih diterima, 22:00:01 ditolak
    if (!cfg.batas_aktif || detik <= o.batas_ms) { o.boleh = true; o.sisa_ms = Math.max(0, o.batas_ms - ctx.now); return o; }
    var bk = semua(ctx, 'Buka_Kunci').filter(function (b) { return b.coach_id === coachId && b.tanggal === tanggal && msDariWaktu(b.berlaku_hingga) >= ctx.now; })[0];
    if (bk) { o.boleh = true; o.via_buka_kunci = true; o.buka_hingga = bk.berlaku_hingga; return o; }
    o.terkunci = true; o.alasan = 'Batas waktu absensi ' + cfg.jam_batas + ' WIB untuk ' + tglIndo(tanggal) + ' sudah lewat. Hubungi Admin untuk buka kunci.';
    return o;
  }
  function absensiAktifEnr(ctx, enrId) { return semua(ctx, 'Absensi_Sesi').filter(function (a) { return a.enr_id === enrId && a.status_rekam !== 'dikoreksi'; }); }
  function ringkasAbsen(ctx, a) {
    if (!a) return null;
    var sw = peta(ctx, 'Siswa');
    return { absen_id: a.absen_id, pertemuan_ke: num(a.pertemuan_ke), dihitung: a.dihitung === 'Y', sesi_lebih: a.sesi_lebih === 'Y', waktu_server: a.waktu_server, via_buka_kunci: a.via_buka_kunci === 'Y', oleh: namaPengguna(ctx, a.dibuat_oleh), koreksi: !!a.koreksi_dari, pengganti: s(a.pengganti), catatan: s(a.catatan), catatan_latihan: s(a.catatan_latihan),
      peserta: semua(ctx, 'Absensi_Peserta').filter(function (p) { return p.absen_id === a.absen_id; }).map(function (p) { return { siswa_id: p.siswa_id, nama: (sw[p.siswa_id] || {}).nama || p.siswa_id, status: p.status, catatan: s(p.catatan) }; }) };
  }
  function sesiTanggal(ctx, tanggal, coachFilter) {
    var hari = hariKe(tanggal), hasil = [], sudah = {};
    var absHari = semua(ctx, 'Absensi_Sesi').filter(function (a) { return a.tanggal === tanggal && a.status_rekam !== 'dikoreksi'; });
    var absPeta = {}; absHari.forEach(function (a) { absPeta[a.enr_id] = a; });
    semua(ctx, 'Jadwal').forEach(function (j) {
      if (j.aktif === 'T' || num(j.hari) !== hari || j.status_slot !== 'Terisi') return;
      var e = cari(ctx, 'Paket_Aktif', j.enr_id); if (!e || e.tgl_mulai > tanggal) return;
      if (e.status === 'Selesai' && !absPeta[e.enr_id]) return;
      if (coachFilter && j.coach_id !== coachFilter) return;
      if (sudah[e.enr_id]) return; sudah[e.enr_id] = 1;
      hasil.push({ enr_id: e.enr_id, jadwal_id: j.jadwal_id, jam_mulai: j.jam_mulai, jam_selesai: j.jam_selesai, fleksibel: j.fleksibel === 'Y', coach_id: j.coach_id });
    });
    absHari.forEach(function (a) { if (sudah[a.enr_id]) return; if (coachFilter && a.coach_id !== coachFilter) return; sudah[a.enr_id] = 1; hasil.push({ enr_id: a.enr_id, jadwal_id: '', jam_mulai: '', jam_selesai: '', coach_id: a.coach_id }); });
    return urut(hasil.map(function (x) {
      var e = cari(ctx, 'Paket_Aktif', x.enr_id), r = ringkasEnr(ctx, e), c = cari(ctx, 'Pelatih', x.coach_id) || {};
      x.enr = r; x.pelatih = c.nama || r.pelatih; x.absen = ringkasAbsen(ctx, absPeta[x.enr_id]); x.batas = infoBatas(ctx, tanggal, x.coach_id || e.coach_id);
      return x;
    }), function (x) { return (x.jam_mulai || (x.fleksibel ? '98' : '99')) + x.enr_id; });
  }
  function svcAbsensiHari(ctx, d) {
    var tanggal = tglValid(d.tanggal) ? d.tanggal : ctx.hariIni, me = ctx.me;
    if (me.peran === 'pelatih') wajibIzin(ctx, 'absensi.input');
    else if (!punya(ctx, 'absensi.input') && !punya(ctx, 'absensi.riwayat')) throw Gagal('Tidak diizinkan.', 'FORBIDDEN');
    var list = sesiTanggal(ctx, tanggal, me.peran === 'pelatih' ? me.coach_id : (d.coach_id || ''));
    var koreksi = semua(ctx, 'Absensi_Sesi').filter(function (a) { return a.tanggal === tanggal && a.koreksi_dari; }).length + semua(ctx, 'Buka_Kunci').filter(function (b) { return b.tanggal === tanggal; }).length;
    return { tanggal: tanggal, hariIni: ctx.hariIni, sesi: list, batas: infoBatas(ctx, tanggal, me.coach_id || ''), aturan: { status_dihitung: aturan(ctx).status_dihitung, absensi_paket_habis: 'tolak', catatan_izin: CATATAN_IZIN },
      ringkas: { total: list.length, sudah: list.filter(function (x) { return x.absen; }).length, belum: list.filter(function (x) { return !x.absen; }).length, koreksi: koreksi },
      bisa: { input: punya(ctx, 'absensi.input'), koreksi: punya(ctx, 'absensi.koreksi'), buka: punya(ctx, 'absensi.buka_kunci'), batas: punya(ctx, 'absensi.atur_batas') },
      pelatih: me.peran === 'pelatih' ? [] : aktif(semua(ctx, 'Pelatih')).map(function (c) { return { coach_id: c.coach_id, nama: c.nama }; }) };
  }
  function hitungUlangEnr(ctx, enrId) {
    var e = cari(ctx, 'Paket_Aktif', enrId), rows = absensiAktifEnr(ctx, enrId);
    var pakai = rows.filter(function (a) { return a.dihitung === 'Y' && a.sesi_lebih !== 'Y'; }).length, lebih = rows.filter(function (a) { return a.dihitung === 'Y' && a.sesi_lebih === 'Y'; }).length;
    var o = { enr_id: enrId, sesi_terpakai: pakai, sesi_lebih: lebih };
    if (e.status !== 'Selesai') {
      if (pakai >= num(e.sesi_total)) { if (e.status !== 'HABIS') { o.status = 'HABIS'; o.alasan_habis = 'sesi penuh'; o.habis_at = kini(ctx); } }
      else if (e.status === 'HABIS' && e.alasan_habis === 'sesi penuh') { o.status = 'Aktif'; o.alasan_habis = ''; o.habis_at = ''; }
    }
    ubah(ctx, 'Paket_Aktif', [o]);
    return cari(ctx, 'Paket_Aktif', enrId);
  }
  function svcAbsensiSimpan(ctx, d) {
    var e = wajibAda(ctx, 'Paket_Aktif', d.enr_id, 'Paket'); wajibEnrSendiri(ctx, e);
    var tanggal = s(d.tanggal) || ctx.hariIni;
    if (!tglValid(tanggal)) throw Gagal('Tanggal tidak valid.');
    var b = infoBatas(ctx, tanggal, e.coach_id);
    if (!b.boleh) throw Gagal(b.alasan, b.terkunci ? 'LOCKED' : 'VALIDATION');
    if (tanggal < e.tgl_mulai) throw Gagal('Tanggal sebelum paket dimulai (' + tglIndo(e.tgl_mulai) + ').');
    if (bulanTertutup(ctx, tanggal) && ctx.me.peran !== 'owner') throw Gagal('Bulan ' + namaBulan(bulanDari(tanggal)) + ' sudah ditutup.', 'FORBIDDEN');
    if (absensiAktifEnr(ctx, e.enr_id).some(function (a) { return a.tanggal === tanggal; })) throw Gagal('Sesi tanggal ini sudah diabsen. Gunakan koreksi bila perlu mengubah.', 'DUPLIKAT');
    if (e.status === 'Selesai') throw Gagal('Paket ini sudah selesai.', 'HABIS');
    if (e.status === 'Aktif' && e.tgl_kedaluwarsa && tanggal > e.tgl_kedaluwarsa) {
      ubah(ctx, 'Paket_Aktif', [{ enr_id: e.enr_id, status: 'HABIS', alasan_habis: 'kedaluwarsa', habis_at: kini(ctx) }]); e = cari(ctx, 'Paket_Aktif', e.enr_id);
    }
    var a = aturan(ctx), lebih = false;
    /* v1.3: paket HABIS (sesi penuh atau lewat masa berlaku) selalu ditolak sampai orang tua memperpanjang */
    if (e.status === 'HABIS') throw Gagal('Paket sudah HABIS (' + (e.alasan_habis === 'kedaluwarsa' ? 'lewat masa berlaku ' + tglIndo(e.tgl_kedaluwarsa) : (e.alasan_habis || 'sesi penuh')) + '). Absensi ditolak — minta orang tua memperpanjang paket.', 'HABIS');
    var peserta = pesertaDari(ctx, e.enr_id), input = {}, catAnak = {}, f = {};
    (d.peserta || []).forEach(function (p) { input[p.siswa_id] = p.status; catAnak[p.siswa_id] = s(p.catatan).slice(0, CATATAN_ANAK_MAKS); });
    peserta.forEach(function (p) { if (STATUS_HADIR.indexOf(input[p.siswa_id]) < 0) f['p_' + p.siswa_id] = 'Pilih status ' + p.nama; });
    if (Object.keys(f).length) throw Gagal('Tandai status setiap peserta.', 'VALIDATION', f);
    var dihitung = peserta.some(function (p) { return a.status_dihitung.indexOf(input[p.siswa_id]) >= 0; });
    var p = cari(ctx, 'Paket', e.paket_id);
    /* Inval: honor & absensi tetap atas nama pelatih pemegang paket; nama pengganti hanya catatan */
    var row = { absen_id: idBaru(ctx, 'Absensi_Sesi'), enr_id: e.enr_id, pertemuan_ke: absensiAktifEnr(ctx, e.enr_id).length + 1, tanggal: tanggal, coach_id: e.coach_id, kategori_sesi: kategoriSesi(p), kolam_id: e.kolam_id,
      dihitung: dihitung ? 'Y' : 'T', sesi_lebih: lebih && dihitung ? 'Y' : 'T', dibuat_oleh: oleh(ctx), waktu_server: kini(ctx), via_buka_kunci: b.via_buka_kunci ? 'Y' : 'T', status_rekam: 'aktif', koreksi_dari: '', catatan: s(d.catatan).slice(0, 200),
      wilayah_id: s(e.wilayah_id) || wilayahKolam(ctx, e.kolam_id), pengganti: s(d.pengganti).slice(0, 80), catatan_latihan: s(d.catatan_latihan).slice(0, CATATAN_SESI_MAKS) };
    tambah(ctx, 'Absensi_Sesi', [row]);
    tambah(ctx, 'Absensi_Peserta', peserta.map(function (x) { return { ap_id: row.absen_id + ':' + x.siswa_id, absen_id: row.absen_id, siswa_id: x.siswa_id, status: input[x.siswa_id], catatan: catAnak[x.siswa_id] || '' }; }));
    /* v1.4: pertemuan usai → record honor otomatis (Siap bayar / Menunggu verifikasi) */
    var honor = buatHonorSesi(ctx, row);
    e = hitungUlangEnr(ctx, e.enr_id);
    var r = ringkasEnr(ctx, e);
    return { absen: ringkasAbsen(ctx, cari(ctx, 'Absensi_Sesi', row.absen_id)), enr: r, dihitung: dihitung, sesi_lebih: lebih, honor: honor ? { honor_id: honor.honor_id, status: honor.status } : null };
  }
  /* v1.4.1: ubah catatan latihan untuk orang tua tanpa mengoreksi status — tidak menyentuh sesi, paket, maupun honor */
  function svcAbsensiCatatan(ctx, d) {
    var a = wajibAda(ctx, 'Absensi_Sesi', d.absen_id, 'Absensi');
    if (a.status_rekam === 'dikoreksi') throw Gagal('Data ini sudah dikoreksi. Muat ulang halaman.');
    var e = wajibAda(ctx, 'Paket_Aktif', a.enr_id, 'Paket');
    if (!punya(ctx, 'absensi.koreksi')) { wajibIzin(ctx, 'absensi.input'); wajibEnrSendiri(ctx, e); }
    var lama = ringkasAbsen(ctx, a), ubahAp = [], input = {};
    (d.peserta || []).forEach(function (p) { if (p && p.catatan !== undefined) input[p.siswa_id] = s(p.catatan).slice(0, CATATAN_ANAK_MAKS); });
    semua(ctx, 'Absensi_Peserta').forEach(function (p) { if (p.absen_id === a.absen_id && input[p.siswa_id] !== undefined && input[p.siswa_id] !== s(p.catatan)) ubahAp.push({ ap_id: p.ap_id, catatan: input[p.siswa_id] }); });
    var sesi = d.catatan_latihan !== undefined ? s(d.catatan_latihan).slice(0, CATATAN_SESI_MAKS) : s(a.catatan_latihan), sesiBeda = sesi !== s(a.catatan_latihan);
    if (!sesiBeda && !ubahAp.length) return { absen: lama, berubah: false };
    if (sesiBeda) ubah(ctx, 'Absensi_Sesi', [{ absen_id: a.absen_id, catatan_latihan: sesi }]);
    if (ubahAp.length) ubah(ctx, 'Absensi_Peserta', ubahAp);
    var baru = ringkasAbsen(ctx, cari(ctx, 'Absensi_Sesi', a.absen_id));
    function teks(r) { return [r.catatan_latihan ? 'Sesi: ' + r.catatan_latihan : ''].concat(r.peserta.filter(function (p) { return p.catatan; }).map(function (p) { return p.nama + ': ' + p.catatan; })).filter(Boolean).join(' | ') || '(kosong)'; }
    audit(ctx, 'CATATAN_LATIHAN', 'Absensi:' + a.absen_id + ' (' + a.tanggal + ')', teks(lama), teks(baru));
    return { absen: baru, berubah: true };
  }
  function svcAbsensiKoreksi(ctx, d) {
    var a0 = wajibAda(ctx, 'Absensi_Sesi', d.absen_id, 'Absensi');
    if (a0.status_rekam === 'dikoreksi') throw Gagal('Data ini sudah dikoreksi sebelumnya. Muat ulang halaman.');
    var e = wajibAda(ctx, 'Paket_Aktif', a0.enr_id, 'Paket'), admin = punya(ctx, 'absensi.koreksi'), b = infoBatas(ctx, a0.tanggal, a0.coach_id);
    if (!admin) {
      wajibIzin(ctx, 'absensi.input'); wajibEnrSendiri(ctx, e);
      if (!b.boleh) throw Gagal('Batas waktu sudah lewat. Koreksi hanya oleh Admin atau Owner dengan alasan.', 'LOCKED');
    } else if (!b.boleh && s(d.alasan).length < 5) throw Gagal('Alasan koreksi wajib diisi (min. 5 karakter).', 'VALIDATION', { alasan: 'Wajib diisi' });
    wajibBulanTerbuka(ctx, a0.tanggal, d.alasan);
    var lamaRingkas = ringkasAbsen(ctx, a0), a = aturan(ctx), baru = null, peserta = null, input = {}, dihitung = false, catAnak = {};
    /* v1.4.1: catatan latihan (sesi & per anak) ikut pindah ke baris koreksi; boleh diganti bila dikirim */
    lamaRingkas.peserta.forEach(function (p) { catAnak[p.siswa_id] = p.catatan; });
    /* v1.4: validasi dulu, baru menulis — supaya data lama tidak terlanjur ditandai "dikoreksi" saat isian salah */
    if (!d.hapus) {
      peserta = pesertaDari(ctx, e.enr_id); var f = {};
      (d.peserta || []).forEach(function (p) { input[p.siswa_id] = p.status; if (p.catatan !== undefined) catAnak[p.siswa_id] = s(p.catatan).slice(0, CATATAN_ANAK_MAKS); });
      peserta.forEach(function (p) { if (STATUS_HADIR.indexOf(input[p.siswa_id]) < 0) f['p_' + p.siswa_id] = 'Pilih status'; });
      if (Object.keys(f).length) throw Gagal('Tandai status setiap peserta.', 'VALIDATION', f);
      dihitung = peserta.some(function (p) { return a.status_dihitung.indexOf(input[p.siswa_id]) >= 0; });
    }
    var h0 = cekHonorKoreksi(ctx, a0, !d.hapus && dihitung);
    ubah(ctx, 'Absensi_Sesi', [{ absen_id: a0.absen_id, status_rekam: 'dikoreksi' }]);
    if (!d.hapus) {
      baru = salin(a0); baru.absen_id = idBaru(ctx, 'Absensi_Sesi'); baru.dihitung = dihitung ? 'Y' : 'T'; baru.sesi_lebih = a0.sesi_lebih === 'Y' && dihitung ? 'Y' : 'T';
      baru.dibuat_oleh = oleh(ctx); baru.waktu_server = kini(ctx); baru.status_rekam = 'aktif'; baru.koreksi_dari = a0.absen_id; baru.catatan = s(d.alasan).slice(0, 200);
      if (d.pengganti !== undefined) baru.pengganti = s(d.pengganti).slice(0, 80);
      baru.catatan_latihan = d.catatan_latihan !== undefined ? s(d.catatan_latihan).slice(0, CATATAN_SESI_MAKS) : s(a0.catatan_latihan);
      tambah(ctx, 'Absensi_Sesi', [baru]);
      tambah(ctx, 'Absensi_Peserta', peserta.map(function (x) { return { ap_id: baru.absen_id + ':' + x.siswa_id, absen_id: baru.absen_id, siswa_id: x.siswa_id, status: input[x.siswa_id], catatan: catAnak[x.siswa_id] || '' }; }));
    }
    honorSetelahKoreksi(ctx, h0, baru);
    var e2 = hitungUlangEnr(ctx, e.enr_id);
    audit(ctx, 'KOREKSI_ABSENSI', 'Absensi:' + a0.absen_id + ' (' + a0.tanggal + ')', lamaRingkas.peserta.map(function (p) { return p.nama + '=' + p.status; }).join(', '),
      (d.hapus ? 'DIBATALKAN' : (baru ? ringkasAbsen(ctx, baru).peserta.map(function (p) { return p.nama + '=' + p.status; }).join(', ') : '')) + (d.alasan ? ' · alasan: ' + s(d.alasan) : ''));
    return { absen: baru ? ringkasAbsen(ctx, baru) : null, enr: ringkasEnr(ctx, e2) };
  }
  function svcAbsensiRiwayat(ctx, d) {
    wajibIzin(ctx, 'absensi.riwayat');
    var e = wajibAda(ctx, 'Paket_Aktif', d.enr_id, 'Paket'); wajibEnrSendiri(ctx, e);
    return { enr: ringkasEnr(ctx, e), riwayat: riwayatEnr(ctx, e.enr_id) };
  }
  function svcAturBatas(ctx, d) {
    var lama = atur(ctx, 'absensi'), jam = s(d.jam_batas);
    if (!jamValid(jam)) throw Gagal('Jam batas harus format HH:MM.', 'VALIDATION', { jam_batas: 'Format HH:MM' });
    var baru = { jam_batas: jam, batas_aktif: d.batas_aktif !== false };
    setAtur(ctx, 'absensi', baru); audit(ctx, 'ATUR_BATAS_ABSENSI', 'Pengaturan.absensi', lama, baru);
    return { absensi: baru };
  }
  function svcBukaKunci(ctx, d) {
    var c = wajibAda(ctx, 'Pelatih', d.coach_id, 'Pelatih'), tgl = s(d.tanggal);
    if (!tglValid(tgl) || tgl > ctx.hariIni) throw Gagal('Tanggal tidak valid (tidak boleh di masa depan).', 'VALIDATION', { tanggal: 'Tidak valid' });
    if (s(d.alasan).length < 5) throw Gagal('Alasan wajib diisi (min. 5 karakter).', 'VALIDATION', { alasan: 'Wajib diisi' });
    var row = { id: idBaru(ctx, 'Buka_Kunci'), coach_id: c.coach_id, tanggal: tgl, alasan: s(d.alasan).slice(0, 300), dibuat_oleh: oleh(ctx), dibuat_at: kini(ctx), berlaku_hingga: waktuWIB(ctx.now + 24 * 3600e3) };
    tambah(ctx, 'Buka_Kunci', [row]);
    audit(ctx, 'BUKA_KUNCI', 'Pelatih:' + c.coach_id + ' ' + tgl, '', row.alasan);
    emailOwner(ctx, 'Kunci absensi dibuka', ctx.me.nama + ' membuka kunci absensi ' + c.nama + ' untuk tanggal ' + tglIndo(tgl) + '. Alasan: ' + row.alasan);
    return { buka: row };
  }
  function svcBukaKunciList(ctx) {
    if (!punya(ctx, 'absensi.buka_kunci') && !punya(ctx, 'absensi.koreksi')) throw Gagal('Tidak diizinkan.', 'FORBIDDEN');
    return { rows: urut(semua(ctx, 'Buka_Kunci'), function (b) { return b.dibuat_at; }, true).slice(0, 40).map(function (b) { var o = salin(b); o.pelatih = (cari(ctx, 'Pelatih', b.coach_id) || {}).nama; o.oleh = namaPengguna(ctx, b.dibuat_oleh); o.aktif = msDariWaktu(b.berlaku_hingga) >= ctx.now; return o; }) };
  }

  /* ---------- 12. Arus kas ---------- */
  function trxAktif(ctx) { return semua(ctx, 'Transaksi').filter(function (t) { return t.status !== 'batal'; }); }
  function ringkasKas(rows) { var m = 0, k = 0; rows.forEach(function (t) { if (t.tipe === 'Pemasukan') m += num(t.nominal); else k += num(t.nominal); }); return { masuk: m, keluar: k, saldo: m - k }; }
  function svcKasList(ctx, d) {
    var bulan = bulanValid(d.bulan) ? d.bulan : bulanDari(ctx.hariIni), kk = peta(ctx, 'Kategori_Kas'), q = s(d.q).toLowerCase(), aktifT = trxAktif(ctx);
    var bulanIni = semua(ctx, 'Transaksi').filter(function (t) { return bulanDari(t.tanggal) === bulan; });
    var rows = bulanIni.filter(function (t) {
      if (d.tipe && t.tipe !== d.tipe) return false; if (d.kategori_id && t.kategori_id !== d.kategori_id) return false;
      if (d.status === 'batal' ? t.status !== 'batal' : (d.status === 'aktif' && t.status === 'batal')) return false;
      return !q || (t.trx_id + ' ' + t.nama + ' ' + t.penjelasan).toLowerCase().indexOf(q) >= 0;
    });
    var honorTrx = {}; if (rows.some(function (t) { return t.sumber === 'honor'; })) semua(ctx, 'Honor_Pelatih').forEach(function (h) { if (s(h.expense_id)) (honorTrx[h.expense_id] = honorTrx[h.expense_id] || []).push({ honor_id: h.honor_id, jenis: h.jenis, tanggal: h.tanggal, klasifikasi: h.klasifikasi, nominal: num(h.nominal), status: h.status }); });
    rows = urut(rows, function (t) { return t.tanggal + t.dibuat_at; }, true).map(function (t) { var o = salin(t); o.kategori = (kk[t.kategori_id] || {}).nama || '-'; o.oleh = namaPengguna(ctx, t.dibuat_oleh); o.bukti_url = t.bukti_file_id ? ctx.env.urlBerkas(t.bukti_file_id) : ''; if (t.sumber === 'honor') o.honor = honorTrx[t.trx_id] || []; return o; });
    var r = ringkasKas(bulanIni.filter(function (t) { return t.status !== 'batal'; })), awal = ringkasKas(aktifT.filter(function (t) { return bulanDari(t.tanggal) < bulan; })).saldo;
    var komposisi = {}; bulanIni.forEach(function (t) { if (t.status === 'batal' || t.tipe !== 'Pemasukan') return; var n = (kk[t.kategori_id] || {}).nama || 'Lainnya'; komposisi[n] = (komposisi[n] || 0) + num(t.nominal); });
    var tren = []; for (var i = 5; i >= 0; i--) { var b = geserBulan(bulan, -i), x = ringkasKas(aktifT.filter(function (t) { return bulanDari(t.tanggal) === b; })); x.bulan = b; tren.push(x); }
    return { bulan: bulan, rows: rows, ringkas: { masuk: r.masuk, keluar: r.keluar, saldo_bulan: r.saldo, saldo_awal: awal, saldo_akhir: awal + r.saldo, jumlah: bulanIni.length },
      komposisi: Object.keys(komposisi).map(function (k) { return { nama: k, nilai: komposisi[k] }; }).sort(function (a, b) { return b.nilai - a.nilai; }), tren: tren,
      kategori: semua(ctx, 'Kategori_Kas'), bolehInput: punya(ctx, 'kas.input'), bolehUbah: ctx.me.peran === 'owner', bolehEkspor: punya(ctx, 'laporan.ekspor'), tertutup: bulanTertutup(ctx, bulan + '-01') };
  }
  function validasiTrx(ctx, x, lama) {
    var f = {}, o = {};
    o.tanggal = s(x.tanggal) || ctx.hariIni; if (!tglValid(o.tanggal) || o.tanggal > ctx.hariIni) f.tanggal = 'Tanggal tidak valid';
    o.tipe = x.tipe === 'Pengeluaran' ? 'Pengeluaran' : 'Pemasukan';
    var k = cari(ctx, 'Kategori_Kas', x.kategori_id); if (!k || (k.aktif === 'T' && !(lama && lama.kategori_id === k.kategori_id))) f.kategori_id = 'Pilih kategori'; else if (k.tipe !== o.tipe) f.kategori_id = 'Kategori untuk ' + k.tipe;
    else if (k.sistem === 'Y' && !(lama && lama.kategori_id === k.kategori_id)) f.kategori_id = 'Kategori otomatis — dicatat sistem saat verifikasi pendaftaran';
    o.kategori_id = s(x.kategori_id); o.nama = s(x.nama).slice(0, 100); if (!o.nama) f.nama = 'Wajib diisi';
    o.nominal = rp(x.nominal); if (o.nominal <= 0) f.nominal = 'Nominal harus lebih dari 0';
    o.penjelasan = s(x.penjelasan).slice(0, lama && lama.sumber === 'honor' ? 3000 : 300);
    if (x.metode_bayar !== undefined) o.metode_bayar = METODE_BAYAR.indexOf(s(x.metode_bayar)) >= 0 ? s(x.metode_bayar) : '';
    /* v1.4: pengeluaran honor dari sesi usai — nominal, tipe, kategori terkunci (hindari selisih dengan item honor) */
    if (lama && lama.sumber === 'honor' && (o.nominal !== num(lama.nominal) || o.tipe !== lama.tipe || o.kategori_id !== lama.kategori_id)) f.nominal = 'Pembayaran honor dari sesi usai: nominal & kategori terkunci. Batalkan transaksi bila perlu mengulang.';
    if (Object.keys(f).length) throw Gagal('Periksa kembali transaksi.', 'VALIDATION', f);
    return o;
  }
  function svcKasInput(ctx, d) {
    var o = validasiTrx(ctx, d.trx || {});
    wajibBulanTerbuka(ctx, o.tanggal, d.alasan);
    if (d.bukti && d.bukti.base64) { validasiBerkas(d.bukti, 5); var b = bagWIB(ctx.now); o.bukti_file_id = ctx.env.simpanBerkas({ nama: 'kas-' + ctx.env.acak(6) + '.' + s(d.bukti.nama).split('.').pop().toLowerCase(), mime: d.bukti.mime, base64: d.bukti.base64, folder: 'BuktiBayar/' + b.y + '-' + p2(b.m) }).id; }
    o.trx_id = idBaru(ctx, 'Transaksi'); o.status = 'aktif'; o.alasan_batal = ''; o.enr_id = s((d.trx || {}).enr_id); o.dibuat_oleh = oleh(ctx); o.dibuat_at = kini(ctx); o.diubah_oleh = ''; o.diubah_at = ''; o.bukti_file_id = o.bukti_file_id || '';
    tambah(ctx, 'Transaksi', [o]);
    audit(ctx, 'KAS_INPUT', 'Transaksi:' + o.trx_id, '', { tipe: o.tipe, nominal: o.nominal, nama: o.nama });
    return { trx_id: o.trx_id };
  }
  function svcKasUbah(ctx, d) {
    var t = wajibAda(ctx, 'Transaksi', d.trx_id, 'Transaksi');
    if (t.status === 'batal') throw Gagal('Transaksi yang dibatalkan tidak dapat diubah.');
    if (s(d.alasan).length < 5) throw Gagal('Alasan perubahan wajib diisi (min. 5 karakter).', 'VALIDATION', { alasan: 'Wajib diisi' });
    var o = validasiTrx(ctx, gabung(t, d.trx || {}), t);
    o.trx_id = t.trx_id; o.diubah_oleh = oleh(ctx); o.diubah_at = kini(ctx);
    ubah(ctx, 'Transaksi', [o]);
    audit(ctx, 'KAS_UBAH', 'Transaksi:' + t.trx_id, { tanggal: t.tanggal, nominal: num(t.nominal), nama: t.nama, kategori_id: t.kategori_id }, { tanggal: o.tanggal, nominal: o.nominal, nama: o.nama, kategori_id: o.kategori_id, alasan: s(d.alasan) });
    return { trx_id: t.trx_id };
  }
  function svcKasBatal(ctx, d) {
    var t = wajibAda(ctx, 'Transaksi', d.trx_id, 'Transaksi');
    if (t.status === 'batal') throw Gagal('Transaksi sudah dibatalkan.');
    if (s(d.alasan).length < 5) throw Gagal('Alasan pembatalan wajib diisi (min. 5 karakter).', 'VALIDATION', { alasan: 'Wajib diisi' });
    ubah(ctx, 'Transaksi', [{ trx_id: t.trx_id, status: 'batal', alasan_batal: s(d.alasan).slice(0, 300), diubah_oleh: oleh(ctx), diubah_at: kini(ctx) }]);
    /* v1.4: batal bayar honor → item kembali Siap bayar dan bisa ditarik lagi ke Input Pengeluaran */
    if (t.sumber === 'honor') { var kembali = semua(ctx, 'Honor_Pelatih').filter(function (h) { return h.expense_id === t.trx_id && h.status === 'PAID'; }); if (kembali.length) ubah(ctx, 'Honor_Pelatih', kembali.map(function (h) { return { honor_id: h.honor_id, status: 'READY_TO_PAY', expense_id: '', dibayar_at: '', catatan: (s(h.catatan) + ' · pembayaran ' + t.trx_id + ' dibatalkan').replace(/^ · /, '') }; })); }
    audit(ctx, 'KAS_BATAL', 'Transaksi:' + t.trx_id, { status: 'aktif', nominal: num(t.nominal) }, { status: 'batal', alasan: s(d.alasan) });
    return { trx_id: t.trx_id };
  }

  /* ---------- 13. Honor pelatih (PRD 4.3) ---------- */
  /* Honor = jumlah Absensi_Sesi aktif ber-status dihitung (min. 1 peserta Hadir/Hangus) × tarif kategori per wilayah,
     ditambah bonus target sesi bulanan. Inval tetap dihitung ke pelatih pemegang paket. */
  function rekapHonor(ctx, bulan, coachFilter) {
    var cariH = pencariHonor(ctx), co = peta(ctx, 'Pelatih'), kl = peta(ctx, 'Kolam'), hasil = {};
    var sesi = semua(ctx, 'Absensi_Sesi').filter(function (a) { return a.status_rekam !== 'dikoreksi' && a.dihitung === 'Y' && bulanDari(a.tanggal) === bulan && (!coachFilter || a.coach_id === coachFilter); });
    var nama = {}; semua(ctx, 'Absensi_Peserta').forEach(function (p) { (nama[p.absen_id] = nama[p.absen_id] || []).push(p); });
    var rec = {}; semua(ctx, 'Honor_Pelatih').forEach(function (h) { if (h.status !== 'BATAL') rec[h.absen_id] = h; });
    var sw = peta(ctx, 'Siswa');
    function catatStatus(h, st, n) { var k = st === 'PAID' ? 'lunas' : st === 'READY_TO_PAY' ? 'siap' : st === 'PENDING_VERIFICATION' ? 'menunggu' : 'belum'; h.status_total[k] += n; }
    sesi.forEach(function (a) {
      var h = hasil[a.coach_id] = hasil[a.coach_id] || { coach_id: a.coach_id, nama: (co[a.coach_id] || {}).nama || a.coach_id, lisensi: (co[a.coach_id] || {}).lisensi || '', jenis_kelamin: (co[a.coach_id] || {}).jenis_kelamin || '', wilayah_id: s((co[a.coach_id] || {}).wilayah_id), kategori: {}, total_sesi: 0, honor_sesi: 0, bonus: 0, total: 0, rincian: [], status_total: { lunas: 0, siap: 0, menunggu: 0, belum: 0 } };
      var r = rec[a.absen_id], x = r ? null : hitungHonorAbsen(ctx, a, cariH), tarif = r ? num(r.nominal) : x.nominal, wil = r ? s(r.wilayah_id) : x.wilayah_id;
      var klasLabel = r ? s(r.klasifikasi).replace(/ · pertemuan ke-\d+$/, '') : x.klasifikasi, kunci = klasLabel;
      var k = h.kategori[kunci] = h.kategori[kunci] || { kategori: a.kategori_sesi, klasifikasi: klasLabel, wilayah_id: wil, wilayah: wil ? namaWilayah(ctx, wil) : '', sesi: 0, subtotal: 0, tarif: tarif, khusus: r ? r.sumber_tarif === 'khusus' : x.khusus };
      k.sesi++; k.subtotal += tarif; h.total_sesi++; h.honor_sesi += tarif; catatStatus(h, r ? r.status : '', tarif);
      h.rincian.push({ absen_id: a.absen_id, tanggal: a.tanggal, kategori: a.kategori_sesi, klasifikasi: klasLabel, wilayah: k.wilayah, kolam: (kl[a.kolam_id] || {}).nama_resmi || '-', tarif: tarif, status: r ? r.status : '', expense_id: r ? s(r.expense_id) : '', sesi_lebih: a.sesi_lebih === 'Y', pengganti: s(a.pengganti), peserta: (nama[a.absen_id] || []).map(function (p) { return ((sw[p.siswa_id] || {}).nama || '') + ' (' + p.status + ')'; }).join(', ') });
    });
    return Object.keys(hasil).map(function (k) {
      var h = hasil[k], rb = rec['BONUS:' + h.coach_id + ':' + bulan], b = bonusTarget(ctx, h.total_sesi);
      if (rb) { h.bonus = num(rb.nominal); h.bonus_status = rb.status; catatStatus(h, rb.status, h.bonus); } else { h.bonus = b ? num(b.bonus) : 0; h.bonus_status = ''; catatStatus(h, '', h.bonus); }
      h.bonus_tier = b ? { min: num(b.min), maks: num(b.maks), bonus: num(b.bonus) } : null; h.total = h.honor_sesi + h.bonus;
      h.kategori = Object.keys(h.kategori).map(function (x) { return h.kategori[x]; }); h.rincian = urut(h.rincian, function (r) { return r.tanggal; }, true); return h;
    }).sort(function (a, b) { return b.total - a.total; });
  }
  function svcHonorRekap(ctx, d) {
    var bulan = bulanValid(d.bulan) ? d.bulan : bulanDari(ctx.hariIni), semuaBoleh = punya(ctx, 'honor.rekap_lihat');
    if (semuaBoleh) {
      var data = rekapHonor(ctx, bulan, d.coach_id || '');
      return { bulan: bulan, nominal: true, semua: true, pelatih: data, pencairan: aturHonor(ctx), bolehBayar: punya(ctx, 'honor.bayar') && punya(ctx, 'kas.input'), bolehAturHonor: punya(ctx, 'honor.atur'),
        status_total: ['lunas', 'siap', 'menunggu', 'belum'].reduce(function (o, k) { o[k] = jumlah(data, function (x) { return x.status_total[k]; }); return o; }, {}), total: jumlah(data, function (x) { return x.total; }), honor_sesi: jumlah(data, function (x) { return x.honor_sesi; }), bonus: jumlah(data, function (x) { return x.bonus; }), total_sesi: jumlah(data, function (x) { return x.total_sesi; }), kategori: daftarKategori(ctx), bonus_target: aturan(ctx).bonus_target, tertutup: bulanTertutup(ctx, bulan + '-01'), bolehTarif: ctx.me.peran === 'owner' };
    }
    if (ctx.me.peran === 'pelatih' && punya(ctx, 'honor.rekap_sendiri')) {
      var nominal = punya(ctx, 'honor.nominal_sendiri'), x = rekapHonor(ctx, bulan, ctx.me.coach_id)[0] || { coach_id: ctx.me.coach_id, nama: ctx.me.nama, kategori: [], total_sesi: 0, honor_sesi: 0, bonus: 0, total: 0, rincian: [] };
      if (!nominal) { delete x.total; delete x.honor_sesi; delete x.bonus; delete x.bonus_tier; delete x.status_total; x.kategori.forEach(function (k) { delete k.tarif; delete k.subtotal; delete k.khusus; }); x.rincian.forEach(function (r) { delete r.tarif; delete r.expense_id; }); }
      /* target sesi tetap ditampilkan (tanpa nominal bila tidak diizinkan) agar pelatih tahu jarak ke bonus */
      var target = (aturan(ctx).bonus_target || []).map(function (t) { return nominal ? { min: num(t.min), maks: num(t.maks), bonus: num(t.bonus) } : { min: num(t.min), maks: num(t.maks) }; });
      return { bulan: bulan, nominal: nominal, semua: false, pelatih: [x], bonus_target: target, tertutup: bulanTertutup(ctx, bulan + '-01') };
    }
    throw Gagal('Anda tidak memiliki izin melihat rekap honor.', 'FORBIDDEN');
  }

  /* ---------- 13b. Honor per pertemuan usai & pencairan (v1.4) ----------
   * Sesi "usai" = Absensi_Sesi aktif dengan dihitung = 'Y'. Setiap sesi usai sejak honor_pencairan.mulai
   * otomatis punya satu record Honor_Pelatih (absen_id unik) → READY_TO_PAY, atau PENDING_VERIFICATION bila
   * verifikasi Admin aktif. Dibayar lewat Input Pengeluaran → PAID + expense_id (tidak bisa dibayar ganda). */
  function aturHonor(ctx) { return atur(ctx, 'honor_pencairan'); }
  function honorAbsen(ctx, absenId) { return semua(ctx, 'Honor_Pelatih').filter(function (h) { return h.absen_id === absenId && h.status !== 'BATAL'; })[0] || null; }
  function labelLokasiPendek(kode) { return kode === 'home_visit' ? 'Home Visit' : 'Kolam'; }
  /* nominal + klasifikasi untuk satu absensi (dipakai saat membuat record & rekap sesi tanpa record) */
  function hitungHonorAbsen(ctx, a, cariH) {
    var e = cari(ctx, 'Paket_Aktif', a.enr_id) || {}, p = cari(ctx, 'Paket', e.paket_id) || null, k = klasPaket(p), kl = cari(ctx, 'Kolam', a.kolam_id) || {};
    if (!p) { var m = PETA_KATEGORI[a.kategori_sesi] || []; k = { program: m[0] || '', lokasi: m[1] || '', kelas: m[2] || 'privat', sesi: 0 }; }
    var wil = s(a.wilayah_id) || s(e.wilayah_id) || s(kl.wilayah_id);
    var t = (cariH || pencariHonor(ctx))({ program: k.program, lokasi: k.lokasi, kelas: k.kelas, wilayah: wil, tgl: a.tanggal, coach: a.coach_id, paket_id: s(e.paket_id), kategori: a.kategori_sesi });
    var label = [namaWilayah(ctx, wil) || 'Umum', labelKlas(ctx, 'program_type', k.program), labelLokasiPendek(k.lokasi), labelKlas(ctx, 'class_type', k.kelas)].filter(Boolean).join(' · ');
    return { nominal: t.tarif, sumber: t.sumber, khusus: t.khusus, wilayah_id: wil, program_type: k.program, location_type: k.lokasi, class_type: k.kelas, paket_id: s(e.paket_id), enr_id: a.enr_id, klasifikasi: label, kategori_sesi: a.kategori_sesi };
  }
  function buatHonorSesi(ctx, a, cariH) {
    if (!a || a.dihitung !== 'Y' || a.status_rekam === 'dikoreksi') return null;
    var cfg = aturHonor(ctx); if (!cfg.mulai || a.tanggal < cfg.mulai) return null;
    if (honorAbsen(ctx, a.absen_id)) return null;
    var x = hitungHonorAbsen(ctx, a, cariH);
    var row = { honor_id: idBaru(ctx, 'Honor_Pelatih'), jenis: 'sesi', absen_id: a.absen_id, coach_id: a.coach_id, tanggal: a.tanggal, periode: bulanDari(a.tanggal), enr_id: x.enr_id, paket_id: x.paket_id, wilayah_id: x.wilayah_id,
      program_type: x.program_type, location_type: x.location_type, class_type: x.class_type, kategori_sesi: x.kategori_sesi, klasifikasi: x.klasifikasi + ' · pertemuan ke-' + num(a.pertemuan_ke), nominal: x.nominal, sumber_tarif: x.sumber,
      status: cfg.verifikasi ? 'PENDING_VERIFICATION' : 'READY_TO_PAY', expense_id: '', diverifikasi_oleh: '', diverifikasi_at: '', dibayar_at: '', catatan: s(a.pengganti) ? 'Inval: ' + s(a.pengganti) : '', dibuat_at: kini(ctx) };
    tambah(ctx, 'Honor_Pelatih', [row]);
    return row;
  }
  /* Sesi usai sejak tanggal `dari` yang belum punya record honor → buat (dipakai saat mulai dimajukan / demo) */
  function sinkronHonor(ctx, dari) {
    var cariH = pencariHonor(ctx), ada = {}, n = 0;
    semua(ctx, 'Honor_Pelatih').forEach(function (h) { if (h.status !== 'BATAL') ada[h.absen_id] = 1; });
    semua(ctx, 'Absensi_Sesi').forEach(function (a) { if (a.dihitung === 'Y' && a.status_rekam !== 'dikoreksi' && a.tanggal >= dari && !ada[a.absen_id]) { if (buatHonorSesi(ctx, a, cariH)) n++; } });
    return n;
  }
  /* Bonus target bulan yang sudah lewat (mulai bulan honor_pencairan.mulai) yang belum tercatat */
  function bonusTertunda(ctx) {
    var cfg = aturHonor(ctx); if (!cfg.mulai) return [];
    var awal = bulanDari(cfg.mulai), kini0 = bulanDari(ctx.hariIni), hit = {}, ada = {}, co = peta(ctx, 'Pelatih'), out = [];
    semua(ctx, 'Absensi_Sesi').forEach(function (a) { var b = bulanDari(a.tanggal); if (a.dihitung === 'Y' && a.status_rekam !== 'dikoreksi' && b >= awal && b < kini0) { var k = a.coach_id + '|' + b; hit[k] = (hit[k] || 0) + 1; } });
    semua(ctx, 'Honor_Pelatih').forEach(function (h) { if (h.jenis === 'bonus' && h.status !== 'BATAL') ada[h.absen_id] = 1; });
    Object.keys(hit).forEach(function (k) {
      var a = k.split('|'), id = 'BONUS:' + a[0] + ':' + a[1]; if (ada[id]) return;
      var t = bonusTarget(ctx, hit[k]); if (!t) return;
      out.push({ honor_id: id, virtual: true, jenis: 'bonus', absen_id: id, coach_id: a[0], tanggal: a[1] + '-' + p2(hariDalamBulan(a[1])), periode: a[1], enr_id: '', paket_id: '', wilayah_id: s((co[a[0]] || {}).wilayah_id), program_type: '', location_type: '', class_type: '', kategori_sesi: 'Bonus target',
        klasifikasi: 'Bonus target ' + namaBulan(a[1]) + ' · ' + hit[k] + ' sesi (' + num(t.min) + (num(t.maks) ? '–' + num(t.maks) : '+') + ')', nominal: num(t.bonus), sumber_tarif: 'bonus', status: cfg.verifikasi ? 'PENDING_VERIFICATION' : 'READY_TO_PAY', expense_id: '', catatan: '', dibuat_at: '' });
    });
    return out;
  }
  function hariDalamBulan(b) { var a = b.split('-'); return new Date(Date.UTC(Number(a[0]), Number(a[1]), 0)).getUTCDate(); }
  function pastikanBonus(ctx) {
    var v = bonusTertunda(ctx); if (!v.length) return 0;
    tambah(ctx, 'Honor_Pelatih', v.map(function (x) { var o = salin(x); delete o.virtual; o.honor_id = idBaru(ctx, 'Honor_Pelatih'); o.dibuat_at = kini(ctx); o.diverifikasi_oleh = ''; o.diverifikasi_at = ''; o.dibayar_at = ''; return o; }));
    return v.length;
  }
  /* Kelompok pencairan (mode batch_periodic): mingguan Senin–Minggu, bulanan per bulan; bonus selalu bulanan */
  function grupHonor(ctx, h, cfg) {
    if (h.jenis === 'bonus' || cfg.periode === 'bulanan') { var b = h.periode || bulanDari(h.tanggal), akhir = b + '-' + p2(hariDalamBulan(b)); return { kunci: h.coach_id + '|' + b + (h.jenis === 'bonus' ? '|bonus' : ''), label: (h.jenis === 'bonus' ? 'Bonus ' : '') + namaBulan(b), akhir: akhir }; }
    var senin = geserTgl(h.tanggal, -(hariKe(h.tanggal) - 1)), minggu = geserTgl(senin, 6);
    return { kunci: h.coach_id + '|' + senin, label: 'Minggu ' + tglIndo(senin).replace(/ \d{4}$/, '') + ' – ' + tglIndo(minggu), akhir: minggu };
  }
  function itemHonor(ctx, h, cfg, co) {
    var g = grupHonor(ctx, h, cfg), o = { honor_id: h.honor_id, virtual: !!h.virtual, jenis: h.jenis, absen_id: h.absen_id, coach_id: h.coach_id, nama_pelatih: (co[h.coach_id] || {}).nama || h.coach_id, tanggal: h.tanggal, periode: h.periode,
      klasifikasi: h.klasifikasi, kategori_sesi: h.kategori_sesi, nominal: num(h.nominal), status: h.status, expense_id: s(h.expense_id), dibayar_at: s(h.dibayar_at), catatan: s(h.catatan), sumber_tarif: h.sumber_tarif, grup: g.kunci, grup_label: g.label, grup_akhir: g.akhir };
    o.grup_tutup = g.akhir < ctx.hariIni;
    o.bisa_bayar = o.status === 'READY_TO_PAY' && (cfg.mode !== 'batch_periodic' || o.grup_tutup);
    return o;
  }
  function svcHonorTagihan(ctx, d) {
    var bayar = punya(ctx, 'honor.bayar'), aturB = punya(ctx, 'honor.atur');
    if (!bayar && !aturB && !punya(ctx, 'honor.rekap_lihat')) throw Gagal('Anda tidak memiliki izin melihat tagihan honor.', 'FORBIDDEN');
    var cfg = aturHonor(ctx), co = peta(ctx, 'Pelatih'), coach = s(d.coach_id);
    var rec = semua(ctx, 'Honor_Pelatih').filter(function (h) { return h.status === 'PENDING_VERIFICATION' || h.status === 'READY_TO_PAY' || (d.lunas && h.status === 'PAID' && bulanDari(s(h.dibayar_at)) >= geserBulan(bulanDari(ctx.hariIni), -1)); }).concat(bonusTertunda(ctx));
    var semuaItem = rec.map(function (h) { return itemHonor(ctx, h, cfg, co); });
    var ringkas = {};
    semuaItem.forEach(function (x) {
      var r = ringkas[x.coach_id] = ringkas[x.coach_id] || { coach_id: x.coach_id, nama: x.nama_pelatih, wilayah: namaWilayah(ctx, (co[x.coach_id] || {}).wilayah_id), menunggu: { n: 0, total: 0 }, siap: { n: 0, total: 0 }, bisa: { n: 0, total: 0 } };
      if (x.status === 'PENDING_VERIFICATION') { r.menunggu.n++; r.menunggu.total += x.nominal; }
      if (x.status === 'READY_TO_PAY') { r.siap.n++; r.siap.total += x.nominal; if (x.bisa_bayar) { r.bisa.n++; r.bisa.total += x.nominal; } }
    });
    var items = urut(semuaItem.filter(function (x) { return !coach || x.coach_id === coach; }), function (x) { return x.tanggal + x.honor_id; });
    var grup = {}; items.forEach(function (x) { if (x.status === 'PAID') return; var g = grup[x.grup] = grup[x.grup] || { kunci: x.grup, label: x.grup_label, coach_id: x.coach_id, nama_pelatih: x.nama_pelatih, akhir: x.grup_akhir, tutup: x.grup_tutup, n: 0, total: 0, menunggu: 0, ids: [] }; g.n++; g.total += x.nominal; if (x.status === 'PENDING_VERIFICATION') g.menunggu++; else g.ids.push(x.honor_id); });
    var kat = semua(ctx, 'Kategori_Kas').filter(function (k) { return k.tipe === 'Pengeluaran' && /^honor pelatih$/i.test(s(k.nama)); })[0];
    return { pengaturan: cfg, pelatih: urut(Object.keys(ringkas).map(function (k) { return ringkas[k]; }), function (r) { return r.siap.total + r.menunggu.total; }, true), items: items, grup: urut(Object.keys(grup).map(function (k) { return grup[k]; }), function (g) { return g.akhir; }),
      metode: METODE_BAYAR, rekening: [], bolehBayar: bayar && punya(ctx, 'kas.input'), bolehAtur: aturB, kategori_honor: kat ? kat.nama : 'Honor Pelatih', hariIni: ctx.hariIni };
  }
  /* Ubah id virtual bonus (BONUS:...) → record nyata setelah dicatat */
  function idNyata(ctx, ids) {
    var butuh = ids.some(function (x) { return /^BONUS:/.test(x); }); if (butuh) pastikanBonus(ctx);
    var peta0 = {}; if (butuh) semua(ctx, 'Honor_Pelatih').forEach(function (h) { if (h.jenis === 'bonus' && h.status !== 'BATAL') peta0[h.absen_id] = h.honor_id; });
    return unik(ids.map(function (x) { return /^BONUS:/.test(x) ? peta0[x] : x; }).filter(Boolean));
  }
  function deskripsiHonor(ctx, list, namaPelatih) {
    var sesi = list.filter(function (h) { return h.jenis !== 'bonus'; }).length, bonus = list.length - sesi;
    return 'Honor ' + (sesi ? sesi + ' Sesi' : '') + (sesi && bonus ? ' + ' : '') + (bonus ? 'Bonus' : '') + ' - ' + namaPelatih + ': ' +
      list.map(function (h) { return (h.jenis === 'bonus' ? '' : '#' + h.absen_id + ' ' + tglIndo(h.tanggal).replace(/ \d{4}$/, '') + ' ') + s(h.klasifikasi).replace(/ · pertemuan ke-\d+$/, '').replace(/ · /g, ' ') + ' (' + rupiah(h.nominal).replace('Rp', '') + ')'; }).join(', ');
  }
  function svcHonorBayar(ctx, d) {
    wajibIzin(ctx, 'honor.bayar'); wajibIzin(ctx, 'kas.input');
    var cfg = aturHonor(ctx), ids = idNyata(ctx, (d.honor_ids || []).map(s)), coach = s(d.coach_id), f = {};
    if (!ids.length) throw Gagal('Pilih minimal satu item honor.', 'VALIDATION', { honor_ids: 'Pilih item' });
    var list = ids.map(function (id) { var h = cari(ctx, 'Honor_Pelatih', id); if (!h) throw Gagal('Item honor tidak ditemukan. Muat ulang halaman.', 'NOT_FOUND'); return h; });
    var sudah = list.filter(function (h) { return h.status === 'PAID' || s(h.expense_id); });
    if (sudah.length) throw Gagal('Sebagian honor sudah dibayar (' + sudah.map(function (h) { return s(h.expense_id); }).filter(Boolean).join(', ') + '). Muat ulang halaman.', 'DUPLIKAT');
    if (list.some(function (h) { return h.status !== 'READY_TO_PAY'; })) throw Gagal('Hanya honor berstatus Siap bayar yang bisa dibayar' + (cfg.verifikasi ? ' — setujui dulu sesi yang menunggu verifikasi.' : '.'), 'VALIDATION');
    if (coach && list.some(function (h) { return h.coach_id !== coach; })) throw Gagal('Semua item harus milik pelatih yang sama.', 'VALIDATION');
    coach = list[0].coach_id; if (list.some(function (h) { return h.coach_id !== coach; })) throw Gagal('Satu pengeluaran untuk satu pelatih.', 'VALIDATION');
    if (cfg.mode === 'batch_periodic') {
      var co0 = peta(ctx, 'Pelatih'), kunciDipilih = {};
      list.forEach(function (h) { var g = grupHonor(ctx, h, cfg); if (g.akhir >= ctx.hariIni) throw Gagal('Periode ' + g.label + ' belum selesai — mode pencairan per periode hanya mencairkan periode yang sudah lewat.', 'VALIDATION'); kunciDipilih[g.kunci] = 1; });
      var kurang = semua(ctx, 'Honor_Pelatih').filter(function (h) { return h.status === 'READY_TO_PAY' && h.coach_id === coach && kunciDipilih[grupHonor(ctx, h, cfg).kunci] && ids.indexOf(h.honor_id) < 0; });
      if (kurang.length) throw Gagal('Mode per periode: cairkan semua item dalam satu periode sekaligus (' + kurang.length + ' item belum dipilih).', 'VALIDATION');
      co0 = null;
    }
    var tanggal = s(d.tanggal) || ctx.hariIni; if (!tglValid(tanggal) || tanggal > ctx.hariIni) f.tanggal = 'Tanggal tidak valid';
    var metode = METODE_BAYAR.indexOf(s(d.metode)) >= 0 ? s(d.metode) : ''; if (!metode) f.metode = 'Pilih metode pembayaran';
    if (Object.keys(f).length) throw Gagal('Periksa kembali isian.', 'VALIDATION', f);
    wajibBulanTerbuka(ctx, tanggal, d.alasan);
    var kat = semua(ctx, 'Kategori_Kas').filter(function (k) { return k.tipe === 'Pengeluaran' && /^honor pelatih$/i.test(s(k.nama)); })[0];
    if (!kat) { kat = { kategori_id: idBaru(ctx, 'Kategori_Kas'), nama: 'Honor Pelatih', tipe: 'Pengeluaran', aktif: 'Y', sistem: 'T' }; tambah(ctx, 'Kategori_Kas', [kat]); }
    var pel = cari(ctx, 'Pelatih', coach) || { nama: coach }, total = jumlah(list, function (h) { return num(h.nominal); });
    if (total <= 0) throw Gagal('Total honor harus lebih dari 0.', 'VALIDATION');
    var bukti = '';
    if (d.bukti && d.bukti.base64) { validasiBerkas(d.bukti, 5); var bb = bagWIB(ctx.now); bukti = ctx.env.simpanBerkas({ nama: 'honor-' + ctx.env.acak(6) + '.' + s(d.bukti.nama || 'bukti.jpg').split('.').pop().toLowerCase(), mime: d.bukti.mime, base64: d.bukti.base64, folder: 'BuktiBayar/' + bb.y + '-' + p2(bb.m) }).id; }
    var desk = deskripsiHonor(ctx, list, pel.nama) + (s(d.catatan) ? ' · Catatan: ' + s(d.catatan).slice(0, 200) : '');
    var trx = { trx_id: idBaru(ctx, 'Transaksi'), tanggal: tanggal, tipe: 'Pengeluaran', kategori_id: kat.kategori_id, nama: ('Honor ' + list.length + ' item - ' + pel.nama).slice(0, 100), nominal: total, penjelasan: desk.slice(0, 3000), enr_id: '', bukti_file_id: bukti,
      status: 'aktif', alasan_batal: '', dibuat_oleh: oleh(ctx), dibuat_at: kini(ctx), diubah_oleh: '', diubah_at: '', metode_bayar: metode, sumber: 'honor' };
    tambah(ctx, 'Transaksi', [trx]);
    ubah(ctx, 'Honor_Pelatih', list.map(function (h) { return { honor_id: h.honor_id, status: 'PAID', expense_id: trx.trx_id, dibayar_at: kini(ctx) }; }));
    audit(ctx, 'HONOR_BAYAR', 'Transaksi:' + trx.trx_id, '', { pelatih: pel.nama, item: list.length, total: total, metode: metode });
    return { trx_id: trx.trx_id, total: total, n: list.length, deskripsi: desk };
  }
  function svcHonorVerifikasi(ctx, d) {
    wajibIzin(ctx, 'honor.atur');
    var ids = idNyata(ctx, (d.honor_ids || []).map(s)), ub = [];
    ids.forEach(function (id) { var h = cari(ctx, 'Honor_Pelatih', id); if (h && h.status === 'PENDING_VERIFICATION') ub.push({ honor_id: h.honor_id, status: 'READY_TO_PAY', diverifikasi_oleh: oleh(ctx), diverifikasi_at: kini(ctx) }); });
    if (!ub.length) throw Gagal('Tidak ada item yang menunggu verifikasi.', 'VALIDATION');
    ubah(ctx, 'Honor_Pelatih', ub);
    audit(ctx, 'HONOR_VERIFIKASI', 'Honor_Pelatih', '', ub.length + ' item disetujui');
    return { disetujui: ub.length };
  }
  function svcHonorAtur(ctx, d) {
    wajibIzin(ctx, 'honor.atur');
    var lama = aturHonor(ctx), x = d.nilai || {}, f = {};
    var baru = { mode: x.mode === 'batch_periodic' ? 'batch_periodic' : 'per_session', periode: x.periode === 'bulanan' ? 'bulanan' : 'mingguan', verifikasi: !!x.verifikasi, mulai: s(x.mulai) || lama.mulai };
    if (!tglValid(baru.mulai) || baru.mulai > ctx.hariIni) f.mulai = 'Tanggal tidak valid (maks. hari ini)';
    if (Object.keys(f).length) throw Gagal('Periksa kembali pengaturan.', 'VALIDATION', f);
    setAtur(ctx, 'honor_pencairan', baru);
    var n = baru.mulai < lama.mulai || !lama.mulai ? sinkronHonor(ctx, baru.mulai) : 0;
    audit(ctx, 'HONOR_ATUR', 'honor_pencairan', lama, baru);
    return { pengaturan: baru, dibuat: n };
  }
  /* Hitung ulang nominal record yang belum dibayar memakai matriks honor terbaru */
  function svcHonorHitungUlang(ctx, d) {
    wajibIzin(ctx, 'honor.atur');
    var cariH = pencariHonor(ctx), ub = [];
    semua(ctx, 'Honor_Pelatih').forEach(function (h) {
      if (h.jenis !== 'sesi' || (h.status !== 'READY_TO_PAY' && h.status !== 'PENDING_VERIFICATION')) return;
      var a = cari(ctx, 'Absensi_Sesi', h.absen_id); if (!a) return;
      var x = hitungHonorAbsen(ctx, a, cariH); if (x.nominal !== num(h.nominal)) ub.push({ honor_id: h.honor_id, nominal: x.nominal, sumber_tarif: x.sumber });
    });
    if (ub.length) { ubah(ctx, 'Honor_Pelatih', ub); audit(ctx, 'HONOR_HITUNG_ULANG', 'Honor_Pelatih', '', ub.length + ' item'); }
    return { berubah: ub.length };
  }
  /* Dipanggil koreksi absensi SEBELUM menulis apa pun: honor yang sudah dibayar tidak boleh hilang diam-diam */
  function cekHonorKoreksi(ctx, a0, dihitungBaru) {
    var h0 = honorAbsen(ctx, a0.absen_id);
    if (h0 && h0.status === 'PAID' && !dihitungBaru) throw Gagal('Honor sesi ini sudah dibayar (' + s(h0.expense_id) + '). Batalkan transaksi pengeluaran honor itu di Arus Kas dulu, lalu ulangi koreksi.', 'HONOR_DIBAYAR');
    return h0;
  }
  function honorSetelahKoreksi(ctx, h0, baru) {
    if (h0) {
      if (baru && baru.dihitung === 'Y') ubah(ctx, 'Honor_Pelatih', [{ honor_id: h0.honor_id, absen_id: baru.absen_id, catatan: (s(h0.catatan) + ' · dikoreksi').replace(/^ · /, '') }]);
      else ubah(ctx, 'Honor_Pelatih', [{ honor_id: h0.honor_id, status: 'BATAL', catatan: (s(h0.catatan) + ' · batal: sesi dikoreksi tidak dihitung').replace(/^ · /, '') }]);
    } else if (baru && baru.dihitung === 'Y') buatHonorSesi(ctx, baru);
  }

  /* ---------- 14. Tutup bulan (P2) ---------- */
  function svcTutupList(ctx) {
    var b0 = bulanDari(ctx.hariIni), aktifT = trxAktif(ctx), o = [];
    for (var i = 0; i < 12; i++) {
      var b = geserBulan(b0, -i), t = cari(ctx, 'Tutup_Bulan', b), k = ringkasKas(aktifT.filter(function (x) { return bulanDari(x.tanggal) === b; }));
      o.push({ periode: b, nama: namaBulan(b), tertutup: !!t, ditutup_oleh: t ? namaPengguna(ctx, t.ditutup_oleh) : '', waktu: t ? t.waktu : '', ringkasan: t ? jsonAman(t.ringkasan_json, {}) : null, kas: k, bisaTutup: !t && b < b0 });
    }
    return { rows: o, boleh: punya(ctx, 'tutup_bulan') };
  }
  function svcTutupBulan(ctx, d) {
    var b = s(d.periode); if (!bulanValid(b)) throw Gagal('Periode tidak valid.');
    if (b >= bulanDari(ctx.hariIni)) throw Gagal('Hanya bulan yang sudah berlalu yang dapat ditutup.');
    if (cari(ctx, 'Tutup_Bulan', b)) throw Gagal('Bulan ini sudah ditutup.');
    pastikanBonus(ctx);
    var k = ringkasKas(trxAktif(ctx).filter(function (x) { return bulanDari(x.tanggal) === b; })), h = rekapHonor(ctx, b, '');
    var ring = { kas: k, honor_total: jumlah(h, function (x) { return x.total; }), bonus_total: jumlah(h, function (x) { return x.bonus; }), sesi: jumlah(h, function (x) { return x.total_sesi; }), honor: h.map(function (x) { return { coach_id: x.coach_id, nama: x.nama, sesi: x.total_sesi, honor_sesi: x.honor_sesi, bonus: x.bonus, total: x.total }; }) };
    tambah(ctx, 'Tutup_Bulan', [{ periode: b, ditutup_oleh: oleh(ctx), waktu: kini(ctx), ringkasan_json: JSON.stringify(ring) }]);
    audit(ctx, 'TUTUP_BULAN', 'Periode ' + b, '', ring);
    return { periode: b, ringkasan: ring };
  }

  /* ---------- 15. Materi latihan ---------- */
  /* v1.4.1: sasaran materi. Kosong = pelatih (perilaku lama). Owner/Admin melihat semua; Pelatih & Orang Tua hanya yang ditujukan untuknya. */
  function untukMateri(m) { var u = s(m && m.untuk); return MATERI_UNTUK[u] ? u : 'pelatih'; }
  function materiTerlihat(ctx, m) {
    var p = ctx.me ? ctx.me.peran : '';
    if (p === 'owner' || p === 'admin') return true;
    var u = untukMateri(m); return u === 'semua' || u === p;
  }
  function svcMateriList(ctx, d) {
    var kelola = punya(ctx, 'materi.kelola'), q = s(d.q).toLowerCase();
    var boleh = semua(ctx, 'Materi').filter(function (m) { return materiTerlihat(ctx, m) && (kelola || m.aktif !== 'T'); });
    var rows = boleh.filter(function (m) { return (!d.kategori || m.kategori === d.kategori) && (!d.jenis || m.jenis === d.jenis) && (!d.untuk || untukMateri(m) === d.untuk) && (!q || (m.judul + ' ' + m.tag + ' ' + m.deskripsi).toLowerCase().indexOf(q) >= 0); });
    return { rows: urut(rows, function (m) { return m.dibuat_at; }, true).map(function (m) { var o = salin(m); o.untuk = untukMateri(m); o.url = m.drive_id ? ctx.env.urlBerkas(m.drive_id, true) : m.link; return o; }),
      kategori: unik(boleh.map(function (m) { return m.kategori; }).filter(Boolean)), kelola: kelola, untuk_label: MATERI_UNTUK };
  }
  function svcMateriSimpan(ctx, d) {
    var x = d.materi || {}, lama = x.materi_id ? wajibAda(ctx, 'Materi', x.materi_id, 'Materi') : null, f = {};
    var o = { judul: s(x.judul).slice(0, 120), kategori: s(x.kategori).slice(0, 40) || 'Umum', jenis: ['PDF', 'Video', 'Gambar', 'Teks'].indexOf(x.jenis) >= 0 ? x.jenis : 'Teks', link: s(x.link).slice(0, 500), tag: s(x.tag).slice(0, 120), deskripsi: s(x.deskripsi).slice(0, 2000), aktif: x.aktif === 'T' ? 'T' : 'Y' };
    o.untuk = MATERI_UNTUK[s(x.untuk)] ? s(x.untuk) : (lama ? untukMateri(lama) : 'pelatih');
    if (!o.judul) f.judul = 'Wajib diisi';
    if (o.link && !/^https:\/\//i.test(o.link)) f.link = 'Harus diawali https://';
    if (d.berkas && d.berkas.base64) {
      var okM = { PDF: /pdf/, Gambar: /image\/(png|jpe?g|webp)/, Video: /video\// }[o.jenis];
      if (!okM || !okM.test(s(d.berkas.mime))) f.berkas = 'Tipe berkas tidak sesuai jenis';
      else if (Math.floor(d.berkas.base64.length * 3 / 4) > 20 * 1024 * 1024) f.berkas = 'Maksimal 20 MB';
    }
    if (Object.keys(f).length) throw Gagal('Periksa kembali materi.', 'VALIDATION', f);
    if (d.berkas && d.berkas.base64) o.drive_id = ctx.env.simpanBerkas({ nama: s(d.berkas.nama) || 'materi', mime: d.berkas.mime, base64: d.berkas.base64, folder: 'Materi' }).id;
    if (lama) { o.materi_id = lama.materi_id; ubah(ctx, 'Materi', [o]); } else { o.materi_id = idBaru(ctx, 'Materi'); o.dibuat_at = kini(ctx); o.drive_id = o.drive_id || ''; tambah(ctx, 'Materi', [o]); }
    if (lama && untukMateri(lama) !== o.untuk) audit(ctx, 'MATERI_SASARAN', 'Materi:' + o.materi_id, MATERI_UNTUK[untukMateri(lama)], MATERI_UNTUK[o.untuk]);
    return { materi_id: o.materi_id, untuk: o.untuk };
  }

  /* ---------- 16. Laporan PDF (GAS HTML → PDF; demo: cetak dari browser) ---------- */
  function svcLaporan(ctx, d) {
    wajibIzin(ctx, 'laporan.ekspor');
    if (d.jenis === 'rekap') {
      wajibIzin(ctx, 'laporan.lihat');
      var rk = htmlRekap(ctx, svcRekap(ctx, d));
      return { judul: rk.judul, html: rk.html, pdf: ctx.env.htmlKePdf ? ctx.env.htmlKePdf(rk.html, rk.judul) : null, nama_berkas: rk.judul.replace(/[^\w]+/g, '_') + '.pdf' };
    }
    var bulan = bulanValid(d.bulan) ? d.bulan : bulanDari(ctx.hariIni), id = atur(ctx, 'identitas'), judul, kepala, baris;
    function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    if (d.jenis === 'honor') {
      if (!punya(ctx, 'honor.rekap_lihat')) throw Gagal('Tidak diizinkan.', 'FORBIDDEN');
      var h = rekapHonor(ctx, bulan, ''); judul = 'Rekap Honor Pelatih — ' + namaBulan(bulan); kepala = ['Pelatih', 'Rincian kategori', 'Sesi', 'Honor sesi', 'Bonus target', 'Total honor'];
      baris = h.map(function (x) { return [esc(x.nama), x.kategori.map(function (k) { return esc(k.kategori + (k.wilayah ? ' · ' + k.wilayah : '')) + ': ' + k.sesi + ' × ' + rupiah(k.tarif); }).join('<br>'), x.total_sesi, rupiah(x.honor_sesi), x.bonus ? rupiah(x.bonus) : '—', rupiah(x.total)]; });
      baris.push(['<b>Total</b>', '', jumlah(h, function (x) { return x.total_sesi; }), rupiah(jumlah(h, function (x) { return x.honor_sesi; })), rupiah(jumlah(h, function (x) { return x.bonus; })), '<b>' + rupiah(jumlah(h, function (x) { return x.total; })) + '</b>']);
    } else {
      wajibIzin(ctx, 'kas.lihat');
      var k = svcKasList(ctx, { bulan: bulan, status: 'aktif' }); judul = 'Laporan Arus Kas — ' + namaBulan(bulan); kepala = ['Tanggal', 'Kategori', 'Uraian', 'Masuk', 'Keluar'];
      baris = k.rows.slice().reverse().map(function (t) { return [tglIndo(t.tanggal), esc(t.kategori), esc(t.nama) + (t.penjelasan ? '<br><small>' + esc(t.penjelasan) + '</small>' : ''), t.tipe === 'Pemasukan' ? rupiah(t.nominal) : '', t.tipe === 'Pengeluaran' ? rupiah(t.nominal) : '']; });
      baris.push(['', '', '<b>Total</b>', '<b>' + rupiah(k.ringkas.masuk) + '</b>', '<b>' + rupiah(k.ringkas.keluar) + '</b>']);
      baris.push(['', '', 'Saldo awal ' + rupiah(k.ringkas.saldo_awal) + ' · Saldo akhir <b>' + rupiah(k.ringkas.saldo_akhir) + '</b>', '', '']);
    }
    var html = '<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;font-size:11px;color:#1E293B;margin:28px}h1{font-size:16px;margin:0}p{color:#475569;margin:4px 0 14px}table{width:100%;border-collapse:collapse}th{background:#1E2A4A;color:#fff;text-align:left;padding:6px}td{border-bottom:1px solid #E2E8F0;padding:6px;vertical-align:top}td:nth-child(n+4){text-align:right}</style></head><body>' +
      '<h1>' + esc(id.nama_app) + ' · ' + esc(judul) + '</h1><p>Dicetak ' + tglIndo(ctx.hariIni) + ' oleh ' + esc(ctx.me.nama) + '</p><table><thead><tr>' + kepala.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
      baris.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></body></html>';
    var pdf = ctx.env.htmlKePdf ? ctx.env.htmlKePdf(html, judul) : null;
    return { judul: judul, html: html, pdf: pdf, nama_berkas: judul.replace(/[^\w]+/g, '_') + '.pdf' };
  }

  /* ---------- 17. Dashboard per peran ---------- */
  function versiData(ctx) { return ctx.env.versiTabel ? ctx.env.versiTabel(['Paket_Aktif', 'Absensi_Sesi', 'Absensi_Peserta', 'Jadwal', 'Siswa', 'Pengaturan', 'Info_Kolam', 'Materi']) : String(ctx.now); }
  function aktivitasTerbaru(ctx, maks) {
    var a = [], sw = peta(ctx, 'Siswa'), co = peta(ctx, 'Pelatih'), kk = peta(ctx, 'Kategori_Kas'), ap = kelompok(semua(ctx, 'Absensi_Peserta'), function (p) { return p.absen_id; });
    urut(semua(ctx, 'Absensi_Sesi'), function (x) { return x.waktu_server; }, true).slice(0, 12).forEach(function (x) {
      if (x.status_rekam === 'dikoreksi') return;
      var ps = (ap[x.absen_id] || []).map(function (p) { return ((sw[p.siswa_id] || {}).nama || '').split(' ')[0] + ' ' + p.status; }).join(', ');
      a.push({ jenis: x.koreksi_dari ? 'koreksi' : 'absensi', waktu: x.waktu_server, judul: x.koreksi_dari ? 'Absensi dikoreksi' : 'Absensi sesi disimpan', teks: ((co[x.coach_id] || {}).nama || '') + ' · ' + ps, ref: x.absen_id });
    });
    urut(semua(ctx, 'Pendaftaran_Masuk'), function (x) { return x.dibuat_at; }, true).slice(0, 8).forEach(function (x) { var dd = jsonAman(x.data_json, {}); a.push({ jenis: 'daftar', waktu: x.dibuat_at, judul: x.tipe === 'perpanjangan' ? 'Perpanjangan masuk' : 'Pendaftaran masuk', teks: (dd.nama || '') + ' · ' + x.status, ref: x.id }); });
    if (punya(ctx, 'kas.lihat')) urut(semua(ctx, 'Transaksi'), function (x) { return x.dibuat_at; }, true).slice(0, 8).forEach(function (x) { a.push({ jenis: x.tipe === 'Pemasukan' ? 'masuk' : 'keluar', waktu: x.dibuat_at, judul: (x.tipe === 'Pemasukan' ? 'Kas masuk' : 'Kas keluar') + (x.status === 'batal' ? ' (batal)' : ''), teks: rupiah(x.nominal) + ' · ' + ((kk[x.kategori_id] || {}).nama || '') + ' · ' + x.nama, ref: x.trx_id }); });
    urut(semua(ctx, 'Buka_Kunci'), function (x) { return x.dibuat_at; }, true).slice(0, 5).forEach(function (x) { a.push({ jenis: 'kunci', waktu: x.dibuat_at, judul: 'Kunci absensi dibuka', teks: ((co[x.coach_id] || {}).nama || '') + ' · ' + tglIndo(x.tanggal) + ' — ' + x.alasan, ref: x.id }); });
    return urut(a, function (x) { return x.waktu; }, true).slice(0, maks || 8);
  }
  function svcDashAdmin(ctx) {
    if (ctx.me.peran !== 'owner' && ctx.me.peran !== 'admin') throw Gagal('Tidak diizinkan.', 'FORBIDDEN');
    var enrs = semua(ctx, 'Paket_Aktif').filter(function (e) { return e.status !== 'Selesai'; }).map(function (e) { return ringkasEnr(ctx, e); });
    var aktifSiswa = {}; enrs.forEach(function (e) { if (e.status === 'Aktif') e.peserta.forEach(function (p) { aktifSiswa[p.siswa_id] = 1; }); });
    var bulan = bulanDari(ctx.hariIni), baruBulan = semua(ctx, 'Paket_Aktif').filter(function (e) { return e.tipe === 'Pendaftaran' && bulanDari(e.tgl_mulai) === bulan; }).length;
    var habis = enrs.filter(function (e) { return e.status === 'HABIS'; }), sisa1 = enrs.filter(function (e) { return e.status === 'Aktif' && e.sisa === 1; });
    var perlu = urut(habis, function (e) { return e.hari_habis; }, true).concat(sisa1);
    var sesi = sesiTanggal(ctx, ctx.hariIni, ''), kas = null;
    if (punya(ctx, 'kas.lihat')) {
      var t = trxAktif(ctx), k = ringkasKas(t.filter(function (x) { return bulanDari(x.tanggal) === bulan; })), tren = [];
      for (var i = 5; i >= 0; i--) { var b = geserBulan(bulan, -i); tren.push(ringkasKas(t.filter(function (x) { return bulanDari(x.tanggal) === b; })).masuk); }
      kas = { masuk: k.masuk, keluar: k.keluar, saldo: k.saldo, saldo_total: ringkasKas(t).saldo, tren_masuk: tren };
    }
    return {
      nama: ctx.me.nama, hariIni: ctx.hariIni, kpi: { siswa_aktif: Object.keys(aktifSiswa).length, baru_bulan_ini: baruBulan, perlu: perlu.length, habis: habis.length, sisa1: sisa1.length, habis_lama: habis.filter(function (e) { return e.hari_habis > 3; }).length,
        sesi_total: sesi.length, sesi_sudah: sesi.filter(function (x) { return x.absen; }).length, sesi_belum: sesi.filter(function (x) { return !x.absen; }).length },
      perlu: perlu.slice(0, 12), sesi: sesi, batas: infoBatas(ctx, ctx.hariIni, ''), kas: kas,
      pendaftaran: urut(semua(ctx, 'Pendaftaran_Masuk').filter(function (r) { return r.status === 'Baru'; }), function (r) { return r.dibuat_at; }, true).slice(0, 5).map(function (r) { var dd = jsonAman(r.data_json, {}), p = cari(ctx, 'Paket', dd.paket); return { id: r.id, tipe: r.tipe, nama: dd.nama, paket: p ? p.nama : '-', kategori: kategoriSesi(p), dibuat_at: r.dibuat_at, bukti: !!r.bukti_file_id }; }),
      pendaftaran_baru: semua(ctx, 'Pendaftaran_Masuk').filter(function (r) { return r.status === 'Baru'; }).length,
      aktivitas: aktivitasTerbaru(ctx, 8),
      perhatian: perhatianCepat(ctx, enrs, sesi), info_kolam: infoKolamUntuk(ctx, ctx.hariIni, null), kolam: aktif(semua(ctx, 'Kolam')).map(function (k) { return { kolam_id: k.kolam_id, nama: k.nama_resmi }; }),
      bisa: { link: punya(ctx, 'pendaftaran.link'), verifikasi: punya(ctx, 'pendaftaran.verifikasi'), kas: punya(ctx, 'kas.input'), buka: punya(ctx, 'absensi.buka_kunci'), input: punya(ctx, 'absensi.input'), info_kolam: punya(ctx, 'jadwal.kelola') }
    };
  }
  function kejadianMendatang(ctx, enrId, nHari) {
    var rows = semua(ctx, 'Jadwal').filter(function (j) { return j.enr_id === enrId && j.aktif !== 'T' && j.status_slot === 'Terisi'; }), o = [], b = bagWIB(ctx.now), menitKini = b.H * 60 + b.M;
    var sudah = {}; absensiAktifEnr(ctx, enrId).forEach(function (a) { sudah[a.tanggal] = 1; });
    for (var i = 0; i < nHari; i++) {
      var t = geserTgl(ctx.hariIni, i), h = hariKe(t);
      rows.forEach(function (j) { if (num(j.hari) !== h || sudah[t]) return; if (i === 0 && j.jam_selesai && menitDari(j.jam_selesai) < menitKini) return; o.push({ tanggal: t, hari: NAMA_HARI[h], jam_mulai: j.jam_mulai, jam_selesai: j.jam_selesai, fleksibel: j.fleksibel === 'Y', pelatih: (cari(ctx, 'Pelatih', j.coach_id) || {}).nama || '-', kolam: (cari(ctx, 'Kolam', j.kolam_id) || {}).nama_resmi || '-', tipe_air: (cari(ctx, 'Kolam', j.kolam_id) || {}).tipe_air || '' }); });
    }
    return o;
  }
  function svcDashPelatih(ctx) {
    if (ctx.me.peran !== 'pelatih') throw Gagal('Portal ini khusus pelatih.', 'FORBIDDEN');
    var sesi = sesiTanggal(ctx, ctx.hariIni, ctx.me.coach_id), bulan = bulanDari(ctx.hariIni), besok = sesiTanggal(ctx, geserTgl(ctx.hariIni, 1), ctx.me.coach_id);
    var dihitung = semua(ctx, 'Absensi_Sesi').filter(function (a) { return a.coach_id === ctx.me.coach_id && a.status_rekam !== 'dikoreksi' && a.dihitung === 'Y' && bulanDari(a.tanggal) === bulan; }).length;
    var kemarin = geserTgl(ctx.hariIni, -1), kunciKemarin = sesiTanggal(ctx, kemarin, ctx.me.coach_id).filter(function (x) { return !x.absen; });
    return { nama: ctx.me.nama, hariIni: ctx.hariIni, sesi: sesi, besok: besok.length, info_kolam: infoKolamUntuk(ctx, ctx.hariIni, null), batas: infoBatas(ctx, ctx.hariIni, ctx.me.coach_id), sesi_bulan_ini: dihitung,
      belum_kemarin: kunciKemarin.map(function (x) { return { enr_id: x.enr_id, peserta: x.enr.peserta.map(function (p) { return p.nama; }).join(' & '), batas: x.batas }; }),
      aturan: { status_dihitung: aturan(ctx).status_dihitung, absensi_paket_habis: aturan(ctx).absensi_paket_habis },
      materi: materiTerbaru(ctx, 4) };
  }
  /* v1.4.1: materi terbaru sesuai sasaran peran yang membuka */
  function materiTerbaru(ctx, n) {
    if (!punya(ctx, 'materi.lihat')) return [];
    return urut(aktif(semua(ctx, 'Materi')).filter(function (m) { return materiTerlihat(ctx, m); }), function (m) { return m.dibuat_at; }, true).slice(0, n)
      .map(function (m) { return { materi_id: m.materi_id, judul: m.judul, jenis: m.jenis, kategori: m.kategori }; });
  }
  function svcDashOrtu(ctx) {
    if (ctx.me.peran !== 'ortu') throw Gagal('Portal ini khusus orang tua.', 'FORBIDDEN');
    var id = atur(ctx, 'identitas'), anak = [], jadwal = [], riwayat = [], kolamAnak = {};
    ctx.me.siswa_ids.forEach(function (sid) {
      var sw = cari(ctx, 'Siswa', sid); if (!sw) return;
      var e = enrTerbaruSiswa(ctx, sid), r = e ? ringkasEnr(ctx, e) : null, nxt = e ? kejadianMendatang(ctx, e.enr_id, 21) : [];
      if (e) { kolamAnak[e.kolam_id] = 1; semua(ctx, 'Jadwal').forEach(function (j) { if (j.enr_id === e.enr_id && j.aktif !== 'T') kolamAnak[j.kolam_id] = 1; }); }
      anak.push({ siswa_id: sid, nama: sw.nama, kategori: sw.kategori, usia: usia(sw.tgl_lahir, ctx.hariIni), kode_akses: sw.kode_akses, paket: r, berikutnya: nxt[0] || null });
      nxt.slice(0, 6).forEach(function (x) { x.siswa = sw.nama; x.kategori = r ? r.kategori : ''; jadwal.push(x); });
      (pesertaPeta(ctx).siswa[sid] || []).forEach(function (enrId) {
        var e0 = ringkasEnr(ctx, cari(ctx, 'Paket_Aktif', enrId));
        riwayatEnr(ctx, enrId).forEach(function (a) { var me = a.peserta.filter(function (p) { return p.siswa_id === sid; })[0]; if (me) riwayat.push({ siswa_id: sid, siswa: sw.nama, absen_id: a.absen_id, tanggal: a.tanggal, pertemuan_ke: a.pertemuan_ke, pelatih: a.pelatih, pengganti: a.pengganti || '', kolam: a.kolam, kategori: a.kategori, status: me.status, dihitung: a.dihitung, sesi_total: e0 ? num(e0.sesi_total) : 0, paket: e0 ? e0.paket : '', catatan_sesi: a.catatan_latihan || '', catatan_anak: me.catatan || '', waktu: a.waktu_server }); });
      });
    });
    return { nama: ctx.me.nama, anak: anak, jadwal: urut(jadwal, function (x) { return x.tanggal + x.jam_mulai; }), riwayat: urut(riwayat, function (x) { return x.tanggal + (x.waktu || ''); }, true).slice(0, 120), materi: materiTerbaru(ctx, 3),
      kontak_admin: id.kontak_admin, nama_app: id.nama_app, versi: versiData(ctx), info_kolam: infoKolamUntuk(ctx, ctx.hariIni, Object.keys(kolamAnak)) };
  }
  function svcOrtuVersi(ctx) { return { versi: versiData(ctx) }; }

  /* ---------- 18. Analitik (menu baru) ---------- */
  function svcAnalitik(ctx, d) {
    var n = num(d.bulan_ke) === 6 ? 6 : 12, b0 = bulanDari(ctx.hariIni), bulanList = [];
    for (var i = n - 1; i >= 0; i--) bulanList.push(geserBulan(b0, -i));
    var awal = bulanList[0], pk = peta(ctx, 'Paket'), kl = peta(ctx, 'Kolam'), kk = peta(ctx, 'Kategori_Kas'), pe = peta(ctx, 'Paket_Aktif');
    var trx = trxAktif(ctx).filter(function (t) { return bulanDari(t.tanggal) >= awal; }), enrs = semua(ctx, 'Paket_Aktif');
    var sesi = semua(ctx, 'Absensi_Sesi').filter(function (a) { return a.status_rekam !== 'dikoreksi' && bulanDari(a.tanggal) >= awal; });
    var ap = kelompok(semua(ctx, 'Absensi_Peserta'), function (p) { return p.absen_id; });
    var perBulan = bulanList.map(function (b) {
      var t = trx.filter(function (x) { return bulanDari(x.tanggal) === b; }), k = ringkasKas(t), sb = sesi.filter(function (a) { return bulanDari(a.tanggal) === b; }), siswa = {}, hadir = 0, totalP = 0;
      sb.forEach(function (a) { (ap[a.absen_id] || []).forEach(function (p) { siswa[p.siswa_id] = 1; totalP++; if (p.status === 'Hadir') hadir++; }); });
      var eb = enrs.filter(function (e) { return bulanDari(e.tgl_mulai) === b; });
      return { bulan: b, label: NAMA_BULAN[Number(b.slice(5)) - 1].slice(0, 3) + ' ' + b.slice(2, 4), masuk: k.masuk, keluar: k.keluar, laba: k.saldo,
        baru: eb.filter(function (e) { return e.tipe === 'Pendaftaran' && (pk[e.paket_id] || {}).jenis !== 'Trial'; }).length, perpanjangan: eb.filter(function (e) { return e.tipe === 'Perpanjangan'; }).length,
        trial: eb.filter(function (e) { return (pk[e.paket_id] || {}).jenis === 'Trial'; }).length, sesi: sb.filter(function (a) { return a.dihitung === 'Y'; }).length, siswa_aktif: Object.keys(siswa).length, kehadiran: totalP ? Math.round(hadir / totalP * 1000) / 10 : 0 };
    });
    var perKategori = {}, perJenis = {}, perKolam = {}, perPaket = {};
    trx.filter(function (t) { return t.tipe === 'Pemasukan'; }).forEach(function (t) {
      var e = pe[t.enr_id], p = e ? pk[e.paket_id] : null, kat = p ? kategoriSesi(p) : ((kk[t.kategori_id] || {}).nama || 'Lainnya'), jen = p ? p.jenis : 'Non-paket', kol = e ? ((kl[e.kolam_id] || {}).nama_resmi || '-') : 'Non-paket';
      perKategori[kat] = (perKategori[kat] || 0) + num(t.nominal); perJenis[jen] = (perJenis[jen] || 0) + num(t.nominal); perKolam[kol] = (perKolam[kol] || 0) + num(t.nominal);
      if (p) { var x = perPaket[p.paket_id] = perPaket[p.paket_id] || { nama: p.nama, kategori: kategoriSesi(p), nilai: 0, jumlah: 0 }; x.nilai += num(t.nominal); if (!/^Biaya tambahan/.test(t.penjelasan)) x.jumlah++; }
    });
    function keDaftar(m) { var tot = jumlah(Object.keys(m), function (k) { return m[k]; }); return Object.keys(m).map(function (k) { return { nama: k, nilai: m[k], persen: tot ? Math.round(m[k] / tot * 1000) / 10 : 0 }; }).sort(function (a, b) { return b.nilai - a.nilai; }); }
    var selesai = enrs.filter(function (e) { var st = statusEfektif(ctx, e).status, j = (pk[e.paket_id] || {}).jenis; return j !== 'Trial' && (st === 'HABIS' || st === 'Selesai') && bulanDari(e.habis_at || e.selesai_at || e.tgl_mulai) >= awal; });
    var anak = {}; enrs.forEach(function (e) { if (e.induk_enr_id) anak[e.induk_enr_id] = 1; });
    var diperpanjang = selesai.filter(function (e) { return anak[e.enr_id]; }).length;
    var pp = pesertaPeta(ctx), trialSiswa = {}, konversi = 0;
    enrs.forEach(function (e) { if ((pk[e.paket_id] || {}).jenis === 'Trial' && bulanDari(e.tgl_mulai) >= awal) (pp.enr[e.enr_id] || []).forEach(function (sid) { trialSiswa[sid] = e.tgl_mulai; }); });
    Object.keys(trialSiswa).forEach(function (sid) { if ((pp.siswa[sid] || []).some(function (id) { var e = pe[id]; return e && (pk[e.paket_id] || {}).jenis !== 'Trial' && e.tgl_mulai >= trialSiswa[sid]; })) konversi++; });
    var co = peta(ctx, 'Pelatih'), bLalu = geserBulan(b0, -1), perPelatih = {};
    sesi.forEach(function (a) { if (a.dihitung !== 'Y') return; var b = bulanDari(a.tanggal); if (b !== b0 && b !== bLalu) return; var x = perPelatih[a.coach_id] = perPelatih[a.coach_id] || { nama: (co[a.coach_id] || {}).nama || a.coach_id, ini: 0, lalu: 0 }; if (b === b0) x.ini++; else x.lalu++; });
    var ini = perBulan[perBulan.length - 1], lalu = perBulan[perBulan.length - 2] || { masuk: 0, siswa_aktif: 0 }, totalMasuk = jumlah(perBulan, function (x) { return x.masuk; });
    var habisLama = enrs.filter(function (e) { var r = ringkasEnr(ctx, e); return r.status === 'HABIS' && r.hari_habis > 3; }).length;
    var siswaAktifKini = {}; enrs.forEach(function (e) { if (statusEfektif(ctx, e).status === 'Aktif') (pp.enr[e.enr_id] || []).forEach(function (sid) { siswaAktifKini[sid] = 1; }); });
    var kategoriL = keDaftar(perKategori), kpi = {
      pendapatan_periode: totalMasuk, rata_bulanan: Math.round(totalMasuk / n), laba_periode: jumlah(perBulan, function (x) { return x.laba; }),
      pendapatan_bulan_ini: ini.masuk, tumbuh: lalu.masuk ? Math.round((ini.masuk - lalu.masuk) / lalu.masuk * 1000) / 10 : null,
      siswa_aktif: Object.keys(siswaAktifKini).length, arpu: ini.siswa_aktif ? Math.round(ini.masuk / ini.siswa_aktif) : 0,
      tingkat_perpanjangan: selesai.length ? Math.round(diperpanjang / selesai.length * 1000) / 10 : null, paket_berakhir: selesai.length, diperpanjang: diperpanjang,
      konversi_trial: Object.keys(trialSiswa).length ? Math.round(konversi / Object.keys(trialSiswa).length * 1000) / 10 : null, trial: Object.keys(trialSiswa).length, trial_lanjut: konversi,
      kehadiran: (function () { var a = 0, b = 0; perBulan.forEach(function (x) { if (x.kehadiran) { a += x.kehadiran; b++; } }); return b ? Math.round(a / b * 10) / 10 : 0; })(), habis_lama: habisLama
    };
    var wawasan = [];
    if (kpi.tumbuh != null) wawasan.push({ jenis: kpi.tumbuh >= 0 ? 'naik' : 'turun', teks: 'Pendapatan ' + namaBulan(b0) + ' ' + (kpi.tumbuh >= 0 ? 'naik ' : 'turun ') + String(Math.abs(kpi.tumbuh)).replace('.', ',') + '% dibanding bulan lalu.' });
    if (kategoriL[0]) wawasan.push({ jenis: 'info', teks: 'Kategori penyumbang terbesar: ' + kategoriL[0].nama + ' (' + String(kategoriL[0].persen).replace('.', ',') + '% pendapatan periode ini).' });
    if (kpi.tingkat_perpanjangan != null) wawasan.push({ jenis: kpi.tingkat_perpanjangan >= 60 ? 'naik' : 'waspada', teks: diperpanjang + ' dari ' + selesai.length + ' paket yang berakhir diperpanjang (' + String(kpi.tingkat_perpanjangan).replace('.', ',') + '%).' });
    if (habisLama) wawasan.push({ jenis: 'waspada', teks: habisLama + ' paket HABIS belum ditindaklanjuti lebih dari 3 hari — target 0.' });
    if (kpi.konversi_trial != null) wawasan.push({ jenis: 'info', teks: konversi + ' dari ' + kpi.trial + ' peserta Trial lanjut ke paket reguler (' + String(kpi.konversi_trial).replace('.', ',') + '%).' });
    return { bulan: bulanList, perBulan: perBulan, kpi: kpi, perKategori: kategoriL, perJenis: keDaftar(perJenis), perKolam: keDaftar(perKolam),
      perPaket: Object.keys(perPaket).map(function (k) { return perPaket[k]; }).sort(function (a, b) { return b.nilai - a.nilai; }).slice(0, 8),
      perPelatih: Object.keys(perPelatih).map(function (k) { return perPelatih[k]; }).sort(function (a, b) { return b.ini - a.ini; }), wawasan: wawasan, periode: n };
  }
  /* ---------- 19. Halaman masuk (slideshow) & email ringkas ke Owner (PRD 4.5, P2) ---------- */
  /* Email Owner dikumpulkan dulu, lalu dikirim SETELAH kunci dilepas (lihat jalankan) */
  function emailOwner(ctx, subjek, pesan) {
    try {
      var id = atur(ctx, 'identitas');
      if (!emailValid(id.email_owner)) return;
      ctx._email.push({ ke: s(id.email_owner), subjek: '[' + id.nama_app + '] ' + subjek, pesan: pesan, nama: id.nama_app });
    } catch (e) { }
  }
  function kirimEmailTertunda(ctx) {
    if (!ctx._email.length || !ctx.env.emailKirim) return;
    ctx._email.forEach(function (m) { try { ctx.env.emailKirim(m); } catch (e) { } });
    ctx._email = [];
  }

  /* Tautan Google Drive (berbagi/unduh/buka) → URL gambar langsung */
  function urlGambarSlide(u) {
    u = s(u);
    var m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)([-\w]{25,})/) || u.match(/docs\.google\.com\/uc\?(?:export=\w+&)?id=([-\w]{25,})/);
    if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1920';
    return u;
  }
  function validasiLogin(ctx, v) {
    var o = salin(PENGATURAN_BAWAAN.login), f = {};
    var daftar = (Array.isArray(v.slides) ? v.slides : []).map(urlGambarSlide).filter(Boolean);
    if (daftar.length > LOGIN_MAKS_SLIDE) f.slides = 'Maksimal ' + LOGIN_MAKS_SLIDE + ' gambar';
    daftar.forEach(function (u) {
      var ok = /^https:\/\/[^\s"'<>]{8,600}$/.test(u) || (ctx.env.mode === 'demo' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(u)) || /^assets\/[\w\/.-]{3,120}$/.test(u);
      if (!ok) f.slides = 'Alamat gambar harus diawali https:// (atau tautan Google Drive yang dibagikan publik).';
    });
    o.slides = daftar.slice(0, LOGIN_MAKS_SLIDE);
    o.headline = s(v.headline).slice(0, 90); if (!o.headline) f.headline = 'Judul wajib diisi';
    o.subjudul = s(v.subjudul).slice(0, 180);
    var d = Math.round(num(v.durasi));
    if (d < 3000 || d > 15000) f.durasi = 'Antara 3.000 dan 15.000 ms'; else o.durasi = d;
    if (Object.keys(f).length) throw Gagal('Periksa kembali pengaturan halaman masuk.', 'VALIDATION', f);
    return o;
  }
  /* Unggah satu gambar slide → Drive (publik, folder Logo/Masuk). Daftar slide baru tersimpan saat "Simpan". */
  function svcUnggahSlide(ctx, d) {
    wajibIzin(ctx, 'pengaturan.tampilan');
    var b = d.berkas || {};
    if (['image/jpeg', 'image/png', 'image/webp'].indexOf(b.mime) < 0) throw Gagal('Format gambar harus JPG, PNG, atau WEBP.', 'VALIDATION', { slide: 'JPG/PNG/WEBP' });
    if (Math.floor(String(b.base64 || '').length * 3 / 4) > 3 * 1024 * 1024) throw Gagal('Ukuran gambar maksimal 3 MB.', 'VALIDATION', { slide: 'Maks 3 MB' });
    var ext = b.mime === 'image/png' ? 'png' : b.mime === 'image/webp' ? 'webp' : 'jpg';
    var f = ctx.env.simpanBerkas({ nama: 'masuk-' + ctx.env.acak(8) + '.' + ext, mime: b.mime, base64: b.base64, folder: 'Logo/Masuk', publik: true, lebar: 1920 });
    audit(ctx, 'PENGATURAN', 'login.unggah', '', f.id);
    return { url: f.url };
  }
  /* ---------- 20. Perhatian cepat (dashboard) & info kondisi kolam harian ---------- */
  var STATUS_ABSEN_TIDAK = ['Izin', 'Hangus'];
  /* Tiga filter sekali klik di dashboard Admin/Owner */
  function perhatianCepat(ctx, enrs, sesiHari) {
    var b = bagWIB(ctx.now), menitKini = b.H * 60 + b.M;
    var habis3 = enrs.filter(function (e) { return e.status === 'HABIS' && e.hari_habis > 3; }).sort(function (a, c) { return c.hari_habis - a.hari_habis; }).map(function (e) {
      return { enr_id: e.enr_id, siswa_id: (e.peserta[0] || {}).siswa_id, nama: e.peserta.map(function (p) { return p.nama; }).join(' & '), paket: e.paket, kategori: e.kategori, hari_habis: e.hari_habis };
    });
    /* Izin/Hangus pada 2 pertemuan terakhir berturut-turut (per peserta, paket yang masih berjalan) */
    var ap = kelompok(semua(ctx, 'Absensi_Peserta'), function (p) { return p.absen_id; }), absen2 = [];
    var perEnr = kelompok(semua(ctx, 'Absensi_Sesi').filter(function (a) { return a.status_rekam !== 'dikoreksi'; }), function (a) { return a.enr_id; });
    enrs.forEach(function (e) {
      var rows = urut(perEnr[e.enr_id] || [], function (a) { return a.tanggal + a.waktu_server; }, true);
      if (rows.length < 2) return;
      e.peserta.forEach(function (p) {
        var st = [];
        rows.some(function (a) { var x = (ap[a.absen_id] || []).filter(function (q) { return q.siswa_id === p.siswa_id; })[0]; if (x) st.push({ status: x.status, tanggal: a.tanggal }); return st.length >= 2; });
        if (st.length === 2 && STATUS_ABSEN_TIDAK.indexOf(st[0].status) >= 0 && STATUS_ABSEN_TIDAK.indexOf(st[1].status) >= 0)
          absen2.push({ enr_id: e.enr_id, siswa_id: p.siswa_id, nama: p.nama, paket: e.paket, kategori: e.kategori, status: [st[0].status, st[1].status], terakhir: st[0].tanggal });
      });
    });
    var belum = (sesiHari || []).filter(function (x) { return !x.absen && x.jam_mulai && menitDari(x.jam_mulai) <= menitKini; }).map(function (x) {
      return { enr_id: x.enr_id, jam_mulai: x.jam_mulai, jam_selesai: x.jam_selesai, pelatih: x.pelatih, coach_id: x.coach_id, nama: x.enr.peserta.map(function (p) { return p.nama; }).join(' & '), kategori: x.enr.kategori, kolam: x.enr.kolam };
    });
    return { habis3: habis3, absen2: urut(absen2, function (x) { return x.terakhir; }, true), belum_absen: belum };
  }

  /* Info kolam: per tanggal & per kolam ('' = semua kolam); otomatis tidak tampil setelah tanggalnya lewat */
  var LEVEL_INFO = ['info', 'waspada', 'penting'];
  function infoKolamUntuk(ctx, tanggal, kolamIds) {
    var kl = peta(ctx, 'Kolam'), rows;
    /* sheet Info_Kolam dibuat setupAppEnvironment v1.2; bila belum dijalankan, dashboard tetap tampil tanpa banner */
    try { rows = semua(ctx, 'Info_Kolam'); } catch (e) { return []; }
    return urut(rows.filter(function (i) {
      return i.aktif !== 'T' && i.tanggal === tanggal && (!kolamIds || !i.kolam_id || kolamIds.indexOf(i.kolam_id) >= 0);
    }), function (i) { return LEVEL_INFO.indexOf(i.level) * -1 + '|' + i.dibuat_at; }).map(function (i) {
      return { info_id: i.info_id, tanggal: i.tanggal, kolam_id: i.kolam_id, kolam: i.kolam_id ? ((kl[i.kolam_id] || {}).nama_resmi || i.kolam_id) : 'Semua kolam', level: i.level, pesan: i.pesan };
    });
  }
  function svcInfoKolamList(ctx, d) {
    var dari = tglValid(d.tanggal) ? d.tanggal : ctx.hariIni, sampai = geserTgl(dari, 14), kl = peta(ctx, 'Kolam');
    var rows = semua(ctx, 'Info_Kolam').filter(function (i) { return i.aktif !== 'T' && i.tanggal >= dari && i.tanggal <= sampai; });
    return { rows: urut(rows, function (i) { return i.tanggal + i.dibuat_at; }).map(function (i) { var o = salin(i); o.kolam = i.kolam_id ? ((kl[i.kolam_id] || {}).nama_resmi || i.kolam_id) : 'Semua kolam'; o.oleh = namaPengguna(ctx, i.dibuat_oleh); return o; }),
      kolam: aktif(semua(ctx, 'Kolam')).map(function (k) { return { kolam_id: k.kolam_id, nama: k.nama_resmi }; }), hariIni: ctx.hariIni, bisa: punya(ctx, 'jadwal.kelola') };
  }
  function svcInfoKolamSimpan(ctx, d) {
    var f = {}, o = { tanggal: s(d.tanggal) || ctx.hariIni, kolam_id: s(d.kolam_id), level: LEVEL_INFO.indexOf(d.level) >= 0 ? d.level : 'info', pesan: s(d.pesan).slice(0, 200) };
    if (!tglValid(o.tanggal) || o.tanggal < ctx.hariIni || o.tanggal > geserTgl(ctx.hariIni, 30)) f.tanggal = 'Hari ini sampai 30 hari ke depan';
    if (o.kolam_id && !cari(ctx, 'Kolam', o.kolam_id)) f.kolam_id = 'Kolam tidak dikenal';
    if (o.pesan.length < 4) f.pesan = 'Tulis catatan (min. 4 karakter)';
    if (Object.keys(f).length) throw Gagal('Periksa kembali catatan kolam.', 'VALIDATION', f);
    var lama = d.info_id ? wajibAda(ctx, 'Info_Kolam', d.info_id, 'Catatan') : null;
    if (lama) { o.info_id = lama.info_id; o.aktif = 'Y'; o.dibuat_oleh = lama.dibuat_oleh; o.dibuat_at = lama.dibuat_at; ubah(ctx, 'Info_Kolam', [o]); }
    else { o.info_id = idBaru(ctx, 'Info_Kolam'); o.aktif = 'Y'; o.dibuat_oleh = oleh(ctx); o.dibuat_at = kini(ctx); tambah(ctx, 'Info_Kolam', [o]); }
    audit(ctx, lama ? 'INFO_KOLAM_UBAH' : 'INFO_KOLAM_TAMBAH', 'Info_Kolam:' + o.info_id, lama ? { pesan: lama.pesan } : '', { tanggal: o.tanggal, kolam_id: o.kolam_id, pesan: o.pesan });
    return { info: cari(ctx, 'Info_Kolam', o.info_id) };
  }
  function svcInfoKolamHapus(ctx, d) {
    var i = wajibAda(ctx, 'Info_Kolam', d.info_id, 'Catatan');
    ubah(ctx, 'Info_Kolam', [{ info_id: i.info_id, aktif: 'T' }]);
    audit(ctx, 'INFO_KOLAM_HAPUS', 'Info_Kolam:' + i.info_id, { pesan: i.pesan }, '');
    return { ok: true };
  }

  /* ---------- 16b. Laporan Rekapitulasi (v1.3): harian, bulanan, tahunan ----------
     Satu sumber data untuk pratinjau di layar, PDF (server), dan Excel (browser).
     Bagian kas mengikuti izin kas.lihat, bagian honor mengikuti honor.rekap_lihat. */
  function hitungHadir(rows) { var o = { Hadir: 0, Izin: 0, Hangus: 0 }; rows.forEach(function (p) { if (o[p.status] !== undefined) o[p.status]++; }); return o; }
  function kasPerKategori(ctx, rows, tipe) {
    var kk = peta(ctx, 'Kategori_Kas'), m = {};
    rows.forEach(function (t) { if (t.tipe !== tipe) return; var n = (kk[t.kategori_id] || {}).nama || 'Lainnya'; (m[n] = m[n] || { nama: n, jumlah: 0, nilai: 0 }); m[n].jumlah++; m[n].nilai += num(t.nominal); });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.nilai - a.nilai; });
  }
  function rekapHarian(ctx, tgl, bisa) {
    var ap = kelompok(semua(ctx, 'Absensi_Peserta'), function (p) { return p.absen_id; }), semuaHadir = [];
    var sesi = sesiTanggal(ctx, tgl, '').map(function (x) {
      var ps = x.absen ? x.absen.peserta : x.enr.peserta.map(function (p) { return { nama: p.nama, status: '' }; });
      if (x.absen) semuaHadir = semuaHadir.concat(ap[x.absen.absen_id] || []);
      return { jam: x.fleksibel && !x.jam_mulai ? 'Fleksibel' : (x.jam_mulai ? x.jam_mulai + '–' + x.jam_selesai : '-'), pelatih: x.pelatih, pengganti: x.absen ? x.absen.pengganti : '', kategori: x.enr.kategori, paket: x.enr.paket, kolam: x.enr.kolam, wilayah: x.enr.wilayah,
        peserta: ps.map(function (p) { return p.nama + (p.status ? ' (' + p.status + ')' : ''); }).join(', '), status: x.absen ? (x.absen.dihitung ? 'Dihitung' : 'Tidak dihitung') : 'Belum diabsen', pertemuan_ke: x.absen ? x.absen.pertemuan_ke : '' };
    });
    var o = { mode: 'harian', periode: tgl, label: tglIndo(tgl), sesi: sesi,
      ringkas: { sesi: sesi.length, diabsen: sesi.filter(function (x) { return x.status !== 'Belum diabsen'; }).length, dihitung: sesi.filter(function (x) { return x.status === 'Dihitung'; }).length, belum: sesi.filter(function (x) { return x.status === 'Belum diabsen'; }).length, hadir: hitungHadir(semuaHadir) },
      pendaftaran: { masuk: semua(ctx, 'Pendaftaran_Masuk').filter(function (r) { return String(r.dibuat_at).slice(0, 10) === tgl; }).length, diverifikasi: semua(ctx, 'Pendaftaran_Masuk').filter(function (r) { return String(r.diverifikasi_at).slice(0, 10) === tgl && r.status === 'Diverifikasi'; }).length } };
    if (bisa.kas) {
      var kk = peta(ctx, 'Kategori_Kas'), trx = urut(trxAktif(ctx).filter(function (t) { return t.tanggal === tgl; }), function (t) { return t.dibuat_at; });
      o.kas = { ringkas: ringkasKas(trx), rows: trx.map(function (t) { return { trx_id: t.trx_id, tipe: t.tipe, kategori: (kk[t.kategori_id] || {}).nama || '-', nama: t.nama, penjelasan: t.penjelasan, nominal: num(t.nominal) }; }) };
    }
    return o;
  }
  function rekapBulanan(ctx, bulan, bisa) {
    var abs = semua(ctx, 'Absensi_Sesi').filter(function (a) { return a.status_rekam !== 'dikoreksi' && bulanDari(a.tanggal) === bulan; }), ids = {};
    abs.forEach(function (a) { ids[a.absen_id] = 1; });
    var hadir = hitungHadir(semua(ctx, 'Absensi_Peserta').filter(function (p) { return ids[p.absen_id]; })), dihitung = abs.filter(function (a) { return a.dihitung === 'Y'; });
    var perKat = {}; dihitung.forEach(function (a) { perKat[a.kategori_sesi] = (perKat[a.kategori_sesi] || 0) + 1; });
    var enrBulan = semua(ctx, 'Paket_Aktif').filter(function (e) { return bulanDari(String(e.dibuat_at).slice(0, 10)) === bulan; });
    var o = { mode: 'bulanan', periode: bulan, label: namaBulan(bulan),
      sesi: { total: abs.length, dihitung: dihitung.length, tidak_dihitung: abs.length - dihitung.length, hadir: hadir, per_kategori: Object.keys(perKat).map(function (k) { return { kategori: k, sesi: perKat[k] }; }).sort(function (a, b) { return b.sesi - a.sesi; }) },
      pendaftaran: { baru: enrBulan.filter(function (e) { return e.tipe === 'Pendaftaran'; }).length, perpanjangan: enrBulan.filter(function (e) { return e.tipe === 'Perpanjangan'; }).length } };
    if (bisa.kas) {
      var trx = trxAktif(ctx).filter(function (t) { return bulanDari(t.tanggal) === bulan; }), r = ringkasKas(trx), awal = ringkasKas(trxAktif(ctx).filter(function (t) { return bulanDari(t.tanggal) < bulan; })).saldo;
      o.kas = { ringkas: { masuk: r.masuk, keluar: r.keluar, saldo_bulan: r.saldo, saldo_awal: awal, saldo_akhir: awal + r.saldo, jumlah: trx.length }, pemasukan: kasPerKategori(ctx, trx, 'Pemasukan'), pengeluaran: kasPerKategori(ctx, trx, 'Pengeluaran') };
    }
    if (bisa.honor) {
      var h = rekapHonor(ctx, bulan, '');
      o.honor = { pelatih: h.map(function (x) { return { nama: x.nama, sesi: x.total_sesi, honor_sesi: x.honor_sesi, bonus: x.bonus, total: x.total, kategori: x.kategori.map(function (k) { return k.kategori + (k.wilayah ? ' · ' + k.wilayah : '') + ': ' + k.sesi + ' × ' + rupiah(k.tarif); }).join('; ') }; }),
        total_sesi: jumlah(h, function (x) { return x.total_sesi; }), honor_sesi: jumlah(h, function (x) { return x.honor_sesi; }), bonus: jumlah(h, function (x) { return x.bonus; }), total: jumlah(h, function (x) { return x.total; }), bonus_target: aturan(ctx).bonus_target };
    }
    return o;
  }
  function rekapTahunan(ctx, tahun, bisa) {
    var bulan = [], trx = bisa.kas ? trxAktif(ctx) : [], abs = semua(ctx, 'Absensi_Sesi').filter(function (a) { return a.status_rekam !== 'dikoreksi' && a.dihitung === 'Y' && String(a.tanggal).slice(0, 4) === tahun; }), enr = semua(ctx, 'Paket_Aktif');
    for (var i = 1; i <= 12; i++) {
      var b = tahun + '-' + p2(i), x = { bulan: b, nama: NAMA_BULAN[i - 1], sesi: abs.filter(function (a) { return bulanDari(a.tanggal) === b; }).length,
        pendaftaran_baru: enr.filter(function (e) { return e.tipe === 'Pendaftaran' && bulanDari(String(e.dibuat_at).slice(0, 10)) === b; }).length,
        perpanjangan: enr.filter(function (e) { return e.tipe === 'Perpanjangan' && bulanDari(String(e.dibuat_at).slice(0, 10)) === b; }).length };
      if (bisa.kas) { var k = ringkasKas(trx.filter(function (t) { return bulanDari(t.tanggal) === b; })); x.masuk = k.masuk; x.keluar = k.keluar; x.saldo = k.saldo; }
      if (bisa.honor) { var h = rekapHonor(ctx, b, ''); x.honor = jumlah(h, function (z) { return z.total; }); }
      bulan.push(x);
    }
    var total = { sesi: jumlah(bulan, function (x) { return x.sesi; }), pendaftaran_baru: jumlah(bulan, function (x) { return x.pendaftaran_baru; }), perpanjangan: jumlah(bulan, function (x) { return x.perpanjangan; }) };
    if (bisa.kas) { total.masuk = jumlah(bulan, function (x) { return x.masuk; }); total.keluar = jumlah(bulan, function (x) { return x.keluar; }); total.saldo = total.masuk - total.keluar; }
    if (bisa.honor) total.honor = jumlah(bulan, function (x) { return x.honor; });
    return { mode: 'tahunan', periode: tahun, label: 'Tahun ' + tahun, bulan: bulan, total: total };
  }
  function svcRekap(ctx, d) {
    var bisa = { kas: punya(ctx, 'kas.lihat'), honor: punya(ctx, 'honor.rekap_lihat'), ekspor: punya(ctx, 'laporan.ekspor') }, mode = d.mode, o;
    if (mode === 'tahunan') { var th = /^\d{4}$/.test(s(d.tahun)) ? s(d.tahun) : ctx.hariIni.slice(0, 4); o = rekapTahunan(ctx, th, bisa); }
    else if (mode === 'bulanan') o = rekapBulanan(ctx, bulanValid(d.bulan) ? d.bulan : bulanDari(ctx.hariIni), bisa);
    else o = rekapHarian(ctx, tglValid(d.tanggal) && d.tanggal <= ctx.hariIni ? d.tanggal : ctx.hariIni, bisa);
    o.bisa = bisa; o.hariIni = ctx.hariIni; o.nama_app = atur(ctx, 'identitas').nama_app;
    return o;
  }
  /* HTML laporan rekap (dipakai PDF server; demo: dicetak dari browser) */
  function htmlRekap(ctx, r) {
    function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function tabel(kepala, baris, kanan) { return '<table><thead><tr>' + kepala.map(function (x, i) { return '<th' + (kanan && kanan.indexOf(i) >= 0 ? ' class="k"' : '') + '>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + (baris.length ? baris.map(function (b) { return '<tr>' + b.map(function (c, i) { return '<td' + (kanan && kanan.indexOf(i) >= 0 ? ' class="k"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + kepala.length + '" class="kosong">Tidak ada data</td></tr>') + '</tbody></table>'; }
    function kartu(list) { return '<div class="kartu">' + list.map(function (x) { return '<div><small>' + esc(x[0]) + '</small><b>' + x[1] + '</b></div>'; }).join('') + '</div>'; }
    var h = '';
    if (r.mode === 'harian') {
      h += kartu([['Sesi terjadwal', r.ringkas.sesi], ['Sudah diabsen', r.ringkas.diabsen], ['Dihitung', r.ringkas.dihitung], ['Belum diabsen', r.ringkas.belum], ['Hadir / Izin / Hangus', r.ringkas.hadir.Hadir + ' / ' + r.ringkas.hadir.Izin + ' / ' + r.ringkas.hadir.Hangus]].concat(r.kas ? [['Kas masuk', rupiah(r.kas.ringkas.masuk)], ['Kas keluar', rupiah(r.kas.ringkas.keluar)]] : []));
      h += '<h2>Sesi / pertemuan</h2>' + tabel(['Jam', 'Pelatih', 'Peserta (status)', 'Kategori', 'Kolam', 'Status'], r.sesi.map(function (x) { return [esc(x.jam), esc(x.pelatih) + (x.pengganti ? '<br><small>inval: ' + esc(x.pengganti) + '</small>' : ''), esc(x.peserta), esc(x.kategori), esc(x.kolam) + (x.wilayah ? '<br><small>' + esc(x.wilayah) + '</small>' : ''), esc(x.status) + (x.pertemuan_ke ? ' · ke-' + x.pertemuan_ke : '')]; }));
      if (r.kas) h += '<h2>Transaksi kas</h2>' + tabel(['Kategori', 'Uraian', 'Masuk', 'Keluar'], r.kas.rows.map(function (t) { return [esc(t.kategori), esc(t.nama) + (t.penjelasan ? '<br><small>' + esc(t.penjelasan) + '</small>' : ''), t.tipe === 'Pemasukan' ? rupiah(t.nominal) : '', t.tipe === 'Pengeluaran' ? rupiah(t.nominal) : '']; }), [2, 3]);
    } else if (r.mode === 'bulanan') {
      h += kartu([['Sesi dihitung', r.sesi.dihitung], ['Sesi tidak dihitung', r.sesi.tidak_dihitung], ['Pendaftaran baru', r.pendaftaran.baru], ['Perpanjangan', r.pendaftaran.perpanjangan]].concat(r.kas ? [['Pemasukan', rupiah(r.kas.ringkas.masuk)], ['Pengeluaran', rupiah(r.kas.ringkas.keluar)], ['Saldo bersih', rupiah(r.kas.ringkas.saldo_bulan)]] : []).concat(r.honor ? [['Total honor', rupiah(r.honor.total)]] : []));
      if (r.kas) {
        h += '<h2>Pemasukan per kategori</h2>' + tabel(['Kategori', 'Transaksi', 'Nominal'], r.kas.pemasukan.map(function (x) { return [esc(x.nama), x.jumlah, rupiah(x.nilai)]; }), [1, 2]);
        h += '<h2>Pengeluaran per kategori</h2>' + tabel(['Kategori', 'Transaksi', 'Nominal'], r.kas.pengeluaran.map(function (x) { return [esc(x.nama), x.jumlah, rupiah(x.nilai)]; }), [1, 2]);
        h += '<p>Saldo awal ' + rupiah(r.kas.ringkas.saldo_awal) + ' · Saldo akhir <b>' + rupiah(r.kas.ringkas.saldo_akhir) + '</b></p>';
      }
      h += '<h2>Rekap sesi per kategori</h2>' + tabel(['Kategori', 'Sesi dihitung'], r.sesi.per_kategori.map(function (x) { return [esc(x.kategori), x.sesi]; }), [1]);
      if (r.honor) h += '<h2>Honor pelatih (termasuk bonus target sesi)</h2>' + tabel(['Pelatih', 'Sesi', 'Honor sesi', 'Bonus target', 'Total honor'], r.honor.pelatih.map(function (x) { return [esc(x.nama), x.sesi, rupiah(x.honor_sesi), x.bonus ? rupiah(x.bonus) : '—', '<b>' + rupiah(x.total) + '</b>']; }).concat([['<b>Total</b>', r.honor.total_sesi, rupiah(r.honor.honor_sesi), rupiah(r.honor.bonus), '<b>' + rupiah(r.honor.total) + '</b>']]), [1, 2, 3, 4]);
    } else {
      var kol = ['Bulan', 'Sesi', 'Pendaftaran baru', 'Perpanjangan'].concat(r.total.masuk !== undefined ? ['Pemasukan', 'Pengeluaran', 'Saldo bersih'] : []).concat(r.total.honor !== undefined ? ['Honor'] : []);
      var baris = r.bulan.concat([gabung(r.total, { nama: '<b>Total</b>' })]).map(function (x) { var b = [x.nama === '<b>Total</b>' ? x.nama : esc(x.nama), x.sesi, x.pendaftaran_baru, x.perpanjangan]; if (r.total.masuk !== undefined) b.push(rupiah(x.masuk), rupiah(x.keluar), rupiah(x.saldo)); if (r.total.honor !== undefined) b.push(rupiah(x.honor)); return b; });
      h += tabel(kol, baris, kol.map(function (k, i) { return i; }).slice(1));
    }
    var id = atur(ctx, 'identitas'), judul = 'Laporan Rekapitulasi ' + ({ harian: 'Harian', bulanan: 'Bulanan', tahunan: 'Tahunan' }[r.mode]) + ' — ' + r.label;
    return { judul: judul, html: '<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;font-size:11px;color:#1E293B;margin:28px}h1{font-size:16px;margin:0}h2{font-size:12.5px;margin:18px 0 6px;color:#0F172A}p{color:#475569;margin:4px 0 12px}table{width:100%;border-collapse:collapse;margin-bottom:6px}th{background:#1E2A4A;color:#fff;text-align:left;padding:6px}td{border-bottom:1px solid #E2E8F0;padding:6px;vertical-align:top}.k{text-align:right}.kosong{text-align:center;color:#94A3B8}small{color:#64748B}.kartu{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.kartu div{border:1px solid #E2E8F0;border-radius:8px;padding:8px 10px;min-width:110px}.kartu small{display:block}.kartu b{font-size:13px}</style></head><body>' +
      '<h1>' + esc(id.nama_app) + ' · ' + esc(judul) + '</h1><p>Dicetak ' + tglIndo(ctx.hariIni) + ' oleh ' + esc(ctx.me.nama) + '</p>' + h + '</body></html>' };
  }

  /* =====================================================================
   * 11. DOKUMEN — Invoice tagihan & Kwitansi bukti bayar berkop (v1.4)
   * Mode bawaan : HTML berkop yang dirender identik di server & browser
   *               (pratinjau langsung di editor Admin, cetak/simpan PDF dari browser).
   * Mode Google Docs (opsional): Admin mendesain template sendiri di Google Docs
   *               dengan placeholder {{KUNCI}}; server mengisi salinannya → PDF.
   * Dokumen yang terbit diberi nomor, kode cek & QR; kwitansi dibekukan (data saat terbit).
   * ===================================================================== */
  var BULAN_ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  var LABEL_DOK = { invoice: 'Invoice Tagihan', kwitansi: 'Kwitansi Pembayaran' };
  /* Daftar placeholder untuk template Google Docs (ditampilkan di editor) */
  var KUNCI_DOK = {
    umum: [['NOMOR', 'Nomor dokumen'], ['TANGGAL', 'Tanggal terbit'], ['KODE_CEK', 'Kode cek keaslian'], ['URL_CEK', 'Alamat cek keaslian'], ['INSTITUSI_NAMA', 'Nama di kop'], ['INSTITUSI_SUB', 'Sub judul kop'],
      ['INSTITUSI_ALAMAT', 'Alamat kop'], ['INSTITUSI_KONTAK', 'Kontak kop'], ['TTD_KOTA', 'Kota tanda tangan'], ['TTD_NAMA', 'Nama penanda tangan'], ['TTD_JABATAN', 'Jabatan penanda tangan'], ['CATATAN', 'Catatan'],
      ['LOGO', 'Gambar logo'], ['QR', 'Gambar QR cek keaslian'], ['TTD', 'Gambar tanda tangan'], ['STEMPEL', 'Gambar stempel']],
    invoice: [['KEPADA', 'Nama pemesan / orang tua'], ['KONTAK', 'WhatsApp pemesan'], ['EMAIL', 'Email pemesan'], ['PESERTA', 'Nama peserta'], ['PAKET', 'Nama paket'], ['JUMLAH_SESI', 'Jumlah sesi'],
      ['KOLAM', 'Kolam / lokasi'], ['WILAYAH', 'Wilayah'], ['JADWAL', 'Jadwal pilihan'], ['JATUH_TEMPO', 'Jatuh tempo'], ['TOTAL', 'Total tagihan'], ['TERBAYAR', 'Sudah dibayar'], ['SISA', 'Sisa tagihan'],
      ['STATUS', 'Status pembayaran'], ['TERBILANG', 'Total dalam huruf'], ['REKENING', 'Rekening pembayaran'], ['#ITEM', 'Baris rincian (taruh di baris tabel)'], ['ITEM.NO', 'No urut baris'], ['ITEM.URAIAN', 'Uraian baris'],
      ['ITEM.KETERANGAN', 'Keterangan baris'], ['ITEM.SESI', 'Sesi baris'], ['ITEM.JUMLAH', 'Nominal baris']],
    kwitansi: [['DARI', 'Telah terima dari'], ['KONTAK', 'WhatsApp pembayar'], ['NOMINAL', 'Uang sejumlah (angka)'], ['TERBILANG', 'Uang sejumlah (huruf)'], ['UNTUK_PEMBAYARAN', 'Untuk pembayaran'], ['PESERTA', 'Nama peserta'],
      ['PAKET', 'Nama paket'], ['METODE', 'Metode pembayaran'], ['NO_INVOICE', 'Nomor invoice terkait']]
  };

  function terbilang(n) {
    n = Math.floor(Math.abs(num(n)));
    var a = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    function t(x) {
      if (x < 12) return a[x];
      if (x < 20) return t(x - 10) + ' belas';
      if (x < 100) return t(Math.floor(x / 10)) + ' puluh ' + t(x % 10);
      if (x < 200) return 'seratus ' + t(x - 100);
      if (x < 1000) return t(Math.floor(x / 100)) + ' ratus ' + t(x % 100);
      if (x < 2000) return 'seribu ' + t(x - 1000);
      if (x < 1e6) return t(Math.floor(x / 1000)) + ' ribu ' + t(x % 1000);
      if (x < 1e9) return t(Math.floor(x / 1e6)) + ' juta ' + t(x % 1e6);
      if (x < 1e12) return t(Math.floor(x / 1e9)) + ' miliar ' + t(x % 1e9);
      return t(Math.floor(x / 1e12)) + ' triliun ' + t(x % 1e12);
    }
    return n === 0 ? 'nol' : t(n).replace(/\s+/g, ' ').trim();
  }
  function terbilangRupiah(n) { var t = terbilang(n) + ' rupiah'; return t.charAt(0).toUpperCase() + t.slice(1); }

  function aturDokumen(ctx) { return atur(ctx, 'dokumen'); }
  /* Kop efektif: kolom kosong mengikuti Identitas aplikasi */
  function kopEfektif(ctx, umum) { return kopDari(umum, atur(ctx, 'identitas')); }
  function kopDari(umum, id) {
    id = id || {}; var u = salin(umum || DOKUMEN_BAWAAN.umum);
    u.logo_url = u.kop_logo ? s(id.logo) : '';
    u.kop_nama = s(u.kop_nama) || s(id.nama_app); u.kop_sub = s(u.kop_sub) || s(id.tagline);
    u.kop_alamat = s(u.kop_alamat) || s(id.alamat); u.kop_kontak = s(u.kop_kontak) || [s(id.kontak_admin) ? 'WA ' + s(id.kontak_admin) : '', s(id.email_owner)].filter(Boolean).join(' · ');
    return u;
  }
  function nomorDokumen(ctx, jenis, format) {
    var b = bagWIB(ctx.now), th = String(b.y), ada = {}, n = 0;
    semua(ctx, 'Dokumen').forEach(function (d) { ada[d.nomor] = 1; if (d.jenis === jenis && s(d.dibuat_at).slice(0, 4) === th) n++; });
    var f = s(format) || DOKUMEN_BAWAAN[jenis].format_nomor, nomor = '';
    for (var i = 1; i < 500; i++) {
      var urut = n + i;
      nomor = f.replace(/\{TAHUN\}/g, th).replace(/\{TAHUN2\}/g, th.slice(2)).replace(/\{BULAN\}/g, p2(b.m)).replace(/\{BULAN_ROMAWI\}/g, BULAN_ROMAWI[b.m - 1]).replace(/\{URUT\}/g, ('000' + urut).slice(-Math.max(4, String(urut).length)));
      if (!ada[nomor]) return nomor;
    }
    return nomor + '-' + ctx.env.acak(4).toUpperCase();
  }
  function kodeCekBaru(ctx) {
    var ada = {}; semua(ctx, 'Dokumen').forEach(function (d) { ada[d.kode_cek] = 1; });
    for (var i = 0; i < 20; i++) { var k = ctx.env.acak(10).toUpperCase().replace(/[^A-Z0-9]/g, 'X'); k = k.slice(0, 5) + '-' + k.slice(5, 10); if (!ada[k]) return k; }
    return ctx.env.acak(12).toUpperCase();
  }
  function dokAktif(ctx, jenis, ref) { return semua(ctx, 'Dokumen').filter(function (d) { return d.jenis === jenis && d.ref_id === ref && d.status === 'TERBIT'; })[0] || null; }

  /* ---------- Data dokumen ---------- */
  function regDariRef(ctx, ref) { var id = s(ref).split('#')[0]; return cari(ctx, 'Pendaftaran_Masuk', id); }
  function dataInvoice(ctx, r) {
    var data = jsonAman(r.data_json, {}), p = cari(ctx, 'Paket', data.paket), k = cari(ctx, 'Kolam', data.kolam), pb = pembayaranTampil(ctx, bacaPembayaran(ctx, r));
    var peserta = namaPesertaReg(data), wid = s(r.wilayah_id) || s(data.wilayah) || (k ? s(k.wilayah_id) : ''), tgl = s(r.dibuat_at).slice(0, 10), hari = num(aturDokumen(ctx).invoice.jatuh_tempo_hari);
    var items = pb.rincian.map(function (x, i) {
      return { no: i + 1, uraian: (p ? p.nama : 'Paket latihan') + (r.tipe === 'perpanjangan' ? ' (perpanjangan)' : ''), keterangan: 'Peserta: ' + (pb.rincian.length > 1 ? x.untuk : peserta.join(', ')), sesi: p ? num(p.jumlah_sesi) : 0, nominal: num(x.nominal), status: x.status };
    });
    return { jenis: 'invoice', tipe: r.tipe, reg_id: r.id, tanggal: tgl, jatuh_tempo: hari > 0 ? geserTgl(tgl, hari) : '', kepada: { nama: s(data.nama_ortu) || s(data.nama), kontak: s(data.kontak), email: s(data.email) },
      peserta: peserta, paket: p ? { nama: p.nama, sesi: num(p.jumlah_sesi), lokasi: s(p.lokasi), masa: num(p.masa_berlaku_hari) } : null, kolam: k ? k.nama_resmi : '', wilayah: wid ? namaWilayah(ctx, wid) : '', jadwal: s(data.jam),
      items: items, total: num(pb.total), terbayar: num(pb.terbayar), sisa: Math.max(0, num(pb.total) - num(pb.terbayar)), status: pb.lunas ? 'LUNAS' : num(pb.terbayar) > 0 ? 'SEBAGIAN' : 'BELUM LUNAS',
      rekening: rekeningPublik(ctx).map(function (x) { return { nama: x.nama, nomor: x.nomor, atas_nama: x.atas_nama, jenis: x.jenis }; }) };
  }
  function dataKwitansiReg(ctx, r, idx) {
    var data = jsonAman(r.data_json, {}), p = cari(ctx, 'Paket', data.paket), k = cari(ctx, 'Kolam', data.kolam), pb = pembayaranTampil(ctx, bacaPembayaran(ctx, r));
    var x = pb.rincian.filter(function (z) { return num(z.idx) === num(idx); })[0];
    if (!x || x.status !== 'valid' || !(num(x.nominal) > 0)) return null;
    var inv = dokAktif(ctx, 'invoice', r.id), peserta = pb.rincian.length > 1 ? x.untuk : namaPesertaReg(data).join(', ');
    return { jenis: 'kwitansi', reg_id: r.id, tanggal: s(x.diperiksa_at || x.dikirim_at || kini(ctx)).slice(0, 10), dari: s(data.nama_ortu) || s(data.nama), kontak: s(data.kontak), nominal: num(x.nominal),
      untuk: 'Pembayaran paket ' + (p ? p.nama + ' (' + num(p.jumlah_sesi) + ' sesi)' : 'latihan renang') + (r.tipe === 'perpanjangan' ? ' — perpanjangan' : ''), peserta: peserta, paket: p ? p.nama : '', kolam: k ? k.nama_resmi : '',
      metode: x.metode === 'Tunai' ? 'Tunai' : (x.rekening_nama ? 'Transfer ' + x.rekening_nama : 'Transfer'), no_invoice: inv ? inv.nomor : '' };
  }
  function dataKwitansiTrx(ctx, t) {
    if (!t || t.tipe !== 'Pemasukan' || t.status === 'batal' || !(num(t.nominal) > 0)) return null;
    var kat = cari(ctx, 'Kategori_Kas', t.kategori_id), e = t.enr_id ? cari(ctx, 'Paket_Aktif', t.enr_id) : null, re = e ? ringkasEnr(ctx, e) : null;
    return { jenis: 'kwitansi', trx_id: t.trx_id, tanggal: s(t.tanggal).slice(0, 10), dari: s(t.nama), kontak: '', nominal: num(t.nominal), untuk: s(t.penjelasan) || (kat ? kat.nama : 'Pembayaran'),
      peserta: re ? re.peserta.map(function (z) { return z.nama; }).join(', ') : '', paket: re ? re.paket : '', kolam: re ? re.kolam : '', metode: s(t.metode_bayar), no_invoice: '' };
  }
  function dataDokumen(ctx, jenis, ref, opsi) {
    ref = s(ref);
    if (jenis === 'kwitansi' && /^TRX:/.test(ref)) return dataKwitansiTrx(ctx, cari(ctx, 'Transaksi', ref.slice(4)));
    var r = (opsi && opsi.reg) || regDariRef(ctx, ref); if (!r) return null;
    if (jenis === 'invoice') return dataInvoice(ctx, r);
    if (jenis === 'kwitansi') return dataKwitansiReg(ctx, r, ref.split('#')[1]);
    return null;
  }
  /* Terbitkan (idempoten: dokumen aktif untuk jenis+ref yang sama dipakai ulang). Tidak pernah menggagalkan alur utama. */
  function terbitkanDokumen(ctx, jenis, ref, opsi) {
    try {
      var ada = dokAktif(ctx, jenis, s(ref)); if (ada) return ada;
      var data = dataDokumen(ctx, jenis, ref, opsi); if (!data) return null;
      var cfg = aturDokumen(ctx)[jenis];
      var row = { dok_id: idBaru(ctx, 'Dokumen'), jenis: jenis, ref_id: s(ref), nomor: nomorDokumen(ctx, jenis, cfg.format_nomor), kode_cek: kodeCekBaru(ctx), kunci_lihat: ctx.env.acak(24), data_json: JSON.stringify(data), status: 'TERBIT', dibuat_oleh: oleh(ctx), dibuat_at: kini(ctx), alasan_tarik: '', berkas_id: '' };
      tambah(ctx, 'Dokumen', [row]);
      return row;
    } catch (e) { return null; }
  }
  function tarikDokumen(ctx, jenis, ref, alasan) {
    var d = dokAktif(ctx, jenis, s(ref)); if (!d) return null;
    ubah(ctx, 'Dokumen', [{ dok_id: d.dok_id, status: 'DITARIK', alasan_tarik: s(alasan).slice(0, 200) }]);
    audit(ctx, 'DOKUMEN_TARIK', 'Dokumen:' + d.nomor, 'TERBIT', s(alasan));
    return d;
  }
  /* Data untuk dirender: invoice selalu memakai status pembayaran terkini; kwitansi beku */
  function dataRender(ctx, d) {
    var beku = jsonAman(d.data_json, {});
    if (d.jenis === 'invoice' && d.status === 'TERBIT') { var r = regDariRef(ctx, d.ref_id); if (r) { var hidup = dataInvoice(ctx, r); hidup.tanggal = beku.tanggal || hidup.tanggal; hidup.jatuh_tempo = beku.jatuh_tempo !== undefined ? beku.jatuh_tempo : hidup.jatuh_tempo; return hidup; } }
    return beku;
  }
  function metaDok(d, asal) { return { nomor: d.nomor, kode_cek: d.kode_cek, status: d.status, alasan: d.alasan_tarik, url_cek: asal ? asal.replace(/[#?].*$/, '').replace(/\/?$/, '/') + '#/cek/' + d.kode_cek : '' }; }

  /* ---------- Renderer HTML berkop (dipakai server & pratinjau browser) ---------- */
  function escH(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function urlGambarAman(u) { u = s(u); return /^(https:\/\/|data:image\/(png|jpeg|gif|webp|svg\+xml);base64,)/i.test(u) ? u : ''; }
  function htmlDokumen(umum, cfg, data, meta) {
    umum = umum || {}; cfg = cfg || {}; data = data || {}; meta = meta || {};
    var w = /^#[0-9a-fA-F]{6}$/.test(s(umum.warna)) ? umum.warna : '#0369A1', tl = cfg.tata_letak || 'klasik', a5 = umum.kertas === 'A5', ringkas = tl === 'ringkas';
    var huruf = umum.huruf === 'serif' ? "Georgia,'Times New Roman',serif" : "Arial,'Helvetica Neue',Helvetica,sans-serif";
    var tampil = cfg.tampil || {}, jenis = data.jenis || 'invoice', fs = a5 || ringkas ? 10.5 : 12;
    var garis = { ganda: 'border-bottom:4px double ' + w, tunggal: 'border-bottom:1.5px solid ' + w, tebal: 'border-bottom:4px solid ' + w, tanpa: '' }[umum.garis || 'ganda'] || '';
    var logo = urlGambarAman(umum.logo_url), tengah = umum.kop_posisi === 'tengah', modern = tl === 'modern';
    var warnaKop = modern ? '#fff' : '#0f172a';
    var kopTeks = '<div style="font-size:' + (fs + (ringkas ? 4 : 7)) + 'px;font-weight:700;letter-spacing:.3px;color:' + (modern ? '#fff' : w) + '">' + escH(umum.kop_nama) + '</div>' +
      (umum.kop_sub ? '<div style="font-size:' + (fs - 0.5) + 'px;color:' + (modern ? 'rgba(255,255,255,.92)' : '#334155') + '">' + escH(umum.kop_sub) + '</div>' : '') +
      (umum.kop_alamat ? '<div style="font-size:' + (fs - 1.5) + 'px;color:' + (modern ? 'rgba(255,255,255,.85)' : '#475569') + '">' + escH(umum.kop_alamat) + '</div>' : '') +
      (umum.kop_kontak ? '<div style="font-size:' + (fs - 1.5) + 'px;color:' + (modern ? 'rgba(255,255,255,.85)' : '#475569') + '">' + escH(umum.kop_kontak) + '</div>' : '');
    var imgLogo = logo ? '<img src="' + escH(logo) + '" alt="" style="max-height:' + (ringkas ? 44 : 64) + 'px;max-width:' + (ringkas ? 90 : 130) + 'px;object-fit:contain">' : '';
    var kop = tengah
      ? '<div style="text-align:center;padding-bottom:8px;' + (modern ? '' : garis) + '">' + (imgLogo ? '<div style="margin-bottom:4px">' + imgLogo + '</div>' : '') + kopTeks + '</div>'
      : '<table style="width:100%;border-collapse:collapse;' + (modern ? '' : garis) + '"><tr>' + (imgLogo ? '<td style="width:1%;padding:0 14px 8px 0;vertical-align:middle">' + imgLogo + '</td>' : '') + '<td style="padding-bottom:8px;vertical-align:middle">' + kopTeks + '</td>' +
        (modern ? '<td style="text-align:right;vertical-align:middle;padding-bottom:8px"><div style="font-size:' + (fs + 10) + 'px;font-weight:800;letter-spacing:2px;color:#fff">' + escH(cfg.judul) + '</div></td>' : '') + '</tr></table>';
    if (modern) kop = '<div style="background:' + w + ';color:' + warnaKop + ';padding:16px 20px 10px;border-radius:6px">' + kop + '</div>';
    var judul = modern ? '' : '<div style="text-align:center;margin:' + (ringkas ? 8 : 14) + 'px 0 2px;font-size:' + (fs + (ringkas ? 4 : 7)) + 'px;font-weight:800;letter-spacing:3px;color:#0f172a">' + escH(cfg.judul) + '</div>';
    var nomorBaris = '<div style="text-align:' + (modern ? 'right' : 'center') + ';font-size:' + fs + 'px;color:#334155;margin-bottom:' + (ringkas ? 8 : 14) + 'px">No. ' + escH(meta.nomor || '(nomor otomatis)') + '</div>';
    function baris(label, isi, tebal) { return isi === '' || isi == null ? '' : '<tr><td style="padding:3px 10px 3px 0;color:#475569;white-space:nowrap;vertical-align:top;width:1%">' + escH(label) + '</td><td style="padding:3px 0;vertical-align:top">: ' + (tebal ? '<b>' + escH(isi) + '</b>' : escH(isi)) + '</td></tr>'; }
    var th = 'padding:7px 8px;text-align:left;font-size:' + (fs - 1) + 'px;color:' + (modern ? '#fff' : '#0f172a') + ';background:' + (modern ? w : '#f1f5f9') + ';border-bottom:1.5px solid ' + w;
    var td = 'padding:7px 8px;border-bottom:1px solid #e2e8f0;vertical-align:top;font-size:' + fs + 'px';
    var isi = '';
    if (jenis === 'invoice') {
      var st = s(data.status) || 'BELUM LUNAS', warnaSt = st === 'LUNAS' ? '#15803d' : st === 'SEBAGIAN' ? '#b45309' : '#b91c1c';
      isi += '<table class="dua-sisi" style="width:100%;border-collapse:collapse;margin-bottom:10px"><tr><td style="width:55%;vertical-align:top;padding-right:12px">' +
        '<div style="font-size:' + (fs - 1) + 'px;color:#64748b;text-transform:uppercase;letter-spacing:.6px;margin-bottom:3px">Ditagihkan kepada</div>' +
        '<div style="font-weight:700;font-size:' + (fs + 1) + 'px">' + escH((data.kepada || {}).nama) + '</div>' +
        ((data.kepada || {}).kontak ? '<div>WA ' + escH(data.kepada.kontak) + '</div>' : '') + ((data.kepada || {}).email ? '<div>' + escH(data.kepada.email) + '</div>' : '') + '</td>' +
        '<td style="vertical-align:top"><table style="border-collapse:collapse;font-size:' + fs + 'px">' + baris('Tanggal', data.tanggal ? tglIndo(data.tanggal) : '') + (tampil.jatuh_tempo !== false ? baris('Jatuh tempo', data.jatuh_tempo ? tglIndo(data.jatuh_tempo) : '') : '') +
        (tampil.status !== false ? '<tr><td style="padding:3px 10px 3px 0;color:#475569">Status</td><td style="padding:3px 0">: <span style="display:inline-block;padding:1px 8px;border:1.5px solid ' + warnaSt + ';color:' + warnaSt + ';border-radius:4px;font-weight:700;font-size:' + (fs - 1) + 'px">' + escH(st) + '</span></td></tr>' : '') + '</table></td></tr></table>';
      if (tampil.peserta !== false || tampil.kolam_jadwal !== false) {
        isi += '<table style="border-collapse:collapse;margin-bottom:10px;font-size:' + fs + 'px">' + (tampil.peserta !== false ? baris('Peserta', (data.peserta || []).join(', '), true) : '') + baris('Paket', data.paket ? data.paket.nama + ' · ' + data.paket.sesi + ' sesi' + (data.paket.masa ? ' · berlaku ' + data.paket.masa + ' hari' : '') : '') +
          (tampil.kolam_jadwal !== false ? baris('Kolam / lokasi', [data.kolam, data.wilayah].filter(Boolean).join(' · ')) + baris('Jadwal pilihan', data.jadwal) : '') + '</table>';
      }
      isi += '<table style="width:100%;border-collapse:collapse;margin-bottom:6px"><thead><tr><th style="' + th + ';width:32px">No</th><th style="' + th + '">Uraian</th><th style="' + th + ';text-align:center;width:60px">Sesi</th><th style="' + th + ';text-align:right;width:130px">Jumlah</th></tr></thead><tbody>' +
        (data.items || []).map(function (it, i) { return '<tr><td style="' + td + '">' + (i + 1) + '</td><td style="' + td + '"><b>' + escH(it.uraian) + '</b>' + (it.keterangan ? '<div style="color:#475569;font-size:' + (fs - 1) + 'px">' + escH(it.keterangan) + '</div>' : '') + '</td><td style="' + td + ';text-align:center">' + (it.sesi || '-') + '</td><td style="' + td + ';text-align:right">' + rupiah(it.nominal) + '</td></tr>'; }).join('') + '</tbody></table>';
      isi += '<table style="width:100%;border-collapse:collapse;margin-bottom:10px;font-size:' + fs + 'px"><tr><td></td><td style="width:260px"><table style="width:100%;border-collapse:collapse">' +
        '<tr><td style="padding:4px 0;font-weight:700">Total tagihan</td><td style="padding:4px 0;text-align:right;font-weight:800;font-size:' + (fs + 2) + 'px;color:' + w + '">' + rupiah(data.total) + '</td></tr>' +
        (tampil.rincian_bayar !== false ? '<tr><td style="padding:2px 0;color:#475569">Sudah dibayar</td><td style="padding:2px 0;text-align:right">' + rupiah(data.terbayar) + '</td></tr><tr><td style="padding:2px 0;color:#475569;border-top:1px solid #e2e8f0">Sisa tagihan</td><td style="padding:2px 0;text-align:right;border-top:1px solid #e2e8f0;font-weight:700">' + rupiah(data.sisa) + '</td></tr>' : '') +
        '</table></td></tr></table>';
      if (tampil.terbilang) isi += '<div style="font-size:' + fs + 'px;margin-bottom:10px;font-style:italic;color:#334155">Terbilang: ' + escH(terbilangRupiah(data.total)) + '</div>';
      if (tampil.rekening !== false && (data.rekening || []).length) isi += '<div style="border:1px solid #e2e8f0;border-left:4px solid ' + w + ';border-radius:4px;padding:8px 10px;margin-bottom:10px;font-size:' + fs + 'px"><div style="font-weight:700;margin-bottom:3px">Pembayaran ke rekening resmi</div>' + data.rekening.map(function (x) { return '<div>' + escH(x.nama) + ' · <b>' + escH(x.nomor) + '</b> a.n. ' + escH(x.atas_nama) + '</div>'; }).join('') + '</div>';
    } else {
      var kotak = 'border:1px solid #cbd5e1;border-radius:4px;padding:6px 10px';
      isi += '<table style="width:100%;border-collapse:collapse;font-size:' + (fs + 0.5) + 'px;margin-bottom:12px">' +
        '<tr><td style="padding:7px 12px 7px 0;color:#475569;width:1%;white-space:nowrap;vertical-align:top">Telah terima dari</td><td style="padding:7px 0;border-bottom:1px dotted #94a3b8"><b>' + escH(data.dari) + '</b></td></tr>' +
        (tampil.terbilang !== false ? '<tr><td style="padding:7px 12px 7px 0;color:#475569;vertical-align:top">Uang sejumlah</td><td style="padding:7px 0;border-bottom:1px dotted #94a3b8;font-style:italic;background:' + (ringkas ? 'transparent' : '#f8fafc') + '">' + escH(terbilangRupiah(data.nominal)) + '</td></tr>' : '') +
        '<tr><td style="padding:7px 12px 7px 0;color:#475569;vertical-align:top">Untuk pembayaran</td><td style="padding:7px 0;border-bottom:1px dotted #94a3b8">' + escH(data.untuk) + '</td></tr>' +
        (tampil.peserta !== false && data.peserta ? '<tr><td style="padding:7px 12px 7px 0;color:#475569">Peserta</td><td style="padding:7px 0;border-bottom:1px dotted #94a3b8">' + escH(data.peserta) + '</td></tr>' : '') +
        (tampil.paket !== false && data.kolam ? '<tr><td style="padding:7px 12px 7px 0;color:#475569">Kolam / lokasi</td><td style="padding:7px 0;border-bottom:1px dotted #94a3b8">' + escH(data.kolam) + '</td></tr>' : '') +
        (tampil.metode !== false && data.metode ? '<tr><td style="padding:7px 12px 7px 0;color:#475569">Metode</td><td style="padding:7px 0;border-bottom:1px dotted #94a3b8">' + escH(data.metode) + '</td></tr>' : '') +
        (data.no_invoice ? '<tr><td style="padding:7px 12px 7px 0;color:#475569">No. invoice</td><td style="padding:7px 0;border-bottom:1px dotted #94a3b8">' + escH(data.no_invoice) + '</td></tr>' : '') + '</table>' +
        '<table style="border-collapse:collapse;margin-bottom:6px"><tr><td style="' + kotak + ';font-size:' + (fs + 6) + 'px;font-weight:800;color:' + w + ';background:#f8fafc">' + rupiah(data.nominal) + '</td>' +
        (tampil.cap_lunas !== false && meta.status !== 'DITARIK' ? '<td style="padding-left:18px"><span style="display:inline-block;border:3px solid #15803d;color:#15803d;padding:2px 14px;font-weight:900;letter-spacing:4px;font-size:' + (fs + 6) + 'px;border-radius:6px;transform:rotate(-8deg);opacity:.85">LUNAS</span></td>' : '') + '</tr></table>';
    }
    if (s(cfg.catatan)) isi += '<div style="font-size:' + (fs - 1) + 'px;color:#475569;margin:8px 0">' + escH(cfg.catatan).replace(/\n/g, '<br>') + '</div>';
    var qr = umum.qr !== false && meta.url_cek ? qrDataUrl(meta.url_cek, a5 || ringkas ? 2 : 3) : '';
    var ttdImg = urlGambarAman(umum.ttd_gambar), capImg = urlGambarAman(umum.stempel_gambar), tglTtd = data.tanggal ? tglIndo(data.tanggal) : '';
    var ttd = '<table style="width:100%;border-collapse:collapse;margin-top:' + (ringkas ? 8 : 18) + 'px;font-size:' + fs + 'px"><tr>' +
      '<td style="vertical-align:bottom">' + (qr ? '<img src="' + qr + '" alt="QR" style="width:' + (a5 || ringkas ? 70 : 92) + 'px;height:' + (a5 || ringkas ? 70 : 92) + 'px;image-rendering:pixelated"><div style="font-size:' + (fs - 2.5) + 'px;color:#64748b">Kode cek: <b>' + escH(meta.kode_cek || '-') + '</b></div>' : '') + '</td>' +
      '<td style="width:230px;text-align:center;vertical-align:bottom">' + escH([umum.ttd_kota, tglTtd].filter(Boolean).join(', ')) + '<div style="color:#475569">' + escH(umum.ttd_jabatan) + '</div>' +
      '<div style="position:relative;height:' + (ringkas ? 52 : 70) + 'px;margin:2px 0">' + (capImg ? '<img src="' + escH(capImg) + '" alt="" style="position:absolute;left:30px;top:0;height:' + (ringkas ? 52 : 70) + 'px;opacity:.85">' : '') + (ttdImg ? '<img src="' + escH(ttdImg) + '" alt="" style="position:relative;height:' + (ringkas ? 48 : 64) + 'px;max-width:200px;object-fit:contain">' : '') + '</div>' +
      '<div style="font-weight:700;border-top:1px solid #334155;display:inline-block;min-width:160px;padding-top:2px">' + escH(umum.ttd_nama || umum.kop_nama) + '</div></td></tr></table>';
    var kaki = s(umum.catatan_kaki) ? '<div style="margin-top:12px;padding-top:6px;border-top:1px solid #e2e8f0;font-size:' + (fs - 2.5) + 'px;color:#64748b;text-align:center">' + escH(umum.catatan_kaki) + '</div>' : '';
    var tanda = meta.status === 'DITARIK' ? '<div style="position:absolute;top:38%;left:0;right:0;text-align:center;transform:rotate(-24deg);font-size:64px;font-weight:900;letter-spacing:8px;color:rgba(185,28,28,.16);pointer-events:none">DIBATALKAN</div>' +
      '<div style="border:1.5px solid #b91c1c;color:#b91c1c;padding:6px 10px;border-radius:4px;margin-bottom:10px;font-size:' + fs + 'px"><b>Dokumen ini telah dibatalkan.</b> ' + escH(meta.alasan || '') + '</div>' : meta.status === 'CONTOH' ? '<div style="position:absolute;top:40%;left:0;right:0;text-align:center;transform:rotate(-24deg);font-size:72px;font-weight:900;letter-spacing:10px;color:rgba(100,116,139,.12);pointer-events:none">CONTOH</div>' : '';
    var halaman = a5 ? 'A5' : 'A4';
    return '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + escH(cfg.judul + ' ' + (meta.nomor || '')) + '</title>' +
      '<style>@page{size:' + halaman + ';margin:' + (a5 ? '10mm' : '14mm') + '}*{box-sizing:border-box}html,body{margin:0;background:#e2e8f0}body{font-family:' + huruf + ';color:#0f172a;font-size:' + fs + 'px;line-height:1.45;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.lembar{position:relative;overflow:hidden;background:#fff;max-width:' + (a5 ? '148mm' : '210mm') + ';margin:16px auto;padding:' + (a5 ? '10mm' : '14mm') + ';box-shadow:0 2px 14px rgba(15,23,42,.12)}' +
      '@media print{html,body{background:#fff}.lembar{margin:0;padding:0;box-shadow:none;max-width:none}}@media (max-width:640px){.lembar{margin:0;padding:14px;box-shadow:none}.dua-sisi td{display:block;width:100%!important;padding:0 0 8px!important}}</style></head><body><div class="lembar">' +
      tanda + kop + judul + nomorBaris + isi + ttd + kaki + '</div></body></html>';
  }
  function contohDokumen(jenis) {
    if (jenis === 'kwitansi') return { jenis: 'kwitansi', tanggal: '2026-12-04', dari: 'Ibu Rina Kartika', kontak: '081234567890', nominal: 1200000, untuk: 'Pembayaran paket Reguler Privat 8x (8 sesi)', peserta: 'Alya Putri', paket: 'Reguler Privat 8x', kolam: 'Hotel Kytos', metode: 'Transfer BCA', no_invoice: 'INV/2026/12/0007' };
    return { jenis: 'invoice', tanggal: '2026-12-04', jatuh_tempo: '2026-12-06', kepada: { nama: 'Ibu Rina Kartika', kontak: '081234567890', email: 'rina@contoh.id' }, peserta: ['Alya Putri', 'Raka Putra'],
      paket: { nama: 'Reguler Couple 8x', sesi: 8, lokasi: 'Kolam', masa: 42 }, kolam: 'Hotel Kytos', wilayah: 'Bandung & Cimahi', jadwal: 'Sabtu pagi', total: 2100000, terbayar: 1050000, sisa: 1050000, status: 'SEBAGIAN',
      items: [{ no: 1, uraian: 'Reguler Couple 8x', keterangan: 'Peserta: Alya Putri', sesi: 8, nominal: 1050000 }, { no: 2, uraian: 'Reguler Couple 8x', keterangan: 'Peserta: Raka Putra', sesi: 8, nominal: 1050000 }],
      rekening: [{ nama: 'BCA', nomor: '1234567890', atas_nama: 'Swim Academy' }] };
  }
  /* Peta placeholder untuk template Google Docs */
  function petaPlaceholder(umum, cfg, data, meta) {
    var p = { NOMOR: meta.nomor, TANGGAL: data.tanggal ? tglIndo(data.tanggal) : '', KODE_CEK: meta.kode_cek, URL_CEK: meta.url_cek, INSTITUSI_NAMA: umum.kop_nama, INSTITUSI_SUB: umum.kop_sub, INSTITUSI_ALAMAT: umum.kop_alamat, INSTITUSI_KONTAK: umum.kop_kontak,
      TTD_KOTA: umum.ttd_kota, TTD_NAMA: umum.ttd_nama || umum.kop_nama, TTD_JABATAN: umum.ttd_jabatan, CATATAN: cfg.catatan, STATUS_DOKUMEN: meta.status === 'DITARIK' ? 'DIBATALKAN' : '' };
    if (data.jenis === 'invoice') {
      var k = data.kepada || {};
      gabungKe(p, { KEPADA: k.nama, NAMA_PEMBAYAR: k.nama, KONTAK: k.kontak, EMAIL: k.email, PESERTA: (data.peserta || []).join(', '), PAKET: data.paket ? data.paket.nama : '', JUMLAH_SESI: data.paket ? String(data.paket.sesi) : '', KOLAM: data.kolam, WILAYAH: data.wilayah, JADWAL: data.jadwal,
        JATUH_TEMPO: data.jatuh_tempo ? tglIndo(data.jatuh_tempo) : '', TOTAL: rupiah(data.total), TERBAYAR: rupiah(data.terbayar), SISA: rupiah(data.sisa), STATUS: data.status, TERBILANG: terbilangRupiah(data.total),
        REKENING: (data.rekening || []).map(function (x) { return x.nama + ' ' + x.nomor + ' a.n. ' + x.atas_nama; }).join('\n') });
      p.ITEM = (data.items || []).map(function (it, i) { return { NO: String(i + 1), URAIAN: it.uraian, KETERANGAN: it.keterangan, SESI: String(it.sesi || ''), JUMLAH: rupiah(it.nominal) }; });
    } else gabungKe(p, { DARI: data.dari, NAMA_PEMBAYAR: data.dari, KONTAK: data.kontak, NOMINAL: rupiah(data.nominal), TERBILANG: terbilangRupiah(data.nominal), UNTUK_PEMBAYARAN: data.untuk, PESERTA: data.peserta, PAKET: data.paket, KOLAM: data.kolam, METODE: data.metode, NO_INVOICE: data.no_invoice });
    Object.keys(p).forEach(function (kk) { if (p[kk] == null) p[kk] = ''; });
    return p;
  }
  function gabungKe(a, b) { Object.keys(b).forEach(function (k) { a[k] = b[k]; }); return a; }
  /* Pemindai & pengubah placeholder (dipakai Kode.gs untuk Google Docs; murni agar bisa diuji) */
  var POLA_PH = /\{\{\s*([#?\/]?)\s*([A-Za-z][A-Za-z0-9_.]*)\s*(?:\|\s*([^}]*?))?\s*\}\}/g;
  function pindaiPlaceholder(teks) {
    var hasil = [], m; POLA_PH.lastIndex = 0;
    while ((m = POLA_PH.exec(String(teks || '')))) hasil.push({ jenis: m[1] || '', kunci: m[2].toUpperCase(), pengubah: s(m[3]), mentah: m[0] });
    return hasil;
  }
  function ubahNilai(nilai, pengubah) {
    var v = nilai == null ? '' : String(nilai);
    s(pengubah).split('|').forEach(function (p0) {
      var p = s(p0); if (!p) return; var nama = p.split(':')[0].toLowerCase(), arg = p.slice(nama.length + 1), angka = Number(String(v).replace(/[^\d-]/g, '')) || 0;
      if (nama === 'bawaan' && v === '') v = arg;
      else if (nama === 'kapital') v = v.toUpperCase();
      else if (nama === 'kecil') v = v.toLowerCase();
      else if (nama === 'judul') v = v.toLowerCase().replace(/\b\w/g, function (h) { return h.toUpperCase(); });
      else if (nama === 'rupiah') v = rupiah(angka);
      else if (nama === 'ribuan') v = rupiah(angka).replace(/^-?Rp/, '');
      else if (nama === 'terbilang') v = terbilang(angka) + (arg === 'rupiah' ? ' rupiah' : '');
    });
    return v;
  }
  function cekKunciTemplate(jenis, daftar) {
    var kenal = {}; KUNCI_DOK.umum.concat(KUNCI_DOK[jenis] || []).forEach(function (x) { kenal[x[0].replace(/^#/, '')] = 1; }); kenal.NAMA_PEMBAYAR = 1; kenal.STATUS_DOKUMEN = 1; kenal.NO = 1;
    var lihat = {}, dikenal = [], asing = [];
    daftar.forEach(function (p) { if (p.jenis === '/' || lihat[p.kunci]) return; lihat[p.kunci] = 1; (kenal[p.kunci] ? dikenal : asing).push(p.kunci); });
    return { dikenal: dikenal, asing: asing };
  }

  /* ---------- Hak lihat & layanan ---------- */
  function regMilikOrtu(ctx, r) {
    if (!r || !ctx.me || ctx.me.peran !== 'ortu') return false;
    var data = jsonAman(r.data_json, {});
    if (hp08(data.kontak) && hp08(data.kontak) === hp08(ctx.me.kontak)) return true;
    var milik = {}; (ctx.me.siswa_ids || []).forEach(function (id) { milik[id] = 1; });
    return !!(r.enr_baru && pesertaDari(ctx, r.enr_baru).some(function (x) { return milik[x.siswa_id]; }));
  }
  function bolehLihatDok(ctx, jenis, ref) {
    var p = ctx.me ? ctx.me.peran : '';
    if (p === 'owner' || p === 'admin') return true;
    if (p !== 'ortu') return false;
    if (/^TRX:/.test(s(ref))) { var t = cari(ctx, 'Transaksi', s(ref).slice(4)); if (!t || !t.enr_id) return false; var milik = {}; (ctx.me.siswa_ids || []).forEach(function (id) { milik[id] = 1; }); return pesertaDari(ctx, t.enr_id).some(function (x) { return milik[x.siswa_id]; }); }
    return regMilikOrtu(ctx, regDariRef(ctx, ref));
  }
  function paketDok(ctx, d, asal) {
    var cfgAll = aturDokumen(ctx), meta = metaDok(d, asal), data = dataRender(ctx, d), umum = kopEfektif(ctx, cfgAll.umum), cfg = cfgAll[d.jenis];
    var staf = ctx.me && (ctx.me.peran === 'owner' || ctx.me.peran === 'admin');
    return { dok: { dok_id: d.dok_id, jenis: d.jenis, label: LABEL_DOK[d.jenis], nomor: d.nomor, kode_cek: d.kode_cek, kunci: d.kunci_lihat, status: d.status, alasan: d.alasan_tarik, dibuat_at: d.dibuat_at, ref_id: d.ref_id },
      nama: staf ? (d.jenis === 'invoice' ? (data.kepada || {}).nama : data.dari) || '' : '', kontak: staf ? (d.jenis === 'invoice' ? (data.kepada || {}).kontak : data.kontak) || '' : '',
      html: htmlDokumen(umum, cfg, data, meta), mode: cfg.mode === 'gdocs' && s(cfg.gdocs_id) ? 'gdocs' : 'bawaan', bisa_pdf: !!ctx.env.renderDocs && cfg.mode === 'gdocs' && !!s(cfg.gdocs_id) };
  }
  function asalAman(a) { return /^https?:\/\/[^\s"'<>]{4,200}$/.test(s(a)) ? s(a) : ''; }
  /* Lihat (dan terbitkan bila belum ada) dokumen untuk satu pendaftaran / pembayaran / transaksi kas */
  function svcDokumenLihat(ctx, d) {
    var jenis = d.jenis === 'kwitansi' ? 'kwitansi' : 'invoice', ref = s(d.ref);
    var dok = d.dok_id ? wajibAda(ctx, 'Dokumen', d.dok_id, 'Dokumen') : null;
    if (dok) { jenis = dok.jenis; ref = dok.ref_id; }
    if (!bolehLihatDok(ctx, jenis, ref)) throw Gagal('Dokumen ini bukan milik Anda.', 'FORBIDDEN');
    if (!dok) {
      dok = dokAktif(ctx, jenis, ref);
      if (!dok) {
        var data = dataDokumen(ctx, jenis, ref);
        if (!data) throw Gagal(jenis === 'kwitansi' ? 'Kwitansi hanya terbit untuk pembayaran yang sudah divalidasi Admin.' : 'Data tagihan tidak ditemukan.');
        dok = terbitkanDokumen(ctx, jenis, ref);
        if (!dok) throw Gagal('Dokumen gagal diterbitkan. Coba lagi.');
        audit(ctx, 'DOKUMEN_TERBIT', 'Dokumen:' + dok.nomor, '', jenis + ' ' + ref);
      }
    }
    return paketDok(ctx, dok, asalAman(d.asal));
  }
  function svcDokumenDaftar(ctx, d) {
    var rows = semua(ctx, 'Dokumen'), p = ctx.me.peran;
    if (d.ref) { var ref = s(d.ref); if (!bolehLihatDok(ctx, 'invoice', ref.split('#')[0])) throw Gagal('Dokumen ini bukan milik Anda.', 'FORBIDDEN'); rows = rows.filter(function (x) { return x.ref_id === ref || x.ref_id.split('#')[0] === ref; }); }
    else if (p === 'ortu') rows = rows.filter(function (x) { return x.status === 'TERBIT' && bolehLihatDok(ctx, x.jenis, x.ref_id); });
    else if (p !== 'owner' && p !== 'admin') throw Gagal('Tidak diizinkan.', 'FORBIDDEN');
    return { rows: urut(rows, function (x) { return x.dibuat_at; }, true).slice(0, 200).map(function (x) {
      var dt = jsonAman(x.data_json, {});
      return { dok_id: x.dok_id, jenis: x.jenis, label: LABEL_DOK[x.jenis], nomor: x.nomor, status: x.status, alasan: x.alasan_tarik, dibuat_at: x.dibuat_at, ref_id: x.ref_id, kunci: x.kunci_lihat,
        nama: x.jenis === 'invoice' ? (dt.kepada || {}).nama : dt.dari, nominal: x.jenis === 'invoice' ? num(dt.total) : num(dt.nominal), peserta: Array.isArray(dt.peserta) ? dt.peserta.join(', ') : s(dt.peserta) };
    }) };
  }
  function svcDokumenTarik(ctx, d) {
    var dok = wajibAda(ctx, 'Dokumen', d.dok_id, 'Dokumen');
    if (dok.status !== 'TERBIT') throw Gagal('Dokumen ini sudah dibatalkan.');
    if (s(d.alasan).length < 3) throw Gagal('Alasan pembatalan wajib diisi.', 'VALIDATION', { alasan: 'Wajib' });
    tarikDokumen(ctx, dok.jenis, dok.ref_id, d.alasan);
    return { ok: true };
  }
  /* Publik: lihat lewat kunci rahasia (link WA ke orang tua) & cek keaslian lewat kode QR */
  function svcPubDokumen(ctx, d) {
    var k = s(d.kunci); if (k.length < 16) throw Gagal('Link dokumen tidak valid.', 'LINK');
    var dok = semua(ctx, 'Dokumen').filter(function (x) { return samaAman(x.kunci_lihat, k); })[0];
    if (!dok) throw Gagal('Dokumen tidak ditemukan. Minta link terbaru ke Admin.', 'LINK');
    var o = paketDok(ctx, dok, asalAman(d.asal)), id = atur(ctx, 'identitas');
    o.identitas = { nama_app: id.nama_app, logo: id.logo, kontak_admin: id.kontak_admin };
    delete o.dok.ref_id; return o;
  }
  function samarNama(n) { return s(n).split(/\s+/).filter(Boolean).map(function (w) { return w.length <= 2 ? w : w.slice(0, 2) + '•••'; }).join(' '); }
  function svcPubCek(ctx, d) {
    var kode = s(d.kode).toUpperCase().replace(/[^A-Z0-9]/g, ''), id = atur(ctx, 'identitas');
    var dok = kode.length >= 8 ? semua(ctx, 'Dokumen').filter(function (x) { return s(x.kode_cek).replace(/-/g, '') === kode; })[0] : null;
    if (!dok) return { ditemukan: false, institusi: id.nama_app, pesan: 'Kode tidak terdaftar. Dokumen ini tidak diterbitkan oleh ' + id.nama_app + ' — hubungi Admin.' };
    var dt = jsonAman(dok.data_json, {});
    return { ditemukan: true, sah: dok.status === 'TERBIT', institusi: id.nama_app, jenis: LABEL_DOK[dok.jenis], nomor: dok.nomor, tanggal: dt.tanggal ? tglIndo(dt.tanggal) : '', atas_nama: samarNama(dok.jenis === 'invoice' ? (dt.kepada || {}).nama : dt.dari),
      nominal: rupiah(dok.jenis === 'invoice' ? dt.total : dt.nominal), status: dok.status === 'TERBIT' ? 'SAH' : 'DIBATALKAN', alasan: dok.status === 'TERBIT' ? '' : s(dok.alasan_tarik), diterbitkan_at: dok.dibuat_at };
  }
  /* PDF dari template Google Docs (opsional) — berkas disimpan & dipakai ulang selama datanya sama */
  function pdfDokumen(ctx, dok, asal) {
    var cfgAll = aturDokumen(ctx), cfg = cfgAll[dok.jenis];
    if (cfg.mode !== 'gdocs' || !s(cfg.gdocs_id)) throw Gagal('Template Google Docs belum dipasang untuk ' + LABEL_DOK[dok.jenis] + '. Gunakan tombol Cetak / Simpan PDF.');
    if (!ctx.env.renderDocs) throw Gagal('Mode demo tidak bisa membuat PDF dari Google Docs. Pakai Cetak / Simpan PDF.');
    var umum = kopEfektif(ctx, cfgAll.umum), meta = metaDok(dok, asal), data = dataRender(ctx, dok), peta = petaPlaceholder(umum, cfg, data, meta);
    var sig = ctx.env.sha256(cfg.gdocs_id + '|' + JSON.stringify(peta) + '|' + JSON.stringify(umum)).slice(0, 16), lama = s(dok.berkas_id).split('|');
    if (lama[0] && lama[1] === sig) return { url: ctx.env.urlBerkas(lama[0], true), id: lama[0] };
    var gambar = { LOGO: umum.logo_url, TTD: umum.ttd_gambar, STEMPEL: umum.stempel_gambar, QR: umum.qr !== false && meta.url_cek ? qrDataUrl(meta.url_cek, 6) : '' };
    var f = ctx.env.renderDocs({ templateId: cfg.gdocs_id, nama: s(dok.nomor).replace(/[\/\\]/g, '-'), data: peta, gambar: gambar, folder: 'Dokumen/' + s(dok.dibuat_at).slice(0, 7), hapus: lama[0] || '' });
    ubah(ctx, 'Dokumen', [{ dok_id: dok.dok_id, berkas_id: f.id + '|' + sig }]);
    return { url: f.url, id: f.id };
  }
  function svcDokumenPdf(ctx, d) {
    var dok = wajibAda(ctx, 'Dokumen', d.dok_id, 'Dokumen');
    if (!bolehLihatDok(ctx, dok.jenis, dok.ref_id)) throw Gagal('Dokumen ini bukan milik Anda.', 'FORBIDDEN');
    return pdfDokumen(ctx, dok, asalAman(d.asal));
  }
  function svcPubDokumenPdf(ctx, d) {
    var k = s(d.kunci), dok = k.length >= 16 ? semua(ctx, 'Dokumen').filter(function (x) { return samaAman(x.kunci_lihat, k); })[0] : null;
    if (!dok) throw Gagal('Dokumen tidak ditemukan.', 'LINK');
    return pdfDokumen(ctx, dok, asalAman(d.asal));
  }

  /* ---------- Pengaturan dokumen (izin dokumen.atur) ---------- */
  function validasiDokumen(n, lama) {
    n = n || {}; var u = n.umum || {}, err = {}, hasil = salin(lama);
    function teks(v, maks) { return s(v).slice(0, maks); }
    function gambar(v, kunci) { v = s(v); if (v && !urlGambarAman(v)) err[kunci] = 'Alamat gambar harus https://'; return v; }
    var hu = hasil.umum;
    hu.kop_logo = u.kop_logo !== false; hu.kop_nama = teks(u.kop_nama, 80); hu.kop_sub = teks(u.kop_sub, 140); hu.kop_alamat = teks(u.kop_alamat, 200); hu.kop_kontak = teks(u.kop_kontak, 140);
    hu.kop_posisi = u.kop_posisi === 'tengah' ? 'tengah' : 'kiri';
    if (/^#[0-9a-fA-F]{6}$/.test(s(u.warna))) hu.warna = s(u.warna).toUpperCase(); else err.warna = 'Warna harus kode #RRGGBB';
    hu.garis = ['ganda', 'tunggal', 'tebal', 'tanpa'].indexOf(u.garis) >= 0 ? u.garis : 'ganda';
    hu.huruf = u.huruf === 'serif' ? 'serif' : 'sans'; hu.kertas = u.kertas === 'A5' ? 'A5' : 'A4';
    hu.ttd_kota = teks(u.ttd_kota, 40); hu.ttd_nama = teks(u.ttd_nama, 60); hu.ttd_jabatan = teks(u.ttd_jabatan, 60);
    hu.ttd_gambar = gambar(u.ttd_gambar, 'ttd_gambar'); hu.stempel_gambar = gambar(u.stempel_gambar, 'stempel_gambar');
    hu.qr = u.qr !== false; hu.catatan_kaki = teks(u.catatan_kaki, 300);
    ['invoice', 'kwitansi'].forEach(function (j) {
      var x = n[j] || {}, h = hasil[j], bawa = DOKUMEN_BAWAAN[j];
      h.judul = teks(x.judul, 30) || bawa.judul;
      var f = s(x.format_nomor) || bawa.format_nomor;
      if (f.indexOf('{URUT}') < 0) err[j + '_format_nomor'] = 'Format nomor wajib memuat {URUT}';
      else if (f.length > 60 || !/^[A-Za-z0-9\/._\- {}]+$/.test(f) || /\{(?!TAHUN\}|TAHUN2\}|BULAN\}|BULAN_ROMAWI\}|URUT\})/.test(f)) err[j + '_format_nomor'] = 'Hanya huruf, angka, / . - _ dan {TAHUN} {TAHUN2} {BULAN} {BULAN_ROMAWI} {URUT}';
      h.format_nomor = f;
      h.tata_letak = ['klasik', 'modern', 'ringkas'].indexOf(x.tata_letak) >= 0 ? x.tata_letak : 'klasik';
      h.catatan = teks(x.catatan, 500);
      var tp = {}; Object.keys(bawa.tampil).forEach(function (k) { tp[k] = (x.tampil || {})[k] === undefined ? !!bawa.tampil[k] : !!(x.tampil || {})[k]; }); h.tampil = tp;
      if (j === 'invoice') { var jt = Math.round(num(x.jatuh_tempo_hari)); h.jatuh_tempo_hari = jt < 0 ? 0 : jt > 30 ? 30 : jt; }
      h.mode = x.mode === 'gdocs' ? 'gdocs' : 'bawaan';
      if (h.mode === 'gdocs' && !s(h.gdocs_id)) err[j + '_mode'] = 'Pindai template Google Docs dulu';
    });
    if (Object.keys(err).length) throw Gagal('Periksa kembali pengaturan dokumen yang ditandai.', 'VALIDATION', err);
    return hasil;
  }
  function svcDokumenAtur(ctx, d) {
    var lama = aturDokumen(ctx), baru;
    if (d.bawaan) { baru = salin(DOKUMEN_BAWAAN); ['invoice', 'kwitansi'].forEach(function (j) { baru[j].gdocs_id = lama[j].gdocs_id; baru[j].gdocs_url = lama[j].gdocs_url; baru[j].gdocs_kunci = lama[j].gdocs_kunci; }); }
    else baru = validasiDokumen(d.nilai, lama);
    setAtur(ctx, 'dokumen', baru);
    audit(ctx, 'PENGATURAN', 'dokumen', ringkasAturDok(lama), ringkasAturDok(baru));
    return { dokumen: baru };
  }
  function ringkasAturDok(c) { return { kop: c.umum.kop_nama, warna: c.umum.warna, kertas: c.umum.kertas, invoice: c.invoice.mode + '/' + c.invoice.tata_letak + '/' + c.invoice.format_nomor, kwitansi: c.kwitansi.mode + '/' + c.kwitansi.tata_letak + '/' + c.kwitansi.format_nomor }; }
  function svcDokumenGambar(ctx, d) {
    var jenis = { ttd: 'ttd_gambar', stempel: 'stempel_gambar' }[d.jenis]; if (!jenis) throw Gagal('Jenis gambar tidak dikenal.');
    var b = d.berkas || {};
    if (['image/png', 'image/jpeg'].indexOf(b.mime) < 0 || !/\.(png|jpe?g)$/i.test(s(b.nama))) throw Gagal('Format harus PNG atau JPG (PNG transparan paling bagus).', 'VALIDATION', { [jenis]: 'PNG/JPG' });
    if (Math.floor(String(b.base64 || '').length * 3 / 4) > 1024 * 1024) throw Gagal('Ukuran maksimal 1 MB.', 'VALIDATION', { [jenis]: 'Maks 1 MB' });
    var f = ctx.env.simpanBerkas({ nama: d.jenis + '-' + ctx.env.acak(6) + '.' + s(b.nama).split('.').pop().toLowerCase(), mime: b.mime, base64: b.base64, folder: 'Logo/Dokumen', publik: true, lebar: 600 });
    var c = aturDokumen(ctx), lama = c.umum[jenis]; c.umum[jenis] = f.url; setAtur(ctx, 'dokumen', c);
    audit(ctx, 'PENGATURAN', 'dokumen.' + jenis, lama ? 'ada' : '', 'diunggah');
    return { url: f.url, kunci: jenis };
  }
  function svcDokumenPindai(ctx, d) {
    var jenis = d.jenis === 'kwitansi' ? 'kwitansi' : 'invoice', c = aturDokumen(ctx);
    if (d.lepas) { c[jenis].gdocs_id = ''; c[jenis].gdocs_url = ''; c[jenis].gdocs_kunci = []; c[jenis].mode = 'bawaan'; setAtur(ctx, 'dokumen', c); audit(ctx, 'PENGATURAN', 'dokumen.' + jenis + '.gdocs', 'terpasang', 'dilepas'); return { dokumen: c }; }
    var id = (s(d.url).match(/[-\w]{25,}/) || [])[0];
    if (!id) throw Gagal('Tempel URL Google Docs template yang valid.', 'VALIDATION', { url: 'URL tidak valid' });
    if (!ctx.env.pindaiDocs) throw Gagal('Pemindaian Google Docs hanya tersedia di server (bukan mode demo).');
    var teks; try { teks = ctx.env.pindaiDocs(id); } catch (e) { throw Gagal('Template tidak bisa dibuka: ' + (e.message || e) + '. Pastikan berkas Google Docs milik/terbagi ke akun pemasang aplikasi.'); }
    var daftar = pindaiPlaceholder(teks);
    if (!daftar.length) throw Gagal('Tidak ada placeholder {{...}} di template ini. Tulis misalnya {{NOMOR}}, {{KEPADA}}, {{TOTAL}}.');
    var cek = cekKunciTemplate(jenis, daftar);
    c[jenis].gdocs_id = id; c[jenis].gdocs_url = 'https://docs.google.com/document/d/' + id + '/edit'; c[jenis].gdocs_kunci = cek.dikenal.concat(cek.asing).slice(0, 80);
    if (d.aktifkan) c[jenis].mode = 'gdocs';
    setAtur(ctx, 'dokumen', c);
    audit(ctx, 'PENGATURAN', 'dokumen.' + jenis + '.gdocs', '', id + ' · ' + daftar.length + ' penanda');
    return { dokumen: c, dikenal: cek.dikenal, asing: cek.asing, jumlah: daftar.length };
  }

  /* ---------- 22. Tabel rute: aksi → izin → layanan ---------- */
  var OA = ['owner', 'admin'];
  var RUTE = {
    'auth.masuk': { fn: svcMasuk, publik: true, tulis: true },
    'auth.masukOrtu': { fn: svcMasukOrtu, publik: true, tulis: true },
    'auth.saya': { fn: svcSaya },
    'auth.gantiSandi': { fn: svcGantiSandi, tulis: true },
    'akun.foto': { fn: svcAkunFoto, tulis: true },
    'pub.config': { fn: svcPubConfig, publik: true },
    'pub.formDaftar': { fn: svcPubFormDaftar, publik: true },
    'pub.kirimDaftar': { fn: svcPubKirimDaftar, publik: true, tulis: true },
    'pub.lunasInfo': { fn: svcPubLunasInfo, publik: true },
    'pub.lunasKirim': { fn: svcPubLunasKirim, publik: true, tulis: true },
    'sync.ack': { fn: svcSyncAck, publik: true, tulis: true },
    'pub.google': { fn: svcPubGoogle, publik: true },
    'auth.google': { fn: svcMasukGoogle, publik: true, tulis: true },
    'akun.google': { fn: svcAkunGoogle, peran: ['ortu'], tulis: true },
    'pub.perpanjanganCek': { fn: svcPubPerpanjanganCek, publik: true, tulis: true },
    'pub.dokumen': { fn: svcPubDokumen, publik: true },
    'pub.dokumenPdf': { fn: svcPubDokumenPdf, publik: true, tulis: true },
    'pub.cek': { fn: svcPubCek, publik: true },

    'dash.admin': { fn: svcDashAdmin, peran: OA },
    'dash.pelatih': { fn: svcDashPelatih, peran: ['pelatih'] },
    'dash.ortu': { fn: svcDashOrtu, peran: ['ortu'] },
    'dash.ortuVersi': { fn: svcOrtuVersi, peran: ['ortu'] },
    'analitik.data': { fn: svcAnalitik, izin: ['analitik.lihat'] },

    'daftar.linkBuat': { fn: svcLinkBuat, izin: ['pendaftaran.link'], tulis: true },
    'daftar.linkList': { fn: svcLinkList, izin: ['pendaftaran.link'] },
    'daftar.linkAtur': { fn: svcLinkAtur, izin: ['pendaftaran.link'], tulis: true },
    'daftar.masukList': { fn: svcMasukList, izin: ['pendaftaran.verifikasi'] },
    'daftar.verifikasi': { fn: svcVerifikasi, izin: ['pendaftaran.verifikasi'], tulis: true },
    'daftar.tolak': { fn: svcTolak, izin: ['pendaftaran.verifikasi'], tulis: true },
    'daftar.bayar': { fn: svcBayar, izin: ['pendaftaran.verifikasi'], tulis: true },
    'daftar.linkLunas': { fn: svcLinkLunas, izin: ['pendaftaran.verifikasi', 'pendaftaran.link'], tulis: true },

    'siswa.list': { fn: svcSiswaList, izin: ['siswa.lihat'] },
    'siswa.detail': { fn: svcSiswaDetail, izin: ['siswa.lihat'] },
    'siswa.simpan': { fn: svcSiswaSimpan, izin: ['siswa.kelola'], tulis: true },
    'paket.buat': { fn: svcPaketBuat, izin: ['siswa.kelola'], tulis: true },
    'paket.ubah': { fn: svcPaketUbah, izin: ['siswa.kelola'], tulis: true },
    'paket.selesai': { fn: svcPaketSelesai, izin: ['siswa.kelola'], tulis: true },
    'paket.peserta': { fn: svcPaketPeserta, izin: ['siswa.kelola'], tulis: true },

    'jadwal.list': { fn: svcJadwalList, izin: ['jadwal.lihat'] },
    'jadwal.simpan': { fn: svcJadwalSimpan, izin: ['jadwal.kelola'], tulis: true },
    'jadwal.hapus': { fn: svcJadwalHapus, izin: ['jadwal.kelola'], tulis: true },
    'kolam.info': { fn: svcInfoKolamList, peran: OA },
    'kolam.infoSimpan': { fn: svcInfoKolamSimpan, izin: ['jadwal.kelola'], tulis: true },
    'kolam.infoHapus': { fn: svcInfoKolamHapus, izin: ['jadwal.kelola'], tulis: true },

    'absensi.hari': { fn: svcAbsensiHari, peran: ['owner', 'admin', 'pelatih'] },
    'absensi.simpan': { fn: svcAbsensiSimpan, izin: ['absensi.input'], tulis: true },
    'absensi.koreksi': { fn: svcAbsensiKoreksi, izin: ['absensi.koreksi', 'absensi.input'], tulis: true },
    'absensi.catatan': { fn: svcAbsensiCatatan, izin: ['absensi.koreksi', 'absensi.input'], tulis: true },
    'absensi.riwayat': { fn: svcAbsensiRiwayat, izin: ['absensi.riwayat'] },
    'absensi.aturBatas': { fn: svcAturBatas, izin: ['absensi.atur_batas'], tulis: true },
    'absensi.bukaKunci': { fn: svcBukaKunci, izin: ['absensi.buka_kunci'], tulis: true },
    'absensi.bukaKunciList': { fn: svcBukaKunciList, peran: OA },

    'materi.list': { fn: svcMateriList, izin: ['materi.lihat'] },
    'materi.simpan': { fn: svcMateriSimpan, izin: ['materi.kelola'], tulis: true },

    'kas.list': { fn: svcKasList, izin: ['kas.lihat'] },
    'kas.input': { fn: svcKasInput, izin: ['kas.input'], tulis: true },
    'kas.ubah': { fn: svcKasUbah, owner: true, tulis: true },
    'kas.batal': { fn: svcKasBatal, owner: true, tulis: true },
    'laporan.buat': { fn: svcLaporan, izin: ['laporan.ekspor'] },
    'laporan.rekap': { fn: svcRekap, izin: ['laporan.lihat'] },
    'honor.rekap': { fn: svcHonorRekap, peran: ['owner', 'admin', 'pelatih'] },
    'honor.tagihan': { fn: svcHonorTagihan, peran: OA },
    'honor.bayar': { fn: svcHonorBayar, izin: ['honor.bayar'], tulis: true },
    'honor.verifikasi': { fn: svcHonorVerifikasi, izin: ['honor.atur'], tulis: true },
    'honor.atur': { fn: svcHonorAtur, izin: ['honor.atur'], tulis: true },
    'honor.hitungUlang': { fn: svcHonorHitungUlang, izin: ['honor.atur'], tulis: true },
    'dokumen.lihat': { fn: svcDokumenLihat, peran: ['owner', 'admin', 'ortu'], tulis: true },
    'dokumen.daftar': { fn: svcDokumenDaftar, peran: ['owner', 'admin', 'ortu'] },
    'dokumen.pdf': { fn: svcDokumenPdf, peran: ['owner', 'admin', 'ortu'], tulis: true },
    'dokumen.tarik': { fn: svcDokumenTarik, izin: ['dokumen.atur'], tulis: true },
    'dokumen.atur': { fn: svcDokumenAtur, izin: ['dokumen.atur'], tulis: true },
    'dokumen.gambar': { fn: svcDokumenGambar, izin: ['dokumen.atur'], tulis: true },
    'dokumen.pindai': { fn: svcDokumenPindai, izin: ['dokumen.atur'], tulis: true },
    'google.atur': { fn: svcGoogleAtur, owner: true, tulis: true },
    'tutup.list': { fn: svcTutupList, izin: ['tutup_bulan', 'kas.lihat'] },
    'tutup.tutup': { fn: svcTutupBulan, izin: ['tutup_bulan'], tulis: true },

    'atur.ambil': { fn: svcAturAmbil, peran: OA },
    'atur.simpan': { fn: svcAturSimpan, peran: OA, tulis: true },
    'atur.unggah': { fn: svcUnggahIdentitas, peran: OA, tulis: true },
    'atur.unggahSlide': { fn: svcUnggahSlide, peran: OA, tulis: true },
    'atur.kembalikan': { fn: svcAturKembalikan, peran: OA, tulis: true },
    'atur.sinkron': { fn: svcSinkronUlang, izin: ['pengaturan.sinkron'], tulis: true },
    'master.simpan': { fn: svcMasterSimpan, izin: ['pengaturan.master'], tulis: true },
    'form.simpan': { fn: svcFormSimpan, izin: ['pengaturan.form'], tulis: true },

    'owner.harga': { fn: svcHargaAmbil, peran: OA },
    'owner.rekening': { fn: svcRekeningSimpan, owner: true, tulis: true },
    'owner.hargaSimpan': { fn: svcHargaSimpan, owner: true, tulis: true },
    'owner.tarif': { fn: svcTarifSimpan, owner: true, tulis: true },
    'owner.aturan': { fn: svcAturanSimpan, owner: true, tulis: true },
    'owner.katalog': { fn: svcKatalog, owner: true, tulis: true },
    'klasifikasi.ambil': { fn: svcKlasifikasiAmbil, peran: OA },
    'klasifikasi.simpan': { fn: svcKlasifikasiSimpan, owner: true, tulis: true },
    'klasifikasi.paket': { fn: svcKlasifikasiPaket, owner: true, tulis: true },
    'hak.ambil': { fn: svcHakAmbil, owner: true },
    'hak.simpan': { fn: svcHakSimpan, owner: true, tulis: true },
    'hak.reset': { fn: svcHakReset, owner: true, tulis: true },
    'akun.list': { fn: svcAkunList, peran: OA },
    'akun.simpan': { fn: svcAkunSimpan, peran: OA, tulis: true },
    'akun.reset': { fn: svcAkunReset, peran: OA, tulis: true },
    'log.list': { fn: svcLogList, owner: true },

    'berkas.ambil': { fn: function (ctx, d) { if (!ctx.env.ambilBerkas) throw Gagal('Tidak tersedia.'); return ctx.env.ambilBerkas(s(d.id)); }, peran: OA }
  };

  /* ---------- 23. Titik masuk tunggal ---------- */
  function jalankan(env, req) {
    var t0 = env.sekarang(), ctx = buatKonteks(env, t0), aksi = s(req && req.action), r = RUTE[aksi];
    try {
      if (!r) throw Gagal('Aksi tidak dikenal: ' + aksi, 'NOT_FOUND');
      if (!r.publik) { ctx.me = verifikasiToken(ctx, req.token); if (!ctx.me) throw Gagal('Sesi Anda berakhir. Silakan masuk kembali.', 'AUTH'); }
      var jalan = function () {
        if (r.tulis) { ctx._peta = {}; ctx._matriks = null; ctx._pp = null; }
        if (r.owner) wajibOwner(ctx);
        if (r.peran && r.peran.indexOf(ctx.me.peran) < 0) throw Gagal('Menu ini bukan untuk peran Anda.', 'FORBIDDEN');
        if (r.izin && !r.izin.some(function (i) { return punya(ctx, i); })) throw Gagal('Anda tidak memiliki izin untuk tindakan ini.', 'FORBIDDEN');
        return r.fn(ctx, (req && req.payload) || {});
      };
      var data = r.tulis ? env.kunci(jalan) : jalan();
      kirimEmailTertunda(ctx);   // di luar kunci: tidak menahan penulis lain
      return { ok: true, data: data, ms: env.sekarang() - t0, t: env.sekarang(), v: VERSI_APP, hv: ctx.me ? num(atur(ctx, 'hak_akses_versi')) : undefined };
    } catch (e) {
      if (e && e.__inti) {
        if (e.code === 'FORBIDDEN' && ctx.me) { try { env.kunci(function () { audit(ctx, 'DITOLAK', aksi, '', e.message); }); } catch (x) { } }
        return { ok: false, error: { message: e.message, code: e.code, fields: e.fields || null, data: e.data || null }, ms: env.sekarang() - t0, t: env.sekarang(), v: VERSI_APP, hv: ctx.me ? num(atur(ctx, 'hak_akses_versi')) : undefined };
      }
      return { ok: false, error: { message: 'Terjadi kesalahan di server: ' + (e && e.message ? e.message : String(e)), code: 'SERVER' }, ms: env.sekarang() - t0, v: VERSI_APP };
    }
  }
  function konteksSistem(env) { var ctx = buatKonteks(env, env.sekarang()); ctx.me = { user_id: 'sistem', peran: 'owner', nama: 'Sistem', siswa_ids: [] }; return ctx; }

  /* Setup awal idempoten: hanya MENAMBAH yang belum ada (dipakai setup GAS & seed demo) */
  function setupAwal(env, o) {
    o = o || {};
    var ctx = konteksSistem(env), log = [], hasil = {};
    env.kunci(function () {
      /* v1.3: wilayah, katalog klien (hanya database baru), rekening BNI & DANA, kategori kas operasional, masa berlaku paket */
      var paketKosong = !semua(ctx, 'Paket').length;
      if (!semua(ctx, 'Wilayah').length) { tambah(ctx, 'Wilayah', WILAYAH_BAWAAN.map(function (w) { return { wilayah_id: w[0], nama: w[1], urutan: w[2], aktif: 'Y', kode: KODE_KOTA[w[0]] }; })); log.push('+ Wilayah: Bandung & Cimahi, Jakarta'); }
      /* v1.4: kode kota + master klasifikasi (6 variabel) */
      var tanpaKode = semua(ctx, 'Wilayah').filter(function (w) { return !s(w.kode); });
      if (tanpaKode.length) {
        var kodeDipakai = {}; semua(ctx, 'Wilayah').forEach(function (w) { if (s(w.kode)) kodeDipakai[w.kode] = 1; });
        ubah(ctx, 'Wilayah', tanpaKode.map(function (w) { var k = KODE_KOTA[w.wilayah_id] || s(w.nama).toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || w.wilayah_id.toLowerCase(); if (kodeDipakai[k]) k = k + '_' + w.wilayah_id.toLowerCase().replace(/[^a-z0-9]/g, ''); kodeDipakai[k] = 1; return { wilayah_id: w.wilayah_id, kode: k }; }));
        log.push('+ kode kota: ' + tanpaKode.map(function (w) { return w.nama; }).join(', '));
      }
      if (!semua(ctx, 'Klasifikasi').length) {
        var wilKode = {}; semua(ctx, 'Wilayah').forEach(function (w) { wilKode[w.kode] = w.wilayah_id; });
        var petaWil = function (id) { return cari(ctx, 'Wilayah', id) ? id : wilKode[KODE_KOTA[id]] || ''; };
        tambah(ctx, 'Klasifikasi', KLASIFIKASI_BAWAAN.filter(function (k) { return k[0] !== 'pool_tier' || petaWil(k[3]); }).map(function (k) { return { klas_id: idBaru(ctx, 'Klasifikasi'), dimensi: k[0], kode: k[1], label: k[2], wilayah_id: k[0] === 'pool_tier' ? petaWil(k[3]) : '', urutan: k[4], aktif: 'Y', opsi_json: JSON.stringify(k[5]), updated_by: 'sistem', updated_at: kini(ctx) }; }));
        log.push('+ Master klasifikasi: program, lokasi layanan, tier kolam, tipe peserta, jumlah pertemuan');
      }
      if (paketKosong && o.katalog !== false) { var kt = terapkanKatalog(ctx, tglValid(o.katalogMulai) ? o.katalogMulai : ctx.hariIni); log.push('+ Katalog klien: ' + kt.kolam + ' kolam, ' + kt.paket + ' paket, ' + kt.harga + ' harga, ' + kt.tarif + ' tarif honor'); }
      else if (!paketKosong && !cari(ctx, 'Pengaturan', 'migrasi_v13')) {
        /* sekali saja (ditandai migrasi_v13): kolom baru terbaca 0 → isi masa berlaku bawaan; Owner tetap bisa mengubah/0 = tanpa batas */
        var pk = semua(ctx, 'Paket').filter(function (p) { return !num(p.masa_berlaku_hari); });
        if (pk.length) { ubah(ctx, 'Paket', pk.map(function (p) { return { paket_id: p.paket_id, masa_berlaku_hari: masaBawaan(p) }; })); log.push('+ masa berlaku ' + pk.length + ' paket (4x = 42 hari, 8x = 84 hari, Trial = 30 hari) — hanya untuk paket baru/perpanjangan'); }
        var jb = unik(atur(ctx, 'jenis_paket').concat(['Baby Swim', 'Hydrotherapy']));
        if (jb.length !== atur(ctx, 'jenis_paket').length) { setAtur(ctx, 'jenis_paket', jb); log.push('+ jenis paket Baby Swim & Hydrotherapy'); }
      }
      if (!cari(ctx, 'Pengaturan', 'migrasi_v13')) setAtur(ctx, 'migrasi_v13', { waktu: kini(ctx) });
      if (!cari(ctx, 'Pengaturan', 'migrasi_v14')) {
        /* sekali saja: tier kolam & harga ke kode master, klasifikasi paket & tarif honor, mulai honor per sesi = hari ini */
        var kotaKode = {}; semua(ctx, 'Wilayah').forEach(function (w) { kotaKode[w.wilayah_id] = s(w.kode); });
        var petaTier = { '1': 'tier_1', '2': 'tier_2', '3': 'tier_3', '4': 'tier_4', '5': 'tier_5' }, nK = 0, nH = 0, nP = 0, nT = 0;
        var kolUb = semua(ctx, 'Kolam').map(function (k) {
          var t = s(k.tier), baru = k.tipe_lokasi === 'Home Visit' ? 'home_visit' : petaTier[t] || (t ? t : (kotaKode[k.wilayah_id] === 'jakarta' ? 'jakarta_umum' : ''));
          return baru !== t ? { kolam_id: k.kolam_id, tier: baru } : null; }).filter(Boolean);
        if (kolUb.length) { ubah(ctx, 'Kolam', kolUb); nK = kolUb.length; }
        var hUb = semua(ctx, 'Harga_Paket').filter(function (h) { return petaTier[s(h.tier)]; }).map(function (h) { return { harga_id: h.harga_id, tier: petaTier[s(h.tier)] }; });
        if (hUb.length) { ubah(ctx, 'Harga_Paket', hUb); nH = hUb.length; }
        var pUb = semua(ctx, 'Paket').filter(function (p) { return !s(p.program_type) || !s(p.class_type); }).map(function (p) { var k = klasPaket(p); return { paket_id: p.paket_id, program_type: k.program, class_type: k.kelas }; });
        if (pUb.length) { ubah(ctx, 'Paket', pUb); nP = pUb.length; }
        var tUb = semua(ctx, 'Tarif_Honor').filter(function (t) { return !s(t.program_type) && PETA_KATEGORI[t.kategori_sesi]; }).map(function (t) { var m = PETA_KATEGORI[t.kategori_sesi]; return { tarif_id: t.tarif_id, program_type: m[0], location_type: m[1], class_type: m[2] }; });
        if (tUb.length) { ubah(ctx, 'Tarif_Honor', tUb); nT = tUb.length; }
        var hp = salin(atur(ctx, 'honor_pencairan')); if (!hp.mulai) { hp.mulai = o.honorMulai && tglValid(o.honorMulai) ? o.honorMulai : ctx.hariIni; setAtur(ctx, 'honor_pencairan', hp); }
        setAtur(ctx, 'migrasi_v14', { waktu: kini(ctx) });
        log.push('+ migrasi v1.4: ' + nK + ' tier kolam, ' + nH + ' baris harga, ' + nP + ' paket, ' + nT + ' tarif honor ke kode master · honor per sesi mulai ' + hp.mulai);
      }
      /* setiap tier yang dipakai kolam harus ada di master kota itu */
      var tierAda = {}; semua(ctx, 'Klasifikasi').forEach(function (k) { if (k.dimensi === 'pool_tier') tierAda[k.wilayah_id + '|' + k.kode] = 1; });
      var tierBaru = [];
      semua(ctx, 'Kolam').forEach(function (k) { var t = s(k.tier); if (!t || !s(k.wilayah_id) || tierAda[k.wilayah_id + '|' + t]) return; tierAda[k.wilayah_id + '|' + t] = 1;
        tierBaru.push({ klas_id: idBaru(ctx, 'Klasifikasi'), dimensi: 'pool_tier', kode: t, label: t === 'home_visit' ? 'Home Visit' : t === 'jakarta_umum' ? 'Jakarta Umum' : t.replace(/^tier_/, 'Tier '), wilayah_id: k.wilayah_id, urutan: 9, aktif: 'Y', opsi_json: JSON.stringify({ lokasi: t === 'home_visit' ? 'home_visit' : 'pool' }), updated_by: 'sistem', updated_at: kini(ctx) }); });
      if (tierBaru.length) { tambah(ctx, 'Klasifikasi', tierBaru); log.push('+ tier kolam: ' + tierBaru.map(function (t) { return t.label; }).join(', ')); }
      var cfg = peta(ctx, 'Config_Terkunci');
      if (!cfg.rekening_list) {
        var lamaRek = configTerkunci(ctx).list, daftarRek = lamaRek.slice();
        REKENING_BAWAAN.forEach(function (r) { if (!daftarRek.some(function (x) { return x.nomor.replace(/\D/g, '') === r.nomor.replace(/\D/g, ''); })) daftarRek.push(salin(r)); });
        var utama = daftarRek[0];
        [['rekening_list', JSON.stringify(daftarRek)], ['bank', utama.nama], ['no_rekening', utama.nomor], ['atas_nama', utama.atas_nama]].forEach(function (kv) { var row = { key: kv[0], value: kv[1], updated_by: 'sistem', updated_at: kini(ctx) }; if (cfg[kv[0]]) ubah(ctx, 'Config_Terkunci', [row]); else tambah(ctx, 'Config_Terkunci', [row]); });
        log.push('+ rekening/e-wallet: ' + daftarRek.map(function (r) { return r.nama + ' ' + r.nomor; }).join(', '));
      }
      if (!semua(ctx, 'Kategori_Kas').length) {
        tambah(ctx, 'Kategori_Kas', [['Pendaftaran', 'Pemasukan', 'Y'], ['Perpanjangan', 'Pemasukan', 'Y'], ['Penambahan Biaya', 'Pemasukan', 'Y'], ['Trial', 'Pemasukan', 'Y'], ['Tiket & Member Kolam', 'Pengeluaran', 'T'], ['Honor Pelatih', 'Pengeluaran', 'T'], ['Lainnya', 'Pengeluaran', 'T'], ['Pemasukan Lain', 'Pemasukan', 'T']]
          .map(function (x, i) { return { kategori_id: 'KK-' + p2(i + 1), nama: x[0], tipe: x[1], aktif: 'Y', sistem: x[2] }; }));
        log.push('+ Kategori_Kas bawaan');
      }
      var kasAda = semua(ctx, 'Kategori_Kas').map(function (k) { return s(k.nama).toLowerCase(); }), kasBaru = [];
      KATEGORI_KAS_V13.forEach(function (x) { var nm = x[0].toLowerCase(), alias = x[2] || []; if (kasAda.indexOf(nm) < 0 && !alias.some(function (a) { return kasAda.indexOf(a) >= 0; })) kasBaru.push({ kategori_id: idBaru(ctx, 'Kategori_Kas'), nama: x[0], tipe: x[1], aktif: 'Y', sistem: 'T' }); });
      if (kasBaru.length) { tambah(ctx, 'Kategori_Kas', kasBaru); log.push('+ Kategori_Kas: ' + kasBaru.map(function (k) { return k.nama; }).join(', ')); }
      if (!semua(ctx, 'Kategori_Kas').some(function (k) { return k.tipe === 'Pengeluaran' && /^honor pelatih$/i.test(s(k.nama)); })) { tambah(ctx, 'Kategori_Kas', [{ kategori_id: idBaru(ctx, 'Kategori_Kas'), nama: 'Honor Pelatih', tipe: 'Pengeluaran', aktif: 'Y', sistem: 'T' }]); log.push('+ Kategori_Kas Honor Pelatih'); }
      /* v1.2: input manual tidak boleh memakai kategori otomatis → pastikan ada kategori Pemasukan manual */
      if (!semua(ctx, 'Kategori_Kas').some(function (k) { return k.tipe === 'Pemasukan' && k.sistem !== 'Y'; })) { tambah(ctx, 'Kategori_Kas', [{ kategori_id: idBaru(ctx, 'Kategori_Kas'), nama: 'Pemasukan Lain', tipe: 'Pemasukan', aktif: 'Y', sistem: 'T' }]); log.push('+ Kategori_Kas Pemasukan Lain'); }
      /* Izin baru di versi ini (mis. v1.4: honor.bayar, honor.atur, dokumen.atur) diberi nilai bawaan tanpa mengubah izin lama */
      /* v1.4.1: dicek per pasangan peran:izin, jadi izin lama yang kini boleh untuk peran baru (materi.lihat → Orang Tua) juga ikut */
      var adaPas = {}; semua(ctx, 'Hak_Akses').forEach(function (r) { adaPas[r.peran + ':' + r.izin] = 1; });
      var pasBaru = []; if (semua(ctx, 'Hak_Akses').length) IZIN.forEach(function (i) { i.boleh.forEach(function (p) { if (!adaPas[p + ':' + i.k]) pasBaru.push({ p: p, i: i }); }); });
      if (pasBaru.length) {
        var mm = salin(matriks(ctx)), teksPas = pasBaru.map(function (x) { return NAMA_PERAN[x.p] + ' · ' + x.i.k; }).join(', ');
        pasBaru.forEach(function (x) { if (x.i.bawaan.indexOf(x.p) >= 0) (mm[x.p] = mm[x.p] || {})[x.i.k] = true; });
        tulisMatriks(ctx, mm, 'Izin baru: ' + teksPas);
        log.push('+ izin baru (nilai bawaan): ' + teksPas);
      }
      if (!semua(ctx, 'Hak_Akses').length) { var m = { admin: {}, pelatih: {}, ortu: {} }; IZIN.forEach(function (i) { i.bawaan.forEach(function (p) { m[p][i.k] = true; }); }); tulisMatriks(ctx, m, 'Matriks bawaan'); log.push('+ Hak_Akses bawaan'); }
      if (!semua(ctx, 'Aturan_Bisnis').length) { tambah(ctx, 'Aturan_Bisnis', Object.keys(ATURAN_BAWAAN).map(function (k) { return { key: k, value: JSON.stringify(ATURAN_BAWAAN[k]), versi: 1, updated_by: 'sistem', updated_at: kini(ctx) }; })); log.push('+ Aturan_Bisnis bawaan'); }
      if (!semua(ctx, 'Form_Def').length) { tambah(ctx, 'Form_Def', [{ form_id: 'FRM-0001', versi: 1, skema_json: JSON.stringify(FORM_BAWAAN), status: 'aktif', updated_by: 'sistem', updated_at: kini(ctx) }]); log.push('+ Form_Def v1'); }
      if (o.identitas && !cari(ctx, 'Pengaturan', 'identitas')) { setAtur(ctx, 'identitas', gabung(PENGATURAN_BAWAAN.identitas, o.identitas)); log.push('+ identitas'); }
      if (!semua(ctx, 'Pengguna').some(function (u) { return u.peran === 'owner'; })) {
        var sandi = (o.owner && o.owner.sandi) || sandiAcak(ctx), salt = env.acak(16);
        tambah(ctx, 'Pengguna', [{ user_id: 'USR-OWNER', nama: (o.owner && o.owner.nama) || 'Owner', peran: 'owner', username: (o.owner && o.owner.username) || 'owner', hash_sandi: hashRahasia(ctx, sandi, salt), salt: salt, versi_token: 1, gagal_login: 0, kunci_hingga: '', coach_id: '', siswa_ids: '', kontak: '', email: (o.owner && o.owner.email) || '', aktif: 'Y', login_terakhir: '', dibuat_at: kini(ctx) }]);
        hasil.owner = { username: (o.owner && o.owner.username) || 'owner', sandi: sandi }; log.push('+ akun Owner');
      }
    });
    hasil.log = log; return hasil;
  }
  /* Tugas latar (trigger GAS) */
  function tugasHarian(env) {
    var ctx = konteksSistem(env), n = 0;
    env.kunci(function () {
      var habis = semua(ctx, 'Paket_Aktif').filter(function (e) { return e.status === 'Aktif' && e.tgl_kedaluwarsa && e.tgl_kedaluwarsa < ctx.hariIni; });
      ubah(ctx, 'Paket_Aktif', habis.map(function (e) { return { enr_id: e.enr_id, status: 'HABIS', alasan_habis: 'kedaluwarsa', habis_at: kini(ctx) }; })); n = habis.length;
    });
    return { kedaluwarsa: n };
  }
  function snapshotPublikEnv(env) { var ctx = konteksSistem(env), snap = snapshotPublik(ctx); return { snapshot: snap, cek: cekSnapshot(ctx, snap) }; }

  return {
    VERSI: VERSI_APP, SKEMA: SKEMA, IZIN: IZIN, NAMA_PERAN: NAMA_PERAN, FORM_BAWAAN: FORM_BAWAAN, LOGIN_BAWAAN: PENGATURAN_BAWAAN.login,
    TEMA_BAWAAN: TEMA_BAWAAN, ATURAN_BAWAAN: ATURAN_BAWAAN, WARNA_KATEGORI: WARNA_KATEGORI, NAMA_HARI: NAMA_HARI, NAMA_BULAN: NAMA_BULAN, RUTE: Object.keys(RUTE),
    TIPE_AIR: TIPE_AIR, TAKUT_AIR: TAKUT_AIR, CATATAN_IZIN: CATATAN_IZIN, KATALOG: KATALOG, REKENING_BAWAAN: REKENING_BAWAAN,
    dokumen: { html: htmlDokumen, contoh: contohDokumen, kop: kopDari, terbilang: terbilangRupiah, BAWAAN: DOKUMEN_BAWAAN, KUNCI: KUNCI_DOK, LABEL: LABEL_DOK, pindai: pindaiPlaceholder, ubah: ubahNilai, cekKunci: cekKunciTemplate },
    qrDataUrl: qrDataUrl, KLASIFIKASI_BAWAAN: KLASIFIKASI_BAWAAN, DIMENSI: DIMENSI, MATERI_UNTUK: MATERI_UNTUK, CATATAN_SESI_MAKS: CATATAN_SESI_MAKS, CATATAN_ANAK_MAKS: CATATAN_ANAK_MAKS,
    jalankan: jalankan, setupAwal: setupAwal, tugasHarian: tugasHarian, snapshotPublikEnv: snapshotPublikEnv,
    hashRahasia: function (env, r, salt) { return hashRahasia({ env: env }, r, salt); },
    util: { tglWIB: tglWIB, waktuWIB: waktuWIB, msWIB: msWIB, msDariWaktu: msDariWaktu, geserTgl: geserTgl, hariKe: hariKe, geserBulan: geserBulan, bulanDari: bulanDari, rupiah: rupiah, tglIndo: tglIndo, namaBulan: namaBulan,
      kontras: kontras, ujiKontras: ujiKontras, hp08: hp08, hp62: hp62, hpValid: hpValid, urlGambarSlide: urlGambarSlide, kategoriSesi: kategoriSesi, b64e: b64e, b64d: b64d, usia: usia, menitDari: menitDari, samarkan: samarkan }
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Inti;
