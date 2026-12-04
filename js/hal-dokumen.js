/* =====================================================================
 * DOKUMEN (v1.4) — Invoice tagihan & Kwitansi bukti bayar berkop Swim Academy
 *  · Penampil dokumen (Admin/Owner/orang tua) + cetak / simpan PDF / kirim WA
 *  · Halaman publik #/dok/KUNCI (link rahasia untuk orang tua) & #/cek/KODE (cek keaslian QR)
 *  · Pengaturan → Dokumen: editor tata letak & isian dengan pratinjau langsung, template Google Docs opsional
 *  · Tombol "Masuk dengan Google" (opsional) untuk orang tua / formulir
 * Renderer HTML sama persis dengan server: Inti.dokumen.html(...)
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var e = MR.U.e, ik = W.ik, F = W.F, R = MR.Router;
  function asal() { return location.href.replace(/[#?].*$/, ''); }
  W.asalSitus = asal;
  function linkDok(kunci) { return asal() + '#/dok/' + kunci; }
  W.linkDok = linkDok;

  /* iframe dokumen: tinggi mengikuti isi agar tidak ada scroll ganda */
  function pasangBingkai(wadah, html) {
    wadah.innerHTML = '<iframe class="dok-iframe" title="Pratinjau dokumen" sandbox="allow-same-origin allow-modals"></iframe>';
    var f = wadah.querySelector('iframe');
    f.addEventListener('load', function () { try { var b = f.contentDocument; f.style.height = Math.max(420, b.documentElement.scrollHeight + 4) + 'px'; } catch (er) { f.style.height = '1100px'; } });
    f.srcdoc = html;
    return f;
  }
  function cetakBingkai(f) {
    try { f.contentWindow.focus(); f.contentWindow.print(); }
    catch (er) { UI2.cetakHtml(f.srcdoc); }
  }
  W.pasangBingkaiDok = pasangBingkai;

  /* ---------- Penampil di dalam aplikasi ---------- */
  W.bukaDokumen = function (q, tombol) {
    var kerja = function () { return API.T('dokumen.lihat', Object.assign({ asal: asal() }, q), { basi: ['dokumen.'] }); };
    return (tombol ? MR.UI.kerja(tombol, kerja) : kerja()).then(function (r) { tampilkan(r); }).catch(function (er) { if (!tombol) MR.UI.galat(er); });
  };
  function tampilkan(r) {
    var dok = r.dok, staf = Sesi.peran() === 'owner' || Sesi.peran() === 'admin', link = linkDok(dok.kunci), ditarik = dok.status !== 'TERBIT';
    var teksWa = 'Halo ' + (r.nama || 'Bapak/Ibu') + ', berikut ' + dok.label.toLowerCase() + ' ' + (App.publik.nama_app || '') + ' nomor ' + dok.nomor + ':\n' + link + '\n\nDokumen bisa dicetak atau disimpan sebagai PDF dari tautan tersebut.';
    var m = MR.UI.laci({ lebar: true, judul: dok.label, sub: e(dok.nomor) + (ditarik ? ' · <span class="teks-bahaya">dibatalkan</span>' : ''), isi:
      (ditarik ? '<div class="peringatan bahaya">' + ik('xBulat') + '<div><b>Dokumen dibatalkan</b>' + e(dok.alasan || '') + '</div></div>' : '') +
      '<div class="baris bungkus dok-alat">' +
        '<button type="button" class="btn primer" data-x="cetak">' + ik('cetak', 'k') + 'Cetak / Simpan PDF</button>' +
        (r.bisa_pdf ? '<button type="button" class="btn" data-x="gdocs">' + ik('unduh', 'k') + 'PDF (template Google Docs)</button>' : '') +
        (staf && !ditarik ? '<button type="button" class="btn" data-x="salin">' + ik('tautan', 'k') + 'Salin link orang tua</button>' : '') +
        (staf && !ditarik && r.kontak ? '<a class="btn wa" target="_blank" rel="noopener" href="' + UI2.waLink(r.kontak, teksWa) + '">' + ik('wa', 'k') + 'Kirim via WA</a>' : '') +
      '</div><div class="dok-wadah mt12" id="dok-wadah"></div>',
      kaki: (staf && !ditarik && Sesi.punya('dokumen.atur') ? '<button type="button" class="btn hantu bahaya" data-x="tarik">' + ik('xBulat', 'k') + 'Batalkan dokumen</button><span class="tumbuh"></span>' : '') + '<button type="button" class="btn" data-tutup>Tutup</button>' });
    var f = pasangBingkai(m.el.querySelector('#dok-wadah'), r.html);
    m.on('click', '[data-x=cetak]', function () { cetakBingkai(f); });
    m.on('click', '[data-x=salin]', function () { UI2.salin(link, 'Link dokumen disalin — kirim ke orang tua.'); });
    m.on('click', '[data-x=gdocs]', function (b) { MR.UI.kerja(b, function () { return API.T('dokumen.pdf', { dok_id: dok.dok_id, asal: asal() }, { basi: [] }); }).then(function (x) { W.open(x.url, '_blank', 'noopener'); }).catch(function () { }); });
    m.on('click', '[data-x=tarik]', function () {
      UI2.mintaTeks({ judul: 'Batalkan ' + dok.label.toLowerCase() + '?', pesan: 'Dokumen tidak dihapus: ditandai DIBATALKAN dan cek QR menampilkan status batal. Nomor tidak dipakai ulang.', label: 'Alasan pembatalan', ok: 'Batalkan dokumen', bahaya: true }).then(function (al) {
        if (!al) return; API.T('dokumen.tarik', { dok_id: dok.dok_id, alasan: al }).then(function () { m.tutup(); MR.UI.toast('Dokumen dibatalkan.', 'ok'); R.segarkanDiam(); }).catch(MR.UI.galat);
      });
    });
  }

  /* Daftar dokumen ringkas (detail pendaftaran, portal orang tua) */
  W.daftarDokumen = function (rows, kosong) {
    if (!rows || !rows.length) return '<p class="kecil redup">' + e(kosong || 'Belum ada dokumen.') + '</p>';
    return '<div class="daftar-ikon">' + rows.map(function (x) {
      return '<button type="button" class="item-ikon dok-item" data-a="dok" data-id="' + e(x.dok_id) + '"><span class="ubin ' + (x.jenis === 'kwitansi' ? 'hijau' : 'biru') + '">' + ik(x.jenis === 'kwitansi' ? 'kwitansi' : 'dokumen') + '</span>' +
        '<span class="tumpuk tumbuh" style="min-width:0;text-align:left"><b class="kecil satu-baris">' + e(x.label) + ' · ' + e(x.nomor) + '</b><span class="kecil redup satu-baris">' + e(F.tgl(String(x.dibuat_at).slice(0, 10))) + (x.peserta ? ' · ' + e(x.peserta) : '') + '</span></span>' +
        '<span class="tumpuk" style="align-items:flex-end"><b class="nominal kecil">' + F.rp(x.nominal) + '</b>' + (x.status === 'TERBIT' ? '' : '<span class="status habis polos">Batal</span>') + '</span></button>';
    }).join('') + '</div>';
  };

  /* ---------- Halaman publik: dokumen lewat link rahasia ---------- */
  R.daftar('dok', {
    judul: 'Dokumen', publik: true,
    render: function (ctx) {
      var kunci = ctx.arg[0] || '';
      return API.panggil('pub.dokumen', { kunci: kunci, asal: asal() }).then(function (r) {
        if (ctx.basi()) return;
        var P = r.identitas || {}, dok = r.dok;
        ctx.el.innerHTML = '<div class="publik-atas"><span class="sb-logo" style="width:36px;height:36px"><img src="' + e(P.logo || 'assets/logo.svg') + '" alt=""></span><div class="tumpuk tumbuh"><b style="font:700 15px var(--f-judul)">' + e(P.nama_app) + '</b><small class="redup satu-baris">' + e(dok.label) + ' · ' + e(dok.nomor) + '</small></div>' +
          '<button type="button" class="btn primer kecil" data-a="cetak">' + ik('cetak', 'k') + '<span class="sembunyi-hp">Cetak / </span>PDF</button>' + (r.bisa_pdf ? '<button type="button" class="btn kecil" data-a="gdocs">' + ik('unduh', 'k') + 'PDF</button>' : '') + '</div>' +
          '<div class="publik-isi dok-publik">' + (dok.status !== 'TERBIT' ? '<div class="peringatan bahaya">' + ik('xBulat') + '<div><b>Dokumen ini dibatalkan</b>' + e(dok.alasan || 'Hubungi Admin untuk dokumen terbaru.') + '</div></div>' : '') +
          '<div class="dok-wadah" id="dok-wadah"></div><p class="kecil redup tengah mt12">' + ik('perisai', 'k') + ' Cek keaslian: pindai QR di dokumen atau buka <a href="#/cek/' + e(dok.kode_cek) + '">halaman cek</a>.</p>' +
          (P.kontak_admin ? '<a class="btn wa lebar mt12" target="_blank" rel="noopener" href="' + UI2.waLink(P.kontak_admin, 'Halo Admin ' + P.nama_app + ', saya ingin bertanya tentang ' + dok.label.toLowerCase() + ' ' + dok.nomor + '.') + '">' + ik('wa') + 'Tanya Admin via WhatsApp</a>' : '') + '</div>';
        var f = pasangBingkai(ctx.el.querySelector('#dok-wadah'), r.html);
        ctx.aksi({
          cetak: function () { cetakBingkai(f); },
          gdocs: function (b) { MR.UI.kerja(b, function () { return API.panggil('pub.dokumenPdf', { kunci: kunci, asal: asal() }); }).then(function (x) { W.open(x.url, '_blank', 'noopener'); }).catch(function () { }); }
        });
      }, function (er) { if (er.code !== 'LINK') throw er; ctx.el.innerHTML = halamanPesan('Link dokumen tidak berlaku', er.message, 'xBulat'); });
    }
  });

  /* ---------- Halaman publik: cek keaslian (QR) ---------- */
  R.daftar('cek', {
    judul: 'Cek keaslian dokumen', publik: true,
    render: function (ctx) {
      var kode = decodeURIComponent(ctx.arg[0] || '');
      var P = App.publik || {};
      function bingkai(isi) {
        return '<div class="publik-atas"><span class="sb-logo" style="width:36px;height:36px"><img src="' + e(P.logo || 'assets/logo.svg') + '" alt=""></span><div class="tumpuk tumbuh"><b style="font:700 15px var(--f-judul)">' + e(P.nama_app || 'Swim Academy') + '</b><small class="redup">Cek keaslian dokumen</small></div></div>' +
          '<div class="publik-isi" style="max-width:560px">' + isi + '<form class="kartu pad mt16" id="f-cek"><b class="kecil">Cek kode lain</b><div class="baris mt8"><input class="inp tumbuh" name="kode" placeholder="Contoh: AB12C-DE34F" autocomplete="off" style="text-transform:uppercase"><button type="submit" class="btn primer">' + ik('cari', 'k') + 'Cek</button></div></form></div>';
      }
      function pasangForm() { var f = ctx.el.querySelector('#f-cek'); if (f) f.addEventListener('submit', function (ev) { ev.preventDefault(); var k = f.kode.value.trim(); if (k) R.ke('cek/' + encodeURIComponent(k.toUpperCase())); }); }
      if (!kode) { ctx.el.innerHTML = bingkai('<div class="kartu pad tengah masuk"><div class="verif-cap">' + ik('qr') + '</div><h2 class="mt16">Cek keaslian invoice & kwitansi</h2><p class="redup mt8">Masukkan kode cek yang tertera di bawah QR dokumen.</p></div>'); pasangForm(); return Promise.resolve(); }
      return API.panggil('pub.cek', { kode: kode }).then(function (r) {
        if (ctx.basi()) return;
        var isi;
        if (!r.ditemukan) isi = '<div class="kartu pad tengah masuk"><div class="verif-cap palsu">' + ik('xBulat') + '</div><h2 class="mt16">Kode tidak terdaftar</h2><p class="redup mt8">' + e(r.pesan) + '</p><div class="kotak-kode mt16">' + e(kode) + '</div></div>';
        else isi = '<div class="kartu pad masuk"><div class="tengah"><div class="verif-cap ' + (r.sah ? 'sah' : 'palsu') + '">' + ik(r.sah ? 'perisai' : 'xBulat') + '</div><h2 class="mt16">' + (r.sah ? 'Dokumen asli & berlaku' : 'Dokumen sudah dibatalkan') + '</h2><p class="redup mt8">Diterbitkan oleh ' + e(r.institusi) + '</p></div>' +
          '<div class="grid g2 mt16 rincian-cek">' + [['Jenis', r.jenis], ['Nomor', r.nomor], ['Tanggal', r.tanggal], ['Atas nama', r.atas_nama], ['Nominal', r.nominal], ['Status', r.status]].map(function (x) { return '<div><div class="kecil redup">' + x[0] + '</div><b class="putus">' + e(x[1] || '-') + '</b></div>'; }).join('') + '</div>' +
          (r.alasan ? '<div class="peringatan bahaya mt12">' + ik('info') + '<div><b>Alasan pembatalan</b>' + e(r.alasan) + '</div></div>' : '') + '<p class="kecil redup mt12">Nama disamarkan untuk menjaga privasi. Cocokkan nomor & nominal dengan dokumen yang Anda terima.</p></div>';
        ctx.el.innerHTML = bingkai(isi); pasangForm();
      });
    }
  });
  function halamanPesan(judul, pesan, ikon) {
    var P = App.publik || {};
    return '<div class="publik-atas"><span class="sb-logo" style="width:36px;height:36px"><img src="' + e(P.logo || 'assets/logo.svg') + '" alt=""></span><div class="tumpuk tumbuh"><b style="font:700 15px var(--f-judul)">' + e(P.nama_app || 'Swim Academy') + '</b></div></div>' +
      '<div class="publik-isi" style="max-width:560px"><div class="kartu pad tengah masuk" style="margin-top:8vh"><div class="verif-cap palsu">' + ik(ikon || 'info') + '</div><h2 class="mt16">' + e(judul) + '</h2><p class="redup mt8">' + e(pesan) + '</p>' +
      (P.kontak_admin ? '<a class="btn wa lebar mt16" target="_blank" rel="noopener" href="' + UI2.waLink(P.kontak_admin, 'Halo Admin, saya butuh bantuan membuka dokumen.') + '">' + ik('wa') + 'Hubungi Admin</a>' : '') + '</div></div>';
  }

  /* ---------- Pengaturan → Dokumen (editor + pratinjau langsung) ---------- */
  var LABEL_TAMPIL = {
    invoice: { peserta: 'Nama peserta', kolam_jadwal: 'Kolam & jadwal', rincian_bayar: 'Sudah dibayar & sisa tagihan', rekening: 'Rekening pembayaran', status: 'Lencana status (Lunas/Belum)', jatuh_tempo: 'Tanggal jatuh tempo', terbilang: 'Total dalam huruf (terbilang)' },
    kwitansi: { terbilang: 'Uang sejumlah (terbilang)', metode: 'Metode pembayaran', paket: 'Kolam / lokasi', peserta: 'Nama peserta', cap_lunas: 'Cap "LUNAS"' }
  };
  function contohNomor(format) {
    var t = new Date(), th = String(t.getFullYear()), bl = t.getMonth();
    return String(format || '').replace(/\{TAHUN\}/g, th).replace(/\{TAHUN2\}/g, th.slice(2)).replace(/\{BULAN\}/g, ('0' + (bl + 1)).slice(-2)).replace(/\{BULAN_ROMAWI\}/g, ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][bl]).replace(/\{URUT\}/g, '0007');
  }
  W.tabDokumen = function (ctx, w, d) {
    var st = ctx.st, c = JSON.parse(JSON.stringify(d.dokumen)), idn = d.identitas || {}, demo = d.mode_env === 'demo';
    st.dsub = st.dsub || 'umum'; st.dprev = st.dprev || 'invoice';
    w.innerHTML = '<div class="dok-atur"><section class="kartu" id="dok-form-kartu"><div class="kartu-kepala"><span class="ubin">' + ik('dokumen') + '</span><div class="tumpuk tumbuh"><h2>Invoice & kwitansi</h2><p>Kop surat, tata letak, isian, nomor, dan tanda tangan. Pratinjau berubah langsung.</p></div></div>' +
      '<div class="kartu-isi">' + UI2.seg('dsub', [{ v: 'umum', label: 'Kop & TTD', ikon: 'gedung' }, { v: 'invoice', label: 'Invoice', ikon: 'dokumen' }, { v: 'kwitansi', label: 'Kwitansi', ikon: 'kwitansi' }], st.dsub, 'lebar') + '<form class="form mt16" id="f-dok" novalidate></form></div>' +
      '<div class="kartu-kaki baris bungkus"><button type="button" class="btn hantu" data-x="bawaan">' + ik('segar', 'k') + 'Kembalikan bawaan</button><span class="tumbuh"></span><button type="button" class="btn primer" data-x="simpan">' + ik('cek', 'k') + 'Simpan pengaturan dokumen</button></div></section>' +
      '<aside class="lengket dok-pratinjau"><div class="kartu"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Pratinjau</h2><p>Data contoh · ditandai CONTOH</p></div>' + UI2.seg('dprev', [{ v: 'invoice', label: 'Invoice' }, { v: 'kwitansi', label: 'Kwitansi' }], st.dprev) + '</div><div class="kartu-isi"><div class="dok-wadah kecil-pratinjau" id="dok-prev"></div>' +
      '<button type="button" class="btn lebar mt12" data-x="cetakContoh">' + ik('cetak', 'k') + 'Cetak contoh</button></div></div></aside></div>';
    var form = w.querySelector('#f-dok'), bingkai = null;
    function saklar(k, on, label, bantu) { return '<div class="fld l3"><div class="baris ujung baris-saklar" style="gap:10px"><span class="tumpuk" style="min-width:0"><b class="kecil">' + e(label) + '</b>' + (bantu ? '<span class="kecil redup">' + e(bantu) + '</span>' : '') + '</span>' + UI2.saklar(k, on, '', false) + '</div></div>'; }
    function unggahGambar(k, label, url) {
      return '<div class="fld l3" data-k="' + k + '"><label>' + e(label) + '</label><div class="baris" style="gap:8px"><span class="dok-gbr">' + (url ? '<img src="' + e(url) + '" alt="">' : ik('gambar', 'k')) + '</span>' +
        '<label class="btn kecil">' + ik('unggah', 'k') + 'Unggah PNG<input type="file" accept="image/png,image/jpeg" data-gbr="' + (k === 'ttd_gambar' ? 'ttd' : 'stempel') + '" hidden></label>' + (url ? '<button type="button" class="btn kecil hantu" data-hapus="' + k + '">Hapus</button>' : '') + '</div><span class="galat"></span></div>';
    }
    function gambarForm() {
      var u = c.umum, j = st.dsub, x = c[j], h = '';
      if (j === 'umum') {
        h = '<div class="fld"><b class="kecil">Kop surat</b><span class="kecil redup">Kolom kosong otomatis memakai Pengaturan → Identitas.</span></div>' +
          saklar('kop_logo', u.kop_logo !== false, 'Tampilkan logo', idn.logo ? 'Logo dari Identitas aplikasi' : 'Unggah logo di tab Identitas') +
          '<div class="fld l3"><label>Posisi kop</label>' + UI2.seg('kop_posisi', [{ v: 'kiri', label: 'Logo kiri' }, { v: 'tengah', label: 'Tengah' }], u.kop_posisi || 'kiri', 'lebar') + '</div>' +
          UI2.fld({ k: 'kop_nama', label: 'Nama di kop', v: u.kop_nama, ph: idn.nama_app || 'Swim Academy', l: 'l3' }) + UI2.fld({ k: 'kop_sub', label: 'Sub judul', v: u.kop_sub, ph: idn.tagline || '', l: 'l3' }) +
          UI2.fld({ k: 'kop_alamat', label: 'Alamat', v: u.kop_alamat, ph: idn.alamat || 'Alamat lengkap', l: 'l3' }) + UI2.fld({ k: 'kop_kontak', label: 'Kontak (WA · email · situs)', v: u.kop_kontak, ph: idn.kontak_admin ? 'WA ' + idn.kontak_admin : 'WA 08xx · email', l: 'l3' }) +
          '<div class="fld"><b class="kecil">Gaya</b></div>' +
          '<div class="fld l2" data-k="warna"><label>Warna utama</label><div class="baris" style="gap:8px"><input type="color" name="warna_pilih" value="' + e(u.warna) + '" style="width:44px;height:var(--tinggi-input);padding:2px;border-radius:10px;border:1px solid var(--garis)"><input class="inp" name="warna" value="' + e(u.warna) + '" maxlength="7" style="font-family:var(--f-mono, monospace)"></div><span class="galat"></span></div>' +
          UI2.fld({ k: 'garis', label: 'Garis bawah kop', tipe: 'select', opsi: [{ v: 'ganda', l: 'Ganda' }, { v: 'tunggal', l: 'Tunggal' }, { v: 'tebal', l: 'Tebal' }, { v: 'tanpa', l: 'Tanpa garis' }], v: u.garis, kosong: false, l: 'l2' }) +
          UI2.fld({ k: 'huruf', label: 'Jenis huruf', tipe: 'select', opsi: [{ v: 'sans', l: 'Sans (Arial)' }, { v: 'serif', l: 'Serif (Georgia/Times)' }], v: u.huruf, kosong: false, l: 'l2' }) +
          UI2.fld({ k: 'kertas', label: 'Ukuran kertas', tipe: 'select', opsi: [{ v: 'A4', l: 'A4' }, { v: 'A5', l: 'A5 (setengah A4)' }], v: u.kertas, kosong: false, l: 'l2' }) +
          '<div class="fld"><b class="kecil">Tanda tangan & keaslian</b></div>' +
          UI2.fld({ k: 'ttd_kota', label: 'Kota', v: u.ttd_kota, l: 'l2', ph: 'Bandung' }) + UI2.fld({ k: 'ttd_jabatan', label: 'Jabatan', v: u.ttd_jabatan, l: 'l2' }) + UI2.fld({ k: 'ttd_nama', label: 'Nama penanda tangan', v: u.ttd_nama, l: 'l2', ph: 'kosong = nama di kop' }) +
          unggahGambar('ttd_gambar', 'Gambar tanda tangan', u.ttd_gambar) + unggahGambar('stempel_gambar', 'Gambar stempel', u.stempel_gambar) +
          saklar('qr', u.qr !== false, 'QR cek keaslian', 'Orang lain bisa memastikan dokumen asli dari sistem') +
          UI2.fld({ k: 'catatan_kaki', label: 'Catatan kaki', tipe: 'area', baris: 2, v: u.catatan_kaki });
      } else {
        var tampil = LABEL_TAMPIL[j];
        h = '<div class="fld"><label>Sumber tampilan</label>' + UI2.seg(j + '_mode', [{ v: 'bawaan', label: 'Editor bawaan', ikon: 'tataletak' }, { v: 'gdocs', label: 'Template Google Docs', ikon: 'dokumen' }], x.mode || 'bawaan', 'lebar') + '<span class="galat" data-g="' + j + '_mode"></span></div>' +
          UI2.fld({ k: j + '_judul', label: 'Judul dokumen', v: x.judul, l: 'l2' }) +
          UI2.fld({ k: j + '_format_nomor', label: 'Format nomor', v: x.format_nomor, l: 'l3', bantu: 'Token: {TAHUN} {TAHUN2} {BULAN} {BULAN_ROMAWI} {URUT} · contoh: ' + contohNomor(x.format_nomor) }) +
          (j === 'invoice' ? UI2.fld({ k: 'invoice_jatuh_tempo_hari', label: 'Jatuh tempo (hari)', tipe: 'number', v: x.jatuh_tempo_hari, l: 'l1', attr: ' min="0" max="30"' }) : '<div class="fld l1"></div>') +
          '<div class="fld"><label>Tata letak</label><div class="pilih-tata">' + [['klasik', 'Klasik', 'Kop bergaris, judul di tengah'], ['modern', 'Modern', 'Pita warna, judul di kop'], ['ringkas', 'Ringkas', 'Padat, cocok A5 / struk']].map(function (t) { return '<label class="tata-item' + ((x.tata_letak || 'klasik') === t[0] ? ' aktif' : '') + '"><input type="radio" name="' + j + '_tata_letak" value="' + t[0] + '"' + ((x.tata_letak || 'klasik') === t[0] ? ' checked' : '') + ' hidden><span class="tata-mini ' + t[0] + '"><i></i><i></i><i></i></span><b class="kecil">' + t[1] + '</b><span class="kecil redup">' + t[2] + '</span></label>'; }).join('') + '</div></div>' +
          '<div class="fld"><b class="kecil">Isian yang ditampilkan</b></div>' + Object.keys(tampil).map(function (k) { return saklar(j + '_tampil_' + k, (x.tampil || {})[k] !== undefined ? !!x.tampil[k] : !!Inti.dokumen.BAWAAN[j].tampil[k], tampil[k]); }).join('') +
          UI2.fld({ k: j + '_catatan', label: 'Catatan di dokumen', tipe: 'area', baris: 3, v: x.catatan }) +
          '<div class="fld"><div class="kartu pad gdocs-kotak"><div class="baris" style="gap:10px"><span class="ubin hijau">' + ik('dokumen') + '</span><div class="tumpuk tumbuh"><b class="kecil">Template Google Docs (opsional)</b><span class="kecil redup">Desain sendiri di Google Docs dengan placeholder {{KUNCI}}. Sistem mengisi salinannya lalu membuat PDF.</span></div></div>' +
            (x.gdocs_id ? '<div class="baris bungkus mt12" style="gap:6px"><a class="btn kecil" href="' + e(x.gdocs_url) + '" target="_blank" rel="noopener">' + ik('tautan', 'k') + 'Buka template</a><button type="button" class="btn kecil" data-x="pindaiUlang">' + ik('segar', 'k') + 'Pindai ulang</button><button type="button" class="btn kecil hantu bahaya" data-x="lepas">Lepas template</button></div>' +
              '<div class="mt8 kecil">Placeholder terbaca: ' + ((x.gdocs_kunci || []).map(function (k) { return '<span class="tag-kecil">' + e(k) + '</span>'; }).join(' ') || '—') + '</div>' : '') +
            '<div class="baris mt12" style="gap:8px"><input class="inp tumbuh" name="gdocs_url" placeholder="Tempel URL Google Docs template…" value=""><button type="button" class="btn kecil primer" data-x="pindai">' + ik('cari', 'k') + 'Pindai</button></div>' +
            (demo ? '<p class="kecil teks-warn mt8">' + ik('info', 'k') + ' Mode demo: pemindaian & PDF Google Docs hanya berjalan di server Apps Script.</p>' : '') +
            '<details class="mt12"><summary class="kecil"><b>Daftar placeholder yang bisa dipakai</b></summary><div class="ph-daftar mt8">' + (d.kunci_dokumen.umum.concat(d.kunci_dokumen[j])).map(function (p) { return '<div class="ph-item"><code>{{' + e(p[0]) + '}}</code><span class="kecil redup">' + e(p[1]) + '</span></div>'; }).join('') +
            '<p class="kecil redup mt8">Pengubah: <code>{{TOTAL|terbilang:rupiah}}</code> · <code>{{KEPADA|kapital}}</code> · <code>{{CATATAN|bawaan:-}}</code>. Baris rincian: tulis <code>{{#ITEM}}</code> di satu baris tabel beserta <code>{{ITEM.URAIAN}}</code>, <code>{{ITEM.JUMLAH}}</code> — baris digandakan otomatis. Gambar (LOGO, QR, TTD, STEMPEL) taruh sendirian di satu paragraf.</p></div></details></div></div>';
      }
      form.innerHTML = h;
      UI2.hidupkanSeg(form);
    }
    function baca() {
      var v = UI2.baca(form), j = st.dsub;
      if (j === 'umum') {
        var u = c.umum;
        ['kop_nama', 'kop_sub', 'kop_alamat', 'kop_kontak', 'garis', 'huruf', 'kertas', 'ttd_kota', 'ttd_nama', 'ttd_jabatan', 'catatan_kaki', 'warna'].forEach(function (k) { if (v[k] !== undefined) u[k] = v[k]; });
        u.kop_logo = !!v.kop_logo; u.qr = !!v.qr;
      } else {
        var x = c[j];
        x.judul = v[j + '_judul']; x.format_nomor = v[j + '_format_nomor']; x.catatan = v[j + '_catatan'];
        if (j === 'invoice') x.jatuh_tempo_hari = Number(v.invoice_jatuh_tempo_hari) || 0;
        var tl = form.querySelector('[name=' + j + '_tata_letak]:checked'); if (tl) x.tata_letak = tl.value;
        x.tampil = x.tampil || {}; Object.keys(LABEL_TAMPIL[j]).forEach(function (k) { x.tampil[k] = !!v[j + '_tampil_' + k]; });
      }
    }
    var tunda = null;
    function pratinjau() {
      clearTimeout(tunda);
      tunda = setTimeout(function () {
        var j = st.dprev, umum = Inti.dokumen.kop(c.umum, idn);
        var html = Inti.dokumen.html(umum, c[j], Inti.dokumen.contoh(j), { nomor: contohNomor(c[j].format_nomor), kode_cek: 'AB12C-DE34F', url_cek: asal() + '#/cek/AB12C-DE34F', status: 'CONTOH' });
        var el = w.querySelector('#dok-prev'); if (!el) return;
        if (!bingkai || !el.contains(bingkai)) bingkai = pasangBingkai(el, html); else bingkai.srcdoc = html;
      }, 140);
    }
    gambarForm(); pratinjau();
    w.addEventListener('seg', function (ev) {
      var s = ev.detail.seg;
      if (s === 'dsub') { baca(); st.dsub = ev.detail.v; gambarForm(); if (st.dsub !== 'umum') { st.dprev = st.dsub; MR.qsa('.seg[data-seg=dprev] button', w).forEach(function (b) { b.classList.toggle('aktif', b.dataset.v === st.dprev); b.setAttribute('aria-pressed', b.dataset.v === st.dprev); }); } pratinjau(); return; }
      if (s === 'dprev') { st.dprev = ev.detail.v; pratinjau(); return; }
      if (s === 'kop_posisi') { c.umum.kop_posisi = ev.detail.v; pratinjau(); return; }
      if (/_mode$/.test(s)) { c[s.replace('_mode', '')].mode = ev.detail.v; if (ev.detail.v === 'gdocs' && !c[s.replace('_mode', '')].gdocs_id) MR.UI.toast('Pindai template Google Docs dulu agar mode ini bisa disimpan.', 'info'); }
    });
    form.addEventListener('input', function (ev) {
      var t = ev.target;
      if (t.name === 'warna_pilih') form.warna.value = t.value.toUpperCase();
      if (t.name === 'warna' && /^#[0-9a-fA-F]{6}$/.test(t.value)) form.warna_pilih.value = t.value;
      if (/_format_nomor$/.test(t.name)) { var b = t.closest('.fld').querySelector('.bantu'); if (b) b.textContent = 'Token: {TAHUN} {TAHUN2} {BULAN} {BULAN_ROMAWI} {URUT} · contoh: ' + contohNomor(t.value); }
      baca(); pratinjau();
    });
    form.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.type === 'radio' && /_tata_letak$/.test(t.name)) MR.qsa('.tata-item', form).forEach(function (l) { l.classList.toggle('aktif', !!l.querySelector('input:checked')); });
      if (t.dataset.gbr) {
        var jenis = t.dataset.gbr;
        UI2.bacaBerkas(t.files[0], { maksMB: 1, tipe: /^image\/(png|jpeg)$/, kompres: false, pesanTipe: 'Format harus PNG atau JPG.' }).then(function (bk) {
          return API.T('dokumen.gambar', { jenis: jenis, berkas: { nama: bk.nama, mime: bk.mime, base64: bk.base64 } }, { basi: ['atur.'] });
        }).then(function (r) { baca(); c.umum[r.kunci] = r.url; gambarForm(); pratinjau(); MR.UI.toast('Gambar tersimpan.', 'ok'); }).catch(MR.UI.galat);
        return;
      }
      baca(); pratinjau();
    });
    w.addEventListener('click', function (ev) {
      var hb = ev.target.closest('[data-hapus]'); if (hb) { baca(); c.umum[hb.dataset.hapus] = ''; gambarForm(); pratinjau(); MR.UI.toast('Gambar dilepas — klik Simpan untuk menerapkan.', 'info'); return; }
      var b = ev.target.closest('[data-x]'); if (!b) return; var x = b.dataset.x, j = st.dsub;
      if (x === 'simpan') {
        baca();
        MR.UI.kerja(b, function () { return API.T('dokumen.atur', { nilai: c }, { basi: ['atur.', 'dokumen.'] }); }, { form: form }).then(function (r) { c = JSON.parse(JSON.stringify(r.dokumen)); d.dokumen = r.dokumen; MR.UI.toast('Pengaturan dokumen tersimpan — dokumen yang dibuka berikutnya memakai tampilan baru.', 'ok'); }).catch(function (er) {
          var fl = (er && er.fields) || {}, lain = Object.keys(fl).filter(function (k) { return !form.querySelector('[data-k="' + k + '"]'); });
          if (lain.length) MR.UI.toast('Periksa: ' + lain.map(function (k) { return fl[k]; }).join(' · '), 'warn', { durasi: 7000 });
          var gm = form.querySelector('[data-g="' + j + '_mode"]'); if (gm && fl[j + '_mode']) gm.textContent = fl[j + '_mode'];
        });
      }
      if (x === 'bawaan') MR.UI.konfirmasi({ judul: 'Kembalikan tampilan bawaan?', pesan: 'Kop, tata letak, isian, dan format nomor kembali ke bawaan. Template Google Docs yang sudah dipindai tetap tersimpan.', ok: 'Kembalikan' }).then(function (y) { if (y) API.T('dokumen.atur', { bawaan: true }, { basi: ['atur.'] }).then(function (r) { c = JSON.parse(JSON.stringify(r.dokumen)); gambarForm(); pratinjau(); MR.UI.toast('Tampilan bawaan dipulihkan.', 'ok'); }).catch(MR.UI.galat); });
      if (x === 'cetakContoh' && bingkai) cetakBingkai(bingkai);
      if (x === 'pindai' || x === 'pindaiUlang') {
        var url = x === 'pindaiUlang' ? c[j].gdocs_url : form.gdocs_url.value.trim();
        if (!url) { MR.UI.tandaiGalat(form, { gdocs_url: 'Tempel URL Google Docs' }); return; }
        baca();
        MR.UI.kerja(b, function () { return API.T('dokumen.pindai', { jenis: j, url: url, aktifkan: true }, { basi: ['atur.'] }); }).then(function (r) {
          ['gdocs_id', 'gdocs_url', 'gdocs_kunci', 'mode'].forEach(function (k) { c[j][k] = r.dokumen[j][k]; });
          gambarForm(); MR.UI.toast(r.jumlah + ' placeholder terbaca' + (r.asing.length ? ' · ' + r.asing.length + ' tidak dikenal: ' + r.asing.join(', ') : '') + '. Mode Google Docs aktif.', r.asing.length ? 'warn' : 'ok', { durasi: 8000 });
        }).catch(function () { });
      }
      if (x === 'lepas') MR.UI.konfirmasi({ judul: 'Lepas template Google Docs?', pesan: 'Dokumen kembali memakai editor bawaan. Berkas template di Google Drive tidak dihapus.', ok: 'Lepas' }).then(function (y) { if (y) API.T('dokumen.pindai', { jenis: j, lepas: true }, { basi: ['atur.'] }).then(function (r) { ['gdocs_id', 'gdocs_url', 'gdocs_kunci', 'mode'].forEach(function (k) { c[j][k] = r.dokumen[j][k]; }); gambarForm(); }).catch(MR.UI.galat); });
    });
  };

  /* ---------- Login Google (opsional) — dipakai halaman masuk, formulir, Akun Saya ---------- */
  var gsiJanji = null;
  function muatGsi() {
    if (W.google && W.google.accounts && W.google.accounts.id) return Promise.resolve();
    if (gsiJanji) return gsiJanji;
    gsiJanji = new Promise(function (ok, gagal) { var s = D.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = function () { gsiJanji = null; gagal(new Error('Layanan Google tidak bisa dimuat. Periksa koneksi.')); }; D.head.appendChild(s); });
    return gsiJanji;
  }
  /* el: wadah tombol; o: { client_id, teks, saat(credential) } */
  W.tombolGoogle = function (el, o) {
    if (!el || !o.client_id) return;
    if (API.mode === 'demo' || /^demo-/.test(o.client_id)) {
      el.innerHTML = '<button type="button" class="btn lebar btn-google">' + ik('google') + e(o.teks || 'Masuk dengan Google') + ' <span class="tag-kecil">demo</span></button>';
      el.querySelector('button').onclick = function () { UI2.mintaTeks({ judul: 'Akun Google (simulasi demo)', pesan: 'Di versi asli muncul jendela pilih akun Google. Di demo, ketik email yang terdaftar, mis. maya.kartika@mail.id.', label: 'Email Google', tipe: 'email', ok: 'Lanjut' }).then(function (v) { if (v) o.saat('demo:' + v.trim().toLowerCase()); }); };
      return;
    }
    el.innerHTML = '<div class="kecil redup">' + ik('google', 'k') + ' Memuat tombol Google…</div>';
    muatGsi().then(function () {
      W.google.accounts.id.initialize({ client_id: o.client_id, callback: function (res) { if (res && res.credential) o.saat(res.credential); }, ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true });
      el.innerHTML = '';
      W.google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', text: o.teks_gsi || 'signin_with', shape: 'pill', locale: 'id', width: Math.min(360, Math.max(220, el.clientWidth || 320)) });
    }).catch(function (er) { el.innerHTML = '<p class="kecil teks-warn">' + e(er.message) + '</p>'; });
  };
})(window, document);
