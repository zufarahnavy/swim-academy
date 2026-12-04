/* =====================================================================
 * HALAMAN PUBLIK — Masuk (split-screen + slideshow diatur Admin), Formulir Pendaftaran (link resmi)
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var e = MR.U.e, ik = W.ik, F = W.F, R = MR.Router;

  /* ---------------- Masuk ---------------- */
  /* Slideshow: daftar gambar dari Pengaturan → Halaman Masuk (snapshot publik). Kosong = ilustrasi bawaan. */
  var SLIDE_BAWAAN = ['assets/ilustrasi/masuk-1.svg', 'assets/ilustrasi/masuk-2.svg', 'assets/ilustrasi/masuk-3.svg', 'assets/ilustrasi/masuk-4.svg'];
  function cfgMasuk() {
    var l = App.publik.login || {}, b = Inti.LOGIN_BAWAAN;
    var slides = (l.slides || []).filter(function (u) { return /^(https:\/\/|assets\/|data:image\/)/.test(String(u)); });
    return { slides: slides.length ? slides : SLIDE_BAWAAN, kustom: !!slides.length, headline: l.headline || b.headline, subjudul: l.subjudul != null ? l.subjudul : b.subjudul, durasi: Math.min(15000, Math.max(3000, Number(l.durasi) || b.durasi)) };
  }
  W.cfgMasuk = cfgMasuk;
  /* HTML panel visual (dipakai juga untuk pratinjau di Pengaturan) */
  W.heroMasuk = function (c, P) {
    return '<section class="masuk-hero" style="--durasi:' + c.durasi + 'ms" aria-label="Galeri ' + e(P.nama_app) + '">' +
      '<div class="slide-wadah">' + c.slides.map(function (u, i) { return '<figure class="slide' + (i ? '' : ' aktif') + '" data-i="' + i + '"><img src="' + e(u) + '" alt="" decoding="async"' + (i ? '' : ' fetchpriority="high"') + '></figure>'; }).join('') + '</div>' +
      '<div class="hero-lapis" aria-hidden="true"></div>' +
      '<div class="hero-isi">' +
        '<div class="hero-merek"><span class="hero-logo"><img data-logo src="' + e(MR.logo) + '" alt=""></span><span class="tumpuk"><b data-nama-app>' + e(P.nama_app) + '</b><small data-tagline>' + e(P.tagline || '') + '</small></span></div>' +
        '<div class="hero-kutip"><span class="garis-emas" aria-hidden="true"></span><h1 data-login-judul>' + e(c.headline) + '</h1>' + (c.subjudul ? '<p data-login-sub>' + e(c.subjudul) + '</p>' : '') +
          (c.slides.length > 1 ? '<div class="slide-titik" role="group" aria-label="Pilih gambar">' + c.slides.map(function (u, i) { return '<button type="button" class="' + (i ? '' : 'aktif') + '" data-slide="' + i + '" aria-label="Gambar ' + (i + 1) + ' dari ' + c.slides.length + '"><i></i></button>'; }).join('') + '</div>' : '') +
        '</div></div></section>';
  };
  /* Mesin slideshow: crossfade 1000 ms + Ken Burns (CSS); berhenti sendiri saat halaman ditinggalkan */
  W.jalankanSlide = function (hero, hidup) {
    if (!hero) return;
    var sl = MR.qsa('.slide', hero), dots = MR.qsa('.slide-titik button', hero), n = sl.length, i = 0, t = null;
    var dur = parseInt(hero.style.getPropertyValue('--durasi'), 10) || 5000;
    sl.forEach(function (f, k) { var img = f.querySelector('img'); img.addEventListener('error', function () { if (img.dataset.cadangan) return; img.dataset.cadangan = '1'; img.src = SLIDE_BAWAAN[k % SLIDE_BAWAAN.length]; }); });
    if (n < 2) return;
    function ke(j) {
      var lama = sl[i]; lama.classList.remove('aktif'); lama.classList.add('keluar'); setTimeout(function () { lama.classList.remove('keluar'); }, 1100);
      if (dots[i]) dots[i].classList.remove('aktif');
      i = (j + n) % n;
      void sl[i].offsetWidth; sl[i].classList.add('aktif');
      if (dots[i]) { void dots[i].offsetWidth; dots[i].classList.add('aktif'); }
      jadwal();
    }
    function jadwal() {
      clearTimeout(t);
      t = setTimeout(function () { if (!hidup() || !D.body.contains(hero)) return; if (D.hidden) { jadwal(); return; } ke(i + 1); }, dur);
    }
    dots.forEach(function (b) { b.addEventListener('click', function () { var j = Number(b.dataset.slide); if (j !== i) ke(j); }); });
    hero.addEventListener('keydown', function (ev) { if (ev.key === 'ArrowRight') ke(i + 1); if (ev.key === 'ArrowLeft') ke(i - 1); });
    jadwal();
  };

  R.daftar('masuk', {
    judul: 'Masuk', publik: true,
    render: function (ctx) {
      var st = ctx.st, mode = st.mode || (ctx.q.ortu ? 'ortu' : 'staf'), demo = API.mode === 'demo', P = App.publik, c = cfgMasuk();
      ctx.el.innerHTML = '<div class="masuk-wadah">' + W.heroMasuk(c, P) +
        '<section class="masuk-panel"><div class="masuk-kartu">' +
          '<div class="masuk-salam"><h2>Selamat datang kembali</h2><p class="sub">Masuk untuk melanjutkan ke ' + e(P.nama_app) + '.</p></div>' +
          '<div class="mt16">' + UI2.seg('mode', [{ v: 'staf', label: 'Staf & Pelatih', ikon: 'orang' }, { v: 'ortu', label: 'Orang Tua', ikon: 'renang' }], mode, 'lebar') + '</div>' +
          '<form class="form mt16" id="f-masuk" autocomplete="on" novalidate>' + formMasuk(mode) + '</form><div id="g-masuk"></div>' +
          (demo ? '<div class="pemisah">atau coba akun demo</div><div class="demo-akun">' + App.AKUN_DEMO.map(function (a, i) { return '<button type="button" data-a="demo" data-i="' + i + '"><span class="ubin" style="width:34px;height:34px;border-radius:10px">' + ik(a.ikon, 'k') + '</span><span class="tumpuk"><span>' + e(a.label) + '</span><small>' + e(a.sub) + '</small></span></button>'; }).join('') + '</div>' +
            '<p class="kecil redup tengah mt12">Sandi staf demo: <b>demo1234</b> · Orang tua: kode <b>SA-8829</b>, PIN <b>123456</b></p>' : '') +
          (demo ? '<div class="baris tengah mt16 kecil"><a href="#/daftar/DEMO-BARU">' + ik('formulir', 'k') + ' Lihat contoh formulir pendaftaran</a></div>' : '') +
        '</div><p class="masuk-kaki">© ' + new Date().getFullYear() + ' ' + e(P.nama_app) + (P.kontak_admin ? ' · <a target="_blank" rel="noopener" href="' + e(UI2.waLink(P.kontak_admin, 'Halo Admin, saya butuh bantuan masuk ke ' + P.nama_app + '.')) + '">Butuh bantuan?</a>' : '') + '</p></section></div>';
      ctx.on('seg', '.seg', function (s, ev) { st.mode = ev.detail.v; var f = ctx.el.querySelector('#f-masuk'); f.innerHTML = formMasuk(st.mode); f.classList.remove('pudar'); void f.offsetWidth; f.classList.add('pudar'); pasangPin(f); pasangGoogle(); });
      function pasangGoogle() {
        var w = ctx.el.querySelector('#g-masuk'); if (!w) return; w.innerHTML = '';
        if ((st.mode || mode) !== 'ortu') return;
        W.konfigGoogle().then(function (g) {
          if (!g.ortu || ctx.basi() || (st.mode || mode) !== 'ortu') return;
          w.innerHTML = '<div class="pemisah-atau">atau</div><div class="google-wadah" id="g-tombol"></div><p class="kecil redup tengah mt8">Pakai akun Google yang emailnya sama dengan email di formulir pendaftaran.</p>';
          W.tombolGoogle(w.querySelector('#g-tombol'), { client_id: g.client_id, teks: 'Masuk dengan Google', saat: function (cred) { API.T('auth.google', { credential: cred }).then(App.setelahMasuk).catch(MR.UI.galat); } });
        }).catch(function () { });
      }
      ctx.on('submit', '#f-masuk', function (f, ev) { ev.preventDefault(); kirim(f, ctx.el.querySelector('#f-masuk [type=submit]')); });
      ctx.on('click', '[data-mata]', function (b) { var i = b.parentNode.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; b.innerHTML = ik(i.type === 'password' ? 'mata' : 'mataTutup'); });
      ctx.aksi({ demo: function (b) { App.masukDemo(App.AKUN_DEMO[b.dataset.i], b); } });
      ctx.nanti(function () {
        UI2.hidupkan(ctx.el); pasangPin(ctx.el.querySelector('#f-masuk')); pasangGoogle();
        W.jalankanSlide(ctx.el.querySelector('.masuk-hero'), function () { return !ctx.basi(); });
        /* mode live: cek pengaturan terbaru dari backend di latar (bila sinkron GitHub belum selesai) */
        if (API.mode === 'live') API.panggil('pub.config', {}, { diam: true }).then(function (p) {
          if (ctx.basi() || !p || Number(p.versi) <= Number(App.publik.versi || 0)) return;
          App.terapkanPublik(p); R.tampilkan({ diam: true });
        }).catch(function () { });
      });
      function kirim(f, tombol) {
        var v = UI2.baca(f), ortu = (st.mode || mode) === 'ortu';
        if (ortu) v.pin = MR.qsa('.pin-kotak input', f).map(function (x) { return x.value; }).join('');
        MR.UI.kerja(tombol, function () { return ortu ? API.T('auth.masukOrtu', { kode: v.kode, pin: v.pin }) : API.T('auth.masuk', { username: v.username, sandi: v.sandi }); }, { form: f }).then(App.setelahMasuk).catch(function () { });
      }
    }
  });
  function formMasuk(mode) {
    if (mode === 'ortu') return UI2.fld({ k: 'kode', label: 'Kode akses anak', ph: 'Contoh: SA-8829', ikon: 'kunci', wajib: true, attr: ' autocapitalize="characters" autocomplete="username"', bantu: 'Kode dikirim Admin lewat WhatsApp setelah pendaftaran diverifikasi.' }) +
      '<div class="fld" data-k="pin"><label>PIN 6 angka <span class="wajib">*</span></label><div class="pin-kotak">' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<input inputmode="numeric" maxlength="1" pattern="[0-9]" aria-label="Digit PIN ' + (i + 1) + '" autocomplete="off">'; }).join('') + '</div><span class="galat"></span></div>' +
      '<button type="submit" class="btn primer besar lebar kilau">' + ik('panah') + 'Masuk ke Portal Orang Tua</button>';
    return UI2.fld({ k: 'username', label: 'Username', ph: 'mis. admin', ikon: 'orang', wajib: true, attr: ' autocomplete="username" autocapitalize="off"' }) +
      UI2.fld({ k: 'sandi', label: 'Sandi', tipe: 'password', ikon: 'kunci', wajib: true, attr: ' autocomplete="current-password"', ujung: '<button type="button" class="btn ikon hantu kecil ujung" data-mata aria-label="Tampilkan sandi">' + ik('mata') + '</button>' }) +
      '<button type="submit" class="btn primer besar lebar kilau">Masuk</button>';
  }
  /* Kotak PIN: pindah otomatis, tempel 6 digit sekaligus, Backspace kembali */
  function pasangPin(root) {
    var box = MR.qsa('.pin-kotak input', root || D); if (!box.length) return;
    box.forEach(function (b, i) {
      b.addEventListener('input', function () { b.value = b.value.replace(/\D/g, '').slice(-1); if (b.value && box[i + 1]) box[i + 1].focus(); });
      b.addEventListener('keydown', function (ev) { if (ev.key === 'Backspace' && !b.value && box[i - 1]) box[i - 1].focus(); if (ev.key === 'Enter') { var f = b.closest('form'); if (f) f.requestSubmit ? f.requestSubmit() : f.submit(); } });
      b.addEventListener('paste', function (ev) { var t = (ev.clipboardData || W.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6); if (!t) return; ev.preventDefault(); t.split('').forEach(function (c, j) { if (box[j]) box[j].value = c; }); (box[t.length] || box[5]).focus(); });
    });
  }
  W.pasangPin = pasangPin;
  /* Konfigurasi login Google (publik: saklar + Client ID), disimpan 5 menit */
  W.konfigGoogle = function () {
    var c = App.googleKonfig; if (c && Date.now() - c.t < 300000) return Promise.resolve(c.d);
    return API.panggil('pub.google', {}, { diam: true }).then(function (d) { App.googleKonfig = { t: Date.now(), d: d }; return d; });
  };
  /* Ambil email dari ID token Google (hanya untuk tampilan; server tetap memverifikasi) */
  W.emailDariKredensial = function (cred) {
    if (/^demo:/.test(cred)) return { email: cred.slice(5), nama: '' };
    try { var b = cred.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; var o = JSON.parse(decodeURIComponent(escape(atob(b)))); return { email: o.email || '', nama: o.name || '' }; } catch (er) { return { email: '', nama: '' }; }
  };

  /* ---------------- Formulir pendaftaran (v1.3: wilayah, tier kolam, tipe air, bayar per peserta) ---------------- */
  var KELOMPOK_PAKET = ['wilayah', 'paket', 'kolam', 'jam'], DILEWATI = { bukti: 1 }, KESEHATAN = ['riwayat_penyakit', 'takut_air', 'alergi_dingin', 'pernah_les'];
  R.daftar('daftar', {
    judul: 'Formulir Pendaftaran', publik: true,
    render: function (ctx) {
      var token = ctx.arg[0] || '', sesi = ctx.st.perpanjang && ctx.st.perpanjang.token === token ? ctx.st.perpanjang : null;
      return API.panggil('pub.formDaftar', sesi ? { token: token, tiket: sesi.tiket, enr_id: sesi.enr_id } : { token: token }).then(function (d) {
        if (ctx.basi()) return;
        if (d.perlu_identitas) { gerbangPerpanjangan(ctx, token, d); return; }
        var st = { paket: null, tambahan: [], katManual: false, bayar: { mode: 'semua', rekening_id: '', bukti: null, rincian: [] }, google: null };
        var skema = d.form.skema, P = d.identitas, perpanjang = d.tipe === 'perpanjangan', pre = d.prefill || {};
        var wilayah = d.wilayah || [], satuWilayah = wilayah.length <= 1, rek = (d.rekening.list && d.rekening.list.length) ? d.rekening.list : (d.rekening.no_rekening ? [{ id: '', nama: d.rekening.bank, nomor: d.rekening.no_rekening, atas_nama: d.rekening.atas_nama, jenis: 'Bank' }] : []);
        if (satuWilayah && wilayah[0] && !pre.wilayah) pre.wilayah = wilayah[0].wilayah_id;
        if (rek.length === 1) st.bayar.rekening_id = rek[0].id;
        var idxPaket = skema.findIndex(function (f) { return f.kunci === 'paket'; });
        var grupData = [], grupSehat = [], grupPaket = [], grupTambah = [], blok = {};
        skema.forEach(function (f, i) {
          if (f.tetap) { blok[f.tipe] = f; return; }
          if (DILEWATI[f.kunci]) { blok.bukti = f; return; }
          if (KELOMPOK_PAKET.indexOf(f.kunci) >= 0) grupPaket.push(f); else if (KESEHATAN.indexOf(f.kunci) >= 0) grupSehat.push(f); else if (i < idxPaket || f.inti) grupData.push(f); else grupTambah.push(f);
        });
        var paketPeta = {}, kolamPeta = {}; d.paket.forEach(function (p) { paketPeta[p.paket_id] = p; }); d.kolam.forEach(function (k) { kolamPeta[k.kolam_id] = k; });
        var nomorSeksi = 0; function no() { return ++nomorSeksi; }
        ctx.el.innerHTML = '<div class="publik-atas"><span class="sb-logo" style="width:36px;height:36px">' + (P.logo ? '<img src="' + e(P.logo) + '" alt="">' : '<img src="assets/logo.svg" alt="">') + '</span><div class="tumpuk tumbuh"><b style="font:700 15px var(--f-judul)">' + e(P.nama_app) + '</b><small class="redup satu-baris">' + e(P.tagline || '') + '</small></div>' +
          (P.kontak_admin ? '<a class="btn kecil wa" target="_blank" rel="noopener" href="' + UI2.waLink(P.kontak_admin, 'Halo Admin ' + P.nama_app + ', saya ingin bertanya tentang pendaftaran.') + '">' + ik('wa') + '<span class="sembunyi-hp">Tanya Admin</span></a>' : '') + '</div>' +
          '<div class="publik-isi">' +
          '<div class="banner masuk" style="margin-bottom:20px">' + bannerOmbak() + '<span class="label-atas">' + ik(perpanjang ? 'segar' : 'formulir', 'k') + (perpanjang ? 'Perpanjangan paket' : 'Pendaftaran siswa baru') + '</span><h1>' + (perpanjang ? 'Perpanjang paket latihan ' + e(pre.nama || '') : 'Formulir pendaftaran latihan renang') + '</h1><p>Isi data dengan benar. Paket aktif setelah pembayaran lunas diverifikasi Admin; kode akses portal orang tua dikirim lewat WhatsApp. ' + (d.abadi ? 'Link resmi ini tetap berlaku.' : 'Link berlaku sampai ' + e(F.waktu(d.kedaluwarsa)) + ' WIB.') + (sesi ? ' <a href="#" data-a="gantiPaket" style="color:inherit;text-decoration:underline">Ganti paket</a>' : '') + '</p></div>' +
          (d.google && d.google.form && !perpanjang ? '<div class="kartu pad masuk baris bungkus" style="gap:12px;margin-bottom:16px"><span class="ubin biru">' + ik('google') + '</span><div class="tumpuk tumbuh" style="min-width:200px"><b class="kecil">Isi lebih cepat dengan akun Google</b><span class="kecil redup" id="g-status">Email Google Anda dipakai untuk masuk portal orang tua nanti.</span></div><div id="g-form" style="min-width:220px"></div></div>' : '') +
          '<form id="f-daftar" novalidate><div class="publik-grid"><div class="tumpuk" style="gap:16px">' +
            kartuSeksi(no(), 'Data peserta', 'Data utama siswa dan orang tua/wali.', '<div class="form">' + grupData.map(function (f) { return fieldPublik(f, pre, d); }).join('') + '</div>', 'masuk') +
            (grupSehat.length ? kartuSeksi(no(), 'Kesehatan & pengalaman', 'Membantu pelatih menyiapkan latihan yang aman.', '<div class="form">' + grupSehat.map(function (f) { return fieldPublik(f, pre, d); }).join('') + '</div>', 'masuk-2') : '') +
            kartuSeksi(no(), 'Wilayah, paket & lokasi', 'Pilih wilayah, paket latihan, lalu kolam (atau Home Visit) dan waktu.', '<div class="form">' + grupPaket.map(function (f) {
              if (f.kunci === 'paket') return '<div id="pilih-paket" class="l6" style="grid-column:1/-1"></div>';
              if (f.kunci === 'wilayah') return satuWilayah ? '<input type="hidden" name="wilayah" value="' + e(pre.wilayah || '') + '">' : fieldPublik(f, pre, d);
              return fieldPublik(f, pre, d);
            }).join('') + '</div><div id="info-kolam" class="mt8"></div><div id="peserta-tambahan" class="mt16"></div>', 'masuk-2') +
            (grupTambah.length ? kartuSeksi(no(), 'Informasi tambahan', 'Membantu pelatih menyiapkan latihan.', '<div class="form">' + grupTambah.map(function (f) { return fieldPublik(f, pre, d); }).join('') + '</div>', 'masuk-3') : '') +
            kartuSeksi(no(), 'Pembayaran', 'Wajib lunas sebelum latihan dimulai. Transfer ke salah satu rekening resmi, lalu unggah buktinya.',
              (blok.blok_rekening ? '<div class="blok-tetap"><span class="kunci-label">' + ik('gembok', 'k') + 'Rekening & e-wallet resmi</span><div class="daftar-rek">' + rek.map(function (r) {
                return '<div class="rek-item"><span class="ubin ' + (r.jenis === 'E-Wallet' ? 'hijau' : 'biru') + '">' + ik(r.jenis === 'E-Wallet' ? 'dompet' : 'gedung') + '</span><div class="tumpuk tumbuh" style="min-width:0"><span class="kecil redup">' + e(r.jenis) + ' · ' + e(r.nama) + '</span><span class="rek-nomor">' + e(r.nomor) + '</span><span class="kecil">a.n. <b>' + e(r.atas_nama) + '</b></span></div><button type="button" class="btn kecil lembut" data-a="salinRek" data-no="' + e(r.nomor) + '">' + ik('salin', 'k') + 'Salin</button></div>';
              }).join('') + '</div><p class="kecil redup mt8">Rekening hanya diubah oleh Owner. Waspada penipuan — jangan transfer ke rekening lain.</p></div>' : '') +
              (blok.bukti ? '<div id="blok-bayar" class="mt16"></div>' : ''), 'masuk-3') +
            (blok.blok_persetujuan ? kartuSeksi(no(), 'Persetujuan', 'Wajib dicentang sebelum mengirim.', '<div class="fld" data-k="_persetujuan"><label class="cek"><input type="checkbox" name="setuju"><span>' + e(d.teks_persetujuan) + '</span></label><span class="galat"></span></div>', 'masuk-4') : '') +
          '</div><aside class="publik-samping"><div class="kartu pad">' +
            '<div class="baris"><span class="ubin">' + ik('struk') + '</span><div class="tumpuk"><b>Ringkasan biaya</b><span class="kecil redup">Dihitung otomatis dari harga resmi</span></div></div>' +
            '<div id="ringkas-biaya" class="mt16"></div>' +
            '<button type="submit" class="btn primer besar lebar mt16">' + ik('kirim') + 'Kirim pendaftaran</button>' +
            '<p class="kecil redup tengah mt8">Data Anda dikirim terenkripsi (HTTPS) dan hanya dapat dilihat Admin.</p></div>' +
            (P.kontak_admin ? '<a class="kartu pad item-klik baris" target="_blank" rel="noopener" style="color:inherit" href="' + UI2.waLink(P.kontak_admin, 'Halo Admin, saya butuh bantuan mengisi formulir pendaftaran.') + '"><span class="ubin hijau">' + ik('wa') + '</span><span class="tumpuk tumbuh"><b>Butuh bantuan?</b><span class="kecil redup">Chat Admin lewat WhatsApp</span></span>' + ik('kanan') + '</a>' : '') +
          '</aside></div></form></div>';

        var form = ctx.el.querySelector('#f-daftar');
        function nilai(k) { var x = form.querySelector('[name="' + k + '"]'); return x ? (x.type === 'radio' ? (form.querySelector('[name="' + k + '"]:checked') || {}).value : x.value) : ''; }
        function namaPeserta() { return [nilai('nama') || 'Peserta 1'].concat(st.tambahan.filter(function (t) { return t.nama; }).map(function (t) { return t.nama; })); }
        function kolamValid(k, p, w) { if (!k) return false; if (w && k.wilayah_id && k.wilayah_id !== w) return false; if (p && p.lokasi === 'Home Visit') return k.tipe_lokasi === 'Home Visit' || !d.kolam.some(function (z) { return z.tipe_lokasi === 'Home Visit' && (!w || z.wilayah_id === w); }); return k.tipe_lokasi !== 'Home Visit'; }
        /* Paket: dikelompokkan Kolam / Home Visit; harga mengikuti wilayah & tier kolam terpilih */
        function gambarPaket() {
          var w = nilai('wilayah') || pre.wilayah || '', k = kolamPeta[nilai('kolam')], pil = nilai('paket') || (st.paket && st.paket.paket_id) || pre.paket, grup = {};
          d.paket.forEach(function (p) { if (UI2.rentangHarga(d.harga, p.paket_id, w) || !d.harga.length) (grup[p.lokasi] = grup[p.lokasi] || []).push(p); });
          var el = ctx.el.querySelector('#pilih-paket'); if (!el) return;
          var f = skema.filter(function (x) { return x.kunci === 'paket'; })[0] || { label: 'Paket latihan' };
          el.innerHTML = '<div class="fld" data-k="paket"><label>' + e(f.label) + ' <span class="wajib">*</span></label>' + (!w && !satuWilayah ? '<div class="info-aturan">' + ik('info') + '<span>Pilih wilayah dulu untuk melihat paket & harga.</span></div>' : Object.keys(grup).map(function (lok) {
            return '<div class="kecil tebal redup" style="margin:6px 0 2px;display:flex;gap:6px;align-items:center">' + ik(lok === 'Home Visit' ? 'rumah' : 'renang', 'k') + e(lok === 'Home Visit' ? 'Home Visit — pelatih datang ke rumah' : 'Di kolam mitra') + '</div><div class="pilihan-kartu" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">' + grup[lok].map(function (p) {
              var kk = k && kolamValid(k, p, w) ? k : null, t = kk ? UI2.tagihan(d.harga, p, kk, 1) : null, rg = UI2.rentangHarga(d.harga, p.paket_id, w);
              var hargaTxt = t && t.ada ? F.rp(t.harga) + (t.mode === 'per_peserta' ? '<small class="redup"> /orang</small>' : '') : rg ? (rg.min === rg.maks ? F.rp(rg.min) : F.rp(rg.min) + ' – ' + F.rp(rg.maks)) + (rg.per ? '<small class="redup"> /orang</small>' : '') : '—';
              return '<label class="pilih dengan-gambar' + (pil === p.paket_id ? ' aktif' : '') + '"><input type="radio" name="paket" value="' + e(p.paket_id) + '"' + (pil === p.paket_id ? ' checked' : '') + '><img src="' + UI2.gambarPaket(p.kategori) + '" alt="" loading="lazy"><span class="tumpuk" style="gap:4px;min-width:0"><span>' + UI2.lencana(p.kategori) + '</span><b>' + e(p.nama) + '</b><span class="kecil redup">' + p.jumlah_sesi + ' pertemuan · ' + p.durasi_menit + ' menit' + (p.maks_peserta > 1 ? ' · hingga ' + p.maks_peserta + ' peserta' : '') + (p.masa_berlaku_hari ? ' · berlaku ' + p.masa_berlaku_hari + ' hari' : '') + '</span><b class="teks-merek angka">' + hargaTxt + '</b></span></label>';
            }).join('') + '</div>';
          }).join('')) + '<span class="galat"></span></div>';
        }
        function isiKolam() {
          var sel = form.querySelector('[name=kolam]'); if (!sel) return;
          var w = nilai('wilayah'), p = paketPeta[nilai('paket')], v = sel.value, list = d.kolam.filter(function (k) { return (!w || !k.wilayah_id || k.wilayah_id === w) && (!p || kolamValid(k, p, w)); });
          sel.innerHTML = '<option value="">' + (p ? (p.lokasi === 'Home Visit' ? '— Pilih Home Visit —' : '— Pilih kolam —') : '— Pilih paket dulu —') + '</option>' + list.map(function (k) { return '<option value="' + e(k.kolam_id) + '">' + e(k.nama) + (k.tipe_air ? ' · ' + e(k.tipe_air) : '') + '</option>'; }).join('');
          if (list.some(function (k) { return k.kolam_id === v; })) sel.value = v; else if (list.length === 1 && p && p.lokasi === 'Home Visit') sel.value = list[0].kolam_id; else if (pre.kolam && list.some(function (k) { return k.kolam_id === pre.kolam; }) && !st.kolamDiubah) sel.value = pre.kolam;
          var k = kolamPeta[sel.value], info = ctx.el.querySelector('#info-kolam');
          info.innerHTML = k && k.tipe_lokasi !== 'Home Visit' ? '<div class="info-aturan">' + ik('renang') + '<span><b>' + e(k.nama) + '</b>' + (k.tipe_air ? ' · ' + e(k.tipe_air) : '') + '</span></div>' : (k ? '<div class="info-aturan">' + ik('rumah') + '<span>Pelatih datang ke alamat Anda. Tulis alamat/area di kolom waktu atau catatan.</span></div>' : '');
        }
        function hitung(tanpaPeserta) {
          var p = paketPeta[nilai('paket')], k = kolamPeta[nilai('kolam')], n = 1 + st.tambahan.filter(function (t) { return t.nama; }).length, el = ctx.el.querySelector('#ringkas-biaya');
          st.paket = p;
          if (!p) { el.innerHTML = '<div class="info-aturan">' + ik('info') + '<span>Pilih paket latihan untuk melihat total tagihan.</span></div>'; st.tg = null; if (!tanpaPeserta) gambarTambahan(); gambarBayar(); return; }
          if (!k) { var rg = UI2.rentangHarga(d.harga, p.paket_id, nilai('wilayah')); el.innerHTML = '<div class="baris ujung kecil"><span>' + UI2.lencana(p.kategori) + '</span><span class="redup">' + p.jumlah_sesi + ' pertemuan</span></div><b class="mt8" style="display:block">' + e(p.nama) + '</b><div class="info-aturan mt12">' + ik('info') + '<span>Pilih ' + (p.lokasi === 'Home Visit' ? 'Home Visit' : 'kolam') + ' untuk melihat harga pasti' + (rg ? ' (' + F.rp(rg.min) + (rg.min !== rg.maks ? ' – ' + F.rp(rg.maks) : '') + (rg.per ? ' /orang' : '') + ')' : '') + '.</span></div>'; st.tg = null; if (!tanpaPeserta) gambarTambahan(); gambarBayar(); return; }
          var t = st.tg = UI2.tagihan(d.harga, p, k, n);
          el.innerHTML = '<div class="baris ujung kecil"><span>' + UI2.lencana(p.kategori) + '</span><span class="redup">' + p.jumlah_sesi + ' pertemuan · ' + p.durasi_menit + ' mnt</span></div><b class="mt8" style="display:block">' + e(p.nama) + '</b><div class="kecil redup">' + e(k.nama) + (k.tipe_air ? ' · ' + e(k.tipe_air) : '') + '</div>' +
            (!t.ada ? '<div class="info-aturan mt12">' + ik('info') + '<span>Harga paket ini belum diatur untuk lokasi tersebut. Hubungi Admin.</span></div>' :
            (t.mode === 'per_peserta' ? '<div class="baris ujung kecil mt12"><span class="redup">' + n + ' peserta × ' + F.rp(t.harga) + '</span><b class="angka">' + F.rp(t.total) + '</b></div>'
              : '<div class="baris ujung kecil mt12"><span class="redup">Harga paket' + (t.mode === 'total' && n > 1 ? ' (total, ' + n + ' peserta)' : '') + '</span><b class="angka">' + F.rp(t.harga) + '</b></div>' + (t.mode === 'lama' && t.total > t.harga ? '<div class="baris ujung kecil mt8"><span class="redup">Peserta tambahan</span><b class="angka">' + F.rp(t.total - t.harga) + '</b></div>' : '')) +
            (p.masa_berlaku_hari ? '<div class="baris ujung kecil mt8"><span class="redup">Masa berlaku</span><b>' + p.masa_berlaku_hari + ' hari (' + Math.round(p.masa_berlaku_hari / 7) + ' minggu)</b></div>' : '') +
            '<div class="total-tagihan mt12"><div class="kecil redup">Total tagihan</div><div class="nilai angka">' + F.rp(t.total) + '</div><div class="kecil redup">Wajib lunas sebelum latihan dimulai.</div></div>');
          if (!tanpaPeserta) gambarTambahan();
          gambarBayar();
        }
        function gambarTambahan() {
          var w = ctx.el.querySelector('#peserta-tambahan'), p = st.paket, maks = p ? p.maks_peserta - 1 : 0;
          if (!p || maks < 1) { w.innerHTML = ''; st.tambahan = []; return; }
          st.tambahan = st.tambahan.slice(0, maks);
          var t = st.paket && kolamPeta[nilai('kolam')] ? UI2.tagihan(d.harga, st.paket, kolamPeta[nilai('kolam')], 1) : null;
          w.innerHTML = '<div class="baris ujung"><div class="tumpuk"><b>Peserta tambahan</b><span class="kecil redup">Paket ini untuk hingga ' + p.maks_peserta + ' peserta' + (t && t.mode === 'per_peserta' ? ' · ' + F.rp(t.harga) + ' per orang' : '') + '.</span></div>' + (st.tambahan.length < maks ? '<button type="button" class="btn kecil lembut" data-a="tambahPeserta">' + ik('plus', 'k') + 'Tambah</button>' : '') + '</div>' +
            st.tambahan.map(function (t0, i) { return '<div class="peserta-absen mt12" data-pt="' + i + '"><div class="baris ujung"><b class="kecil">Peserta ' + (i + 2) + '</b><button type="button" class="btn ikon hantu kecil" data-a="hapusPeserta" data-i="' + i + '" aria-label="Hapus">' + ik('sampah', 'k') + '</button></div><div class="form">' +
              UI2.fld({ k: 'pt_nama_' + i, label: 'Nama lengkap', v: t0.nama, l: 'l3', wajib: true }) + UI2.fld({ k: 'pt_tgl_' + i, label: 'Tanggal lahir', tipe: 'date', v: t0.tgl_lahir, l: 'l3', wajib: true, attr: ' max="' + UI2.hariIni() + '"' }) +
              UI2.fld({ k: 'pt_kat_' + i, label: 'Kategori', tipe: 'select', opsi: ['Anak', 'Dewasa'], v: t0.kategori, l: 'l3', kosong: false }) + UI2.fld({ k: 'pt_jk_' + i, label: 'Jenis kelamin', tipe: 'select', opsi: ['Laki-laki', 'Perempuan'], v: t0.jenis_kelamin, l: 'l3' }) +
              UI2.fld({ k: 'pt_takut_' + i, label: 'Takut air / trauma', tipe: 'select', opsi: Inti.TAKUT_AIR, v: t0.takut_air, l: 'l2' }) + UI2.fld({ k: 'pt_alergi_' + i, label: 'Alergi dingin', tipe: 'select', opsi: ['Tidak', 'Ya'], v: t0.alergi_dingin, l: 'l2' }) + UI2.fld({ k: 'pt_les_' + i, label: 'Pernah les', tipe: 'select', opsi: ['Tidak', 'Ya'], v: t0.pernah_les, l: 'l2' }) +
              UI2.fld({ k: 'pt_sakit_' + i, label: 'Riwayat penyakit', v: t0.riwayat_penyakit, ph: 'Tulis "Tidak ada" bila tidak ada' }) +
              '</div><div class="fld" data-k="peserta_' + i + '"><span class="galat"></span></div></div>'; }).join('');
        }
        function bacaTambahan() { st.tambahan = st.tambahan.map(function (t, i) { return { nama: nilai('pt_nama_' + i), tgl_lahir: nilai('pt_tgl_' + i), kategori: nilai('pt_kat_' + i), jenis_kelamin: nilai('pt_jk_' + i), takut_air: nilai('pt_takut_' + i), alergi_dingin: nilai('pt_alergi_' + i), pernah_les: nilai('pt_les_' + i), riwayat_penyakit: nilai('pt_sakit_' + i) }; }); }
        /* Pembayaran: sekaligus (1 bukti) atau per peserta (bukti masing-masing, boleh menyusul lewat link pelunasan) */
        function opsiRek(nama, v) { return rek.length ? '<div class="pilih-rek" role="radiogroup">' + rek.map(function (r) { return '<label class="chip' + (v === r.id ? ' aktif' : '') + '"><input type="radio" name="' + nama + '" value="' + e(r.id) + '"' + (v === r.id ? ' checked' : '') + ' hidden>' + ik(r.jenis === 'E-Wallet' ? 'dompet' : 'gedung', 'k') + e(r.nama) + '</label>'; }).join('') + '</div>' : ''; }
        function gambarBayar() {
          var el = ctx.el.querySelector('#blok-bayar'); if (!el) return;
          var by = st.bayar, ps = namaPeserta(), t = st.tg, n = ps.length;
          if (n < 2) by.mode = 'semua';
          var wajib = blok.bukti && blok.bukti.wajib;
          var h = (n > 1 ? '<div class="fld"><label>Cara membayar</label><div class="seg lebar" role="radiogroup"><label class="' + (by.mode === 'semua' ? 'aktif' : '') + '"><input type="radio" name="mode_bayar" value="semua"' + (by.mode === 'semua' ? ' checked' : '') + ' hidden>Sekaligus semua peserta</label><label class="' + (by.mode === 'per_peserta' ? 'aktif' : '') + '"><input type="radio" name="mode_bayar" value="per_peserta"' + (by.mode === 'per_peserta' ? ' checked' : '') + ' hidden>Per peserta</label></div><span class="bantu">' + (by.mode === 'per_peserta' ? 'Tiap peserta transfer sendiri. Yang belum transfer bisa menyusul lewat link pelunasan dari Admin.' : 'Satu bukti transfer untuk total tagihan.') + '</span></div>' : '');
          if (by.mode === 'semua') {
            h += '<div class="fld mt12" data-k="bayar_rek"><label>Transfer ke</label>' + opsiRek('rek_semua', by.rekening_id) + '<span class="galat"></span></div>' +
              '<div class="fld mt8" data-k="bukti"><label>' + e(blok.bukti.label) + (wajib ? ' <span class="wajib">*</span>' : '') + (t && t.ada ? ' · <b class="angka">' + F.rp(t.total) + '</b>' : '') + '</label>' + UI2.htmlUnggah('semua', blok.bukti.bantu) + '<span class="galat"></span></div>';
          } else {
            h += ps.map(function (nm, i) {
              var rc = by.rincian[i] = by.rincian[i] || { bayar: i === 0, rekening_id: rek.length === 1 ? rek[0].id : '', bukti: null };
              return '<div class="peserta-absen mt12" data-bayar="' + i + '"><div class="baris ujung"><div class="tumpuk"><b class="kecil">' + e(nm) + '</b><span class="kecil redup angka">' + (t && t.ada ? F.rp(t.per[i] || 0) : '—') + '</span></div>' + UI2.saklar('bayar_on_' + i, rc.bayar, rc.bayar ? 'Sudah transfer' : 'Menyusul') + '</div>' +
                (rc.bayar ? '<div class="fld mt8" data-k="bayar_rek_' + i + '"><label>Transfer ke</label>' + opsiRek('rek_' + i, rc.rekening_id) + '<span class="galat"></span></div><div class="fld mt8" data-k="bukti_' + i + '">' + UI2.htmlUnggah('p' + i) + '<span class="galat"></span></div>' : '<p class="kecil redup mt8">' + ik('tautan', 'k') + ' Admin akan mengirim link pelunasan untuk peserta ini.</p>') + '</div>';
            }).join('');
            if (t && t.ada) {
              var skrg = 0, nanti = 0; ps.forEach(function (nm, i) { var v = t.per[i] || 0; if (by.rincian[i] && by.rincian[i].bayar) skrg += v; else nanti += v; });
              h += '<div class="baris ujung kecil mt12 garis-atas"><span class="redup">Ditransfer sekarang</span><b class="angka">' + F.rp(skrg) + '</b></div>' + (nanti ? '<div class="baris ujung kecil mt8"><span class="redup">Menyusul (link pelunasan)</span><b class="angka">' + F.rp(nanti) + '</b></div>' : '');
            }
          }
          el.innerHTML = h;
          if (by.mode === 'semua') UI2.zonaUnggah(el.querySelector('[data-unggah=semua]'), function (b) { by.bukti = b; });
          else ps.forEach(function (nm, i) { var z = el.querySelector('[data-unggah=p' + i + ']'); if (z) UI2.zonaUnggah(z, function (b) { by.rincian[i].bukti = b; }); });
          /* berkas yang sudah dipilih tetap tampil saat bagian ini digambar ulang */
          if (by.mode === 'semua' && by.bukti) tampilBuktiAda(el.querySelector('[data-unggah=semua]'), by.bukti, function () { by.bukti = null; });
          if (by.mode === 'per_peserta') ps.forEach(function (nm, i) { var rc = by.rincian[i]; if (rc && rc.bayar && rc.bukti) tampilBuktiAda(el.querySelector('[data-unggah=p' + i + ']'), rc.bukti, function () { rc.bukti = null; }); });
        }
        function tampilBuktiAda(z, b, hapus) { if (!z) return; var pv = z.parentNode.querySelector('.pratinjau-unggah'); z.hidden = true; pv.innerHTML = '<div class="item-ikon mt8">' + (/^image/.test(b.mime) ? '<img src="' + b.url + '" alt="" style="width:52px;height:52px;object-fit:cover;border-radius:10px">' : '<span class="ubin merah">' + ik('dokumen') + '</span>') + '<div class="tumbuh"><b class="kecil satu-baris">' + e(b.nama) + '</b><div class="kecil redup">siap dikirim</div></div><button type="button" class="btn ikon hantu kecil" aria-label="Hapus">' + ik('x', 'k') + '</button></div>'; pv.querySelector('button').onclick = function () { hapus(); pv.innerHTML = ''; z.hidden = false; }; }
        if (pre.peserta_tambahan) st.tambahan = pre.peserta_tambahan.slice();
        form.addEventListener('change', function (ev) {
          var n = ev.target.name;
          if (n === 'wilayah') { st.kolamDiubah = true; gambarPaket(); isiKolam(); hitung(); }
          if (n === 'paket') { bacaTambahan(); isiKolam(); gambarPaket(); hitung(); }
          if (n === 'kolam') { st.kolamDiubah = true; gambarPaket(); isiKolam(); bacaTambahan(); hitung(); }
          if (n === 'kategori') st.katManual = true;
          if (n === 'nama') gambarBayar();
          if (n === 'tgl_lahir' && !st.katManual) { var u = Inti.util.usia(ev.target.value, UI2.hariIni()), k = form.querySelector('[name=kategori]'); if (k && u != null) k.value = u >= 15 ? 'Dewasa' : 'Anak'; }
          if (/^pt_/.test(n)) { bacaTambahan(); hitung(true); }
          if (n === 'mode_bayar') { st.bayar.mode = ev.target.value; gambarBayar(); }
          if (n === 'rek_semua') { st.bayar.rekening_id = ev.target.value; MR.qsa('[name=rek_semua]', form).forEach(function (x) { x.parentNode.classList.toggle('aktif', x.checked); }); }
          var mr = /^rek_(\d+)$/.exec(n); if (mr) { st.bayar.rincian[+mr[1]].rekening_id = ev.target.value; MR.qsa('[name="' + n + '"]', form).forEach(function (x) { x.parentNode.classList.toggle('aktif', x.checked); }); }
          var mb = /^bayar_on_(\d+)$/.exec(n); if (mb) { st.bayar.rincian[+mb[1]].bayar = ev.target.checked; gambarBayar(); }
        });
        ctx.aksi({
          salinRek: function (b) { UI2.salin(String(b.dataset.no || '').replace(/\D/g, ''), 'Nomor disalin.'); },
          tambahPeserta: function () { bacaTambahan(); st.tambahan.push({ nama: '', tgl_lahir: '', kategori: 'Anak', jenis_kelamin: '' }); hitung(); },
          hapusPeserta: function (b) { bacaTambahan(); st.tambahan.splice(Number(b.dataset.i), 1); hitung(); }
        });
        form.addEventListener('submit', function (ev) {
          ev.preventDefault(); bacaTambahan();
          var data = {}; skema.forEach(function (f) { if (f.tetap || f.tipe === 'berkas') return; data[f.kunci] = nilai(f.kunci) || ''; });
          var setuju = !!(form.querySelector('[name=setuju]') || {}).checked, tombol = form.querySelector('[type=submit]'), by = st.bayar, ps = namaPeserta();
          var lokal = {}; if (blok.blok_persetujuan && !setuju) lokal._persetujuan = 'Centang persetujuan untuk melanjutkan';
          if (by.mode === 'semua' && by.bukti && rek.length && !by.rekening_id) lokal.bayar_rek = 'Pilih rekening tujuan transfer';
          if (by.mode === 'per_peserta') ps.forEach(function (nm, i) { var rc = by.rincian[i] || {}; if (rc.bayar && !rc.bukti) lokal['bukti_' + i] = 'Unggah bukti transfer atau ubah ke "Menyusul"'; if (rc.bayar && rc.bukti && rek.length && !rc.rekening_id) lokal['bayar_rek_' + i] = 'Pilih rekening tujuan'; });
          if (Object.keys(lokal).length) { MR.UI.tandaiGalat(form, lokal); MR.UI.toast('Lengkapi isian yang ditandai.', 'warn'); return; }
          function berkas(b) { return b ? { nama: b.nama, mime: b.mime, base64: b.base64 } : null; }
          var bayar = by.mode === 'semua' ? { mode: 'semua', rekening_id: by.rekening_id, bukti: berkas(by.bukti) } : { mode: 'per_peserta', rincian: ps.map(function (nm, i) { var rc = by.rincian[i] || {}; return rc.bayar ? { rekening_id: rc.rekening_id, bukti: berkas(rc.bukti) } : {}; }) };
          var p = MR.UI.proses('Mengirim pendaftaran', ['Memeriksa isian', 'Mengunggah bukti transfer', 'Menyimpan ke sistem']);
          setTimeout(function () { p.langkah(1); }, 250); setTimeout(function () { p.langkah(2); }, 600);
          MR.UI.kerja(tombol, function () { return API.panggil('pub.kirimDaftar', { token: token, data: data, peserta_tambahan: st.tambahan.filter(function (t) { return t.nama; }), bayar: bayar, setuju: setuju, tiket: sesi ? sesi.tiket : '', enr_id: sesi ? sesi.enr_id : '', google_credential: st.google || '' }); }, { form: form })
            .then(function (r) { p.selesai(); ctx.st.perpanjang = null; setTimeout(function () { sukses(ctx, r, P, data, st.paket); }, 300); }, function () { p.gagal(); });
        });
        gambarPaket(); isiKolam();
        ctx.aksi({ gantiPaket: function (a, ev) { if (ev) ev.preventDefault(); ctx.st.perpanjang = null; R.tampilkan({ diam: true }); } });
        var gw = ctx.el.querySelector('#g-form');
        if (gw) W.tombolGoogle(gw, { client_id: d.google.client_id, teks: 'Isi dengan Google', teks_gsi: 'continue_with', saat: function (cred) {
          var info = W.emailDariKredensial(cred), f = ctx.el.querySelector('#f-daftar'); st.google = cred;
          if (f.email && info.email) { f.email.value = info.email; f.email.dispatchEvent(new Event('input', { bubbles: true })); }
          if (f.nama_ortu && info.nama && !f.nama_ortu.value) f.nama_ortu.value = info.nama;
          ctx.el.querySelector('#g-status').innerHTML = ik('cekBulat', 'k') + ' Terhubung: <b>' + e(info.email) + '</b>';
          gw.innerHTML = '';
        } });
        ctx.nanti(function () { hitung(); });
      }, function (er) {
        if (er.code !== 'LINK') throw er;
        ctx.el.innerHTML = linkMati(er.message);
      });
    }
  });
  /* Link perpanjangan umum (abadi): orang tua membuktikan identitas dulu (Kode Akses + PIN atau Google) */
  function gerbangPerpanjangan(ctx, token, d) {
    var P = d.identitas;
    ctx.el.innerHTML = '<div class="publik-atas"><span class="sb-logo" style="width:36px;height:36px"><img src="' + e(P.logo || 'assets/logo.svg') + '" alt=""></span><div class="tumpuk tumbuh"><b style="font:700 15px var(--f-judul)">' + e(P.nama_app) + '</b><small class="redup">Perpanjangan paket</small></div></div>' +
      '<div class="publik-isi" style="max-width:560px"><div class="banner masuk" style="margin-bottom:20px">' + bannerOmbak() + '<span class="label-atas">' + ik('segar', 'k') + 'Perpanjangan paket</span><h1>Perpanjang paket latihan</h1><p>Masukkan kode akses anak & PIN portal orang tua, lalu pilih paket yang ingin diperpanjang.</p></div>' +
      '<form class="kartu pad masuk-2" id="f-identitas" novalidate><div class="form">' + UI2.fld({ k: 'kode', label: 'Kode akses anak', ph: 'Contoh: SA-8829', ikon: 'kunci', wajib: true, attr: ' autocapitalize="characters"' }) +
      '<div class="fld" data-k="pin"><label>PIN 6 angka <span class="wajib">*</span></label><div class="pin-kotak">' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<input inputmode="numeric" maxlength="1" aria-label="Digit PIN ' + (i + 1) + '" autocomplete="off">'; }).join('') + '</div><span class="galat"></span></div>' +
      '<button type="submit" class="btn primer besar lebar">' + ik('panah') + 'Lanjut</button></div><div id="g-perpanjang"></div></form><div id="pilih-enr" class="mt16"></div>' +
      '<p class="kecil redup tengah mt12">Lupa kode atau PIN? ' + (P.kontak_admin ? '<a target="_blank" rel="noopener" href="' + UI2.waLink(P.kontak_admin, 'Halo Admin ' + P.nama_app + ', saya ingin memperpanjang paket tetapi lupa kode akses/PIN.') + '">Hubungi Admin</a>' : 'Hubungi Admin') + '</p></div>';
    var f = ctx.el.querySelector('#f-identitas'); W.pasangPin(f);
    function pilih(r) {
      var w = ctx.el.querySelector('#pilih-enr');
      w.innerHTML = '<div class="kartu pad masuk"><b>Halo ' + e(r.nama_ortu || '') + ', pilih paket yang diperpanjang</b><div class="daftar-ikon mt12">' + r.pilihan.map(function (x) { return '<button type="button" class="item-ikon dok-item" data-enr="' + e(x.enr_id) + '"><span class="ubin">' + ik('renang') + '</span><span class="tumpuk tumbuh" style="text-align:left"><b class="kecil">' + e(x.peserta) + '</b><span class="kecil redup">' + e(x.paket) + ' · ' + e(x.status) + (x.sisa != null ? ' · sisa ' + x.sisa + ' sesi' : '') + '</span></span>' + ik('kanan', 'k') + '</button>'; }).join('') + '</div></div>';
      w.addEventListener('click', function (ev) { var b = ev.target.closest('[data-enr]'); if (!b) return; ctx.st.perpanjang = { tiket: r.tiket, enr_id: b.dataset.enr, token: token }; R.tampilkan({ diam: true }); });
      w.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    f.addEventListener('submit', function (ev) {
      ev.preventDefault(); var v = UI2.baca(f); v.pin = MR.qsa('.pin-kotak input', f).map(function (x) { return x.value; }).join('');
      MR.UI.kerja(f.querySelector('[type=submit]'), function () { return API.panggil('pub.perpanjanganCek', { token: token, kode: v.kode, pin: v.pin }); }, { form: f }).then(pilih).catch(function () { });
    });
    if (d.google && d.google.ortu) {
      var gw = ctx.el.querySelector('#g-perpanjang'); gw.innerHTML = '<div class="pemisah-atau">atau</div><div class="google-wadah" id="g-tombol"></div>';
      W.tombolGoogle(gw.querySelector('#g-tombol'), { client_id: d.google.client_id, teks: 'Lanjut dengan Google', saat: function (cred) { API.panggil('pub.perpanjanganCek', { token: token, credential: cred }).then(pilih).catch(MR.UI.galat); } });
    }
  }
  function linkMati(pesan) { return '<div class="publik-isi" style="max-width:560px;padding-top:12vh"><div class="kartu pad tengah masuk"><div class="verif-cap tidak">' + ik('tautan') + '</div><h2 class="mt16">Link tidak berlaku</h2><p class="redup mt8">' + e(pesan) + '</p><a class="btn primer mt16" href="#/masuk">Kembali ke halaman masuk</a></div></div>'; }

  /* ---------------- Pelunasan (link dari Admin untuk peserta yang belum membayar) ---------------- */
  R.daftar('lunas', {
    judul: 'Pelunasan Pembayaran', publik: true,
    render: function (ctx) {
      var token = ctx.arg[0] || '';
      return API.panggil('pub.lunasInfo', { token: token }).then(function (d) {
        if (ctx.basi()) return;
        var P = d.identitas, st = { idx: d.rincian.filter(function (x) { return x.bisa; }).map(function (x) { return x.idx; }), rek: d.rekening.length === 1 ? d.rekening[0].id : '', bukti: null };
        ctx.el.innerHTML = '<div class="publik-atas"><span class="sb-logo" style="width:36px;height:36px"><img src="' + e(P.logo || 'assets/logo.svg') + '" alt=""></span><div class="tumpuk tumbuh"><b style="font:700 15px var(--f-judul)">' + e(P.nama_app) + '</b><small class="redup satu-baris">Pelunasan pembayaran</small></div></div>' +
          '<div class="publik-isi" style="max-width:720px"><div class="banner masuk" style="margin-bottom:20px">' + bannerOmbak() + '<span class="label-atas">' + ik('dompet', 'k') + 'Pelunasan · ' + e(d.reg_id) + '</span><h1>Lengkapi pembayaran ' + e(d.paket) + '</h1><p>' + e(d.peserta.join(' & ')) + ' · ' + e(d.kolam) + '. Paket aktif setelah semua peserta lunas. Link berlaku sampai ' + e(F.waktu(d.kedaluwarsa)) + ' WIB.</p></div>' +
          '<form id="f-lunas" class="tumpuk" style="gap:16px" novalidate>' +
            kartuSeksi(1, 'Pilih yang dibayar', 'Centang peserta yang dibayar dengan bukti transfer ini.', '<div class="fld" data-k="idx">' + d.rincian.map(function (x) {
              return '<label class="cek baris ujung baris-saklar mt8' + (x.bisa ? '' : ' redup') + '" style="align-items:center"><span class="baris" style="gap:10px"><input type="checkbox" name="idx" value="' + x.idx + '"' + (x.bisa ? ' checked' : ' disabled') + '><span class="tumpuk"><b>' + e(x.untuk) + '</b>' + (x.catatan ? '<span class="kecil teks-bahaya">Bukti sebelumnya ditolak: ' + e(x.catatan) + '</span>' : '') + '</span></span><span class="tumpuk" style="align-items:flex-end"><b class="angka">' + F.rp(x.nominal) + '</b>' + UI2.status(x.status === 'valid' ? 'Diverifikasi' : x.status === 'menunggu' ? 'Baru' : x.status === 'ditolak' ? 'Ditolak' : 'Nonaktif', { valid: 'Lunas', menunggu: 'Menunggu cek', ditolak: 'Ditolak', belum: 'Belum bayar' }[x.status]) + '</span></label>';
            }).join('') + '<span class="galat"></span></div><div class="total-tagihan mt12"><div class="kecil redup">Total transfer</div><div class="nilai angka" id="total-lunas">—</div></div>', 'masuk') +
            kartuSeksi(2, 'Transfer & bukti', 'Transfer ke salah satu rekening resmi berikut, lalu unggah buktinya.', '<div class="daftar-rek">' + d.rekening.map(function (r) {
              return '<label class="rek-item pilih-rek-item' + (st.rek === r.id ? ' aktif' : '') + '"><input type="radio" name="rek" value="' + e(r.id) + '"' + (st.rek === r.id ? ' checked' : '') + ' hidden><span class="ubin ' + (r.jenis === 'E-Wallet' ? 'hijau' : 'biru') + '">' + ik(r.jenis === 'E-Wallet' ? 'dompet' : 'gedung') + '</span><div class="tumpuk tumbuh" style="min-width:0"><span class="kecil redup">' + e(r.jenis) + ' · ' + e(r.nama) + '</span><span class="rek-nomor">' + e(r.nomor) + '</span><span class="kecil">a.n. <b>' + e(r.atas_nama) + '</b></span></div><button type="button" class="btn kecil lembut" data-a="salinRek" data-no="' + e(r.nomor) + '">' + ik('salin', 'k') + 'Salin</button></label>';
            }).join('') + '</div><div class="fld" data-k="rekening_id"><span class="galat"></span></div><div class="fld mt12" data-k="bukti"><label>Bukti transfer <span class="wajib">*</span></label>' + UI2.htmlUnggah('lunas') + '<span class="galat"></span></div>', 'masuk-2') +
            '<button type="submit" class="btn primer besar lebar">' + ik('kirim') + 'Kirim bukti pembayaran</button></form></div>';
        var form = ctx.el.querySelector('#f-lunas'), byIdx = {}; d.rincian.forEach(function (x) { byIdx[x.idx] = x; });
        function total() { var t = 0; MR.qsa('[name=idx]:checked', form).forEach(function (x) { t += byIdx[x.value].nominal; }); ctx.el.querySelector('#total-lunas').textContent = F.rp(t); }
        UI2.zonaUnggah(form.querySelector('[data-unggah=lunas]'), function (b) { st.bukti = b; });
        form.addEventListener('change', function (ev) { if (ev.target.name === 'idx') total(); if (ev.target.name === 'rek') { st.rek = ev.target.value; MR.qsa('.pilih-rek-item', form).forEach(function (l) { l.classList.toggle('aktif', !!l.querySelector('input:checked')); }); } });
        ctx.aksi({ salinRek: function (b) { UI2.salin(String(b.dataset.no || '').replace(/\D/g, ''), 'Nomor disalin.'); } });
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var idx = MR.qsa('[name=idx]:checked', form).map(function (x) { return Number(x.value); }), lokal = {};
          if (!idx.length) lokal.idx = 'Centang minimal satu peserta'; if (!st.rek) lokal.rekening_id = 'Pilih rekening tujuan'; if (!st.bukti) lokal.bukti = 'Unggah bukti transfer';
          if (Object.keys(lokal).length) { MR.UI.tandaiGalat(form, lokal); return; }
          MR.UI.kerja(form.querySelector('[type=submit]'), function () { return API.panggil('pub.lunasKirim', { token: token, idx: idx, rekening_id: st.rek, bukti: { nama: st.bukti.nama, mime: st.bukti.mime, base64: st.bukti.base64 } }); }, { form: form }).then(function (r) {
            ctx.el.querySelector('.publik-isi').innerHTML = '<div class="kartu pad tengah masuk" style="max-width:560px;margin:8vh auto 0"><div class="verif-cap sah">' + ik('cekBulat') + '</div><h2 class="mt16">Bukti terkirim!</h2><p class="redup mt8">' + e(r.pesan) + '</p>' +
              (P.kontak_admin ? '<a class="btn wa besar lebar mt16" target="_blank" rel="noopener" href="' + UI2.waLink(P.kontak_admin, 'Halo Admin ' + P.nama_app + ', saya sudah mengirim bukti pelunasan ' + d.reg_id + ' (' + d.peserta.join(' & ') + '). Mohon dicek, terima kasih.') + '">' + ik('wa') + 'Kabari Admin via WhatsApp</a>' : '') + '</div>';
            W.scrollTo(0, 0);
          }, function () { });
        });
        total();
      }, function (er) { if (er.code !== 'LINK') throw er; ctx.el.innerHTML = linkMati(er.message); });
    }
  });
  function bannerOmbak() { return '<svg class="banner-ombak" viewBox="0 0 520 150" aria-hidden="true"><g class="ombak"><path fill="rgba(255,255,255,.14)" d="M0 90c40-18 80-18 120 0s80 18 120 0 80-18 120 0 80 18 120 0 80-18 120 0 80 18 120 0v80H0z"/></g><g class="ombak b"><path fill="rgba(255,255,255,.10)" d="M0 110c40-14 80-14 120 0s80 14 120 0 80-14 120 0 80 14 120 0 80-14 120 0 80 14 120 0v60H0z"/></g></svg>'; }
  W.bannerOmbak = bannerOmbak;
  function kartuSeksi(no, judul, sub, isi, kelas) { return '<section class="kartu ' + (kelas || '') + '"><div class="kartu-kepala"><span class="langkah-no">' + no + '</span><div class="tumpuk"><h2>' + e(judul) + '</h2><p>' + e(sub) + '</p></div></div><div class="kartu-isi">' + isi + '</div></section>'; }
  function fieldPublik(f, pre, d) {
    var v = pre[f.kunci] != null ? pre[f.kunci] : '', l = /^(nama|tgl_lahir|kategori|jenis_kelamin|kontak|email|kolam|jam)$/.test(f.kunci) ? 'l3' : /^(takut_air|alergi_dingin|pernah_les)$/.test(f.kunci) ? 'l2' : '';
    var o = { k: f.kunci, label: f.label, wajib: f.wajib, bantu: f.bantu, v: v, l: l };
    if (f.tipe === 'tanggal') { o.tipe = 'date'; o.attr = ' max="' + UI2.hariIni() + '"'; }
    else if (f.tipe === 'angka') { o.tipe = 'number'; o.mode = 'numeric'; }
    else if (f.tipe === 'area') { o.tipe = 'area'; o.l = ''; }
    else if (f.tipe === 'pilihan' || (f.tipe === 'dropdown' && !f.sumber)) { o.tipe = 'select'; o.opsi = f.opsi || []; }
    else if (f.sumber === 'kolam') { o.tipe = 'select'; o.opsi = d.kolam.map(function (k) { return { v: k.kolam_id, l: k.nama + (k.tipe_air ? ' · ' + k.tipe_air : '') }; }); }
    else if (f.sumber === 'wilayah') { o.tipe = 'select'; o.opsi = (d.wilayah || []).map(function (w) { return { v: w.wilayah_id, l: w.nama }; }); o.l = 'l3'; }
    if (f.kunci === 'kontak') { o.tipe = 'tel'; o.mode = 'tel'; o.ph = '08xxxxxxxxxx'; o.attr = ' autocomplete="tel"'; }
    if (f.kunci === 'email') { o.tipe = 'email'; o.attr = ' autocomplete="email"'; }
    if (f.kunci === 'nama') o.attr = ' autocomplete="off"';
    if (f.kunci === 'jam') o.ph = 'Contoh: Sabtu 08:00';
    return UI2.fld(o);
  }
  function sukses(ctx, r, P, data, paket) {
    ctx.el.querySelector('.publik-isi').innerHTML = '<div class="kartu pad tengah masuk" style="max-width:560px;margin:8vh auto 0">' +
      '<div class="verif-cap sah">' + ik('cekBulat') + '</div><h2 class="mt16">Pendaftaran terkirim!</h2><p class="redup mt8">' + e(r.pesan) + '</p>' + (r.total ? '<p class="mt8">Total tagihan <b class="angka">' + F.rp(r.total) + '</b>' + (r.belum_bayar ? ' · <span class="teks-warn">' + r.belum_bayar + ' peserta menyusul</span>' : '') + '</p>' : '') +
      '<div class="kotak-kode mt16"><span class="kecil redup" style="font:500 12px var(--f-isi);letter-spacing:0">Nomor pendaftaran</span>' + e(r.id) + '</div>' +
      (r.invoice ? '<a class="btn primer lebar mt16" href="#/dok/' + e(r.invoice.kunci) + '">' + ik('dokumen') + 'Lihat & simpan invoice ' + e(r.invoice.nomor) + '</a><p class="kecil redup mt8">Simpan link invoice ini — status pembayarannya ikut diperbarui setelah dicek Admin.</p>' : '') +
      (P.kontak_admin ? '<a class="btn wa besar lebar mt16" target="_blank" rel="noopener" href="' + UI2.waLink(P.kontak_admin, 'Halo Admin ' + P.nama_app + ', saya sudah mengirim pendaftaran ' + r.id + ' atas nama ' + (data.nama || '') + (paket ? ' (paket ' + paket.nama + ')' : '') + '. Mohon diverifikasi, terima kasih.') + '">' + ik('wa') + 'Konfirmasi ke Admin via WhatsApp</a>' : '') +
      '<a class="btn lebar mt8" href="#/masuk">Ke halaman masuk</a></div>';
    W.scrollTo(0, 0);
  }

})(window, document);
