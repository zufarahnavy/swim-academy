/* =====================================================================
 * MASTER KLASIFIKASI 6 VARIABEL (v1.4) — Owner mengatur, Admin melihat
 *   city · program_type · location_type · pool_tier · class_type · sessions_count
 * + pembuat paket dari kombinasi, + Pengaturan → Login Google (Owner)
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var e = MR.U.e, ik = W.ik, R = MR.Router;
  var URUT_DIM = ['program_type', 'location_type', 'pool_tier', 'class_type', 'sessions_count'];
  var IKON_DIM = { city: 'pin', program_type: 'renang', location_type: 'rumah', pool_tier: 'tag', class_type: 'orang2', sessions_count: 'kalender' };
  var WARNA_DIM = { city: 'hijau', program_type: '', location_type: 'oranye', pool_tier: 'ungu', class_type: 'biru', sessions_count: 'merah' };

  function opsiTeks(dim, r) {
    var o = r.opsi || {};
    if (dim === 'class_type') return (o.min || 1) + (o.maks > o.min ? '–' + o.maks : '') + ' peserta';
    if (dim === 'sessions_count') return o.masa_berlaku_hari ? 'Masa berlaku ' + o.masa_berlaku_hari + ' hari' : 'Masa berlaku otomatis';
    if (dim === 'program_type') return o.nama_dari_kelas ? 'Nama paket = tipe peserta' : 'Nama paket = nama program';
    if (dim === 'pool_tier') return o.lokasi === 'home_visit' ? 'Untuk Home Visit' : 'Untuk kolam mitra';
    if (dim === 'location_type') return r.kode === 'home_visit' ? 'Kunjungan ke rumah' : 'Di kolam mitra';
    return '';
  }

  W.tabKlasifikasi = function (ctx, w) {
    var st = ctx.st;
    w.innerHTML = UI2.muatSebaris('Memuat master klasifikasi…');
    return API.Q('klasifikasi.ambil').then(function (k) {
      if (ctx.basi()) return;
      var boleh = k.bolehUbah, kota = k.kota || [];
      st.kotaTier = st.kotaTier && kota.some(function (x) { return x.wilayah_id === st.kotaTier; }) ? st.kotaTier : (kota[0] || {}).wilayah_id;
      function barisDim(dim, rows) {
        return '<div class="klas-daftar">' + (rows.length ? rows.map(function (r) {
          return '<div class="klas-item' + (r.aktif === 'T' ? ' nonaktif' : '') + '"><div class="tumpuk tumbuh" style="min-width:0"><b class="satu-baris">' + e(r.label) + '</b><span class="kecil redup satu-baris">' + e(opsiTeks(dim, r)) + '</span></div>' +
            '<code class="tag-kecil">' + e(r.kode) + '</code><span class="kecil redup klas-n">' + (r.dipakai || 0) + ' ' + (dim === 'pool_tier' ? 'kolam' : 'paket') + '</span>' + (r.aktif === 'T' ? '<span class="status netral polos">Nonaktif</span>' : '') +
            (boleh ? '<button type="button" class="btn ikon kecil hantu" data-x="ubah" data-dim="' + dim + '" data-id="' + e(r.klas_id) + '" aria-label="Ubah ' + e(r.label) + '">' + ik('pensil', 'k') + '</button>' : '') + '</div>';
        }).join('') : '<p class="kecil redup">Belum ada nilai.</p>') + '</div>';
      }
      function kartu(dim, isi, tombol, sub) {
        var M = k.dimensi[dim];
        return '<section class="kartu"><div class="kartu-kepala"><span class="ubin ' + WARNA_DIM[dim] + '">' + ik(IKON_DIM[dim]) + '</span><div class="tumpuk tumbuh"><h2>' + e(M.label) + ' <code class="tag-kecil">' + dim + '</code></h2><p>' + e(sub || M.bantu) + '</p></div>' + (tombol || '') + '</div><div class="kartu-isi">' + isi + '</div></section>';
      }
      var tierRows = (k.pool_tier || []).filter(function (r) { return r.wilayah_id === st.kotaTier; });
      w.innerHTML = (boleh ? '' : '<div class="peringatan info">' + ik('gembok') + '<div><b>Mode lihat</b>Master klasifikasi dikendalikan Owner. Admin memakai nilai ini saat mengatur paket, kolam, dan honor.</div></div>') +
        '<div class="peringatan info mt8">' + ik('lapis') + '<div><b>Satu sumber untuk paket, harga, dan honor</b>Setiap paket = program × lokasi × tipe peserta × jumlah pertemuan. Harga memakai kota + tier kolam; honor pelatih memakai kota + program + lokasi + tipe peserta (tanpa tier).</div></div>' +
        '<div class="grid g2 mt16 klas-grid">' +
          kartu('city', '<div class="klas-daftar">' + kota.map(function (x) { return '<div class="klas-item' + (x.aktif === 'T' ? ' nonaktif' : '') + '"><div class="tumpuk tumbuh"><b>' + e(x.label) + '</b><span class="kecil redup">' + x.dipakai + ' lokasi</span></div><code class="tag-kecil">' + e(x.kode || '—') + '</code>' + (boleh ? '<button type="button" class="btn ikon kecil hantu" data-x="kota" data-id="' + e(x.wilayah_id) + '" aria-label="Ubah ' + e(x.label) + '">' + ik('pensil', 'k') + '</button>' : '') + '</div>'; }).join('') + '</div>',
            boleh ? '<button type="button" class="btn kecil primer" data-x="kotaBaru">' + ik('plus', 'k') + 'Kota</button>' : '') +
          URUT_DIM.map(function (dim) {
            if (dim === 'pool_tier') return kartu(dim, (kota.length > 1 ? UI2.seg('kotaTier', kota.map(function (x) { return { v: x.wilayah_id, label: x.label }; }), st.kotaTier) : '') + '<div class="mt12">' + barisDim(dim, tierRows) + '</div>', boleh ? '<button type="button" class="btn kecil primer" data-x="baru" data-dim="pool_tier">' + ik('plus', 'k') + 'Tier</button>' : '');
            return kartu(dim, barisDim(dim, k[dim] || []), boleh && dim !== 'location_type' ? '<button type="button" class="btn kecil primer" data-x="baru" data-dim="' + dim + '">' + ik('plus', 'k') + 'Nilai</button>' : '');
          }).join('') + '</div>' +
        (boleh ? '<section class="kartu mt16" id="pembuat-paket"></section>' : '');
      if (boleh) gambarPembuat();
      function gambarPembuat() {
        var el = w.querySelector('#pembuat-paket'); if (!el) return;
        var pil = st.kombo = st.kombo || { program_type: [], location_type: [], class_type: [], sessions_count: [] };
        var aktif = function (dim) { return (k[dim] || []).filter(function (r) { return r.aktif !== 'T'; }); };
        var ada = {}; (k.paket || []).forEach(function (p) { ada[[p.program_type, p.location_type, p.class_type, p.sessions_count].join('|')] = 1; });
        var kombo = []; pil.program_type.forEach(function (a) { pil.location_type.forEach(function (b) { pil.class_type.forEach(function (c) { pil.sessions_count.forEach(function (n) { var kk = [a, b, c, n].join('|'); if (!ada[kk]) kombo.push({ program_type: a, location_type: b, class_type: c, sessions_count: n }); }); }); }); });
        el.innerHTML = '<div class="kartu-kepala"><span class="ubin">' + ik('kilau') + '</span><div class="tumpuk tumbuh"><h2>Buat paket dari kombinasi</h2><p>Centang nilai yang diinginkan. Hanya kombinasi yang belum ada yang dibuat (maks. 60 sekali proses). Harga diatur kemudian di menu Harga.</p></div></div><div class="kartu-isi"><div class="grid g4 kombo-grid">' +
          ['program_type', 'location_type', 'class_type', 'sessions_count'].map(function (dim) { return '<div><b class="kecil">' + e(k.dimensi[dim].label) + '</b><div class="tumpuk mt8" style="gap:6px">' + aktif(dim).map(function (r) { return '<label class="cek"><input type="checkbox" data-kombo="' + dim + '" value="' + e(r.kode) + '"' + (pil[dim].indexOf(r.kode) >= 0 ? ' checked' : '') + '><span>' + e(r.label) + '</span></label>'; }).join('') + '</div></div>'; }).join('') +
          '</div></div><div class="kartu-kaki baris bungkus"><span class="kecil ' + (kombo.length ? '' : 'redup') + '">' + (kombo.length ? '<b>' + kombo.length + '</b> paket baru akan dibuat' + (kombo.length > 60 ? ' (60 pertama)' : '') : 'Pilih minimal satu nilai di setiap kolom — kombinasi yang sudah ada dilewati.') + '</span><span class="tumbuh"></span><button type="button" class="btn primer" data-x="buatPaket"' + (kombo.length ? '' : ' disabled') + '>' + ik('plus', 'k') + 'Buat paket</button></div>';
        el._kombo = kombo;
      }
      w.addEventListener('change', function (ev) { var c = ev.target.closest('[data-kombo]'); if (!c) return; var a = st.kombo[c.dataset.kombo], i = a.indexOf(c.value); if (c.checked && i < 0) a.push(c.value); if (!c.checked && i >= 0) a.splice(i, 1); gambarPembuat(); });
      w.addEventListener('seg', function (ev) { if (ev.detail.seg === 'kotaTier') { st.kotaTier = ev.detail.v; R.tampilkan({ diam: true, bingkai: true }); } });
      w.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-x]'); if (!b) return; var x = b.dataset.x;
        if (x === 'baru') formKlas(b.dataset.dim, null, k, st);
        if (x === 'ubah') formKlas(b.dataset.dim, (k[b.dataset.dim] || []).filter(function (r) { return r.klas_id === b.dataset.id; })[0], k, st);
        if (x === 'kotaBaru') formKota(null);
        if (x === 'kota') formKota(kota.filter(function (r) { return r.wilayah_id === b.dataset.id; })[0]);
        if (x === 'buatPaket') {
          var kombo = (w.querySelector('#pembuat-paket')._kombo || []).slice(0, 60);
          MR.UI.konfirmasi({ judul: 'Buat ' + kombo.length + ' paket baru?', pesan: 'Nama, jenis, jumlah peserta, dan masa berlaku diisi otomatis dari master. Paket bisa dinonaktifkan kapan saja.', ok: 'Buat paket' }).then(function (y) {
            if (y) MR.UI.kerja(b, function () { return API.T('klasifikasi.paket', { kombinasi: kombo }); }).then(function (r) { st.kombo = null; MR.UI.toast(r.dibuat.length + ' paket dibuat. Atur harganya di menu Harga, Tarif & Aturan.', 'ok', { durasi: 7000 }); R.muatUlang(); }).catch(function () { });
          });
        }
      });
      UI2.hidupkanSeg(w);
    });
  };
  function formKlas(dim, r, k, st) {
    var baru = !r, o = (r && r.opsi) || {}, M = k.dimensi[dim], isi = '';
    var kotaNama = ((k.kota || []).filter(function (x) { return x.wilayah_id === (r ? r.wilayah_id : st.kotaTier); })[0] || {}).label || '';
    isi += UI2.fld({ k: 'label', label: 'Label tampilan', v: r ? r.label : '', wajib: true, l: 'l4' });
    isi += baru ? (dim === 'sessions_count' ? UI2.fld({ k: 'kode', label: 'Jumlah pertemuan', tipe: 'number', wajib: true, l: 'l2', attr: ' min="1" max="100"' }) : UI2.fld({ k: 'kode', label: 'Kode', l: 'l2', ph: 'otomatis dari label', bantu: 'huruf kecil, angka, _' })) : '<div class="fld l2"><label>Kode</label><input class="inp" value="' + e(r.kode) + '" disabled><span class="bantu">Kode tetap agar data lama terhubung</span></div>';
    if (dim === 'class_type') isi += UI2.fld({ k: 'min', label: 'Peserta minimal', tipe: 'number', v: o.min || 1, l: 'l2' }) + UI2.fld({ k: 'maks', label: 'Peserta maksimal', tipe: 'number', v: o.maks || 1, l: 'l2' });
    if (dim === 'sessions_count') isi += UI2.fld({ k: 'masa_berlaku_hari', label: 'Masa berlaku bawaan (hari)', tipe: 'number', v: o.masa_berlaku_hari || '', l: 'l3', bantu: 'Dipakai saat membuat paket baru · 0 = otomatis' });
    if (dim === 'program_type') isi += '<div class="fld"><label class="cek"><input type="checkbox" name="nama_dari_kelas"' + (o.nama_dari_kelas ? ' checked' : '') + '><span>Nama paket memakai tipe peserta (seperti Reguler → Privat/Couple/Kelas)</span></label></div>';
    if (dim === 'pool_tier') isi += '<div class="fld"><label>Kota</label><input class="inp" value="' + e(kotaNama) + '" disabled></div>' + (baru ? UI2.fld({ k: 'lokasi', label: 'Dipakai untuk', tipe: 'select', opsi: [{ v: 'pool', l: 'Kolam mitra (kolom harga sendiri)' }, { v: 'home_visit', l: 'Home Visit' }], v: 'pool', kosong: false, l: 'l3' }) : '');
    isi += UI2.fld({ k: 'urutan', label: 'Urutan', tipe: 'number', v: r ? r.urutan : '', l: 'l2' });
    if (dim !== 'location_type') isi += UI2.fld({ k: 'aktif', label: 'Status', tipe: 'select', opsi: [{ v: 'Y', l: 'Aktif' }, { v: 'T', l: 'Nonaktif' }], v: r ? r.aktif || 'Y' : 'Y', kosong: false, l: 'l2' });
    var m = MR.UI.modal({ judul: (baru ? 'Tambah ' : 'Ubah ') + M.label.toLowerCase(), sub: M.bantu, sempit: true, isi: '<form class="form">' + isi + (r && r.dipakai ? '<p class="kecil redup fld">' + ik('info', 'k') + ' Dipakai ' + r.dipakai + ' ' + (dim === 'pool_tier' ? 'kolam' : 'paket') + '. Mengganti label ikut memperbarui nama jenis paket.</p>' : '') + '</form>', kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
    m.el.querySelector('[data-ok]').onclick = function () {
      var f = m.el.querySelector('form'), v = UI2.baca(f), baris = { dimensi: dim, label: v.label, urutan: v.urutan, aktif: v.aktif || 'Y', opsi: {} };
      if (r) baris.klas_id = r.klas_id; else baris.kode = v.kode;
      if (dim === 'pool_tier') { baris.wilayah_id = r ? r.wilayah_id : st.kotaTier; baris.opsi.lokasi = v.lokasi || (o.lokasi || 'pool'); }
      if (dim === 'class_type') { baris.opsi.min = Number(v.min); baris.opsi.maks = Number(v.maks); }
      if (dim === 'sessions_count') baris.opsi.masa_berlaku_hari = Number(v.masa_berlaku_hari) || 0;
      if (dim === 'program_type') baris.opsi.nama_dari_kelas = !!v.nama_dari_kelas;
      MR.UI.kerja(this, function () { return API.T('klasifikasi.simpan', { baris: baris }); }, { form: f }).then(function () { m.tutup(); MR.UI.toast('Master ' + M.label.toLowerCase() + ' tersimpan.', 'ok'); R.muatUlang(); }).catch(function () { });
    };
  }
  function formKota(x) {
    var baru = !x;
    var m = MR.UI.modal({ judul: baru ? 'Tambah kota' : 'Ubah kota', sub: 'Kode kota dibuat otomatis dari nama dan tidak berubah.', sempit: true, isi: '<form class="form">' + UI2.fld({ k: 'nama', label: 'Nama kota / wilayah', v: x ? x.label : '', wajib: true, ph: 'mis. Surabaya' }) +
      (x ? '<div class="fld l3"><label>Kode</label><input class="inp" value="' + e(x.kode) + '" disabled></div>' : '') + UI2.fld({ k: 'urutan', label: 'Urutan', tipe: 'number', v: x ? x.urutan : '', l: 'l2' }) +
      UI2.fld({ k: 'aktif', label: 'Status', tipe: 'select', opsi: [{ v: 'Y', l: 'Aktif' }, { v: 'T', l: 'Nonaktif' }], v: x ? x.aktif || 'Y' : 'Y', kosong: false, l: 'l2' }) + '</form>', kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
    m.el.querySelector('[data-ok]').onclick = function () {
      var f = m.el.querySelector('form'), v = UI2.baca(f); if (x) v.wilayah_id = x.wilayah_id;
      MR.UI.kerja(this, function () { return API.T('master.simpan', { tabel: 'Wilayah', baris: v }, { basi: ['klasifikasi.', 'atur.', 'owner.'] }); }, { form: f }).then(function () { m.tutup(); MR.UI.toast(baru ? 'Kota ditambahkan. Tambahkan tier kolamnya di kartu Tier kolam.' : 'Kota tersimpan.', 'ok'); R.muatUlang(); }).catch(function () { });
    };
  }

  /* ---------- Pengaturan → Login Google (Owner) ---------- */
  W.tabGoogle = function (ctx, w, d) {
    var g = d.login_google || {}, cid = d.google_client_id || '', demo = d.mode_env === 'demo';
    w.innerHTML = '<div class="dua-kolom"><form class="kartu pad" id="f-google" novalidate><div class="baris" style="gap:10px"><span class="ubin biru">' + ik('google') + '</span><div class="tumpuk tumbuh"><b>Masuk dengan akun Google (opsional)</b><span class="kecil redup">Tambahan selain Kode Akses + PIN. Bisa dimatikan kapan saja.</span></div></div>' +
      '<div class="tumpuk mt16" style="gap:12px">' +
        '<div class="baris ujung baris-saklar"><span class="tumpuk"><b class="kecil">Portal orang tua</b><span class="kecil redup">Tombol "Masuk dengan Google" di halaman masuk & link perpanjangan</span></span>' + UI2.saklar('ortu', !!g.ortu, '', false) + '</div>' +
        '<div class="baris ujung baris-saklar"><span class="tumpuk"><b class="kecil">Formulir pendaftaran</b><span class="kecil redup">Pemesan bisa mengisi email dari akun Google; email itu langsung terhubung ke akun orang tua setelah diverifikasi</span></span>' + UI2.saklar('form', !!g.form, '', false) + '</div>' +
      '</div>' +
      UI2.fld({ k: 'client_id', label: 'Google OAuth Client ID', v: cid, ph: 'xxxxxxxx.apps.googleusercontent.com', bantu: 'Disimpan di Script Properties (bukan di Sheets/kode). Client ID bukan rahasia, tapi hanya Owner yang bisa menggantinya.' }) +
      (demo ? '<p class="kecil teks-warn">' + ik('info', 'k') + ' Mode demo memakai Client ID simulasi — tombol Google meminta email (tanpa jendela Google asli).</p>' : '') +
      '<div class="baris mt16"><span class="tumbuh"></span><button type="submit" class="btn primer">' + ik('cek', 'k') + 'Simpan</button></div></form>' +
      '<aside class="lengket"><div class="kartu pad"><b>Cara membuat Client ID</b><ol class="kecil langkah-daftar mt8">' +
        '<li>Buka <b>console.cloud.google.com</b> → buat/pilih project.</li><li><b>APIs & Services → OAuth consent screen</b>: tipe External, isi nama aplikasi & email.</li>' +
        '<li><b>Credentials → Create credentials → OAuth client ID</b>, tipe <b>Web application</b>.</li><li>Isi <b>Authorized JavaScript origins</b> dengan alamat situs, mis. <code>' + e(location.origin) + '</code>.</li>' +
        '<li>Salin Client ID ke kolom di samping → Simpan → nyalakan saklar.</li></ol>' +
        '<p class="kecil redup mt8">Orang tua masuk dengan akun Google yang emailnya sama dengan email di formulir, atau menghubungkannya dari menu Akun Saya setelah masuk dengan Kode Akses + PIN.</p></div></aside></div>';
    w.querySelector('#f-google').addEventListener('submit', function (ev) {
      ev.preventDefault(); var f = ev.target, v = UI2.baca(f);
      if ((v.ortu || v.form) && !v.client_id.trim()) { MR.UI.tandaiGalat(f, { client_id: 'Isi Client ID dulu' }); return; }
      MR.UI.kerja(f.querySelector('[type=submit]'), function () { return API.T('google.atur', { ortu: !!v.ortu, form: !!v.form, client_id: v.client_id.trim() }, { basi: ['atur.'] }); }, { form: f }).then(function (r) { App.googleKonfig = null; MR.UI.toast('Login Google ' + (r.ortu || r.form ? 'aktif' : 'nonaktif') + '.', 'ok'); }).catch(function () { });
    });
  };
})(window, document);
