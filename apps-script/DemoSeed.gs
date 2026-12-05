/* =====================================================================
 * DATA DEMO — dibangkitkan relatif terhadap hari ini (WIB) agar dashboard
 * selalu hidup: sesi hari ini, paket HABIS, sisa 1 sesi, riwayat 5 bulan,
 * kas, honor, dan pendaftaran masuk. Semua nama fiktif.
 * Akun demo: owner / admin / budi / meilin / hendra / doni / rina / sari
 * (sandi: demo1234). Orang tua: kode SA-8829 · PIN 123456.
 * ===================================================================== */
(function (root) {
  'use strict';
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function seed(Inti, env) {
    var U = Inti.util, now = env.sekarang(), hariIni = U.tglWIB(now), H0 = U.hariKe(hariIni), rng = mulberry32(20261126), db = env.db;
    var b0 = new Date(now + 7 * 3600e3), menitKini = b0.getUTCHours() * 60 + b0.getUTCMinutes();
    function T(t, rows) { db.tambah(t, rows); return rows; }
    var seq = 0; function id(p) { seq++; return p + '-' + String(1000 + seq); }
    function waktu(tgl, jam) { return tgl + ' ' + (jam || '09:00') + ':00'; }
    function hariRel(k) { return ((H0 - 1 + k) % 7 + 7) % 7 + 1; }
    function tambahMenit(j, m) { var x = U.menitDari(j) + m; return ('0' + Math.floor(x / 60)).slice(-2) + ':' + ('0' + x % 60).slice(-2); }

    var pengaturanAwal = new Date(now - 160 * 864e5), mulaiHarga = U.tglWIB(pengaturanAwal.getTime());
    /* Katalog klien v1.3 (wilayah, kolam Bandung & Cimahi + Jakarta, paket, harga per tier, tarif honor) + rekening BNI & DANA */
    Inti.setupAwal(env, {
      owner: { nama: 'Hendro Wijaya', username: 'owner', sandi: 'demo1234' }, katalogMulai: mulaiHarga,
      identitas: { nama_app: 'Swim Academy', tagline: 'Sistem Terpadu Pelatihan & Absensi Renang', kontak_admin: '081234567890', email_owner: '', alamat: 'Jl. Tirta Raya No. 12, Bandung', logo: '', favicon: '' }
    });
    var K = Inti.KATALOG, WIL = { 'CO-01': 'WL-BDG', 'CO-02': 'WL-BDG', 'CO-03': 'WL-BDG', 'CO-04': 'WL-JKT', 'CO-05': 'WL-BDG', 'CO-06': 'WL-JKT' };
    T('Pelatih', [['CO-01', 'Budi Santoso', 'L', '081311110001', 'PRSI A'], ['CO-02', 'Mei Lin', 'P', '081311110002', 'PRSI B'], ['CO-03', 'Hendra Kusuma', 'L', '081311110003', 'PRSI A'], ['CO-04', 'Doni Ramadhan', 'L', '081311110004', 'PRSI B'], ['CO-05', 'Rina Wijaya', 'P', '081311110005', 'PRSI B'], ['CO-06', 'Sari Puspita', 'P', '081311110006', 'PRSI C']]
      .map(function (x) { return { coach_id: x[0], nama: x[1], jenis_kelamin: x[2], kontak: x[3], lisensi: x[4], aktif: 'Y', wilayah_id: WIL[x[0]] }; }));
    /* Contoh tipe air untuk demo (data asli klien diisi Admin di Pengaturan → Kolam) */
    db.ubah('Kolam', [['KL-B01', 'Air Hangat'], ['KL-B05', 'Air Hangat dan Dingin'], ['KL-B13', 'Air Dingin'], ['KL-B17', 'Air Hangat'], ['KL-J01', 'Air Hangat dan Dingin'], ['KL-J02', 'Air Dingin']].map(function (x) { return { kolam_id: x[0], tipe_air: x[1] }; }));
    var PK = {}, KOL = {};
    var JENIS_PROG = { trial: 'Trial', baby_swim: 'Baby Swim', hydrotherapy: 'Hydrotherapy' }, LABEL_KELAS = { privat: 'Privat', couple: 'Couple', kelas: 'Kelas' };
    /* v1.4: paket = [kunci, nama, program, lokasi, kelas, sesi, termasuk, maks, masa] */
    K.paket.forEach(function (x) { PK[x[0]] = { id: 'PK-' + x[0], kunci: x[0], nama: x[1], program: x[2], lokasi: x[3], kelas: x[4], jenis: JENIS_PROG[x[2]] || LABEL_KELAS[x[4]], sesi: x[5], termasuk: x[6], masa: x[8] }; });
    K.kolam.forEach(function (x) { KOL[x[0]] = { wil: x[3], tier: x[4], nama: x[1] }; });
    function hargaDemo(pk, kolamId, n) {
      var kl = KOL[kolamId], tier = pk.lokasi === 'Kolam' ? kl.tier : '', cocok = K.harga.filter(function (h) { return h[0] === pk.kunci && h[1] === kl.wil && (h[2] === tier || h[2] === ''); }).sort(function (a, b) { return b[2].length - a[2].length; })[0];
      return cocok ? (cocok[4] === 'per_peserta' ? cocok[3] * n : cocok[3]) : 0;
    }
    /* Honor per pertemuan usai (matriks v1.4) — Budi punya tarif khusus Reguler Privat Kolam 60 rb */
    function tarifUntuk(pk, coach, wil) {
      var lok = pk.lokasi === 'Home Visit' ? 'home_visit' : 'pool';
      if (pk.program === 'reguler' && pk.kelas === 'privat' && lok === 'pool' && coach === 'CO-01') return 60000;
      var t = K.tarif.filter(function (x) { return x[0] === pk.program && x[1] === lok && (x[2] === pk.kelas || x[2] === ''); })[0];
      return t ? (wil === 'WL-JKT' ? t[4] : t[3]) : 0;
    }
    T('Tarif_Honor', [{ tarif_id: 'TRF-BUDI-PRIVAT', kategori_sesi: '', coach_id: 'CO-01', tarif: 60000, berlaku_mulai: mulaiHarga, aktif: 'Y', updated_by: 'USR-OWNER', updated_at: waktu(mulaiHarga), wilayah_id: 'WL-BDG', program_type: 'reguler', location_type: 'pool', class_type: 'privat', paket_id: '' }]);
    var honorAbs = {};
    function kolamUntuk(j) {
      var w = WIL[j.c], lok = PK[j.pk].lokasi;
      if (lok === 'Home Visit') return w === 'WL-JKT' ? 'KL-JHV' : 'KL-BHV';
      return ({ 'KL-01': ['KL-B01', 'KL-J01'], 'KL-02': ['KL-B13', 'KL-J02'], 'KL-03': ['KL-B17', 'KL-J02'], 'KL-04': ['KL-B05', 'KL-J01'] })[j.k][w === 'WL-JKT' ? 1 : 0];
    }

    function akun(uid, nama, peran, un, sandi, extra) { var salt = env.acak(16); return Object.assign({ user_id: uid, nama: nama, peran: peran, username: un, hash_sandi: Inti.hashRahasia(env, sandi, salt), salt: salt, versi_token: 1, gagal_login: 0, kunci_hingga: '', coach_id: '', siswa_ids: '', kontak: '', email: '', aktif: 'Y', login_terakhir: '', dibuat_at: waktu(mulaiHarga) }, extra || {}); }
    T('Pengguna', [akun('USR-ADMIN', 'Dina Pratiwi', 'admin', 'admin', 'demo1234', { kontak: '081234567890', email: 'admin@example.com' })]
      .concat([['CO-01', 'budi'], ['CO-02', 'meilin'], ['CO-03', 'hendra'], ['CO-04', 'doni'], ['CO-05', 'rina'], ['CO-06', 'sari']].map(function (x, i) { var nm = ['Budi Santoso', 'Mei Lin', 'Hendra Kusuma', 'Doni Ramadhan', 'Rina Wijaya', 'Sari Puspita'][i]; return akun('USR-' + x[1].toUpperCase(), nm, 'pelatih', x[1], 'demo1234', { coach_id: x[0], kontak: '08131111000' + (i + 1) }); })));

    /* Jalur siswa: peserta, ortu, paket, pelatih, kolam, hari (relatif ke hari ini), jam, riwayat paket, sesi terpakai paket berjalan */
    var JALUR = [
      { p: [['Kenzo Alfarizqi', 'Anak', '2018-05-12', 'Laki-laki']], o: ['Maya Kartika', '081123456780', 'maya.kartika@mail.id'], pk: 'PRV4', c: 'CO-01', k: 'KL-01', h: [0], jam: '08:00', riw: 4, pakai: 3, kode: ['SA-8829'], catatan: 'Alergi kaporit ringan, pakai kacamata renang khusus.', sehat: { riwayat_penyakit: 'Asma ringan (bawa inhaler)', takut_air: 'Takut kedalaman', alergi_dingin: 'Tidak', pernah_les: 'Tidak' } },
      { p: [['Aisyah Kirana', 'Anak', '2017-09-03', 'Perempuan'], ['Nadia Salsabila', 'Anak', '2017-11-21', 'Perempuan', ['Lia Salsabila', '081367001122', 'lia.salsabila@mail.id']]], o: ['Maya Kartika', '081123456780', 'maya.kartika@mail.id'], pk: 'HVC4', c: 'CO-05', k: 'KL-03', h: [0], jam: '18:30', riw: 1, pakai: 4, akhir: 6, kode: ['SA-8830', 'SA-4512'] },
      { p: [['Farhan Malik', 'Anak', '2016-02-14', 'Laki-laki'], ['Bima Sakti', 'Anak', '2016-07-30', 'Laki-laki'], ['Keyla Putri', 'Anak', '2017-01-08', 'Perempuan'], ['Zahra Amalia', 'Anak', '2016-12-19', 'Perempuan']], o: ['Ratna Malik', '081245678901', 'ratna.malik@mail.id'], pk: 'KLS8', c: 'CO-03', k: 'KL-02', h: [0, 4], jam: '16:45', riw: 1, pakai: 8, akhir: 1, belum: true },
      { p: [['Naura Salsabila', 'Anak', '2015-04-02', 'Perempuan']], o: ['Ayu Salsabila', '081356789012', 'ayu.s@mail.id'], pk: 'HVP4', c: 'CO-02', k: 'KL-04', h: [2], jam: '10:00', riw: 3, pakai: 3, flek: true, sehat: { alergi_dingin: 'Ya', takut_air: 'Tidak', pernah_les: 'Ya', riwayat_penyakit: 'Tidak ada' } },
      { p: [['Dimas Pratama', 'Dewasa', '2004-03-17', 'Laki-laki'], ['Rian Ardiansyah', 'Dewasa', '2003-10-05', 'Laki-laki']], o: ['Dimas Pratama', '081367890123', 'dimas.p@mail.id'], pk: 'CPL4', c: 'CO-02', k: 'KL-01', h: [0], jam: '10:00', riw: 1, pakai: 2 },
      { p: [['Clara Wijaya', 'Anak', '2014-08-25', 'Perempuan']], o: ['Linda Wijaya', '081378901234', 'linda.w@mail.id'], pk: 'PRV8', c: 'CO-04', k: 'KL-01', h: [0, 3], jam: '15:30', riw: 0, pakai: 2, belum: true },
      { p: [['Arka Pratama', 'Anak', '2019-01-30', 'Laki-laki']], o: ['Sinta Pratama', '081389012345', ''], pk: 'PRV4', c: 'CO-01', k: 'KL-01', h: [1], jam: '07:00', riw: 5, pakai: 1 },
      { p: [['Nadia Sabrina', 'Dewasa', '1996-06-11', 'Perempuan']], o: ['Nadia Sabrina', '081390123456', 'nadia.sabrina@mail.id'], pk: 'PRV4', c: 'CO-02', k: 'KL-02', h: [1], jam: '07:00', riw: 0, pakai: 2, trial: true },
      { p: [['Rayyan Kusuma', 'Anak', '2016-10-10', 'Laki-laki']], o: ['Tono Kusuma', '081401234567', 'tono.k@mail.id'], pk: 'PRV4', c: 'CO-04', k: 'KL-01', h: [4], jam: '07:00', riw: 1, pakai: 4, akhir: 0 },
      { p: [['Siti Aisyah', 'Dewasa', '1990-12-01', 'Perempuan']], o: ['Siti Aisyah', '081412345678', 'siti.aisyah@mail.id'], pk: 'PRV8', c: 'CO-02', k: 'KL-02', h: [2, 5], jam: '08:00', riw: 3, pakai: 5 },
      { p: [['Vino Mahendra', 'Anak', '2015-05-20', 'Laki-laki'], ['Sheila Anjani', 'Anak', '2015-09-09', 'Perempuan']], o: ['Rudi Mahendra', '081423456789', 'rudi.m@mail.id'], pk: 'CPL4', c: 'CO-01', k: 'KL-01', h: [1], jam: '08:00', riw: 4, pakai: 2 },
      { p: [['Gading Prakoso', 'Anak', '2014-03-03', 'Laki-laki'], ['Anya Lestari', 'Anak', '2014-06-16', 'Perempuan']], o: ['Wulan Prakoso', '081434567890', ''], pk: 'CPL4', c: 'CO-03', k: 'KL-01', h: [4], jam: '08:00', riw: 0, pakai: 3 },
      { p: [['Bagas Wiratama', 'Anak', '2013-11-11', 'Laki-laki'], ['Citra Maharani', 'Anak', '2013-04-04', 'Perempuan'], ['Dafa Ramadhan', 'Anak', '2014-01-17', 'Laki-laki']], o: ['Yuni Wiratama', '081445678901', 'yuni.w@mail.id'], pk: 'KLS8', c: 'CO-01', k: 'KL-01', h: [2, 6], jam: '16:00', riw: 3, pakai: 4 },
      { p: [['Danish Arya', 'Anak', '2017-02-02', 'Laki-laki']], o: ['Fitri Arya', '081456789012', 'fitri.arya@mail.id'], pk: 'PRV4', c: 'CO-02', k: 'KL-02', h: [1], jam: '15:30', riw: 3, pakai: 1 },
      { p: [['Devina Larasati', 'Anak', '2016-08-08', 'Perempuan']], o: ['Agus Larasati', '081467890123', ''], pk: 'PRV4', c: 'CO-01', k: 'KL-01', h: [3], jam: '16:45', riw: 3, pakai: 2, akhir: 50, kedaluwarsa: true },
      { p: [['Rafka Zayn', 'Anak', '', 'Laki-laki', null, [7, 2]]], o: ['Zaynab Putri', '081478901234', 'zaynab@mail.id'], pk: 'TRP', c: 'CO-03', k: 'KL-02', h: [0], jam: '16:45', riw: 0, pakai: 0 },
      { p: [['M. Fatih Akbar', 'Anak', '2017-07-07', 'Laki-laki']], o: ['Akbar Maulana', '081489012345', 'akbar.m@mail.id'], pk: 'PRV4', c: 'CO-05', k: 'KL-01', h: [5], jam: '16:45', riw: 4, pakai: 3 },
      { p: [['Kevin Sanjaya', 'Anak', '2013-09-19', 'Laki-laki']], o: ['Hartono Sanjaya', '081490123456', 'hartono.s@mail.id'], pk: 'PRV8', c: 'CO-01', k: 'KL-04', h: [3, 6], jam: '15:30', riw: 3, pakai: 6 },
      { p: [['Naufal Rizky', 'Anak', '2016-04-14', 'Laki-laki'], ['Alya Rizky', 'Anak', '2018-02-22', 'Perempuan']], o: ['Rizky Hidayat', '081501234567', 'rizky.h@mail.id'], pk: 'HVC4', c: 'CO-04', k: 'KL-04', h: [5], jam: '15:30', riw: 2, pakai: 1 },
      { p: [['Jessica Tamara', 'Anak', '2015-10-01', 'Perempuan'], ['Jason Tamara', 'Anak', '2017-03-12', 'Laki-laki'], ['Jovan Tamara', 'Anak', '2019-05-05', 'Laki-laki']], o: ['Monica Tamara', '081512345678', 'monica.t@mail.id'], pk: 'HVK8', c: 'CO-06', k: 'KL-03', h: [3, 6], jam: '09:00', riw: 0, pakai: 0 },
      { p: [['Alvaro Pratama', 'Anak', '2016-01-25', 'Laki-laki']], o: ['Dewi Pratama', '081523456789', 'dewi.p@mail.id'], pk: 'HVP4', c: 'CO-06', k: 'KL-03', h: [4], jam: '16:00', riw: 2, pakai: 2 },
      { p: [['Lintang Ayu', 'Dewasa', '1999-08-18', 'Perempuan']], o: ['Lintang Ayu', '081534567890', 'lintang.ayu@mail.id'], pk: 'PRV8', c: 'CO-03', k: 'KL-02', h: [1, 4], jam: '19:00', riw: 0, pakai: 3, trial: true },
      { p: [['Bayu Saputra', 'Dewasa', '1988-05-05', 'Laki-laki']], o: ['Bayu Saputra', '081545678901', 'bayu.s@mail.id'], pk: 'PRV4', c: 'CO-05', k: 'KL-01', h: [2], jam: '19:00', riw: 5, pakai: 2 },
      { p: [['Mikha Hutapea', 'Anak', '2015-02-15', 'Laki-laki'], ['Aurel Gunawan', 'Anak', '2015-06-06', 'Perempuan'], ['Bryan Tanoto', 'Anak', '2014-12-24', 'Laki-laki'], ['Cheryl Halim', 'Anak', '2015-03-30', 'Perempuan']], o: ['Grace Hutapea', '081556789012', 'grace.h@mail.id'], pk: 'KLS8', c: 'CO-06', k: 'KL-03', h: [1, 5], jam: '16:00', riw: 4, pakai: 6 },
      { p: [['Rizky Fadillah', 'Anak', '2015-07-17', 'Laki-laki']], o: ['Fadillah Umar', '081567890123', ''], pk: 'PRV4', c: 'CO-04', k: 'KL-01', h: [2], jam: '17:00', riw: 2, pakai: 4, akhir: 40, selesai: true },
      { p: [['Putri Ayu', 'Anak', '2018-09-09', 'Perempuan']], o: ['Ayu Lestari', '081578901234', ''], pk: 'TRP', c: 'CO-02', k: 'KL-02', h: [3], jam: '17:00', riw: 0, pakai: 1, akhir: 60, selesai: true },
      { p: [['Hana Safitri', 'Anak', '2016-06-01', 'Perempuan'], ['Hani Safitri', 'Anak', '2016-06-01', 'Perempuan']], o: ['Safitri Ningsih', '081589012345', 'safitri@mail.id'], pk: 'HVC4', c: 'CO-05', k: 'KL-03', h: [6], jam: '10:00', riw: 0, pakai: 4, akhir: 75, selesai: true }
    ];

    var siswaRows = [], ppRows = [], enrRows = [], absRows = [], apRows = [], jadRows = [], trxRows = [], ortu = {}, kodeDipakai = {};
    function tanggalMundur(hariList, sampai, n) { var o = [], t = sampai, guard = 0; while (o.length < n && guard++ < 400) { if (hariList.indexOf(U.hariKe(t)) >= 0) o.unshift(t); t = U.geserTgl(t, -1); } return o; }
    function statusPeserta(n) {
      var st = []; for (var i = 0; i < n; i++) { var r = rng(); st.push(n === 1 ? (r < 0.93 ? 'Hadir' : 'Hangus') : (r < 0.86 ? 'Hadir' : r < 0.94 ? 'Izin' : 'Hangus')); }
      if (st.every(function (x) { return x === 'Izin'; })) st[0] = 'Hadir';
      return st;
    }
    var KKID = {}; db.semua('Kategori_Kas').forEach(function (k) { KKID[k.nama] = k.kategori_id; });
    function kategoriKas(n) { return KKID[n] || KKID.Lainnya; }
    function kodeAkses(pref) { if (pref && !kodeDipakai[pref]) { kodeDipakai[pref] = 1; return pref; } var k; do { k = 'SA-' + (1000 + Math.floor(rng() * 9000)); } while (kodeDipakai[k]); kodeDipakai[k] = 1; return k; }

    JALUR.forEach(function (j, ji) {
      var hari = j.h.map(hariRel), jamSelesai = tambahMenit(j.jam, 60), ids = [];
      j.k = kolamUntuk(j); var wil = KOL[j.k].wil;
      j.p.forEach(function (p, pi) {
        var sid = 'SW-' + (101 + siswaRows.length);
        var ot = p[4] || j.o;
        var sh = pi === 0 ? (j.sehat || {}) : {}, us = p[5] || null;
        siswaRows.push({ siswa_id: sid, nama: p[0], kategori: p[1], tgl_lahir: p[2], jenis_kelamin: p[3], nama_ortu: ot[0], kontak_ortu: ot[1], email_ortu: ot[2], catatan: pi === 0 ? (j.catatan || '') : '', data_tambahan: '{}', kode_akses: kodeAkses(j.kode && j.kode[pi]), aktif: 'Y', dibuat_at: '',
          usia_tahun: us ? us[0] : '', usia_bulan: us ? us[1] : '', usia_dicatat: us ? U.geserTgl(hariIni, -20) : '', riwayat_penyakit: sh.riwayat_penyakit || '', takut_air: sh.takut_air || '', alergi_dingin: sh.alergi_dingin || '', pernah_les: sh.pernah_les || '' });
        ids.push(sid); (ortu[ot[1]] = ortu[ot[1]] || { nama: ot[0], email: ot[2], ids: [] }).ids.push(sid);
      });
      var hariIniTermasuk = hari.indexOf(H0) >= 0 && menitKini > U.menitDari(jamSelesai) && !j.belum;
      var sampai = j.akhir ? U.geserTgl(hariIni, -j.akhir) : (hariIniTermasuk ? hariIni : U.geserTgl(hariIni, -1));
      var urutPaket = [], p = PK[j.pk];
      /* paket berjalan dulu (mundur dari hari ini), lalu riwayat sebelumnya */
      var nIzin = p.sesi > 1 && ids.length === 1 && rng() < 0.3 && j.pakai > 1 ? 1 : 0;
      var tglKini = tanggalMundur(hari, sampai, j.pakai + nIzin);
      var mulaiKini = tglKini.length ? U.geserTgl(tglKini[0], -Math.floor(rng() * 3)) : U.geserTgl(hariIni, -Math.floor(rng() * 4) - 1);
      urutPaket.unshift({ paket: p, tanggal: tglKini, izinKe: nIzin ? Math.floor(rng() * (tglKini.length - 1)) : -1, mulai: mulaiKini, pakai: j.pakai });
      var batas = U.geserTgl(mulaiKini, -1 - Math.floor(rng() * 4));
      for (var r = 0; r < j.riw; r++) { var tg = tanggalMundur(hari, batas, p.sesi); urutPaket.unshift({ paket: p, tanggal: tg, izinKe: -1, mulai: U.geserTgl(tg[0], -Math.floor(rng() * 2)), pakai: p.sesi }); batas = U.geserTgl(urutPaket[0].mulai, -1 - Math.floor(rng() * 5)); }
      if (j.trial) { var tt = tanggalMundur(hari, batas, 1); urutPaket.unshift({ paket: PK[PK[j.pk].lokasi === 'Home Visit' ? 'HTP' : 'TRP'], tanggal: tt, izinKe: -1, mulai: tt[0], pakai: 1 }); }
      siswaRows.forEach(function (s0) { if (ids.indexOf(s0.siswa_id) >= 0 && !s0.dibuat_at) s0.dibuat_at = waktu(urutPaket[0].mulai, '09:00'); });
      var induk = '';
      urutPaket.forEach(function (u, ui) {
        var terakhir = ui === urutPaket.length - 1, enr = 'ENR-' + (5001 + enrRows.length), kat = (u.paket.lokasi === 'Home Visit' ? 'HV ' : '') + u.paket.jenis, kdl = terakhir && j.kedaluwarsa;
        var habis = u.pakai >= u.paket.sesi, tipe = ui === 0 || (urutPaket[ui - 1].paket.jenis === 'Trial') ? 'Pendaftaran' : 'Perpanjangan';
        var e = { enr_id: enr, paket_id: u.paket.id, coach_id: j.c, kolam_id: j.k, wilayah_id: wil, jam: Inti.NAMA_HARI[hari[0]] + ' ' + (j.flek ? 'jam fleksibel' : j.jam), tgl_mulai: u.mulai, tgl_kedaluwarsa: U.geserTgl(u.mulai, u.paket.masa), tipe: tipe, induk_enr_id: tipe === 'Perpanjangan' ? induk : '', sesi_bawaan: 0, sesi_total: u.paket.sesi, sesi_terpakai: Math.min(u.pakai, u.paket.sesi), sesi_lebih: 0,
          status: !terakhir ? 'Selesai' : (kdl ? 'HABIS' : habis ? (j.selesai ? 'Selesai' : 'HABIS') : 'Aktif'), alasan_habis: kdl ? 'kedaluwarsa' : habis ? 'sesi penuh' : '', habis_at: habis && u.tanggal.length ? waktu(u.tanggal[u.tanggal.length - 1], jamSelesai) : '',
          aturan_json: JSON.stringify({ sisa_sesi_perpanjangan: 'hangus', maks_sesi_dibawa: 2, masa_berlaku_hari: u.paket.masa, versi: 1 }), dibuat_oleh: 'USR-ADMIN', dibuat_at: waktu(u.mulai, '08:15'), selesai_at: !terakhir ? waktu(urutPaket[ui + 1].mulai, '08:15') : (j.selesai ? waktu(U.geserTgl(u.tanggal[u.tanggal.length - 1] || u.mulai, 9), '10:00') : '') };
        enrRows.push(e); induk = enr;
        if (kdl) e.habis_at = waktu(U.geserTgl(e.tgl_kedaluwarsa, 1), '00:10');
        ids.forEach(function (sid) { ppRows.push({ pp_id: enr + ':' + sid, enr_id: enr, siswa_id: sid, aktif: 'Y' }); });
        var pert = 0;
        /* v1.4.1: catatan latihan untuk orang tua (sesi & per anak) */
        var LATIHAN = ['Adaptasi air: meniup gelembung & masuk air tanpa takut', 'Mengapung telentang dibantu papan, mulai lepas sebentar', 'Meluncur streamline dari dinding sejauh 5 meter', 'Kaki gaya bebas dengan papan 2 × 10 meter', 'Gerakan lengan gaya bebas di tepi kolam', 'Pernapasan samping tiap 3 kayuhan', 'Kombinasi gaya bebas 10 meter tanpa alat', 'Evaluasi: gaya bebas 15 meter + review perkembangan'];
        var CAT_ANAK = ['Sudah berani masuk air tanpa pelampung.', 'Kaki masih ditekuk, latih lagi di rumah dengan kaki lurus.', 'Napas sudah teratur, tinggal konsisten.', 'Hari ini semangat sekali, fokus bagus sampai akhir.', 'Masih ragu meluncur, kita ulangi pertemuan depan.'];
        u.tanggal.forEach(function (tgl, ti) {
          pert++; var aid = 'ABS-' + (70001 + absRows.length), izin = ti === u.izinKe, st = izin ? ids.map(function () { return 'Izin'; }) : statusPeserta(ids.length);
          var dihitung = st.some(function (x) { return x === 'Hadir' || x === 'Hangus'; });
          honorAbs[aid] = tarifUntuk(u.paket, j.c, wil);
          absRows.push({ absen_id: aid, enr_id: enr, pertemuan_ke: pert, tanggal: tgl, coach_id: j.c, kategori_sesi: kat, kolam_id: j.k, dihitung: dihitung ? 'Y' : 'T', sesi_lebih: 'T', dibuat_oleh: 'USR-' + ({ 'CO-01': 'BUDI', 'CO-02': 'MEILIN', 'CO-03': 'HENDRA', 'CO-04': 'DONI', 'CO-05': 'RINA', 'CO-06': 'SARI' })[j.c], waktu_server: (function (w) { var b = U.waktuWIB(now - 60000); return tgl === hariIni && w > b ? b : w; })(waktu(tgl, tambahMenit(jamSelesai, 7 + Math.floor(rng() * 40)))), via_buka_kunci: 'T', status_rekam: 'aktif', koreksi_dari: '', catatan: '', wilayah_id: wil, pengganti: ji === 4 && ti === 1 ? 'Hendra Kusuma' : '',
            catatan_latihan: izin || (absRows.length % 5 === 3) ? '' : LATIHAN[(pert - 1) % LATIHAN.length] });
          ids.forEach(function (sid, si) { apRows.push({ ap_id: aid + ':' + sid, absen_id: aid, siswa_id: sid, status: st[si], catatan: st[si] === 'Hadir' && (absRows.length + si) % 3 === 0 ? CAT_ANAK[(absRows.length + si) % CAT_ANAK.length] : '' }); });
        });
        if (u.mulai <= hariIni) {
          var nm = j.o[0];
          trxRows.push({ trx_id: 'TRX-' + (20001 + trxRows.length), tanggal: u.mulai, tipe: 'Pemasukan', kategori_id: kategoriKas(u.paket.jenis === 'Trial' ? 'Trial' : tipe), nama: nm, nominal: hargaDemo(u.paket, j.k, ids.length), penjelasan: tipe + ' ' + u.paket.nama, enr_id: enr, bukti_file_id: '', status: 'aktif', alasan_batal: '', dibuat_oleh: 'USR-ADMIN', dibuat_at: waktu(u.mulai, '08:15'), diubah_oleh: '', diubah_at: '' });
        }
        if (terakhir && e.status !== 'Selesai') hari.forEach(function (h) { jadRows.push({ jadwal_id: 'JD-' + (301 + jadRows.length), coach_id: j.c, hari: h, jam_mulai: j.flek ? '' : j.jam, jam_selesai: j.flek ? '' : jamSelesai, enr_id: enr, kolam_id: j.k, status_slot: 'Terisi', catatan: j.flek ? 'Jam disepakati tiap minggu' : '', aktif: 'Y', fleksibel: j.flek ? 'Y' : 'T' }); });
      });
    });
    jadRows.push({ jadwal_id: 'JD-290', coach_id: 'CO-02', hari: hariRel(3), jam_mulai: '08:00', jam_selesai: '09:00', enr_id: '', kolam_id: 'KL-B13', status_slot: 'Kosong', catatan: 'Siap menerima siswa baru', aktif: 'Y', fleksibel: 'T' });
    jadRows.push({ jadwal_id: 'JD-291', coach_id: 'CO-04', hari: hariRel(2), jam_mulai: '16:45', jam_selesai: '17:45', enr_id: '', kolam_id: 'KL-J01', status_slot: 'Kosong', catatan: '', aktif: 'Y', fleksibel: 'T' });
    jadRows.push({ jadwal_id: 'JD-292', coach_id: 'CO-03', hari: hariRel(6), jam_mulai: '07:00', jam_selesai: '12:00', enr_id: '', kolam_id: 'KL-B13', status_slot: 'Libur', catatan: 'OFF rutin pelatih', aktif: 'Y', fleksibel: 'T' });
    T('Siswa', siswaRows); T('Paket_Aktif', enrRows); T('Paket_Peserta', ppRows); T('Absensi_Sesi', absRows); T('Absensi_Peserta', apRows); T('Jadwal', jadRows);

    /* Pengeluaran bulanan: tiket kolam, honor pelatih (bulan sebelumnya), lain-lain */
    /* v1.4: honor bulan lalu & bulan ini dicatat per sesi (Honor_Pelatih) — bulan sebelumnya tetap sebagai pengeluaran gabungan lama */
    var bulanAwal = U.bulanDari(enrRows.reduce(function (m, e) { return e.tgl_mulai < m ? e.tgl_mulai : m; }, hariIni)), bulanKini = U.bulanDari(hariIni), b = bulanAwal, honorBulan = {};
    var bulanHonorSesi = U.geserBulan(bulanKini, -1), sesiCoach = {};
    absRows.forEach(function (a) { if (a.dihitung !== 'Y') return; var bl = U.bulanDari(a.tanggal), kc = bl + '|' + a.coach_id; honorBulan[bl] = (honorBulan[bl] || 0) + (honorAbs[a.absen_id] || 0); sesiCoach[kc] = (sesiCoach[kc] || 0) + 1; });
    Object.keys(sesiCoach).forEach(function (kc) { var n = sesiCoach[kc], bl = kc.split('|')[0]; honorBulan[bl] += n >= 80 ? 150000 : n >= 50 ? 100000 : 0; });   /* bonus target sesi */
    var KOLAM_SEWA = [['KL-B01', 450000], ['KL-B13', 350000], ['KL-B05', 250000], ['KL-J01', 900000], ['KL-J02', 600000]];
    while (b <= bulanKini) {
      var t5 = b + '-05', t3 = b + '-03', t18 = b + '-18';
      if (t5 <= hariIni) KOLAM_SEWA.forEach(function (k) { trxRows.push({ trx_id: 'TRX-' + (20001 + trxRows.length), tanggal: t5, tipe: 'Pengeluaran', kategori_id: kategoriKas('Tiket & Member Kolam'), nama: KOL[k[0]].nama, nominal: k[1] + Math.round(rng() * 4) * 100000, penjelasan: 'Tiket & member kolam ' + U.namaBulan(b), enr_id: '', bukti_file_id: '', status: 'aktif', alasan_batal: '', dibuat_oleh: 'USR-ADMIN', dibuat_at: waktu(t5, '10:00'), diubah_oleh: '', diubah_at: '' }); });
      var bl0 = U.geserBulan(b, -1);
      if (t3 <= hariIni && honorBulan[bl0] && bl0 < bulanHonorSesi) trxRows.push({ trx_id: 'TRX-' + (20001 + trxRows.length), tanggal: t3, tipe: 'Pengeluaran', kategori_id: kategoriKas('Honor Pelatih'), nama: 'Honor pelatih ' + U.namaBulan(bl0), nominal: honorBulan[bl0], penjelasan: 'Transfer honor 6 pelatih', enr_id: '', bukti_file_id: '', status: 'aktif', alasan_batal: '', dibuat_oleh: 'USR-OWNER', dibuat_at: waktu(t3, '11:00'), diubah_oleh: '', diubah_at: '' });
      if (t18 <= hariIni && rng() < 0.75) { var pilih = Math.floor(rng() * 4); trxRows.push({ trx_id: 'TRX-' + (20001 + trxRows.length), tanggal: t18, tipe: 'Pengeluaran', kategori_id: kategoriKas(['Perlengkapan Latihan', 'Perlengkapan Latihan', 'Lomba/Event', 'Reimburse'][pilih]), nama: ['Toko Olahraga Bahari', 'Aquatic Gear ID', 'Panitia Fun Swim Bandung', 'Coach Hendra Kusuma'][pilih], nominal: [450000, 850000, 600000, 175000][pilih], penjelasan: ['Kickboard EVA & pull buoy', 'Kacamata renang cadangan', 'Pendaftaran lomba antar-klub', 'Transport home visit'][pilih], enr_id: '', bukti_file_id: '', status: 'aktif', alasan_batal: '', dibuat_oleh: 'USR-ADMIN', dibuat_at: waktu(t18, '13:00'), diubah_oleh: '', diubah_at: '' }); }
      b = U.geserBulan(b, 1);
    }
    var batal = trxRows.filter(function (t) { return t.kategori_id === kategoriKas('Perlengkapan Latihan'); }).slice(-1)[0];
    if (batal) { batal.status = 'batal'; batal.alasan_batal = 'Nota ganda, sudah dicatat sebelumnya'; batal.diubah_oleh = 'USR-OWNER'; batal.diubah_at = batal.dibuat_at; }
    T('Transaksi', trxRows);

    /* Akun orang tua (PIN demo 123456) */
    T('Pengguna', Object.keys(ortu).map(function (hp, i) { var o = ortu[hp]; return akun('USR-ORTU' + (i + 1), o.nama, 'ortu', 'ortu.' + (i + 1), '123456', { kontak: hp, email: o.email, siswa_ids: o.ids.join(',') }); }));

    /* Pendaftaran masuk, link, materi, buka kunci */
    var jamNow = function (mundurMenit) { return U.waktuWIB(now - mundurMenit * 60000); };
    var rayyan = enrRows.filter(function (e) { return ppRows.some(function (p) { return p.enr_id === e.enr_id && siswaRows.some(function (s0) { return s0.siswa_id === p.siswa_id && s0.nama === 'Rayyan Kusuma'; }); }); }).slice(-1)[0];
    T('Link_Pendaftaran', [
      { token: 'DEMO-BARU', form_id: 'FRM-0001', tipe: 'baru', enr_id: '', kedaluwarsa: U.waktuWIB(now + 30 * 864e5), sekali_pakai: 'T', dipakai: 'T', catatan: 'Link umum demo', dibuat_oleh: 'USR-ADMIN', dibuat_at: jamNow(60 * 24 * 3) },
      { token: 'LNK882RADITYA', form_id: 'FRM-0001', tipe: 'baru', enr_id: '', kedaluwarsa: U.waktuWIB(now + 6 * 864e5), sekali_pakai: 'Y', dipakai: 'Y', catatan: 'Raditya', dibuat_oleh: 'USR-ADMIN', dibuat_at: jamNow(60 * 26) },
      { token: 'LNKKIRANA01', form_id: 'FRM-0001', tipe: 'baru', enr_id: '', kedaluwarsa: U.waktuWIB(now + 6 * 864e5), sekali_pakai: 'Y', dipakai: 'Y', catatan: 'Kirana', dibuat_oleh: 'USR-ADMIN', dibuat_at: jamNow(60 * 30) },
      { token: 'LNKRAYYAN02', form_id: 'FRM-0001', tipe: 'perpanjangan', enr_id: rayyan ? rayyan.enr_id : '', kedaluwarsa: U.waktuWIB(now + 5 * 864e5), sekali_pakai: 'Y', dipakai: 'Y', catatan: 'Perpanjangan Rayyan', dibuat_oleh: 'USR-ADMIN', dibuat_at: jamNow(60 * 20) },
      { token: 'LNKLAMA99', form_id: 'FRM-0001', tipe: 'baru', enr_id: '', kedaluwarsa: U.waktuWIB(now - 2 * 864e5), sekali_pakai: 'Y', dipakai: 'T', catatan: 'Kedaluwarsa (contoh)', dibuat_oleh: 'USR-ADMIN', dibuat_at: jamNow(60 * 24 * 9) },
      { token: 'ABADI-DAFTAR', form_id: 'FRM-0001', tipe: 'baru', enr_id: '', kedaluwarsa: '', sekali_pakai: 'T', dipakai: 'T', catatan: 'Link pendaftaran abadi (bio Instagram)', dibuat_oleh: 'USR-ADMIN', dibuat_at: jamNow(60 * 24 * 20), abadi: 'Y', siswa_id: '', aktif: 'Y' },
      { token: 'ABADI-PERPANJANG', form_id: 'FRM-0001', tipe: 'perpanjangan', enr_id: '', kedaluwarsa: '', sekali_pakai: 'T', dipakai: 'T', catatan: 'Link perpanjangan umum', dibuat_oleh: 'USR-ADMIN', dibuat_at: jamNow(60 * 24 * 20), abadi: 'Y', siswa_id: '', aktif: 'Y' },
      { token: 'ABADI-KENZO', form_id: 'FRM-0001', tipe: 'perpanjangan', enr_id: '', kedaluwarsa: '', sekali_pakai: 'T', dipakai: 'T', catatan: 'Link perpanjangan Kenzo Alfarizqi', dibuat_oleh: 'USR-ADMIN', dibuat_at: jamNow(60 * 24 * 12), abadi: 'Y', siswa_id: 'SW-101', aktif: 'Y' },
      { token: 'DEMO-LUNAS', form_id: '', tipe: 'pelunasan', enr_id: '', kedaluwarsa: U.waktuWIB(now + 7 * 864e5), sekali_pakai: 'T', dipakai: 'T', catatan: 'Pelunasan REG-8942', dibuat_oleh: 'USR-ADMIN', dibuat_at: jamNow(60), reg_id: 'REG-8942' }
    ]);
    var buktiDemo = env.berkas ? 'assets/ilustrasi/bukti-transfer.svg' : '';
    if (env.berkas) env.berkas[buktiDemo] = { nama: 'bukti.svg', mime: 'image/svg+xml', url: buktiDemo };
    T('Pendaftaran_Masuk', [
      { id: 'REG-8941', token: 'LNK882RADITYA', tipe: 'baru', enr_lama: '', form_versi: 1, wilayah_id: 'WL-BDG', data_json: JSON.stringify({ nama: 'Raditya Arya Pratama', tgl_lahir: '2017-08-14', kategori: 'Anak', jenis_kelamin: 'Laki-laki', nama_ortu: 'Hendra Pratama', kontak: '081298457210', email: 'hendra.pratama@mail.id', wilayah: 'WL-BDG', paket: 'PK-PRV4', kolam: 'KL-B01', jam: 'Sabtu 08:00', riwayat_penyakit: 'Tidak ada', takut_air: 'Trauma', alergi_dingin: 'Tidak', pernah_les: 'Tidak', catatan_kesehatan: 'Pernah tenggelam ringan, perlu pendekatan pelan', peserta_tambahan: [] }), bukti_file_id: buktiDemo, persetujuan_data_at: jamNow(122), status: 'Baru', catatan: '', enr_baru: '', diverifikasi_oleh: '', diverifikasi_at: '', dibuat_at: jamNow(120),
        pembayaran_json: JSON.stringify({ versi: 1, mode: 'semua', total: 375000, harga_mode: 'total', rincian: [{ idx: 0, untuk: 'Raditya Arya Pratama', peserta: [0], nominal: 375000, rekening_id: 'RK-BNI', bukti_file_id: buktiDemo, status: 'menunggu', sumber: 'form', dikirim_at: jamNow(120) }] }) },
      { id: 'REG-8942', token: 'LNKKIRANA01', tipe: 'baru', enr_lama: '', form_versi: 1, wilayah_id: 'WL-BDG', data_json: JSON.stringify({ nama: 'Kirana Larasati', tgl_lahir: '2016-03-09', kategori: 'Anak', jenis_kelamin: 'Perempuan', nama_ortu: 'Maya Larasati', kontak: '081377712345', email: '', wilayah: 'WL-BDG', paket: 'PK-HVC4', kolam: 'KL-BHV', jam: 'Minggu 09:00 (rumah, Antapani)', riwayat_penyakit: 'Tidak ada', takut_air: 'Tidak', alergi_dingin: 'Ya', pernah_les: 'Ya', catatan_kesehatan: '', peserta_tambahan: [{ nama: 'Kayla Putri Anjani', tgl_lahir: '2018-07-01', kategori: 'Anak', jenis_kelamin: 'Perempuan', riwayat_penyakit: '', takut_air: 'Takut air', alergi_dingin: 'Tidak', pernah_les: 'Tidak' }] }), bukti_file_id: buktiDemo, persetujuan_data_at: jamNow(168), status: 'Baru', catatan: '', enr_baru: '', diverifikasi_oleh: '', diverifikasi_at: '', dibuat_at: jamNow(165),
        pembayaran_json: JSON.stringify({ versi: 1, mode: 'per_peserta', total: 650000, harga_mode: 'per_peserta', rincian: [{ idx: 0, untuk: 'Kirana Larasati', peserta: [0], nominal: 325000, rekening_id: 'RK-DANA', bukti_file_id: buktiDemo, status: 'menunggu', sumber: 'form', dikirim_at: jamNow(165) }, { idx: 1, untuk: 'Kayla Putri Anjani', peserta: [1], nominal: 325000, rekening_id: '', bukti_file_id: '', status: 'belum', sumber: 'form', dikirim_at: '' }] }) },
      { id: 'REG-8943', token: 'LNKRAYYAN02', tipe: 'perpanjangan', enr_lama: rayyan ? rayyan.enr_id : '', form_versi: 1, wilayah_id: 'WL-JKT', data_json: JSON.stringify({ nama: 'Rayyan Kusuma', tgl_lahir: '2016-10-10', kategori: 'Anak', jenis_kelamin: 'Laki-laki', nama_ortu: 'Tono Kusuma', kontak: '081401234567', email: 'tono.k@mail.id', wilayah: 'WL-JKT', paket: 'PK-PRV4', kolam: rayyan ? rayyan.kolam_id : 'KL-J01', jam: 'Pagi 07:00', peserta_tambahan: [] }), bukti_file_id: '', persetujuan_data_at: jamNow(40), status: 'Baru', catatan: '', enr_baru: '', diverifikasi_oleh: '', diverifikasi_at: '', dibuat_at: jamNow(38),
        pembayaran_json: JSON.stringify({ versi: 1, mode: 'semua', total: 1000000, harga_mode: 'total', rincian: [{ idx: 0, untuk: 'Rayyan Kusuma', peserta: [0], nominal: 1000000, rekening_id: '', bukti_file_id: '', status: 'belum', sumber: 'form', dikirim_at: '' }] }) },
      { id: 'REG-8890', token: 'LNKLAMA99', tipe: 'baru', enr_lama: '', form_versi: 1, wilayah_id: 'WL-JKT', data_json: JSON.stringify({ nama: 'Bimo Prasetyo', tgl_lahir: '2012-01-01', kategori: 'Anak', jenis_kelamin: 'Laki-laki', nama_ortu: 'Prasetyo', kontak: '081300000099', wilayah: 'WL-JKT', paket: 'PK-PRV8', kolam: 'KL-J01', jam: 'Rabu sore', peserta_tambahan: [] }), bukti_file_id: '', persetujuan_data_at: jamNow(60 * 24 * 8), status: 'Ditolak', catatan: 'Kuota pelatih Arcici penuh, ditawarkan Kolam Tirta Mas', enr_baru: '', diverifikasi_oleh: 'USR-ADMIN', diverifikasi_at: jamNow(60 * 24 * 7), dibuat_at: jamNow(60 * 24 * 8) }
    ].concat(enrRows.filter(function (e) { return e.tipe === 'Pendaftaran' && e.tgl_mulai >= U.geserTgl(hariIni, -40); }).map(function (e, i) {
      var ps = ppRows.filter(function (p) { return p.enr_id === e.enr_id; }).map(function (p) { return siswaRows.filter(function (s0) { return s0.siswa_id === p.siswa_id; })[0]; });
      return { id: 'REG-' + (8800 + i), token: 'LNKV' + i, tipe: 'baru', enr_lama: '', form_versi: 1, data_json: JSON.stringify({ nama: ps[0].nama, tgl_lahir: ps[0].tgl_lahir, kategori: ps[0].kategori, jenis_kelamin: ps[0].jenis_kelamin, nama_ortu: ps[0].nama_ortu, kontak: ps[0].kontak_ortu, paket: e.paket_id, kolam: e.kolam_id, jam: e.jam, peserta_tambahan: [] }),
        bukti_file_id: '', persetujuan_data_at: waktu(U.geserTgl(e.tgl_mulai, -1), '19:40'), status: 'Diverifikasi', catatan: '', enr_baru: e.enr_id, diverifikasi_oleh: 'USR-ADMIN', diverifikasi_at: waktu(U.geserTgl(e.tgl_mulai, -1), '20:05'), dibuat_at: waktu(U.geserTgl(e.tgl_mulai, -1), '19:40') };
    })));
    T('Materi', [
      ['Teknik Gaya Bebas: Pernapasan Samping', 'Gaya Bebas', 'Video', 'gaya bebas, napas', 'Latihan rotasi kepala 3 kayuhan, hembuskan di dalam air, ambil napas cepat di samping.'],
      ['Streamline & Dorongan Dinding', 'Dasar', 'Video', 'streamline, start', 'Posisi lengan mengunci di atas kepala, dagu menempel, dorong dinding dengan kedua kaki.'],
      ['Kurikulum Pemula 8 Pertemuan', 'Kurikulum', 'PDF', 'kurikulum, anak', 'Urutan materi: adaptasi air, mengapung, meluncur, kaki gaya bebas, lengan, pernapasan, kombinasi, evaluasi.'],
      ['Mengatasi Takut Air pada Anak', 'Psikologi', 'Teks', 'takut air, anak', 'Mulai di air dangkal, gunakan permainan, beri pujian spesifik, jangan memaksa menyelam di pertemuan awal.'],
      ['Drill Kaki Gaya Dada', 'Gaya Dada', 'Video', 'gaya dada, drill', 'Tendangan cambuk: tumit ke bokong, telapak menghadap luar, rapatkan dengan cepat.'],
      ['Protokol Keselamatan Kolam', 'Keselamatan', 'PDF', 'keselamatan, SOP', 'Hitung peserta setiap 10 menit, pelampung siaga, larangan berlari, prosedur darurat & P3K.'],
      ['Posisi Badan Gaya Punggung', 'Gaya Punggung', 'Gambar', 'gaya punggung', 'Telinga di dalam air, pinggul tinggi, pandangan ke langit-langit, kaki bergerak dari pangkal paha.'],
      ['Evaluasi Akhir Paket', 'Kurikulum', 'Teks', 'evaluasi, rapor', 'Nilai 5 aspek: adaptasi, pernapasan, kaki, lengan, kombinasi. Catat di riwayat siswa untuk orang tua.'],
      ['Pemanasan Darat 10 Menit', 'Dasar', 'Video', 'pemanasan', 'Putar lengan, peregangan bahu, lompat ringan, aktivasi inti tubuh sebelum masuk air.'],
      ['Teknik Pembalikan (Flip Turn)', 'Lanjutan', 'Video', 'flip turn, lanjutan', 'Satu kayuhan terakhir, tarik dagu, salto setengah, dorong dinding dalam posisi streamline menyamping.']
    ].map(function (m, i) { return { materi_id: 'MT-' + (11 + i), judul: m[0], kategori: m[1], jenis: m[2], link: m[2] === 'Video' ? 'https://www.youtube.com/results?search_query=' + encodeURIComponent(m[0]) : '', drive_id: '', tag: m[3], deskripsi: m[4], aktif: 'Y', dibuat_at: waktu(U.geserTgl(hariIni, -i * 6 - 2)),
      untuk: ({ 1: 'semua', 2: 'semua', 3: 'semua', 8: 'semua' })[i] || 'pelatih' }; }).concat([
      { materi_id: 'MT-21', judul: 'Perlengkapan Renang Anak: Yang Perlu Dibawa', kategori: 'Info Orang Tua', jenis: 'Teks', link: '', drive_id: '', tag: 'persiapan, orang tua', deskripsi: 'Baju renang yang pas, kacamata renang, handuk, sandal, botol minum, dan camilan ringan setelah latihan. Datang 10 menit lebih awal agar anak sempat pemanasan dan ke toilet. Hindari makan berat 1 jam sebelum latihan.', aktif: 'Y', dibuat_at: waktu(U.geserTgl(hariIni, -1)), untuk: 'ortu' }
    ]));
    T('Buka_Kunci', [{ id: 'BK-1001', coach_id: 'CO-03', tanggal: U.geserTgl(hariIni, -1), alasan: 'Sinyal area kolam Cilandak drop saat jam kelas', dibuat_oleh: 'USR-ADMIN', dibuat_at: waktu(U.geserTgl(hariIni, -1), '21:55'), berlaku_hingga: waktu(hariIni, '21:55') }]);

    /* Login lewat jalur resmi agar log audit & 'login terakhir' terisi */
    var tokOw = (Inti.jalankan(env, { action: 'auth.masuk', payload: { username: 'owner', sandi: 'demo1234' } }).data || {}).token;
    var tokAd = (Inti.jalankan(env, { action: 'auth.masuk', payload: { username: 'admin', sandi: 'demo1234' } }).data || {}).token;
    /* v1.4: honor per sesi sejak awal bulan lalu → sebagian sudah dicairkan lewat Input Pengeluaran (terhubung), sisanya Siap Bayar */
    Inti.jalankan(env, { action: 'honor.atur', token: tokAd, payload: { nilai: { mode: 'per_session', periode: 'mingguan', verifikasi: false, mulai: bulanHonorSesi + '-01' } } });
    var tglBayar = bulanKini + '-03' <= hariIni ? bulanKini + '-03' : hariIni;
    ['CO-01', 'CO-02', 'CO-04'].forEach(function (co) {
      var ids = db.semua('Honor_Pelatih').filter(function (h) { return h.coach_id === co && h.status === 'READY_TO_PAY' && h.jenis === 'sesi' && h.periode === bulanHonorSesi; }).map(function (h) { return h.honor_id; });
      if (ids.length) Inti.jalankan(env, { action: 'honor.bayar', token: tokAd, payload: { coach_id: co, honor_ids: ids, tanggal: tglBayar, metode: 'Transfer Bank', catatan: 'Honor ' + U.namaBulan(bulanHonorSesi) } });
    });
    /* Contoh dokumen terbit: invoice pendaftaran baru + kwitansi pendaftaran yang sudah diverifikasi */
    ['REG-8941', 'REG-8942', 'REG-8800', 'REG-8801'].forEach(function (r) { Inti.jalankan(env, { action: 'dokumen.lihat', token: tokAd, payload: { jenis: 'invoice', ref: r } }); });
    ['REG-8800#0', 'REG-8801#0'].forEach(function (r) { Inti.jalankan(env, { action: 'dokumen.lihat', token: tokAd, payload: { jenis: 'kwitansi', ref: r } }); });
    if (db.v) { db.v = {}; db.berubah = false; }
    return { siswa: siswaRows.length, paket: enrRows.length, absensi: absRows.length, transaksi: trxRows.length };
  }
  var api = { seed: seed };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DemoSeed = api;
})(typeof window !== 'undefined' ? window : globalThis);
