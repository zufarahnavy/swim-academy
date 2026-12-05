/* =====================================================================
 * PENGATURAN (identitas, tema, halaman masuk, paket, master, form builder, absensi, sinkron),
 * HARGA·TARIF·ATURAN (Owner), HAK AKSES (Owner), AKUN, LOG AUDIT
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var e = MR.U.e, ik = W.ik, F = W.F, R = MR.Router, OA = ['owner', 'admin'];
  var LABEL_WARNA = { primer: 'Primer (tombol, menu aktif)', aksen: 'Aksen / hover', sidebar: 'Sidebar', menu: 'Teks menu sidebar', banner: 'Banner beranda', latar: 'Latar halaman', permukaan: 'Kartu / permukaan', primer_muda: 'Primer muda (latar lembut)', teks: 'Teks utama', teks2: 'Teks sekunder', sukses: 'Sukses', peringatan: 'Peringatan', bahaya: 'Bahaya' };
  var LABEL_TIPE = { teks: 'Teks singkat', angka: 'Angka', tanggal: 'Tanggal', pilihan: 'Pilihan', dropdown: 'Dropdown', berkas: 'Berkas', area: 'Teks panjang', blok_harga: 'Blok harga', blok_rekening: 'Blok rekening', blok_persetujuan: 'Blok persetujuan' };

  /* ================= Pengaturan ================= */
  R.daftar('pengaturan', {
    judul: 'Pengaturan', kerangka: 'tabel', peran: OA,
    render: function (ctx) {
      var st = ctx.st;
      return API.Q('atur.ambil').then(function (d) {
        if (ctx.basi()) return;
        var b = d.bisa, tabs = [];
        if (b.tampilan) tabs.push({ v: 'identitas', label: 'Identitas', ikon: 'gedung' }, { v: 'tema', label: 'Tampilan', ikon: 'palet' }, { v: 'masuk', label: 'Halaman masuk', ikon: 'gambar' });
        if (b.master || b.owner) tabs.push({ v: 'klasifikasi', label: 'Klasifikasi', ikon: 'lapis' });
        if (b.master) tabs.push({ v: 'paket', label: 'Paket latihan', ikon: 'renang' }, { v: 'kategori', label: 'Kategori kas', ikon: 'tag' }, { v: 'master', label: 'Kolam & pelatih', ikon: 'data' });
        if (d.bisaDokumen) tabs.push({ v: 'dokumen', label: 'Invoice & kwitansi', ikon: 'dokumen' });
        if (b.owner) tabs.push({ v: 'google', label: 'Login Google', ikon: 'google' });
        if (b.tampilan) tabs.push({ v: 'foto', label: 'Foto profil', ikon: 'orang' });
        if (b.form) tabs.push({ v: 'form', label: 'Form pendaftaran', ikon: 'formulir' });
        if (b.batas) tabs.push({ v: 'absensi', label: 'Absensi', ikon: 'jam' });
        if (b.sinkron) tabs.push({ v: 'sinkron', label: 'Sinkronisasi', ikon: 'awan' });
        st.tab = st.tab && tabs.some(function (t) { return t.v === st.tab; }) ? st.tab : tabs[0].v;
        var sk = d.sinkron;
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Pengaturan Aplikasi</h1><p>Perubahan tampilan & form tersimpan di backend lalu dipublikasikan ke situs (GitHub Pages/Vercel, snapshot v' + d.publik_versi + '). Harga & rekening hanya di menu Owner.</p></div><div class="aksi"><span class="chip-sinkron ' + (sk.status === 'Gagal' ? 'gagal' : /Menunggu/.test(sk.status) ? 'tunggu' : '') + '"><i></i>' + e(sk.status) + '</span></div></div>' +
          UI2.seg('tab', tabs, st.tab) + '<div id="atur-isi" class="mt16"></div>';
        var w = ctx.el.querySelector('#atur-isi');
        ({ identitas: tabIdentitas, tema: tabTema, masuk: tabMasuk, klasifikasi: W.tabKlasifikasi, paket: tabPaket, kategori: tabKategori, master: tabMaster, dokumen: W.tabDokumen, google: W.tabGoogle, foto: tabFoto, form: tabForm, absensi: tabAbsensi, sinkron: tabSinkron })[st.tab](ctx, w, d);
        ctx.on('seg', '.seg[data-seg=tab]', function (s, ev) { st.tab = ev.detail.v; R.tampilkan({ diam: true, bingkai: true }); });
        ctx.nanti(function () { UI2.hidupkan(ctx.el); });
      });
    }
  });
  function hasilSinkron(r) { var s = r && r.sinkron; if (!s) return; MR.UI.toast(s.status === 'Tersinkron' ? 'Tersimpan & dipublikasikan (v' + s.versi + ').' : s.status === 'Gagal' ? 'Tersimpan, tetapi sinkron gagal: ' + s.pesan : 'Tersimpan · ' + s.status + '.', s.status === 'Gagal' ? 'warn' : 'ok'); }

  function tabIdentitas(ctx, w, d) {
    var id = d.identitas, owner = d.bisa.owner;
    w.innerHTML = '<div class="grid g-2-1"><form class="kartu pad" id="f-id"><b>Identitas aplikasi</b><div class="form mt16">' +
      UI2.fld({ k: 'nama_app', label: 'Nama aplikasi', v: id.nama_app, wajib: true, l: 'l3' }) + UI2.fld({ k: 'kontak_admin', label: 'WhatsApp Admin (publik)', v: id.kontak_admin, l: 'l3', ph: '08xxxxxxxxxx' }) +
      UI2.fld({ k: 'tagline', label: 'Tagline', v: id.tagline, tipe: 'area', baris: 2 }) + UI2.fld({ k: 'alamat', label: 'Alamat', v: id.alamat, tipe: 'area', baris: 2 }) +
      (owner ? UI2.fld({ k: 'email_owner', label: 'Email Owner (pemberitahuan penting)', v: id.email_owner, tipe: 'email', bantu: 'Dikirimi email saat kunci absensi dibuka atau sinkron GitHub gagal berulang. Kosongkan bila tidak perlu.' }) : '') +
      '<div class="fld"><button type="submit" class="btn primer">Simpan identitas</button></div></div></form>' +
      '<div class="kartu pad"><b>Logo & favicon</b><p class="kecil redup">PNG/SVG/ICO maks. 1 MB. Disimpan di Drive, dipakai di sidebar, halaman masuk, formulir, dan laporan.</p>' +
      ['logo', 'favicon'].map(function (j) { return '<div class="item-ikon mt12"><span class="sb-logo" style="background:#F1F5F9"><img src="' + e(id[j] || (j === 'logo' ? 'assets/logo.svg' : 'assets/favicon.svg')) + '" alt=""></span><div class="tumbuh"><b class="kecil">' + (j === 'logo' ? 'Logo' : 'Favicon') + '</b><div class="kecil redup">' + (id[j] ? 'Kustom' : 'Bawaan') + '</div></div><label class="btn kecil">' + ik('unggah', 'k') + 'Ganti<input type="file" hidden accept="image/png,image/svg+xml,image/x-icon" data-unggah="' + j + '"></label></div>'; }).join('') + '</div></div>';
    w.querySelector('#f-id').addEventListener('submit', function (ev) { ev.preventDefault(); var f = ev.target, v = UI2.baca(f); MR.UI.kerja(f.querySelector('[type=submit]'), function () { return API.T('atur.simpan', { bagian: 'identitas', nilai: Object.assign({}, id, v) }); }, { form: f }).then(function (r) { App.terapkanPublik({ nama_app: r.nilai.nama_app, tagline: r.nilai.tagline }); hasilSinkron(r); R.muatUlang(); }).catch(function () { }); });
    w.addEventListener('change', function (ev) {
      var inp = ev.target.closest('[data-unggah]'); if (!inp) return; var j = inp.dataset.unggah;
      UI2.bacaBerkas(inp.files[0], { maksMB: 1, tipe: /^image\/(png|svg\+xml|x-icon|vnd\.microsoft\.icon)$/, kompres: false, pesanTipe: 'Format harus PNG, SVG, atau ICO.' }).then(function (b) {
        return API.T('atur.unggah', { jenis: j, berkas: { nama: b.nama, mime: b.mime, base64: b.base64 } });
      }).then(function (r) { var o = {}; o[j] = r.url; App.terapkanPublik(o); hasilSinkron(r); R.muatUlang(); }).catch(MR.UI.galat);
    });
  }

  /* ---------- Halaman masuk: slideshow (unggah / URL / Google Drive), judul, durasi ---------- */
  function tabMasuk(ctx, w, d) {
    var L = JSON.parse(JSON.stringify(d.login || Inti.LOGIN_BAWAAN)), maks = d.loginMaks || 6, demo = API.mode === 'demo';
    L.slides = L.slides || [];
    w.innerHTML = '<div class="dua-kolom"><form class="kartu pad" id="f-masuk-atur" novalidate><b>Slideshow halaman masuk</b>' +
      '<p class="kecil redup">Foto suasana kolam di sisi kiri halaman masuk (desktop) dan header (HP). Pakai foto lanskap minimal 1600 px. Bila daftar kosong, ilustrasi bawaan yang tampil.</p>' +
      '<div class="fld mt16" data-k="slides"><div class="slide-daftar" id="sd"></div><span class="galat"></span></div>' +
      '<div class="baris bungkus mt12" style="gap:10px"><label class="btn lembut" id="btn-unggah-slide">' + ik('unggah', 'k') + '<span>Unggah foto</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden data-unggah-slide></label>' +
        '<div class="baris tumbuh" style="min-width:min(100%,260px)"><input class="inp" id="url-slide" type="url" placeholder="Tempel URL gambar atau tautan Google Drive" autocomplete="off"><button type="button" class="btn" data-x="tambahUrl">Tambah</button></div></div>' +
      '<p class="kecil redup mt8">' + ik('info', 'k') + ' Tautan Google Drive harus dibagikan ke "Siapa saja yang memiliki link". Saat sinkron, gambar Drive disalin ke situs agar cepat dimuat.</p>' +
      '<div class="form mt16">' + UI2.fld({ k: 'headline', label: 'Judul di atas gambar', v: L.headline, wajib: true, attr: ' maxlength="90"' }) +
        UI2.fld({ k: 'subjudul', label: 'Teks pendukung (slogan)', v: L.subjudul, tipe: 'area', baris: 2, attr: ' maxlength="180"' }) +
        UI2.fld({ k: 'durasi', label: 'Durasi tiap gambar (ms)', v: L.durasi, tipe: 'number', l: 'l3', attr: ' min="3000" max="15000" step="500"', bantu: '3.000–15.000 ms · bawaan 5.000' }) +
        '<div class="fld"><div class="baris"><button type="button" class="btn" data-x="bawaan">' + ik('segar', 'k') + 'Bawaan</button><button type="submit" class="btn primer tumbuh">Simpan halaman masuk</button></div></div></div></form>' +
      '<div class="lengket tumpuk" style="gap:16px"><div class="kartu pad"><div class="baris ujung"><b>Pratinjau</b><a class="kecil" href="#/masuk" data-x="lihat" target="_blank" rel="noopener">Buka halaman masuk ' + ik('tautan', 'k') + '</a></div><div class="pratinjau-masuk mt12" id="pv-masuk"></div><p class="kecil redup mt8">Efek zoom halus (Ken Burns) & transisi silang 1 detik, berganti sesuai durasi.</p></div></div></div>';
    var f = w.querySelector('#f-masuk-atur'), sd = w.querySelector('#sd'), pv = w.querySelector('#pv-masuk'), versi = 0;
    function daftar() {
      sd.innerHTML = L.slides.length ? L.slides.map(function (u, i) {
        return '<div class="slide-baris"><img src="' + e(u) + '" alt="Slide ' + (i + 1) + '" loading="lazy"><div class="tumpuk"><b class="kecil">Gambar ' + (i + 1) + '</b><span class="url">' + e(/^data:/.test(u) ? 'Unggahan (demo)' : u) + '</span></div>' +
          '<div class="baris aksi-slide" style="gap:4px"><button type="button" class="btn ikon kecil hantu" data-x="naik" data-i="' + i + '" aria-label="Naikkan"' + (i ? '' : ' disabled') + '>' + ik('atas', 'k') + '</button><button type="button" class="btn ikon kecil hantu" data-x="turun" data-i="' + i + '" aria-label="Turunkan"' + (i < L.slides.length - 1 ? '' : ' disabled') + '>' + ik('bawah', 'k') + '</button><button type="button" class="btn ikon kecil hantu" data-x="hapus" data-i="' + i + '" aria-label="Hapus">' + ik('sampah', 'k') + '</button></div></div>';
      }).join('') : '<div class="item-ikon" style="border:1px dashed var(--garis-kuat);border-radius:14px;padding:12px"><span class="ubin">' + ik('gambar') + '</span><div class="tumbuh"><b class="kecil">Memakai 4 ilustrasi bawaan</b><div class="kecil redup">Unggah foto atau tempel tautan untuk menggantinya.</div></div></div>';
      w.querySelector('#btn-unggah-slide').classList.toggle('mati', L.slides.length >= maks);
      pratinjau();
    }
    function pratinjau() {
      var c = W.cfgMasuk ? (function () { var simpan = App.publik.login; App.publik.login = L; var x = W.cfgMasuk(); App.publik.login = simpan; return x; })() : null;
      if (!c) return; var v = ++versi;
      pv.innerHTML = W.heroMasuk(c, App.publik);
      W.jalankanSlide(pv.querySelector('.masuk-hero'), function () { return v === versi && !ctx.basi(); });
    }
    function tambah(u) {
      if (L.slides.length >= maks) { MR.UI.toast('Maksimal ' + maks + ' gambar.', 'warn'); return false; }
      u = Inti.util.urlGambarSlide(u);
      if (!/^https:\/\/\S{8,}$/.test(u) && !/^data:image\//.test(u)) { MR.UI.toast('Alamat harus diawali https:// atau tautan Google Drive.', 'warn'); return false; }
      L.slides.push(u); daftar(); return true;
    }
    f.addEventListener('input', MR.U.debounce(function (ev) {
      if (!ev.target.name) return; var v = UI2.baca(f); L.headline = v.headline; L.subjudul = v.subjudul; L.durasi = Number(v.durasi) || L.durasi; pratinjau();
    }, 350));
    w.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-x]'); if (!b) return; var i = Number(b.dataset.i), x = b.dataset.x;
      if (x === 'lihat') return;
      if (x === 'naik' && i > 0) { L.slides.splice(i - 1, 0, L.slides.splice(i, 1)[0]); daftar(); }
      if (x === 'turun' && i < L.slides.length - 1) { L.slides.splice(i + 1, 0, L.slides.splice(i, 1)[0]); daftar(); }
      if (x === 'hapus') { L.slides.splice(i, 1); daftar(); }
      if (x === 'tambahUrl') { var inp = w.querySelector('#url-slide'); if (inp.value.trim() && tambah(inp.value.trim())) inp.value = ''; }
      if (x === 'bawaan') { L = JSON.parse(JSON.stringify(Inti.LOGIN_BAWAAN)); f.headline.value = L.headline; f.subjudul.value = L.subjudul; f.durasi.value = L.durasi; daftar(); MR.UI.toast('Dikembalikan ke bawaan — klik Simpan untuk menerapkan.', 'info'); }
    });
    w.querySelector('#url-slide').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); w.querySelector('[data-x=tambahUrl]').click(); } });
    w.querySelector('[data-unggah-slide]').addEventListener('change', function (ev) {
      var berkas = Array.prototype.slice.call(ev.target.files || [], 0, Math.max(0, maks - L.slides.length)); ev.target.value = '';
      if (!berkas.length) { if (L.slides.length >= maks) MR.UI.toast('Maksimal ' + maks + ' gambar.', 'warn'); return; }
      var p = MR.UI.proses('Mengunggah foto', berkas.map(function (x, i) { return 'Foto ' + (i + 1) + ' · ' + x.name; })); p.langkah(0);
      berkas.reduce(function (rantai, file, i) {
        return rantai.then(function () {
          return UI2.bacaBerkas(file, { maksMB: 3, tipe: /^image\/(jpeg|png|webp)$/, pesanTipe: 'Format foto harus JPG, PNG, atau WEBP.', sisi: demo ? 1280 : UI2.KOMPRES_SLIDE.sisi, mutu: demo ? 0.72 : UI2.KOMPRES_SLIDE.mutu, paksa: true })
            .then(function (b) { return API.T('atur.unggahSlide', { berkas: { nama: b.nama, mime: b.mime, base64: b.base64 } }); })
            .then(function (r) { L.slides.push(r.url); p.langkah && p.langkah(i + 1); });
        });
      }, Promise.resolve()).then(function () { p.selesai(); daftar(); MR.UI.toast(berkas.length + ' foto ditambahkan — klik Simpan untuk menerapkan.', 'ok'); })
        .catch(function (er) { p.selesai(); daftar(); MR.UI.galat(er); });
    });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault(); var v = UI2.baca(f);
      var nilai = { slides: L.slides, headline: v.headline, subjudul: v.subjudul, durasi: Number(v.durasi) };
      MR.UI.kerja(f.querySelector('[type=submit]'), function () { return API.T('atur.simpan', { bagian: 'login', nilai: nilai }); }, { form: f }).then(function (r) {
        App.terapkanPublik({ login: { slides: r.nilai.slides, headline: r.nilai.headline, subjudul: r.nilai.subjudul, durasi: r.nilai.durasi } }); hasilSinkron(r); R.muatUlang();
      }).catch(function () { });
    });
    daftar();
  }

  function tabTema(ctx, w, d) {
    var t = JSON.parse(JSON.stringify(d.tema));
    w.innerHTML = '<div class="dua-kolom"><form class="kartu pad" id="f-tema"><b>Warna & huruf</b><p class="kecil redup">Setiap pasangan warna wajib lolos kontras WCAG AA 4,5:1 — server menolak bila tidak.</p><div class="form mt16">' +
      UI2.fld({ k: 'font_judul', label: 'Huruf judul', tipe: 'select', opsi: d.fontKurasi, v: t.font_judul, l: 'l3', kosong: false }) + UI2.fld({ k: 'font_isi', label: 'Huruf isi', tipe: 'select', opsi: d.fontKurasi, v: t.font_isi, l: 'l3', kosong: false }) +
      '<div class="fld"><label>Animasi</label>' + UI2.seg('animasi', [{ v: 'normal', label: 'Normal' }, { v: 'kurang', label: 'Dikurangi' }, { v: 'mati', label: 'Mati' }], t.animasi, 'lebar') + '</div>' +
      Object.keys(LABEL_WARNA).map(function (k) { return '<div class="fld l3" data-k="warna_' + k + '"><label>' + e(LABEL_WARNA[k]) + '</label><div class="warna-pilih"><input type="color" data-w="' + k + '" value="' + e(t.warna[k]) + '"><input class="inp angka" data-wt="' + k + '" value="' + e(t.warna[k]) + '" maxlength="7"></div><span class="galat"></span></div>'; }).join('') +
      '<div class="fld"><div class="baris"><button type="button" class="btn" data-x="bawaan">' + ik('segar', 'k') + 'Kembalikan bawaan</button><button type="submit" class="btn primer tumbuh">Simpan tampilan</button></div></div></div></form>' +
      '<div class="lengket tumpuk" style="gap:16px"><div class="kartu pad"><b>Pratinjau langsung</b><div class="pratinjau-tema mt12" id="pv"></div></div><div class="kartu pad"><b>Uji kontras</b><div class="uji-kontras mt12" id="uk"></div></div></div></div>';
    var f = w.querySelector('#f-tema'), pv = w.querySelector('#pv'), uk = w.querySelector('#uk');
    function gambar() {
      var c = t.warna;
      pv.innerHTML = '<div style="background:' + c.sidebar + ';padding:12px 8px;display:flex;flex-direction:column;gap:6px"><div style="height:22px;width:22px;border-radius:6px;background:#fff;margin:0 auto 8px"></div><div style="height:22px;border-radius:7px;background:' + c.primer + '"></div>' + [1, 2, 3].map(function () { return '<div style="height:8px;border-radius:4px;background:' + c.menu + ';opacity:.6;margin:6px 4px"></div>'; }).join('') + '</div>' +
        '<div style="background:' + c.latar + ';padding:12px;display:flex;flex-direction:column;gap:10px;font-family:' + (t.font_isi === 'Sistem' ? 'system-ui' : '"' + t.font_isi + '"') + '"><div style="background:linear-gradient(115deg,' + c.banner + ',' + c.aksen + ');color:#fff;border-radius:10px;padding:10px;font:700 13px ' + (t.font_judul === 'Sistem' ? 'system-ui' : '"' + t.font_judul + '"') + '">Selamat pagi, Hendro.</div>' +
        '<div style="background:' + c.permukaan + ';border-radius:10px;padding:10px;border:1px solid rgba(226,232,240,.8)"><div style="color:' + c.teks + ';font-weight:700;font-size:12px">Kartu sesi</div><div style="color:' + c.teks2 + ';font-size:11px">08:00 · Coach Budi</div><div style="display:flex;gap:6px;margin-top:8px"><span style="background:' + c.primer + ';color:#fff;font-size:10px;padding:4px 8px;border-radius:6px">Simpan</span><span style="background:' + c.primer_muda + ';color:' + c.teks + ';font-size:10px;padding:4px 8px;border-radius:6px">Batal</span></div></div>' +
        '<div style="display:flex;gap:6px">' + ['sukses', 'peringatan', 'bahaya'].map(function (k) { return '<span style="background:' + c[k] + ';color:#fff;font-size:10px;padding:3px 8px;border-radius:99px">' + k + '</span>'; }).join('') + '</div></div>';
      var uji = Inti.util.ujiKontras(c), gagal = uji.filter(function (x) { return !x.lolos; }).length;
      uk.innerHTML = '<div class="peringatan ' + (gagal ? 'bahaya' : 'ok') + '" style="grid-column:1/-1">' + ik(gagal ? 'segitiga' : 'cekBulat') + '<div><b>' + (gagal ? gagal + ' pasangan belum lolos' : 'Semua pasangan lolos WCAG AA') + '</b></div></div>' + uji.map(function (x) { return '<div class="' + (x.lolos ? '' : 'gagal') + '"><span class="baris" style="gap:6px"><i style="width:14px;height:14px;border-radius:4px;background:' + x.b + ';box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)"></i>' + e(x.pasangan) + '</span><b class="angka">' + String(x.rasio).replace('.', ',') + ':1</b></div>'; }).join('');
    }
    gambar();
    f.addEventListener('input', function (ev) {
      var k = ev.target.dataset.w || ev.target.dataset.wt; if (!k) return;
      var v = ev.target.value.toUpperCase(); if (!/^#[0-9A-F]{6}$/.test(v)) return;
      t.warna[k] = v; f.querySelector('[data-w=' + k + ']').value = v; f.querySelector('[data-wt=' + k + ']').value = v; gambar();
    });
    f.addEventListener('change', function (ev) { if (ev.target.name === 'font_judul' || ev.target.name === 'font_isi') { t[ev.target.name] = ev.target.value; gambar(); } });
    UI2.hidupkanSeg(f); f.addEventListener('seg', function (ev) { t.animasi = ev.detail.v; });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      MR.UI.kerja(f.querySelector('[type=submit]'), function () { return API.T('atur.simpan', { bagian: 'tema', nilai: t }); }, { form: f }).then(function (r) { App.terapkanTema(r.nilai); hasilSinkron(r); R.muatUlang(); }).catch(function () { });
    });
    w.querySelector('[data-x=bawaan]').onclick = function (ev) { MR.UI.kerja(ev.currentTarget, function () { return API.T('atur.simpan', { bagian: 'tema', bawaan: true }); }).then(function (r) { App.terapkanTema(r.nilai); hasilSinkron(r); R.muatUlang(); }).catch(function () { }); };
  }

  function tabPaket(ctx, w, d) {
    var m = d.master, K = d.klasifikasi || {}, lab = function (dim, kode) { var r = (K[dim] || []).filter(function (x) { return x.kode === kode; })[0]; return r ? r.label : kode || '-'; };
    w.innerHTML = '<div class="peringatan info">' + ik('lapis') + '<div><b>Paket = program × lokasi × tipe peserta × jumlah pertemuan</b>Nilai pilihan diambil dari tab <a href="#/pengaturan" data-x="keKlas">Klasifikasi</a> (diatur Owner). Jenis paket untuk lencana & honor terisi otomatis.</div></div>' +
      '<section class="kartu mt16"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Paket latihan</h2><p>' + m.paket.length + ' paket · harga diatur Owner di menu Harga, Tarif & Aturan.</p></div><button type="button" class="btn kecil primer" data-x="paketBaru">' + ik('plus', 'k') + 'Paket</button></div>' +
      UI2.tabel({ baris: m.paket, kolom: [{ label: 'Paket', f: function (p) { return '<div class="tumpuk" style="gap:3px">' + UI2.lencana(p.kategori) + '<b>' + e(p.nama) + '</b></div>'; } },
        { label: 'Program · tipe', f: function (p) { return '<span class="kecil">' + e(lab('program_type', p.program_type)) + ' · ' + e(lab('class_type', p.class_type)) + '</span><div class="kecil redup">' + e(p.lokasi === 'Home Visit' ? 'Home Visit' : 'Kolam') + '</div>'; } },
        { label: 'Sesi', kanan: true, k: 'jumlah_sesi' }, { label: 'Peserta', f: function (p) { return p.peserta_termasuk + (p.maks_peserta > p.peserta_termasuk ? '–' + p.maks_peserta : ''); } }, { label: 'Masa berlaku', f: function (p) { return p.masa_berlaku_hari ? p.masa_berlaku_hari + ' hari' : '<span class="redup">Tanpa batas</span>'; } }, { label: 'Status', f: function (p) { return UI2.status(p.aktif === 'T' ? 'Nonaktif' : 'Aktif'); } }, { label: '', f: function (p) { return '<button type="button" class="btn kecil" data-x="paket" data-id="' + e(p.paket_id) + '">' + ik('pensil', 'k') + 'Ubah</button>'; } }] }) + '</section>';
    w.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-x]'); if (!b) return; var x = b.dataset.x;
      if (x === 'keKlas') { ev.preventDefault(); ctx.st.tab = 'klasifikasi'; R.tampilkan({ diam: true, bingkai: true }); }
      if (x === 'paketBaru' || x === 'paket') formMaster('Paket', x === 'paket' ? m.paket.filter(function (p) { return p.paket_id === b.dataset.id; })[0] : {}, d);
    });
  }
  function tabKategori(ctx, w, d) {
    w.innerHTML = '<div class="dua-kolom"><section class="kartu pad"><b>Kategori arus kas</b><p class="kecil redup">Dipakai di form Input transaksi. Admin juga bisa mengelolanya langsung dari halaman Arus Kas.</p><div id="kk-panel" class="mt12"></div></section>' +
      '<aside class="lengket"><div class="kartu pad"><b>Kategori otomatis</b><p class="kecil redup mt8">Pendaftaran, Perpanjangan, Penambahan Biaya, dan Trial dicatat sistem saat pendaftaran diverifikasi, sehingga tidak ditampilkan di input manual. Ini mencegah pemasukan tercatat ganda.</p></div></aside></div>';
    W.panelKategoriKas(w.querySelector('#kk-panel'), d.master.kategori_kas, {});
  }
  function tabMaster(ctx, w, d) {
    var labelTier = function (k) { var r = ((d.klasifikasi || {}).pool_tier || []).filter(function (t) { return t.kode === k.tier && t.wilayah_id === k.wilayah_id; })[0]; return r ? r.label : k.tier; };
    var m = d.master, wil = {}; (m.wilayah || []).forEach(function (x) { wil[x.wilayah_id] = x.nama; });
    var kolamUrut = m.kolam.slice().sort(function (a, b) { return String(wil[a.wilayah_id] || 'zz').localeCompare(String(wil[b.wilayah_id] || 'zz')) || String(a.tipe_lokasi === 'Home Visit').localeCompare(String(b.tipe_lokasi === 'Home Visit')) || String(a.tier || '9').localeCompare(String(b.tier || '9')) || String(a.nama_resmi).localeCompare(String(b.nama_resmi)); });
    var tanpaAir = m.kolam.filter(function (k) { return k.aktif !== 'T' && k.tipe_lokasi !== 'Home Visit' && !k.tipe_air; }).length;
    w.innerHTML = '<section class="kartu"><div class="kartu-kepala"><span class="ubin hijau">' + ik('pin') + '</span><div class="tumpuk tumbuh"><h2>Kota (wilayah)</h2><p>Setiap kolam & pelatih terhubung ke satu kota. Kota & tier kolam diatur Owner di tab Klasifikasi.</p></div>' + (d.bisa.owner ? '<button type="button" class="btn kecil primer" data-x="wilayahBaru">' + ik('plus', 'k') + 'Kota</button>' : '') + '</div>' +
      '<div class="kartu-isi"><div class="deret-chip">' + (m.wilayah || []).map(function (x) { var n = m.kolam.filter(function (k) { return k.wilayah_id === x.wilayah_id && k.aktif !== 'T'; }).length, c = m.pelatih.filter(function (k) { return k.wilayah_id === x.wilayah_id && k.aktif !== 'T'; }).length; return '<button type="button" class="chip' + (x.aktif === 'T' ? '' : ' aktif') + '"' + (d.bisa.owner ? ' data-x="wilayah"' : ' tabindex="-1"') + ' data-id="' + e(x.wilayah_id) + '">' + ik('pin', 'k') + e(x.nama) + ' · ' + n + ' lokasi · ' + c + ' pelatih</button>'; }).join('') + '</div></div></section>' +
      '<div class="tumpuk mt16" style="gap:16px"><section class="kartu"><div class="kartu-kepala"><span class="ubin">' + ik('renang') + '</span><div class="tumpuk tumbuh"><h2>Kolam & Home Visit</h2><p>' + m.kolam.length + ' lokasi' + (tanpaAir ? ' · <span class="teks-warn">' + tanpaAir + ' kolam belum diisi tipe air</span>' : '') + '</p></div><button type="button" class="btn kecil primer" data-x="kolamBaru">' + ik('plus', 'k') + 'Lokasi</button></div>' +
      UI2.tabel({ baris: kolamUrut, kolom: [{ label: 'Lokasi', f: function (k) { return '<div class="tumpuk"><b>' + e(k.nama_resmi) + '</b><small class="redup">' + e([wil[k.wilayah_id] || 'Wilayah belum diatur', k.tipe_lokasi === 'Home Visit' ? 'Home Visit' : (k.tier ? labelTier(k) : '')].filter(Boolean).join(' · ')) + '</small></div>'; } },
        { label: 'Tipe air', f: function (k) { return k.tipe_lokasi === 'Home Visit' ? '<span class="redup">—</span>' : k.tipe_air ? '<span class="tag-air ' + (/Hangat dan/.test(k.tipe_air) ? 'campur' : /Hangat/.test(k.tipe_air) ? 'hangat' : 'dingin') + '">' + e(k.tipe_air) + '</span>' : '<span class="teks-warn kecil">Belum diisi</span>'; } },
        { label: 'Kode', f: function (k) { return '<span class="tag-kecil">' + e(k.singkatan) + '</span>'; } }, { label: 'Status', f: function (k) { return UI2.status(k.aktif === 'T' ? 'Nonaktif' : 'Aktif'); } }, { label: '', f: function (k) { return '<button type="button" class="btn kecil" data-x="kolam" data-id="' + e(k.kolam_id) + '">Ubah</button>'; } }] }) + '</section>' +
      '<section class="kartu"><div class="kartu-kepala"><span class="ubin ungu">' + ik('peluit') + '</span><div class="tumpuk tumbuh"><h2>Pelatih</h2><p>Akun login pelatih dibuat di menu Akun</p></div><button type="button" class="btn kecil primer" data-x="pelatihBaru">' + ik('plus', 'k') + 'Pelatih</button></div>' +
      UI2.tabel({ baris: m.pelatih, kolom: [{ label: 'Pelatih', f: function (c) { return '<div class="sel-utama">' + UI2.avatar(c.nama, 'kecil') + '<span class="tumpuk"><b>' + e(c.nama) + '</b><small>' + e(c.lisensi || 'Tanpa lisensi') + '</small></span></div>'; } }, { label: 'Wilayah', f: function (c) { return wil[c.wilayah_id] ? e(wil[c.wilayah_id]) : '<span class="teks-warn kecil">Belum diatur</span>'; } }, { label: 'L/P', k: 'jenis_kelamin' }, { label: 'Kontak', f: function (c) { return '<span class="angka kecil">' + e(c.kontak || '-') + '</span>'; } }, { label: 'Status', f: function (c) { return UI2.status(c.aktif === 'T' ? 'Nonaktif' : 'Aktif'); } }, { label: '', f: function (c) { return '<button type="button" class="btn kecil" data-x="pelatih" data-id="' + e(c.coach_id) + '">Ubah</button>'; } }] }) + '</section></div>';
    w.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-x]'); if (!b) return; var x = b.dataset.x;
      if (x === 'wilayahBaru' || x === 'wilayah') formMaster('Wilayah', x === 'wilayah' ? m.wilayah.filter(function (k) { return k.wilayah_id === b.dataset.id; })[0] : {}, d);
      if (x === 'kolamBaru' || x === 'kolam') formMaster('Kolam', x === 'kolam' ? m.kolam.filter(function (k) { return k.kolam_id === b.dataset.id; })[0] : {}, d);
      if (x === 'pelatihBaru' || x === 'pelatih') formMaster('Pelatih', x === 'pelatih' ? m.pelatih.filter(function (c) { return c.coach_id === b.dataset.id; })[0] : {}, d);
    });
  }
  function formMaster(tabel, x, d) {
    var baru = !(x.paket_id || x.kolam_id || x.coach_id || x.kategori_id || x.wilayah_id), aktif = UI2.fld({ k: 'aktif', label: 'Status', tipe: 'select', opsi: [{ v: 'Y', l: 'Aktif' }, { v: 'T', l: 'Nonaktif' }], v: x.aktif || 'Y', kosong: false, l: 'l3' }), isi, owner = d.bisa.owner;
    var opsiWil = (d.master.wilayah || []).filter(function (w0) { return w0.aktif !== 'T' || w0.wilayah_id === x.wilayah_id; }).map(function (w0) { return { v: w0.wilayah_id, l: w0.nama }; });
    var K = d.klasifikasi || {}, opsiK = function (dim, saring) { return (K[dim] || []).filter(function (r) { return (r.aktif !== 'T' || r.kode === saring) && (dim !== 'pool_tier' || true); }).map(function (r) { return { v: r.kode, l: r.label + (dim === 'class_type' ? ' (' + ((r.opsi || {}).min || 1) + '–' + ((r.opsi || {}).maks || 1) + ' org)' : '') }; }); };
    if (tabel === 'Paket') isi = UI2.fld({ k: 'nama', label: 'Nama paket', v: x.nama, wajib: true }) +
      UI2.fld({ k: 'program_type', label: 'Kategori program', tipe: 'select', wajib: true, opsi: opsiK('program_type', x.program_type), v: x.program_type, l: 'l3' }) + UI2.fld({ k: 'class_type', label: 'Tipe peserta', tipe: 'select', wajib: true, opsi: opsiK('class_type', x.class_type), v: x.class_type, l: 'l3' }) +
      UI2.fld({ k: 'location_type', label: 'Lokasi layanan', tipe: 'select', opsi: (K.location_type || []).map(function (r) { return { v: r.kode, l: r.label }; }), v: x.lokasi === 'Home Visit' ? 'home_visit' : 'pool', l: 'l3', kosong: false }) +
      UI2.fld({ k: 'jumlah_sesi', label: 'Jumlah pertemuan', tipe: 'select', opsi: opsiK('sessions_count', String(x.jumlah_sesi || '')).map(function (o) { return { v: o.v, l: o.v + '× pertemuan' }; }), v: String(x.jumlah_sesi || 4), l: 'l3', kosong: false }) +
      UI2.fld({ k: 'peserta_termasuk', label: 'Peserta termasuk harga', tipe: 'number', v: baru ? '' : x.peserta_termasuk, ph: 'ikut tipe', l: 'l2', bantu: 'Kosong = ikut tipe peserta' }) + UI2.fld({ k: 'maks_peserta', label: 'Maks peserta', tipe: 'number', v: baru ? '' : x.maks_peserta, ph: 'ikut tipe', l: 'l2' }) +
      UI2.fld({ k: 'masa_berlaku_hari', label: 'Masa berlaku (hari)', tipe: 'number', v: baru ? '' : x.masa_berlaku_hari, l: 'l2', ph: 'otomatis', attr: owner ? ' min="0" max="730"' : ' disabled', bantu: owner ? '0 = tanpa batas · kosong = ikut master' : 'Diatur Owner' }) +
      UI2.fld({ k: 'durasi_menit', label: 'Durasi (menit)', tipe: 'number', v: x.durasi_menit || 60, l: 'l2' }) + UI2.fld({ k: 'urutan', label: 'Urutan tampil', tipe: 'number', v: x.urutan || 99, l: 'l2' }) + aktif.replace('l3', 'l2');
    else if (tabel === 'Wilayah') isi = UI2.fld({ k: 'nama', label: 'Nama kota / wilayah', v: x.nama, wajib: true, l: 'l4', ph: 'mis. Bandung & Cimahi' }) + UI2.fld({ k: 'urutan', label: 'Urutan', tipe: 'number', v: x.urutan || '', l: 'l2' }) + aktif.replace('l3', 'l6');
    else if (tabel === 'Kolam') isi = UI2.fld({ k: 'nama_resmi', label: 'Nama lokasi', v: x.nama_resmi, wajib: true, l: 'l4' }) + UI2.fld({ k: 'singkatan', label: 'Kode (maks 8)', v: x.singkatan, wajib: true, l: 'l2' }) +
      UI2.fld({ k: 'wilayah_id', label: 'Wilayah', tipe: 'select', wajib: true, opsi: opsiWil, v: x.wilayah_id, l: 'l3' }) + UI2.fld({ k: 'tipe_lokasi', label: 'Jenis lokasi', tipe: 'select', opsi: [{ v: 'Kolam', l: 'Kolam renang' }, { v: 'Home Visit', l: 'Home Visit (area kunjungan)' }], v: x.tipe_lokasi || 'Kolam', l: 'l3', kosong: false }) +
      UI2.fld({ k: 'tier', label: 'Tier kolam (pool_tier)', tipe: 'select', opsi: [], v: x.tier, l: 'l3', ph: 'Tanpa tier', bantu: 'Dari master Klasifikasi kota ini · menentukan harga' }) + UI2.fld({ k: 'tipe_air', label: 'Tipe air', tipe: 'select', opsi: d.tipe_air || Inti.TIPE_AIR, v: x.tipe_air, l: 'l3', ph: 'Belum diisi', bantu: 'Tampil di formulir pendaftaran & jadwal' }) +
      UI2.fld({ k: 'alamat', label: 'Alamat', v: x.alamat, tipe: 'area', baris: 2 }) + aktif;
    else if (tabel === 'Pelatih') isi = UI2.fld({ k: 'nama', label: 'Nama pelatih', v: x.nama, wajib: true, l: 'l4' }) + UI2.fld({ k: 'jenis_kelamin', label: 'L/P', tipe: 'select', opsi: [{ v: 'L', l: 'Laki-laki' }, { v: 'P', l: 'Perempuan' }], v: x.jenis_kelamin, l: 'l2' }) + UI2.fld({ k: 'kontak', label: 'WhatsApp', v: x.kontak, l: 'l3' }) + UI2.fld({ k: 'lisensi', label: 'Lisensi', v: x.lisensi, l: 'l3' }) + UI2.fld({ k: 'wilayah_id', label: 'Wilayah', tipe: 'select', opsi: opsiWil, v: x.wilayah_id, l: 'l3' }) + aktif;
    else isi = UI2.fld({ k: 'nama', label: 'Nama kategori', v: x.nama, wajib: true, l: 'l3' }) + UI2.fld({ k: 'tipe', label: 'Tipe', tipe: 'select', opsi: ['Pemasukan', 'Pengeluaran'], v: x.tipe || 'Pengeluaran', l: 'l3', kosong: false }) + aktif;
    var nama = { Paket: 'paket', Kolam: 'lokasi', Pelatih: 'pelatih', Kategori_Kas: 'kategori kas', Wilayah: 'wilayah' }[tabel];
    var m = MR.UI.modal({ judul: (baru ? 'Tambah ' : 'Ubah ') + nama, isi: '<form class="form">' + isi + '</form>', kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
    var f = m.el.querySelector('form');
    if (tabel === 'Kolam') {
      var isiTier = function () {
        var hv = f.tipe_lokasi.value === 'Home Visit', pil = f.tier.value || x.tier || '';
        var tiers = (K.pool_tier || []).filter(function (r) { return r.wilayah_id === f.wilayah_id.value && (r.aktif !== 'T' || r.kode === x.tier) && ((r.opsi || {}).lokasi === 'home_visit') === hv; });
        f.tier.innerHTML = (hv ? '' : '<option value="">Tanpa tier</option>') + tiers.map(function (r) { return '<option value="' + e(r.kode) + '"' + (r.kode === pil || (hv && tiers.length === 1) ? ' selected' : '') + '>' + e(r.label) + '</option>'; }).join('');
        f.tier.disabled = hv; f.tipe_air.disabled = hv; if (hv) f.tipe_air.value = '';
      };
      f.tipe_lokasi.addEventListener('change', isiTier); f.wilayah_id.addEventListener('change', isiTier); isiTier();
    }
    m.el.querySelector('[data-ok]').onclick = function () {
      var v = UI2.baca(f), idk = { Paket: 'paket_id', Kolam: 'kolam_id', Pelatih: 'coach_id', Kategori_Kas: 'kategori_id', Wilayah: 'wilayah_id' }[tabel]; if (x[idk]) v[idk] = x[idk];
      if (tabel === 'Paket' && !owner) delete v.masa_berlaku_hari;
      if (tabel === 'Kolam') { v.tier = f.tier.value; v.tipe_air = f.tipe_air.value; }
      if (tabel === 'Paket') { ['peserta_termasuk', 'maks_peserta', 'masa_berlaku_hari'].forEach(function (k) { if (v[k] === '' || v[k] == null) delete v[k]; }); }
      MR.UI.kerja(this, function () { return API.T('master.simpan', { tabel: tabel, baris: v }); }, { form: f }).then(function (r) { m.tutup(); if (r.sinkron) hasilSinkron(r); else MR.UI.toast('Tersimpan.', 'ok'); R.muatUlang(); }).catch(function () { });
    };
  }
  /* Saklar foto profil per peran (Owner/Admin tetap bisa mengelola foto lewat Akun Pengguna) */
  function tabFoto(ctx, w, d) {
    var fp = d.foto_profil || {};
    w.innerHTML = '<div class="dua-kolom"><form class="kartu pad" id="f-foto"><b>Izinkan pengguna mengunggah foto profil sendiri</b><p class="kecil redup">Foto opsional, tampil di bilah atas, menu akun, dan daftar akun. Bila dimatikan, peran tersebut tidak bisa mengganti foto sendiri; Owner/Admin tetap bisa mengaturnya dari menu Akun Pengguna.</p>' +
      '<div class="tumpuk mt16" style="gap:12px">' + [['owner', 'Owner', 'Selalu bisa (tidak dapat dimatikan)'], ['admin', 'Admin', ''], ['pelatih', 'Pelatih', ''], ['ortu', 'Orang tua', '']].map(function (r) { return '<div class="baris ujung baris-saklar"><span class="tumpuk"><b class="kecil">' + r[1] + '</b>' + (r[2] ? '<span class="kecil redup">' + r[2] + '</span>' : '') + '</span>' + UI2.saklar(r[0], r[0] === 'owner' ? true : fp[r[0]] !== false, '', r[0] === 'owner') + '</div>'; }).join('') + '</div>' +
      '<div class="baris mt16"><span class="tumbuh"></span><button type="submit" class="btn primer">' + ik('cek', 'k') + 'Simpan</button></div></form>' +
      '<aside class="lengket"><div class="kartu pad"><b>Panduan foto</b><p class="kecil redup mt8">JPG, PNG, atau WEBP · maksimal 2 MB · disarankan rasio 1:1 (persegi) agar wajah di tengah. Sistem mengompres otomatis ke 400×400 px sebelum disimpan di Google Drive.</p></div></aside></div>';
    var f = w.querySelector('#f-foto');
    f.addEventListener('submit', function (ev) { ev.preventDefault(); var v = UI2.baca(f); v.owner = true; MR.UI.kerja(f.querySelector('[type=submit]'), function () { return API.T('atur.simpan', { bagian: 'foto_profil', nilai: v }); }).then(function () { MR.UI.toast('Pengaturan foto profil disimpan.', 'ok'); R.muatUlang(); }).catch(function () { }); });
  }

  /* Form builder: susun ulang (seret/↑↓), ubah label, tambah kolom; blok tetap & kolom inti terkunci */
  function tabForm(ctx, w, d) {
    var sk = JSON.parse(JSON.stringify(d.form.skema)), pilih = 0;
    w.innerHTML = '<div class="dua-kolom"><div class="kartu pad"><div class="baris bungkus"><div class="tumpuk tumbuh"><b>Susunan formulir (v' + d.form.versi + ')</b><span class="kecil redup">Seret ⋮⋮ atau ↑↓ untuk mengurutkan. Blok harga, rekening, dan persetujuan tidak bisa dihapus.</span></div></div><div class="tumpuk mt12" id="fb" style="gap:8px"></div>' +
      '<div class="baris bungkus mt12"><select class="inp" id="fb-tipe" style="width:auto">' + d.form.tipe.map(function (t) { return '<option value="' + t + '">' + LABEL_TIPE[t] + '</option>'; }).join('') + '</select><button type="button" class="btn" data-x="tambah">' + ik('plus', 'k') + 'Tambah kolom</button><span class="tumbuh"></span><button type="button" class="btn" data-x="bawaan">Bawaan</button><button type="button" class="btn primer" data-x="simpan">Simpan form</button></div></div>' +
      '<div class="lengket tumpuk" style="gap:16px"><div class="kartu pad" id="fb-edit"></div><div class="kartu pad"><b>Pratinjau di HP</b><div style="margin:12px auto 0;max-width:300px;border:8px solid #0F172A;border-radius:28px;overflow:hidden;background:var(--latar)"><div id="fb-pv" style="max-height:480px;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px"></div></div></div></div></div>';
    var list = w.querySelector('#fb'), ed = w.querySelector('#fb-edit'), pv = w.querySelector('#fb-pv');
    function kunci(f) { return f.tetap || f.inti; }
    function gambar() {
      list.innerHTML = sk.map(function (f, i) { return '<div class="fb-item' + (i === pilih ? ' dipilih' : '') + (f.tetap ? ' tetap' : '') + '" data-i="' + i + '" draggable="true"><span class="fb-pegang" aria-hidden="true">' + ik('seret', 'k') + '</span><div class="tumbuh item-klik" data-p="' + i + '" style="min-width:0;cursor:pointer"><b class="kecil satu-baris" style="display:block">' + e(f.label || f.kunci) + '</b><div class="baris bungkus" style="gap:4px;margin-top:3px"><span class="tag-kecil">' + e(LABEL_TIPE[f.tipe] || f.tipe) + '</span>' + (f.wajib ? '<span class="tag-kecil wajib">wajib</span>' : '') + (f.tetap ? '<span class="tag-kecil kunci">' + ik('gembok', 'k') + 'tetap</span>' : f.inti ? '<span class="tag-kecil kunci">inti</span>' : '') + '</div></div><button type="button" class="btn ikon hantu kecil" data-g="-1" data-i="' + i + '" aria-label="Naik"' + (i ? '' : ' disabled') + '>' + ik('atas', 'k') + '</button><button type="button" class="btn ikon hantu kecil" data-g="1" data-i="' + i + '" aria-label="Turun"' + (i < sk.length - 1 ? '' : ' disabled') + '>' + ik('bawah', 'k') + '</button></div>'; }).join('');
      var f = sk[pilih];
      ed.innerHTML = '<b>Ubah kolom</b>' + (f.tetap ? '<div class="peringatan info mt12">' + ik('gembok') + '<div><b>' + e(f.label) + '</b>Blok tetap — isi dikendalikan sistem (harga resmi, rekening Owner, teks persetujuan).</div></div>' :
        '<div class="form mt12">' + UI2.fld({ k: 'label', label: 'Label', v: f.label }) + UI2.fld({ k: 'bantu', label: 'Teks bantuan', v: f.bantu }) +
        (f.inti ? '<div class="fld"><span class="bantu">' + ik('info', 'k') + ' Kolom inti: tipe tetap' + (FORM_WAJIB(f) ? ', selalu wajib' : '') + '.</span></div>' : UI2.fld({ k: 'tipe', label: 'Tipe', tipe: 'select', opsi: d.form.tipe.map(function (t) { return { v: t, l: LABEL_TIPE[t] }; }), v: f.tipe, kosong: false })) +
        (!f.inti && (f.tipe === 'pilihan' || f.tipe === 'dropdown') ? UI2.fld({ k: 'opsi', label: 'Pilihan (satu per baris)', tipe: 'area', v: (f.opsi || []).join('\n'), baris: 4 }) : '') +
        '<div class="fld"><label class="saklar"><input type="checkbox" name="wajib"' + (f.wajib ? ' checked' : '') + (f.inti && FORM_WAJIB(f) ? ' disabled' : '') + '><i></i><span>Wajib diisi</span></label></div>' +
        (!kunci(f) ? '<div class="fld"><button type="button" class="btn bahaya kecil" data-x="hapus">' + ik('sampah', 'k') + 'Hapus kolom</button></div>' : '') + '</div>');
      pv.innerHTML = sk.map(function (f) {
        if (f.tipe === 'blok_harga') return '<div style="padding:10px;border-radius:10px;background:#E0F2FE;font-size:11px"><b>Total transfer</b><div style="font:800 16px var(--f-judul);color:#075985">Rp850.000</div></div>';
        if (f.tipe === 'blok_rekening') return '<div style="padding:10px;border-radius:10px;background:#F1F5F9;font-size:11px;border:1px solid #E2E8F0">' + ik('gembok', 'k') + ' <b>Rekening resmi</b><div>BCA · 52•••••920</div></div>';
        if (f.tipe === 'blok_persetujuan') return '<label style="display:flex;gap:6px;font-size:10.5px;color:#475569"><input type="checkbox" disabled checked> Saya menyetujui data anak disimpan…</label>';
        return '<div><div style="font-size:11px;font-weight:600;margin-bottom:3px">' + e(f.label) + (f.wajib ? ' <span style="color:#B91C1C">*</span>' : '') + '</div><div style="height:' + (f.tipe === 'area' ? 44 : 30) + 'px;border:1px solid #E2E8F0;border-radius:8px;background:#fff;font-size:10px;color:#94A3B8;padding:6px 8px">' + (f.tipe === 'berkas' ? '⬆ Unggah berkas' : f.tipe === 'tanggal' ? 'hh/bb/tttt' : (f.sumber || f.tipe === 'pilihan' || f.tipe === 'dropdown') ? 'Pilih…' : '') + '</div></div>';
      }).join('');
    }
    function FORM_WAJIB(f) { return ['nama', 'tgl_lahir', 'kategori', 'jenis_kelamin', 'nama_ortu', 'kontak', 'paket', 'kolam', 'jam'].indexOf(f.kunci) >= 0; }
    function pindah(a, b) { if (b < 0 || b >= sk.length) return; var x = sk.splice(a, 1)[0]; sk.splice(b, 0, x); pilih = b; gambar(); }
    gambar();
    ed.addEventListener('input', function (ev) { var f = sk[pilih], n = ev.target.name; if (!n || f.tetap) return; if (n === 'opsi') f.opsi = ev.target.value.split('\n'); else if (n === 'wajib') f.wajib = ev.target.checked; else f[n] = ev.target.value; if (n === 'tipe') { gambar(); return; } list.querySelector('[data-i="' + pilih + '"] b').textContent = f.label || f.kunci; });
    ed.addEventListener('change', function (ev) { var f = sk[pilih]; if (ev.target.name === 'wajib') { f.wajib = ev.target.checked; gambar(); } if (ev.target.name === 'tipe') { f.tipe = ev.target.value; gambar(); } });
    w.addEventListener('click', function (ev) {
      var p = ev.target.closest('[data-p]'); if (p) { pilih = Number(p.dataset.p); gambar(); return; }
      var g = ev.target.closest('[data-g]'); if (g) { pindah(Number(g.dataset.i), Number(g.dataset.i) + Number(g.dataset.g)); return; }
      var b = ev.target.closest('[data-x]'); if (!b) return; var x = b.dataset.x;
      if (x === 'tambah') { var t = w.querySelector('#fb-tipe').value; sk.splice(sk.length - 3, 0, { kunci: 'kolom_' + Date.now().toString(36), label: 'Kolom baru', tipe: t, wajib: false, opsi: t === 'pilihan' || t === 'dropdown' ? ['Pilihan 1', 'Pilihan 2'] : undefined }); pilih = sk.length - 4; gambar(); }
      if (x === 'hapus') { sk.splice(pilih, 1); pilih = Math.max(0, pilih - 1); gambar(); }
      if (x === 'simpan') MR.UI.kerja(b, function () { return API.T('form.simpan', { skema: sk.map(function (f) { var o = Object.assign({}, f); if (o.opsi) o.opsi = o.opsi.filter(Boolean); return o; }) }); }).then(function (r) { hasilSinkron(r); R.muatUlang(); }).catch(function () { });
      if (x === 'bawaan') MR.UI.konfirmasi({ judul: 'Kembalikan form bawaan?', pesan: 'Kolom tambahan akan dihapus dari formulir (data lama tetap tersimpan).', ok: 'Kembalikan' }).then(function (y) { if (y) API.T('form.simpan', { bawaan: true }).then(function (r) { hasilSinkron(r); R.muatUlang(); }).catch(MR.UI.galat); });
    });
    /* Seret-lepas (mouse & sentuh lewat pegangan) */
    var dariI = null;
    list.addEventListener('dragstart', function (ev) { var it = ev.target.closest('.fb-item'); if (!it) return; dariI = Number(it.dataset.i); ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', String(dariI)); } catch (z) { } });
    list.addEventListener('dragover', function (ev) { var it = ev.target.closest('.fb-item'); if (!it || dariI == null) return; ev.preventDefault(); MR.qsa('.fb-item', list).forEach(function (x) { x.classList.toggle('seret-atas', x === it); }); });
    list.addEventListener('drop', function (ev) { var it = ev.target.closest('.fb-item'); if (!it || dariI == null) return; ev.preventDefault(); pindah(dariI, Number(it.dataset.i)); dariI = null; });
    list.addEventListener('dragend', function () { dariI = null; MR.qsa('.fb-item', list).forEach(function (x) { x.classList.remove('seret-atas'); }); });
  }
  function tabAbsensi(ctx, w, d) {
    var a = d.absensi;
    w.innerHTML = '<div class="grid g2"><form class="kartu pad" id="f-ab"><b>Batas waktu absensi</b><p class="kecil redup">Dihitung dari jam server WIB untuk semua pelatih. Pukul ' + e(a.jam_batas) + ':00 masih diterima, ' + e(a.jam_batas) + ':01 ditolak.</p><div class="form mt16">' + UI2.fld({ k: 'jam_batas', label: 'Jam batas', tipe: 'time', v: a.jam_batas, l: 'l3' }) + '<div class="fld l3"><label>Status</label><label class="saklar" style="height:var(--tinggi-input)"><input type="checkbox" name="batas_aktif"' + (a.batas_aktif ? ' checked' : '') + '><i></i><span>Batas aktif</span></label></div><div class="fld"><button type="submit" class="btn primer">Simpan</button></div></div></form>' +
      '<div class="kartu pad"><b>Aturan pemotongan sesi</b><p class="kecil redup mt8">Status yang memotong sisa sesi, sisa sesi saat perpanjangan, dan absensi saat paket HABIS diatur Owner di <a href="#/harga">Harga, Tarif & Aturan</a> dan hanya berlaku untuk paket baru.</p></div></div>';
    w.querySelector('#f-ab').addEventListener('submit', function (ev) { ev.preventDefault(); var f = ev.target, v = UI2.baca(f); MR.UI.kerja(f.querySelector('[type=submit]'), function () { return API.T('absensi.aturBatas', v); }, { form: f }).then(function () { MR.UI.toast('Batas absensi disimpan.', 'ok'); R.muatUlang(); }).catch(function () { }); });
  }
  function tabSinkron(ctx, w, d) {
    var s = d.sinkron;
    w.innerHTML = '<div class="grid g-2-1"><div class="kartu pad"><div class="baris"><span class="ubin ' + (s.status === 'Tersinkron' ? 'hijau' : s.status === 'Gagal' ? 'merah' : 'oranye') + '">' + ik('awan') + '</span><div class="tumpuk tumbuh"><b>' + e(s.status) + ' · snapshot v' + e(s.versi || d.publik_versi) + '</b><span class="kecil redup">' + e(s.pesan || '-') + (s.waktu ? ' · ' + e(F.waktu(s.waktu)) : '') + '</span></div><button type="button" class="btn primer" data-x="sinkron">' + ik('segar', 'k') + 'Sinkron ulang</button></div>' +
      '<p class="kecil redup mt16">Snapshot publik hanya berisi identitas, tema, daftar paket (tanpa harga), dan susunan form. Server menolak snapshot yang memuat rekening/harga/tarif. GitHub Actions menulis <code>config/app-config.json</code> lalu men-deploy ulang Pages.</p></div>' +
      '<section class="kartu"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Riwayat 10 versi</h2><p>Kembalikan bila perlu</p></div></div><div class="kartu-isi"><div class="daftar-ikon">' + (d.riwayat.length ? d.riwayat.map(function (r) { return '<div class="item-ikon"><span class="ubin abu">' + ik('riwayat', 'k') + '</span><div class="tumbuh"><b class="kecil">' + e(r.bagian) + ' · v' + r.versi + '</b><div class="kecil redup">' + e(r.oleh) + ' · ' + e(F.relatif(r.waktu)) + '</div></div>' + (r.bagian !== 'form' ? '<button type="button" class="btn kecil" data-x="balik" data-id="' + e(r.rp_id) + '">Kembalikan</button>' : '') + '</div>'; }).join('') : '<p class="kecil redup">Belum ada riwayat.</p>') + '</div></div></section></div>';
    w.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-x]'); if (!b) return;
      if (b.dataset.x === 'sinkron') MR.UI.kerja(b, function () { return API.T('atur.sinkron', {}); }).then(function (r) { hasilSinkron({ sinkron: r }); R.muatUlang(); }).catch(function () { });
      if (b.dataset.x === 'balik') MR.UI.konfirmasi({ judul: 'Kembalikan versi ini?', pesan: 'Pengaturan dikembalikan dan dipublikasikan ulang sebagai versi baru.', ok: 'Kembalikan' }).then(function (y) { if (y) API.T('atur.kembalikan', { rp_id: b.dataset.id }).then(function (r) { if (r.bagian === 'tema') App.terapkanTema(r.nilai); hasilSinkron(r); R.muatUlang(); }).catch(MR.UI.galat); });
    });
  }

  /* ================= Harga, Tarif & Aturan (Owner ubah, Admin lihat) ================= */
  R.daftar('harga', {
    judul: 'Harga, Tarif & Aturan', kerangka: 'tabel', peran: OA,
    render: function (ctx) {
      var st = ctx.st;
      return API.Q('owner.harga').then(function (d) {
        if (ctx.basi()) return;
        var ro = !d.bolehUbah, a = d.aturan, rk = d.rekening, dis = ro ? ' disabled' : '', wil = d.wilayah || [];
        st.wh = st.wh && wil.some(function (w) { return w.wilayah_id === st.wh; }) ? st.wh : (wil[0] || {}).wilayah_id;
        st.wt = st.wt != null && (st.wt === '' || wil.some(function (w) { return w.wilayah_id === st.wt; })) ? st.wt : (wil[0] || {}).wilayah_id || '';
        var H = {}; (d.harga || []).forEach(function (h) { H[h.paket_id + '|' + h.wilayah_id + '|' + h.tier] = h; });
        var reks = (rk.list || []).map(function (r) { return Object.assign({}, r); }), bonus = (a.bonus_target || []).map(function (t) { return Object.assign({}, t); });
        var kt = d.katalog || { lengkap: true };
        var MX = d.matriks || { program: [], lokasi: [], kelas: [], sel: [] }, lb = function (arr, k) { return ((arr || []).filter(function (x) { return x.kode === k; })[0] || {}).label || k; };
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Harga, Tarif & Aturan</h1><p>Inti Owner — setiap perubahan dibandingkan dulu, dikonfirmasi, lalu dicatat di log audit. Berlaku ke depan, tidak mengubah paket yang sudah berjalan.</p></div></div>' +
          (ro ? '<div class="peringatan info">' + ik('gembok') + '<div><b>Mode lihat</b>Hanya Owner yang dapat mengubah harga, rekening, tarif honor, bonus, dan aturan bisnis.</div></div>' : '') +
          (!ro && !kt.lengkap ? '<div class="peringatan info mt8">' + ik('kilau') + '<div><b>Katalog klien v1.4 belum diterapkan</b>' + [kt.kolam ? kt.kolam + ' lokasi' : '', kt.paket ? kt.paket + ' paket' : '', kt.harga ? kt.harga + ' harga' : '', kt.tarif ? kt.tarif + ' honor' : '', kt.ubah ? kt.ubah + ' penyesuaian (nama kolam / honor HV)' : ''].filter(Boolean).join(' · ') + '. Hanya menambah yang belum ada & menyesuaikan nilai bawaan lama yang belum pernah Anda ubah.<div class="mt8"><button type="button" class="btn kecil primer" data-a="katalog">' + ik('mata', 'k') + 'Pratinjau & terapkan</button></div></div></div>' : '') +
          '<section class="kartu mt16"><div class="kartu-kepala"><span class="ubin">' + ik('tag') + '</span><div class="tumpuk tumbuh"><h2>Harga paket per wilayah & tier kolam</h2><p>Kolom kosong mengikuti harga "Semua tier". Mode <b>Per orang</b> = harga × jumlah peserta; <b>Total</b> = harga sekali untuk paket.</p></div></div>' +
            '<div class="kartu-isi">' + (wil.length > 1 ? UI2.seg('wh', wil.map(function (w) { return { v: w.wilayah_id, label: w.nama, ikon: 'pin' }; }), st.wh) : '') + '<div id="matriks-harga" class="mt12"></div></div>' +
            (ro ? '' : '<div class="kartu-kaki baris bungkus"><label class="kecil baris">Berlaku mulai <input class="inp" type="date" id="harga-mulai" value="' + UI2.hariIni() + '" min="' + UI2.hariIni() + '" style="width:auto"></label><span class="tumbuh"></span><button type="button" class="btn primer" data-a="simpanHarga">Tinjau & simpan harga</button></div>') + '</section>' +
          '<div class="grid g2 mt16"><section class="kartu"><div class="kartu-kepala"><span class="ubin hijau">' + ik('gedung') + '</span><div class="tumpuk tumbuh"><h2>Rekening & e-wallet resmi</h2><p>Pilihan metode bayar di formulir — tidak pernah ikut snapshot publik</p></div>' + (ro ? '' : '<button type="button" class="btn kecil primer" data-a="tambahRek">' + ik('plus', 'k') + 'Tambah</button>') + '</div><div class="kartu-isi" id="daftar-rek"></div>' +
            (ro ? '' : '<div class="kartu-kaki baris"><span class="tumbuh"></span><button type="button" class="btn primer" data-a="simpanRek">Tinjau & simpan rekening</button></div>') + '</section>' +
          '<section class="kartu"><div class="kartu-kepala"><span class="ubin oranye">' + ik('piala') + '</span><div class="tumpuk tumbuh"><h2>Bonus target sesi bulanan</h2><p>Dihitung otomatis per pelatih dari sesi yang dihitung dalam satu bulan</p></div>' + (ro ? '' : '<button type="button" class="btn kecil" data-a="tambahBonus">' + ik('plus', 'k') + 'Tingkatan</button>') + '</div><div class="kartu-isi" id="daftar-bonus"></div>' +
            (ro ? '' : '<div class="kartu-kaki baris"><span class="kecil redup tumbuh">Disimpan bersama Aturan Bisnis (versi baru).</span><button type="button" class="btn primer" data-a="simpanBonus">Tinjau & simpan bonus</button></div>') + '</section></div>' +
          (d.matriks ? '<section class="kartu mt16"><div class="kartu-kepala"><span class="ubin ungu">' + ik('koin') + '</span><div class="tumpuk tumbuh"><h2>Matriks honor pelatih per pertemuan usai</h2><p>Kota × program × lokasi × tipe peserta. Tier kolam tidak berpengaruh. Kolom "Umum" dipakai bila kota belum punya nilai sendiri.</p></div></div>' +
            '<div class="kartu-isi">' + UI2.seg('wt', wil.map(function (w) { return { v: w.wilayah_id, label: w.nama, ikon: 'pin' }; }).concat([{ v: '', label: 'Umum' }]), st.wt) + '<div id="tabel-tarif" class="mt12"></div></div>' +
            '<div class="kartu-kaki baris bungkus"><label class="kecil baris">Berlaku mulai <input class="inp" type="date" id="tarif-mulai" value="' + UI2.hariIni() + '" style="width:auto"></label><span class="kecil redup">Honor yang sudah tercatat tidak berubah; sesi sebelum tanggal ini memakai tarif lama.</span><span class="tumbuh"></span><button type="button" class="btn primer" data-a="simpanTarif">Tinjau & simpan honor</button></div></section>' +
            '<section class="kartu mt16"><div class="kartu-kepala"><span class="ubin oranye">' + ik('peluit') + '</span><div class="tumpuk tumbuh"><h2>Honor khusus</h2><p>Mengalahkan matriks: untuk pelatih tertentu atau paket tertentu</p></div><button type="button" class="btn kecil primer" data-a="tarifKhusus">' + ik('plus', 'k') + 'Tambah</button></div>' +
            '<div class="kartu-isi"><div class="daftar-ikon">' + (d.tarifKhusus.length ? d.tarifKhusus.map(function (t) { return '<div class="item-ikon">' + (t.jenis === 'pelatih' ? UI2.avatar(t.nama_pelatih, 'kecil') : '<span class="ubin" style="width:34px;height:34px">' + ik('renang', 'k') + '</span>') + '<div class="tumbuh"><b class="kecil">' + e(t.jenis === 'pelatih' ? t.nama_pelatih : 'Paket ' + t.nama_paket) + '</b><div class="baris bungkus" style="gap:6px"><span class="kecil">' + e(labelHonor(t)) + '</span><span class="kecil redup">· mulai ' + e(F.tgl(t.berlaku_mulai)) + '</span></div></div><b class="nominal">' + F.rp(t.tarif) + '</b><button type="button" class="btn ikon hantu kecil" data-a="hapusKhusus" data-id="' + e(t.tarif_id) + '" aria-label="Nonaktifkan">' + ik('sampah', 'k') + '</button></div>'; }).join('') : MR.UI.kosong('Belum ada honor khusus', 'Semua pelatih memakai matriks honor.')) + '</div></div></section>' : '') +
          '<section class="kartu mt16"><div class="kartu-kepala"><span class="ubin merah">' + ik('tameng') + '</span><div class="tumpuk tumbuh"><h2>Aturan bisnis (versi ' + a.versi + ')</h2><p>Disalin ke setiap paket saat dibuat — perubahan hanya berlaku untuk paket baru</p></div></div><form class="kartu-isi" id="f-aturan"><div class="form">' +
            '<div class="fld l3"><label>Sisa sesi saat perpanjangan</label>' + UI2.seg('sisa', [{ v: 'hangus', label: 'Hangus' }, { v: 'dibawa', label: 'Dibawa ke paket baru' }], a.sisa_sesi_perpanjangan, 'lebar') + '<span class="bantu">Paket yang sudah lewat masa berlaku selalu hangus.</span></div>' +
            UI2.fld({ k: 'maks_sesi_dibawa', label: 'Maks. sesi dibawa', tipe: 'number', v: a.maks_sesi_dibawa, ro: ro, l: 'l3', bantu: 'Berlaku bila "Dibawa".' }) +
            '<div class="fld" data-k="status_dihitung"><label>Status yang memotong sisa sesi & dihitung honor</label><div class="baris bungkus">' + ['Hadir', 'Izin', 'Hangus'].map(function (x) { return '<label class="cek" style="align-items:center"><input type="checkbox" name="sd_' + x + '"' + (a.status_dihitung.indexOf(x) >= 0 ? ' checked' : '') + dis + '><span>' + x + '</span></label>'; }).join('') + '</div><span class="bantu">Bila semua peserta berstatus yang tidak dicentang (mis. semua Izin), sesi & honor tidak dihitung.</span><span class="galat"></span></div>' +
            '<div class="fld"><div class="info-aturan">' + ik('info') + '<span><b>Masa berlaku</b> diatur per paket (Pengaturan → Paket latihan, kolom Masa berlaku). <b>Paket HABIS</b>: absensi selalu ditolak sampai orang tua memperpanjang.</span></div></div>' +
            '</div>' + (ro ? '' : '<div class="baris mt12"><span class="tumbuh"></span><button type="submit" class="btn primer">Tinjau & simpan aturan</button></div>') + '</form></section>' +
          (d.riwayatVersi.length ? '<section class="kartu mt16"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Riwayat perubahan</h2><p>10 terakhir dari log audit</p></div></div>' + UI2.tabel({ baris: d.riwayatVersi, kolom: [{ label: 'Waktu', f: function (r) { return e(F.waktu(r.waktu)); } }, { label: 'Aksi', f: function (r) { return '<span class="tag-kecil">' + e(r.aksi) + '</span>'; } }, { label: 'Objek', k: 'objek' }, { label: 'Oleh', k: 'oleh' }] }) + '</section>' : '');
        var nilaiRp = function (v) { return Number(String(v).replace(/\D/g, '')) || 0; };
        function labelHonor(t) { return [lb(MX.program, t.program_type), lb(MX.lokasi, t.location_type), t.class_type ? lb(MX.kelas, t.class_type) : 'semua tipe'].join(' · ') + (t.wilayah_id ? ' · ' + ((wil.filter(function (w) { return w.wilayah_id === t.wilayah_id; })[0] || {}).nama || '') : ''); }
        function inp(v, attr) { return '<input class="inp angka" inputmode="numeric" value="' + (v ? F.ribuan(v) : '') + '"' + (attr || '') + dis + ' style="min-width:96px">'; }
        /* Matriks harga satu wilayah */
        function gambarHarga() {
          var w = wil.filter(function (x) { return x.wilayah_id === st.wh; })[0] || { wilayah_id: '', tier: [] }, tiers = w.tier || [], el = ctx.el.querySelector('#matriks-harga');
          var grup = { Kolam: [], 'Home Visit': [] }; d.paket.forEach(function (p) { (grup[p.lokasi] = grup[p.lokasi] || []).push(p); });
          el.innerHTML = Object.keys(grup).filter(function (k) { return grup[k].length; }).map(function (lok) {
            var kolTier = lok === 'Kolam' ? tiers : [];
            return '<b class="kecil baris" style="gap:6px;margin:8px 0">' + ik(lok === 'Home Visit' ? 'rumah' : 'renang', 'k') + e(lok === 'Home Visit' ? 'Home Visit' : 'Di kolam') + '</b><div class="tabel-wadah"><table class="tabel responsif t-harga"><thead><tr><th>Paket</th><th>Mode</th><th>' + (kolTier.length ? 'Semua tier' : 'Harga') + '</th>' + kolTier.map(function (t) { return '<th>' + e((w.tierLabel || [])[w.tier.indexOf(t)] || t) + '</th>'; }).join('') + '</tr></thead><tbody>' +
              grup[lok].map(function (p) {
                var dasar = H[p.paket_id + '|' + w.wilayah_id + '|'] || {}, mode = dasar.ada ? dasar.mode : (kolTier.map(function (t) { return H[p.paket_id + '|' + w.wilayah_id + '|' + t]; }).filter(function (x) { return x && x.ada; })[0] || dasar).mode || 'total';
                return '<tr data-p="' + e(p.paket_id) + '"' + (p.aktif === 'T' ? ' class="redup"' : '') + '><td class="utama-m" data-l="Paket"><div class="tumpuk" style="gap:3px">' + UI2.lencana(p.kategori) + '<b>' + e(p.nama) + '</b><small class="redup">' + p.jumlah_sesi + ' pertemuan · maks ' + p.maks_peserta + ' peserta' + (p.masa_berlaku_hari ? ' · ' + p.masa_berlaku_hari + ' hari' : '') + (p.aktif === 'T' ? ' · nonaktif' : '') + '</small></div></td>' +
                  '<td data-l="Mode"><select class="inp" data-mode' + dis + ' style="min-width:128px"><option value="total"' + (mode === 'total' ? ' selected' : '') + '>Total</option><option value="per_peserta"' + (mode === 'per_peserta' ? ' selected' : '') + '>Per orang</option>' + (mode === 'lama' ? '<option value="lama" selected>Lama (+tambahan)</option>' : '') + '</select></td>' +
                  '<td data-l="' + (kolTier.length ? 'Semua tier' : 'Harga') + '">' + inp(dasar.ada ? dasar.harga : 0, ' data-t=""') + '</td>' +
                  kolTier.map(function (t) { var h = H[p.paket_id + '|' + w.wilayah_id + '|' + t] || {}; return '<td data-l="' + e((w.tierLabel || [])[w.tier.indexOf(t)] || t) + '">' + inp(h.ada ? h.harga : 0, ' data-t="' + e(t) + '" placeholder="' + (dasar.ada ? F.ribuan(dasar.harga) : 'ikut semua tier') + '"') + '</td>'; }).join('') + '</tr>';
              }).join('') + '</tbody></table></div>';
          }).join('');
        }
        function gambarRek() {
          var el = ctx.el.querySelector('#daftar-rek');
          el.innerHTML = reks.length ? reks.map(function (r, i) {
            return '<div class="rek-edit' + (r.aktif ? '' : ' nonaktif') + '" data-i="' + i + '"><div class="form">' +
              UI2.fld({ k: 'jenis_' + i, label: 'Jenis', tipe: 'select', opsi: ['Bank', 'E-Wallet'], v: r.jenis, kosong: false, l: 'l2', mati: ro }) + UI2.fld({ k: 'nama_' + i, label: 'Bank / e-wallet', v: r.nama, l: 'l2', ro: ro }) + '<div class="fld l2"><label>Aktif</label><div class="baris" style="height:var(--tinggi-input)">' + UI2.saklar('aktif_' + i, r.aktif, '', ro) + (ro ? '' : '<span class="tumbuh"></span><button type="button" class="btn ikon hantu kecil" data-a="hapusRek" data-i="' + i + '" aria-label="Hapus rekening">' + ik('sampah', 'k') + '</button>') + '</div></div>' +
              UI2.fld({ k: 'nomor_' + i, label: 'Nomor', v: r.nomor, l: 'l3', ro: ro, mode: 'numeric' }) + UI2.fld({ k: 'atas_nama_' + i, label: 'Atas nama', v: r.atas_nama, l: 'l3', ro: ro }) + '</div></div>';
          }).join('') : MR.UI.kosong('Belum ada rekening', 'Tambahkan rekening bank atau e-wallet resmi.');
        }
        function bacaRek() { var el = ctx.el.querySelector('#daftar-rek'); reks = reks.map(function (r, i) { var q = function (k) { var x = el.querySelector('[name="' + k + '_' + i + '"]'); return x ? (x.type === 'checkbox' ? x.checked : x.value) : r[k]; }; return { id: r.id, jenis: q('jenis'), nama: q('nama'), nomor: q('nomor'), atas_nama: q('atas_nama'), aktif: q('aktif') }; }); }
        function gambarBonus() {
          var el = ctx.el.querySelector('#daftar-bonus');
          el.innerHTML = (bonus.length ? bonus.map(function (t, i) {
            return '<div class="baris bungkus baris-saklar mt8" data-i="' + i + '" style="gap:8px;align-items:flex-end"><div class="fld" style="flex:1 1 90px" data-k="bonus_' + i + '"><label>Dari (sesi)</label><input class="inp" type="number" min="1" name="bmin_' + i + '" value="' + e(t.min) + '"' + dis + '></div><div class="fld" style="flex:1 1 90px"><label>Sampai</label><input class="inp" type="number" min="0" name="bmaks_' + i + '" value="' + (t.maks ? e(t.maks) : '') + '" placeholder="tanpa batas"' + dis + '></div><div class="fld" style="flex:2 1 140px"><label>Bonus (Rp)</label>' + inp(t.bonus, ' name="bbonus_' + i + '"') + '</div>' + (ro ? '' : '<button type="button" class="btn ikon hantu" data-a="hapusBonus" data-i="' + i + '" aria-label="Hapus tingkatan">' + ik('sampah', 'k') + '</button>') + '</div>';
          }).join('') : MR.UI.kosong('Tanpa bonus target', 'Tambahkan tingkatan, mis. 50–79 sesi = Rp100.000.')) + '<p class="kecil redup mt8">Contoh bawaan klien: 50–79 sesi → Rp100.000 · ≥ 80 sesi → Rp150.000. Rincian tampil di Rekap Honor & ekspor PDF/Excel.</p>';
        }
        function bacaBonus() { var el = ctx.el.querySelector('#daftar-bonus'); bonus = bonus.map(function (t, i) { return { min: Number(el.querySelector('[name=bmin_' + i + ']').value) || 0, maks: Number(el.querySelector('[name=bmaks_' + i + ']').value) || 0, bonus: nilaiRp(el.querySelector('[name=bbonus_' + i + ']').value) }; }); }
        function sel(w, p, l, k) { return MX.sel.filter(function (x) { return x.wilayah_id === w && x.program_type === p && x.location_type === l && x.class_type === k; })[0] || { tarif: 0 }; }
        function gambarTarif() {
          var el = ctx.el.querySelector('#tabel-tarif'); if (!el || !d.matriks) return;
          el.innerHTML = '<div class="tabel-wadah"><table class="tabel responsif t-honor" id="t-tarif"><thead><tr><th>Program · lokasi</th>' + MX.kelas.map(function (k) { return '<th>' + e(k.label) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            MX.program.map(function (p) { return MX.lokasi.map(function (l) {
              return '<tr><td class="utama-m" data-l="Program"><b>' + e(p.label) + '</b><div class="kecil redup">' + ik(l.kode === 'home_visit' ? 'rumah' : 'renang', 'k') + ' ' + e(l.label) + '</div></td>' + MX.kelas.map(function (k) {
                var c = sel(st.wt, p.kode, l.kode, k.kode), ikut = st.wt && !c.sendiri;
                return '<td data-l="' + e(k.label) + '"><input class="inp angka' + (ikut ? ' ikut' : '') + '" inputmode="numeric" data-p="' + e(p.kode) + '" data-lk="' + e(l.kode) + '" data-k="' + e(k.kode) + '" data-asal="' + c.tarif + '" value="' + (c.tarif ? F.ribuan(c.tarif) : '') + '" placeholder="0" style="min-width:92px"' + (ikut ? ' title="Mengikuti nilai Umum / kategori — ubah untuk membuat nilai khusus kota ini"' : '') + '></td>';
              }).join('') + '</tr>';
            }).join(''); }).join('') + '</tbody></table></div><p class="kecil redup mt8">' + (st.wt ? 'Angka abu-abu = mengikuti nilai Umum (belum ada nilai khusus kota ini).' : 'Kolom Umum berlaku untuk kota yang belum punya nilai sendiri.') + '</p>';
        }
        gambarHarga(); gambarRek(); gambarBonus(); gambarTarif();
        ctx.on('input', 'input[inputmode=numeric].angka', function (i) { var n = i.value.replace(/\D/g, ''); i.value = n ? F.ribuan(Number(n)) : ''; });
        var seg = { sisa: a.sisa_sesi_perpanjangan };
        ctx.on('seg', '.seg', function (s, ev) {
          if (ev.detail.seg === 'wh') { st.wh = ev.detail.v; gambarHarga(); return; }
          if (ev.detail.seg === 'wt') { st.wt = ev.detail.v; gambarTarif(); return; }
          seg[ev.detail.seg] = ev.detail.v;
        });
        ctx.on('submit', '#f-aturan', function (f, ev) {
          ev.preventDefault(); var v = UI2.baca(f), baru = { sisa_sesi_perpanjangan: seg.sisa, maks_sesi_dibawa: Number(v.maks_sesi_dibawa), status_dihitung: ['Hadir', 'Izin', 'Hangus'].filter(function (x) { return v['sd_' + x]; }) };
          var lbl = { sisa_sesi_perpanjangan: 'Sisa sesi perpanjangan', maks_sesi_dibawa: 'Maks. sesi dibawa', status_dihitung: 'Status dihitung' };
          var beda = Object.keys(baru).filter(function (k) { return String(baru[k]) !== String(a[k]); }).map(function (k) { return { label: lbl[k], lama: String(a[k]), baru: String(baru[k]) }; });
          if (!beda.length) return MR.UI.toast('Tidak ada perubahan.', 'info');
          UI2.konfirmasiPerubahan('Simpan aturan bisnis versi ' + (a.versi + 1) + '?', beda).then(function (y) { if (y) MR.UI.kerja(f.querySelector('[type=submit]'), function () { return API.T('owner.aturan', { aturan: Object.assign({}, baru, { bonus_target: a.bonus_target }) }); }, { form: f }).then(function () { MR.UI.toast('Aturan bisnis v' + (a.versi + 1) + ' berlaku untuk paket baru.', 'ok'); R.muatUlang(); }).catch(function () { }); });
        });
        ctx.aksi({
          simpanHarga: function (b) {
            var w0 = wil.filter(function (x) { return x.wilayah_id === st.wh; })[0] || { tier: [] }, mulai = ctx.el.querySelector('#harga-mulai').value, baris = [], beda = [], wn = w0.nama || '';
            MR.qsa('#matriks-harga tr[data-p]', ctx.el).forEach(function (tr) {
              var p = d.paket.filter(function (x) { return x.paket_id === tr.dataset.p; })[0], mode = tr.querySelector('[data-mode]').value;
              MR.qsa('input[data-t]', tr).forEach(function (i) {
                var t = i.dataset.t, h = H[p.paket_id + '|' + st.wh + '|' + t] || {}, v = nilaiRp(i.value), lamaMode = h.ada ? h.mode : '';
                if (!i.value.trim() && !h.ada) return;
                if (!i.value.trim() && h.ada) { MR.UI.toast('Harga ' + p.nama + (t ? ' tier ' + t : '') + ' tidak bisa dikosongkan — isi nominal baru.', 'warn'); return; }
                if (h.ada && v === h.harga && mode === lamaMode) return;
                baris.push({ paket_id: p.paket_id, wilayah_id: st.wh, tier: t, harga: v, mode: mode, berlaku_mulai: mulai });
                beda.push({ label: p.nama + ' · ' + wn + (t ? ' · ' + ((w0.tierLabel || [])[w0.tier.indexOf(t)] || t) : ''), lama: h.ada ? F.rp(h.harga) + (h.mode === 'per_peserta' ? '/org' : '') : '-', baru: F.rp(v) + (mode === 'per_peserta' ? '/org' : '') });
              });
            });
            if (!baris.length) return MR.UI.toast('Tidak ada perubahan harga.', 'info');
            UI2.konfirmasiPerubahan('Ubah ' + baris.length + ' harga mulai ' + F.tgl(mulai) + '?', beda).then(function (y) { if (y) MR.UI.kerja(b, function () { return API.T('owner.hargaSimpan', { baris: baris }); }).then(function (r) { MR.UI.toast(r.berubah + ' harga diperbarui.', 'ok'); R.muatUlang(); }).catch(function () { }); });
          },
          tambahRek: function () { bacaRek(); reks.push({ id: '', jenis: 'Bank', nama: '', nomor: '', atas_nama: '', aktif: true }); gambarRek(); },
          hapusRek: function (b) { bacaRek(); reks.splice(Number(b.dataset.i), 1); gambarRek(); },
          simpanRek: function (b) {
            bacaRek();
            var lama = (rk.list || []).map(function (r) { return UI2.labelRek(r) + (r.aktif ? '' : ' (nonaktif)'); }).join('\n'), baru = reks.map(function (r) { return UI2.labelRek(r) + (r.aktif ? '' : ' (nonaktif)'); }).join('\n');
            if (lama === baru) return MR.UI.toast('Tidak ada perubahan.', 'info');
            UI2.konfirmasiPerubahan('Ubah rekening & e-wallet resmi?', [{ label: 'Daftar rekening', lama: lama || '-', baru: baru || '-' }]).then(function (y) { if (y) MR.UI.kerja(b, function () { return API.T('owner.rekening', { list: reks }); }, { form: ctx.el.querySelector('#daftar-rek') }).then(function () { MR.UI.toast('Rekening diperbarui & tercatat di log audit.', 'ok'); R.muatUlang(); }).catch(function () { }); });
          },
          tambahBonus: function () { bacaBonus(); var akhir = bonus[bonus.length - 1]; bonus.push({ min: akhir ? (akhir.maks || akhir.min) + 1 : 50, maks: 0, bonus: 0 }); gambarBonus(); },
          hapusBonus: function (b) { bacaBonus(); bonus.splice(Number(b.dataset.i), 1); gambarBonus(); },
          simpanBonus: function (b) {
            bacaBonus();
            var tampil = function (l) { return l.length ? l.map(function (t) { return t.min + (t.maks ? '–' + t.maks : '+') + ' sesi = ' + F.rp(t.bonus); }).join('; ') : 'Tanpa bonus'; };
            if (tampil(bonus) === tampil(a.bonus_target || [])) return MR.UI.toast('Tidak ada perubahan.', 'info');
            UI2.konfirmasiPerubahan('Simpan bonus target (aturan versi ' + (a.versi + 1) + ')?', [{ label: 'Bonus target sesi', lama: tampil(a.bonus_target || []), baru: tampil(bonus) }]).then(function (y) { if (y) MR.UI.kerja(b, function () { return API.T('owner.aturan', { aturan: Object.assign({}, a, { bonus_target: bonus }) }); }, { form: ctx.el.querySelector('#daftar-bonus') }).then(function () { MR.UI.toast('Bonus target tersimpan.', 'ok'); R.muatUlang(); }).catch(function () { }); });
          },
          simpanTarif: function (b) {
            var mulai = ctx.el.querySelector('#tarif-mulai').value, baris = [], beda = [], wn = st.wt ? (wil.filter(function (x) { return x.wilayah_id === st.wt; })[0] || {}).nama : 'Umum';
            MR.qsa('#t-tarif input[data-p]', ctx.el).forEach(function (i) { var asal = Number(i.dataset.asal), v = nilaiRp(i.value); if (v !== asal && i.value.trim() !== '') { baris.push({ program_type: i.dataset.p, location_type: i.dataset.lk, class_type: i.dataset.k, wilayah_id: st.wt, tarif: v, berlaku_mulai: mulai }); beda.push({ label: [lb(MX.program, i.dataset.p), lb(MX.lokasi, i.dataset.lk), lb(MX.kelas, i.dataset.k), wn].join(' · '), lama: F.rp(asal), baru: F.rp(v) }); } });
            if (!baris.length) return MR.UI.toast('Tidak ada perubahan honor.', 'info');
            UI2.konfirmasiPerubahan('Ubah ' + baris.length + ' honor ' + wn + ' mulai ' + F.tgl(mulai) + '?', beda).then(function (y) { if (y) MR.UI.kerja(b, function () { return API.T('owner.tarif', { baris: baris }); }).then(function (r) { MR.UI.toast(r.berubah + ' honor diperbarui.', 'ok'); R.muatUlang(); }).catch(function () { }); });
          },
          tarifKhusus: function () {
            var opsi = function (arr) { return arr.map(function (x) { return { v: x.kode, l: x.label }; }); };
            var m = MR.UI.modal({ judul: 'Honor khusus', sub: 'Mengalahkan matriks honor untuk pelatih atau paket tertentu.', sempit: true, isi: '<form class="form"><div class="fld">' + UI2.seg('jenisKhusus', [{ v: 'pelatih', label: 'Per pelatih', ikon: 'peluit' }, { v: 'paket', label: 'Per paket', ikon: 'renang' }], 'pelatih', 'lebar') + '</div>' +
              '<div data-blok="pelatih" class="form" style="grid-column:1/-1">' + UI2.fld({ k: 'coach_id', label: 'Pelatih', tipe: 'select', wajib: true, opsi: d.pelatih.map(function (c) { return { v: c.coach_id, l: c.nama }; }) }) +
                UI2.fld({ k: 'program_type', label: 'Program', tipe: 'select', opsi: opsi(MX.program), kosong: false, l: 'l3' }) + UI2.fld({ k: 'location_type', label: 'Lokasi', tipe: 'select', opsi: opsi(MX.lokasi), kosong: false, l: 'l3' }) + UI2.fld({ k: 'class_type', label: 'Tipe peserta', tipe: 'select', opsi: [{ v: '', l: 'Semua tipe' }].concat(opsi(MX.kelas)), kosong: false, l: 'l3' }) + '</div>' +
              '<div data-blok="paket" hidden class="form" style="grid-column:1/-1">' + UI2.fld({ k: 'paket_id', label: 'Paket', tipe: 'select', opsi: d.paket.filter(function (p) { return p.aktif !== 'T'; }).map(function (p) { return { v: p.paket_id, l: p.nama }; }) }) + '</div>' +
              UI2.fld({ k: 'wilayah_id', label: 'Kota', tipe: 'select', opsi: [{ v: '', l: 'Semua kota' }].concat(wil.map(function (w) { return { v: w.wilayah_id, l: w.nama }; })), kosong: false, l: 'l3' }) +
              UI2.fld({ k: 'tarif', label: 'Honor per pertemuan (Rp)', mode: 'numeric', wajib: true, l: 'l3' }) + UI2.fld({ k: 'berlaku_mulai', label: 'Berlaku mulai', tipe: 'date', v: UI2.hariIni(), l: 'l3' }) + '</form>', kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
            var jenis = 'pelatih'; UI2.hidupkanSeg(m.el);
            m.el.addEventListener('seg', function (ev) { jenis = ev.detail.v; MR.qsa('[data-blok]', m.el).forEach(function (x) { x.hidden = x.dataset.blok !== jenis; }); });
            m.el.querySelector('[data-ok]').onclick = function () {
              var f = m.el.querySelector('form'), v = UI2.baca(f), baris = { wilayah_id: v.wilayah_id, tarif: nilaiRp(v.tarif), berlaku_mulai: v.berlaku_mulai };
              if (jenis === 'pelatih') { if (!v.coach_id) return MR.UI.tandaiGalat(f, { coach_id: 'Pilih pelatih' }); baris.coach_id = v.coach_id; baris.program_type = v.program_type; baris.location_type = v.location_type; baris.class_type = v.class_type; }
              else { if (!v.paket_id) return MR.UI.tandaiGalat(f, { paket_id: 'Pilih paket' }); baris.paket_id = v.paket_id; }
              MR.UI.kerja(this, function () { return API.T('owner.tarif', { baris: [baris] }); }, { form: f }).then(function () { m.tutup(); MR.UI.toast('Honor khusus tersimpan.', 'ok'); R.muatUlang(); }).catch(function () { });
            };
          },
          hapusKhusus: function (b) { MR.UI.konfirmasi({ judul: 'Nonaktifkan honor khusus?', pesan: 'Kembali memakai matriks honor untuk sesi berikutnya. Honor yang sudah tercatat tidak berubah.', ok: 'Nonaktifkan', bahaya: true }).then(function (y) { if (y) API.T('owner.tarif', { baris: [{ tarif_id: b.dataset.id, hapus: true }] }).then(function () { MR.UI.toast('Honor khusus dinonaktifkan.', 'ok'); R.muatUlang(); }).catch(MR.UI.galat); }); },
          katalog: function (b) {
            MR.UI.kerja(b, function () { return API.T('owner.katalog', { pratinjau: true }, { basi: [] }); }).then(function (pv) {
              var daftar = [['Kota baru', pv.wilayah.map(function (w) { return w.nama; })], ['Lokasi baru', pv.kolam], ['Paket baru', pv.paket], ['Penyesuaian', pv.ubah || []]].filter(function (x) { return x[1].length; });
              var m = MR.UI.modal({ judul: 'Terapkan katalog klien v1.4', sub: 'Menambah yang belum ada. Harga & honor yang sudah Anda ubah sendiri tidak disentuh. ID kolam tetap, jadi riwayat absensi tetap terhubung.', isi: daftar.map(function (x) { return '<b class="kecil">' + x[0] + ' (' + x[1].length + ')</b><p class="kecil redup">' + e(x[1].join(' · ')) + '</p>'; }).join('') + '<p class="kecil mt8">' + pv.harga + ' baris harga & ' + pv.tarif + ' honor akan ditambahkan, berlaku mulai hari ini.</p>',
                kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ik('cek', 'k') + 'Terapkan katalog</button>' });
              m.el.querySelector('[data-ok]').onclick = function () { MR.UI.kerja(this, function () { return API.T('owner.katalog', {}); }).then(function (h) { m.tutup(); MR.UI.toast('Katalog diterapkan: ' + h.kolam + ' lokasi, ' + h.paket + ' paket, ' + h.harga + ' harga, ' + h.tarif + ' honor, ' + (h.ubah || 0) + ' penyesuaian.', 'ok', { durasi: 8000 }); R.muatUlang(); }).catch(function () { }); };
            }).catch(function () { });
          }
        });
        ctx.nanti(function () { UI2.hidupkan(ctx.el); if (ro) MR.qsa('#f-aturan .seg button', ctx.el).forEach(function (x) { x.disabled = true; }); });
      });
    }
  });

  /* ================= Hak akses (Owner) ================= */
  R.daftar('hak-akses', {
    judul: 'Hak Akses', kerangka: 'tabel', peran: ['owner'],
    render: function (ctx) {
      return API.Q('hak.ambil').then(function (d) {
        if (ctx.basi()) return;
        var peran = ['admin', 'pelatih', 'ortu'], ubah = {}, grup = {};
        d.katalog.forEach(function (i) { (grup[i.grup] = grup[i.grup] || []).push(i); });
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Hak Akses Peran</h1><p>Versi ' + d.versi + ' · diubah ' + e(F.relatif(d.terakhir)) + '. Perubahan berlaku langsung tanpa perlu login ulang. Batas data (pelatih hanya siswanya, orang tua hanya anaknya) tetap ditegakkan server.</p></div><div class="aksi"><button type="button" class="btn" data-a="reset">' + ik('segar') + 'Bawaan</button><button type="button" class="btn primer" data-a="simpan" id="hak-simpan" disabled>Simpan perubahan</button></div></div>' +
          '<div class="grid g-2-1"><section class="kartu"><div class="tabel-wadah matriks-wadah"><table class="tabel responsif matriks"><thead><tr><th>Izin</th>' + peran.map(function (p) { return '<th>' + e(Inti.NAMA_PERAN[p]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            Object.keys(grup).map(function (g) { return '<tr class="grup-baris"><td colspan="4" data-l="">' + e(g) + '</td></tr>' + grup[g].map(function (i) { return '<tr><td class="utama-m" data-l="Izin"><b>' + e(i.arti) + '</b><small>' + e(i.k) + '</small></td>' + peran.map(function (p) { var boleh = i.boleh.indexOf(p) >= 0, on = !!(d.matriks[p] || {})[i.k]; return '<td data-l="' + e(Inti.NAMA_PERAN[p]) + '" data-sel="' + p + ':' + i.k + '">' + (boleh ? UI2.saklar('h_' + p + '_' + i.k.replace('.', '_'), on).replace('<input', '<input data-p="' + p + '" data-i="' + i.k + '" data-awal="' + (on ? 1 : 0) + '"') : '<span class="sel-kunci">' + ik('gembok', 'k') + 'Tidak tersedia</span>'); }).join('') + '</td></tr>'; }).join(''); }).join('') + '</tbody></table></div></section>' +
          '<div class="lengket tumpuk" style="gap:16px"><div class="kartu pad"><div class="baris"><span class="ubin merah">' + ik('tameng') + '</span><div class="tumpuk"><b>Inti Owner</b><span class="kecil redup">Selalu milik Owner, tidak bisa didelegasikan</span></div></div><ul class="kecil mt12" style="padding-left:18px;line-height:1.8;margin:0">' + d.intiOwner.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul></div>' +
          '<div class="kartu pad"><b>Ringkasan</b><p class="kecil redup mt8">' + d.jumlahAdmin + ' akun Admin aktif. Sel abu-abu = di luar batas peran (mis. orang tua tidak bisa diberi akses kas).</p><div id="hak-ubah" class="mt12 kecil redup">Belum ada perubahan.</div></div></div></div>';
        function perbarui() {
          var list = Object.keys(ubah).map(function (k) { return ubah[k]; });
          ctx.el.querySelector('#hak-simpan').disabled = !list.length; ctx.el.querySelector('#hak-simpan').textContent = list.length ? 'Simpan ' + list.length + ' perubahan' : 'Simpan perubahan';
          ctx.el.querySelector('#hak-ubah').innerHTML = list.length ? list.map(function (c) { return '<div class="baris" style="gap:6px;margin-bottom:4px"><span class="status ' + (c.aktif ? 'ok' : 'habis') + ' polos">' + (c.aktif ? 'ON' : 'OFF') + '</span><span>' + e(Inti.NAMA_PERAN[c.peran]) + ' · ' + e(c.izin) + '</span></div>'; }).join('') : 'Belum ada perubahan.';
        }
        ctx.on('change', 'input[data-p]', function (i) { var k = i.dataset.p + ':' + i.dataset.i, sel = i.closest('td'); if (String(i.checked ? 1 : 0) === i.dataset.awal) delete ubah[k]; else ubah[k] = { peran: i.dataset.p, izin: i.dataset.i, aktif: i.checked }; sel.classList.toggle('berubah', !!ubah[k]); perbarui(); });
        ctx.aksi({
          simpan: function (b) {
            var list = Object.keys(ubah).map(function (k) { return ubah[k]; });
            UI2.konfirmasiPerubahan('Terapkan ' + list.length + ' perubahan hak akses?', list.map(function (c) { return { label: Inti.NAMA_PERAN[c.peran] + ' · ' + c.izin, lama: c.aktif ? 'OFF' : 'ON', baru: c.aktif ? 'ON' : 'OFF' }; }), 'Terapkan sekarang').then(function (y) { if (y) MR.UI.kerja(b, function () { return API.T('hak.simpan', { perubahan: list }); }).then(function (r) { MR.UI.toast('Hak akses v' + r.versi + ' berlaku. Pengguna terdampak menerima pembaruan otomatis.', 'ok'); R.muatUlang(); }).catch(function () { }); });
          },
          reset: function (b) { MR.UI.konfirmasi({ judul: 'Kembalikan hak akses bawaan?', pesan: 'Semua izin Admin, Pelatih, dan Orang Tua kembali ke pengaturan awal PRD.', ok: 'Kembalikan', bahaya: true }).then(function (y) { if (y) MR.UI.kerja(b, function () { return API.T('hak.reset', {}); }).then(function () { MR.UI.toast('Hak akses dikembalikan ke bawaan.', 'ok'); R.muatUlang(); }).catch(function () { }); }); }
        });
      });
    }
  });

  /* ================= Akun pengguna ================= */
  R.daftar('akun', {
    judul: 'Akun Pengguna', kerangka: 'tabel', peran: OA,
    render: function (ctx) {
      var st = ctx.st; st.peran = st.peran || '';
      return API.Q('akun.list').then(function (d) {
        if (ctx.basi()) return;
        var hit = {}; d.akun.forEach(function (u) { hit[u.peran] = (hit[u.peran] || 0) + 1; });
        var peran = ['owner', 'admin', 'pelatih', 'ortu'].filter(function (p) { return hit[p]; });
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Akun Pengguna</h1><p>' + (d.bolehAdmin ? 'Owner mengelola semua akun.' : 'Admin mengelola akun Pelatih & Orang Tua.') + ' Akun orang tua dibuat otomatis saat verifikasi pendaftaran.</p></div><div class="aksi"><button type="button" class="btn primer" data-a="tambah" data-kunci="n">' + ik('tambahOrang') + 'Tambah akun</button></div></div>' +
          UI2.seg('peran', [{ v: '', label: 'Semua', n: d.akun.length }].concat(peran.map(function (p) { return { v: p, label: Inti.NAMA_PERAN[p], n: hit[p] }; })), st.peran) + '<section class="kartu mt16" id="akun-isi"></section>';
        function gambar() {
          ctx.el.querySelector('#akun-isi').innerHTML = UI2.tabel({ baris: d.akun.filter(function (u) { return !st.peran || u.peran === st.peran; }), kolom: [
            { label: 'Pengguna', f: function (u) { return '<div class="sel-utama"><button type="button" class="avatar-tombol" data-a="foto" data-id="' + e(u.user_id) + '" aria-label="Foto profil ' + e(u.nama) + '" title="Ubah foto profil">' + UI2.avatar(u.nama, 'kecil', u.foto_url) + '</button><span class="tumpuk"><b>' + e(u.nama) + '</b><small>' + (u.peran === 'ortu' ? e(u.kontak || '') : '@' + e(u.username)) + '</small></span></div>'; } },
            { label: 'Peran', f: function (u) { return '<span class="tag-kecil">' + e(Inti.NAMA_PERAN[u.peran]) + '</span>'; } },
            { label: 'Terhubung', f: function (u) { return u.peran === 'pelatih' ? e(u.nama_pelatih) : u.peran === 'ortu' ? u.anak.map(function (a) { return e(a.nama) + ' <small class="redup">' + e(a.kode_akses) + '</small>'; }).join('<br>') : '—'; } },
            { label: 'Login terakhir', f: function (u) { return u.login_terakhir ? e(F.relatif(u.login_terakhir)) : '<span class="redup">belum pernah</span>'; } },
            { label: 'Status', f: function (u) { return u.terkunci ? '<span class="status habis">Terkunci</span>' : UI2.status(u.aktif === 'T' ? 'Nonaktif' : 'Aktif'); } },
            { label: '', f: function (u) { return '<div class="baris">' + (u.peran !== 'ortu' ? '<button type="button" class="btn kecil" data-a="ubah" data-id="' + e(u.user_id) + '">' + ik('pensil', 'k') + '</button>' : '') + '<button type="button" class="btn kecil" data-a="reset" data-id="' + e(u.user_id) + '">' + ik('kunci', 'k') + (u.peran === 'ortu' ? 'Reset PIN' : 'Reset sandi') + '</button></div>'; } }
          ] });
        }
        ctx.on('seg', '.seg', function (s, ev) { st.peran = ev.detail.v; gambar(); });
        ctx.aksi({
          tambah: function () { formAkun({}, d); },
          ubah: function (b) { formAkun(d.akun.filter(function (u) { return u.user_id === b.dataset.id; })[0], d); },
          foto: function (b) { var u = d.akun.filter(function (x) { return x.user_id === b.dataset.id; })[0]; App.fotoProfil(u, u.user_id === Sesi.me.user_id, function () { R.muatUlang(); }); },
          reset: function (b) { var u = d.akun.filter(function (x) { return x.user_id === b.dataset.id; })[0]; MR.UI.konfirmasi({ judul: (u.peran === 'ortu' ? 'Reset PIN ' : 'Reset sandi ') + u.nama + '?', pesan: 'Rahasia lama langsung tidak berlaku dan semua sesi akun ini berakhir.', ok: 'Reset', bahaya: true }).then(function (y) { if (y) API.T('akun.reset', { user_id: u.user_id }).then(function (r) { W.tampilRahasiaBaru(r); R.muatUlang(); }).catch(MR.UI.galat); }); }
        });
        ctx.nanti(function () { gambar(); UI2.hidupkan(ctx.el); });
      });
    }
  });
  function formAkun(u, d) {
    var baru = !u.user_id, opsiPeran = (d.bolehAdmin ? ['owner', 'admin', 'pelatih'] : ['pelatih']).map(function (p) { return { v: p, l: Inti.NAMA_PERAN[p] }; });
    var m = MR.UI.modal({ judul: baru ? 'Tambah akun' : 'Ubah akun', sub: baru ? 'Sandi sementara dibuat otomatis dan ditampilkan sekali.' : 'Mengubah peran/username/status mencabut sesi aktif akun ini.', isi: '<form class="form">' +
      UI2.fld({ k: 'nama', label: 'Nama', v: u.nama, wajib: true, l: 'l3' }) + UI2.fld({ k: 'peran', label: 'Peran', tipe: 'select', opsi: opsiPeran, v: u.peran || 'pelatih', kosong: false, l: 'l3' }) +
      UI2.fld({ k: 'username', label: 'Username', v: u.username, wajib: true, l: 'l3', attr: ' autocapitalize="off"' }) + '<div class="fld l3" data-k="coach_id"><label>Data pelatih</label><select class="inp" name="coach_id"><option value="">— Pilih —</option>' + d.pelatih.map(function (c) { return '<option value="' + e(c.coach_id) + '"' + (u.coach_id === c.coach_id ? ' selected' : '') + '>' + e(c.nama) + '</option>'; }).join('') + '</select><span class="galat"></span></div>' +
      UI2.fld({ k: 'kontak', label: 'WhatsApp', v: u.kontak, l: 'l3' }) + UI2.fld({ k: 'email', label: 'Email', tipe: 'email', v: u.email, l: 'l3' }) +
      (baru ? '' : UI2.fld({ k: 'aktif', label: 'Status', tipe: 'select', opsi: [{ v: 'Y', l: 'Aktif' }, { v: 'T', l: 'Nonaktif' }], v: u.aktif || 'Y', kosong: false })) + '</form>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan akun</button>' });
    var f = m.el.querySelector('form'), cek = function () { f.querySelector('[data-k=coach_id]').hidden = f.peran.value !== 'pelatih'; };
    f.peran.addEventListener('change', cek); cek();
    m.el.querySelector('[data-ok]').onclick = function () { var v = UI2.baca(f); v.user_id = u.user_id; MR.UI.kerja(this, function () { return API.T('akun.simpan', v); }, { form: f }).then(function (r) { m.tutup(); R.muatUlang(); if (r.sandi_awal) W.tampilRahasiaBaru({ peran: v.peran, nama: v.nama, rahasia: r.sandi_awal, kontak: v.kontak, kode_akses: [] }); else MR.UI.toast('Akun disimpan.', 'ok'); }).catch(function () { }); };
  }

  /* ================= Log audit (Owner) ================= */
  R.daftar('log', {
    judul: 'Log Audit', kerangka: 'tabel', peran: ['owner'],
    render: function (ctx) {
      var st = ctx.st; st.hal = st.hal || 1;
      return API.Q('log.list', { q: st.q || '', aksi: st.aksi || '', halaman: st.hal }).then(function (d) {
        if (ctx.basi()) return;
        var ringkas = function (v) { v = String(v || ''); return v.length > 90 ? e(v.slice(0, 90)) + '…' : e(v); };
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Log Audit</h1><p>' + F.ribuan(d.total) + ' catatan · tidak bisa diubah dari aplikasi (sheet dilindungi). Rahasia tidak pernah dicatat.</p></div></div>' +
          '<div class="kartu pad"><div class="baris bungkus" style="gap:10px"><div class="inp-ikon tumbuh" style="min-width:220px">' + ik('cari') + '<input class="inp" data-f="q" placeholder="Cari aksi, objek, nilai, atau nama…" value="' + e(st.q || '') + '"></div><select class="inp" data-f="aksi" style="width:auto"><option value="">Semua aksi</option>' + d.aksiList.map(function (a) { return '<option' + (st.aksi === a ? ' selected' : '') + '>' + e(a) + '</option>'; }).join('') + '</select></div></div>' +
          '<section class="kartu mt16">' + UI2.tabel({ baris: d.rows, kolom: [{ label: 'Waktu', f: function (r) { return '<span class="angka">' + e(F.waktu(r.waktu)) + '</span>'; } }, { label: 'Pengguna', f: function (r) { return e(r.nama); } }, { label: 'Aksi', f: function (r) { return '<span class="tag-kecil ' + (/DITOLAK|BATAL|TARIK/.test(r.aksi) ? 'wajib' : '') + '">' + e(r.aksi) + '</span>'; } }, { label: 'Objek', f: function (r) { return '<span class="kecil putus">' + e(r.objek) + '</span>'; } }, { label: 'Perubahan', f: function (r) { return '<span class="kecil putus">' + (r.nilai_lama ? '<s class="redup">' + ringkas(r.nilai_lama) + '</s> → ' : '') + ringkas(r.nilai_baru) + '</span>'; } }] }) +
          '<div class="halaman-nav"><span>Halaman ' + d.halaman + ' dari ' + Math.max(1, Math.ceil(d.total / d.per)) + '</span><div class="baris"><button type="button" class="btn kecil" data-a="hal" data-n="-1"' + (d.halaman <= 1 ? ' disabled' : '') + '>' + ik('kiri', 'k') + '</button><button type="button" class="btn kecil" data-a="hal" data-n="1"' + (d.halaman * d.per >= d.total ? ' disabled' : '') + '>' + ik('kanan', 'k') + '</button></div></div></section>';
        ctx.on('input', '[data-f=q]', MR.U.debounce(function (i) { st.q = i.value; st.hal = 1; R.tampilkan({ diam: true, bingkai: true }); }, 400));
        ctx.on('change', '[data-f=aksi]', function (s) { st.aksi = s.value; st.hal = 1; R.tampilkan({ diam: true, bingkai: true }); });
        ctx.aksi({ hal: function (b) { st.hal = Math.max(1, st.hal + Number(b.dataset.n)); R.tampilkan({ diam: true, bingkai: true }); } });
      });
    }
  });
})(window, document);
