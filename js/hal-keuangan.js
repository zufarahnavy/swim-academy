/* =====================================================================
 * ARUS KAS, HONOR PELATIH, TUTUP BULAN (laporan PDF/Excel sesuai PRD 4.5)
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var e = MR.U.e, ik = W.ik, F = W.F, R = MR.Router, OA = ['owner', 'admin'];

  function unduhPdf(r) {
    if (r.pdf) { UI2.unduhDataUrl('data:application/pdf;base64,' + r.pdf, r.nama_berkas); MR.UI.toast('PDF diunduh.', 'ok'); }
    else UI2.cetakHtml(r.html);
  }

  /* ================= Arus kas ================= */
  R.daftar('kas', {
    judul: 'Arus Kas', kerangka: 'dashboard', peran: OA,
    render: function (ctx) {
      var st = ctx.st; st.bulan = st.bulan || UI2.bulanIni(); st.tab = st.tab || 'semua';
      return API.Q('kas.list', { bulan: st.bulan }).then(function (d) {
        if (ctx.basi()) return;
        var rg = d.ringkas, kat = {}; d.kategori.forEach(function (k) { kat[k.kategori_id] = k; });
        var hitung = { semua: d.rows.length, Pemasukan: d.rows.filter(function (t) { return t.tipe === 'Pemasukan' && t.status !== 'batal'; }).length, Pengeluaran: d.rows.filter(function (t) { return t.tipe === 'Pengeluaran' && t.status !== 'batal'; }).length, batal: d.rows.filter(function (t) { return t.status === 'batal'; }).length };
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Arus Kas</h1><p>' + e(F.bulan(d.bulan)) + ' · ' + rg.jumlah + ' transaksi' + (d.tertutup ? ' · <b class="teks-bahaya">bulan sudah ditutup</b>' : '') + '</p></div><div class="aksi">' + UI2.pilihBulan(st.bulan) +
          (d.bolehEkspor ? '<button type="button" class="btn" data-a="excel">' + ik('unduh') + 'Excel</button><button type="button" class="btn" data-a="pdf">' + ik('cetak') + 'PDF</button>' : '') +
          (Sesi.punya('pengaturan.master') ? '<button type="button" class="btn" data-a="kategori">' + ik('tag') + 'Kelola kategori</button>' : '') +
          (d.bolehInput && Sesi.punya('honor.bayar') ? '<button type="button" class="btn" data-a="bayarHonor">' + ik('koin') + 'Bayar honor</button>' : '') +
          (d.bolehInput ? '<button type="button" class="btn primer" data-a="input" data-kunci="n">' + ik('plus') + 'Input transaksi</button>' : '') + '</div></div>' +
          (d.tertutup ? '<div class="peringatan bahaya">' + ik('gembok') + '<div><b>Bulan ' + e(F.bulan(d.bulan)) + ' sudah ditutup</b>Transaksi baru atau perubahan hanya bisa dilakukan Owner dengan alasan, dan tercatat di log audit.</div></div>' : '') +
          '<div class="grid g4 kpi-baris stagger mt16">' +
            UI2.kpi({ i: 0, label: 'Saldo awal', nilai: F.rpR(rg.saldo_awal), rp: true, ikon: 'dompet', warna: 'navy', sub: 'Akumulasi sampai akhir bulan lalu' }) +
            UI2.kpi({ i: 1, label: 'Pemasukan', nilai: F.rpR(rg.masuk), rp: true, ikon: 'naik', warna: 'hijau', sub: '<span class="naik">' + F.rp(rg.masuk) + '</span>' }) +
            UI2.kpi({ i: 2, label: 'Pengeluaran', nilai: F.rpR(rg.keluar), rp: true, ikon: 'turun', warna: 'merah', sub: '<span class="turun">' + F.rp(rg.keluar) + '</span>' }) +
            UI2.kpi({ i: 3, label: 'Saldo akhir', nilai: F.rpR(rg.saldo_akhir), rp: true, ikon: 'koin', sub: 'Arus bulan ini <b class="' + (rg.saldo_bulan >= 0 ? 'naik' : 'turun') + '">' + (rg.saldo_bulan >= 0 ? '+' : '') + F.rpR(rg.saldo_bulan) + '</b>' }) + '</div>' +
          '<div class="grid g-2-1 mt16"><section class="kartu masuk-2"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Tren 6 bulan</h2><p>Pemasukan & pengeluaran aktif</p></div></div><div class="kartu-isi"><div id="g-tren"></div></div></section>' +
            '<section class="kartu masuk-3"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Komposisi pemasukan</h2><p>' + e(F.bulan(d.bulan)) + '</p></div></div><div class="kartu-isi">' + (d.komposisi.length ? Grafik.batangH(d.komposisi.map(function (x) { return { nama: x.nama, nilai: x.nilai, warna: 'var(--merek)' }; }), { fmt: F.rpR }) : MR.UI.kosong('Belum ada pemasukan')) + '</div></section></div>' +
          '<section class="kartu mt16 masuk-3"><div class="pad" style="padding:14px 16px"><div class="baris bungkus" style="gap:10px">' + UI2.seg('tab', [{ v: 'semua', label: 'Semua', n: hitung.semua }, { v: 'Pemasukan', label: 'Masuk', n: hitung.Pemasukan }, { v: 'Pengeluaran', label: 'Keluar', n: hitung.Pengeluaran }, { v: 'batal', label: 'Dibatalkan', n: hitung.batal }], st.tab) + '<span class="tumbuh"></span>' +
            '<select class="inp" data-f="kat" style="width:auto"><option value="">Semua kategori</option>' + d.kategori.map(function (k) { return '<option value="' + e(k.kategori_id) + '"' + (st.kat === k.kategori_id ? ' selected' : '') + '>' + e(k.nama) + ' (' + (k.tipe === 'Pemasukan' ? 'masuk' : 'keluar') + ')</option>'; }).join('') + '</select>' +
            '<div class="inp-ikon" style="min-width:200px">' + ik('cari') + '<input class="inp" data-f="q" placeholder="Cari nama/uraian/ID…" value="' + e(st.q || '') + '"></div></div></div><div id="kas-isi"></div></section>';
        function saring() { var q = (st.q || '').toLowerCase(); return d.rows.filter(function (t) { if (st.tab === 'batal' ? t.status !== 'batal' : (st.tab !== 'semua' && (t.tipe !== st.tab || t.status === 'batal'))) return false; if (st.kat && t.kategori_id !== st.kat) return false; return !q || (t.trx_id + ' ' + t.nama + ' ' + t.penjelasan).toLowerCase().indexOf(q) >= 0; }); }
        function gambar() {
          ctx.el.querySelector('#kas-isi').innerHTML = UI2.tabel({ klik: 'buka', id: 'trx_id', baris: saring(), kosong: 'Tidak ada transaksi', kosongSub: 'Ubah filter atau input transaksi baru.', kelasBaris: function (t) { return t.status === 'batal' ? 'batal' : ''; }, kolom: [
            { label: 'Transaksi', f: function (t) { return '<div class="sel-utama"><span class="ubin ' + (t.tipe === 'Pemasukan' ? 'hijau' : 'merah') + '" style="width:34px;height:34px">' + ik(t.tipe === 'Pemasukan' ? 'naik' : 'turun', 'k') + '</span><span class="tumpuk" style="min-width:0"><b class="satu-baris">' + e(t.nama) + '</b><small class="satu-baris">' + e(String(t.penjelasan || t.trx_id).split(': #')[0]) + '</small></span></div>'; } },
            { label: 'Tanggal', f: function (t) { return e(F.tgl(t.tanggal)); } }, { label: 'Kategori', f: function (t) { return '<span class="tag-kecil">' + e(t.kategori) + '</span>'; } },
            { label: 'Nominal', kanan: true, f: function (t) { return '<span class="nominal ' + (t.tipe === 'Pemasukan' ? 'masuk' : 'keluar') + '">' + (t.tipe === 'Pemasukan' ? '+' : '−') + F.rp(t.nominal) + '</span>'; } },
            { label: 'Bukti', f: function (t) { return t.bukti_url ? '<span class="status ok polos">' + ik('struk', 'k') + 'Ada</span>' : '<span class="redup kecil">—</span>'; } },
            { label: 'Dicatat', f: function (t) { return t._sinkron ? '<span class="status netral polos sinkron">' + ik('segar', 'k') + 'Menyinkron…</span>' : '<span class="kecil">' + e(t.oleh) + '</span>' + (t.status === 'batal' ? ' <span class="status habis polos">Batal</span>' : t.diubah_at ? ' <span class="status netral polos">diubah</span>' : ''); } }
          ] });
        }
        ctx.grafik(function () { Grafik.kolom(ctx.el.querySelector('#g-tren'), { label: d.tren.map(function (x) { return Inti.NAMA_BULAN[Number(x.bulan.slice(5)) - 1].slice(0, 3); }), seri: [{ nama: 'Pemasukan', warna: W.WARNA_GRAFIK.masuk, nilai: d.tren.map(function (x) { return x.masuk; }) }, { nama: 'Pengeluaran', warna: W.WARNA_GRAFIK.keluar, nilai: d.tren.map(function (x) { return x.keluar; }) }], fmt: F.rp, tinggi: 220, ekstra: function (i) { return '<div class="r" style="margin-top:4px;border-top:1px solid #334155;padding-top:4px"><span>Saldo</span><b style="display:inline;margin:0">' + F.rp(d.tren[i].saldo) + '</b></div>'; } }); });
        ctx.on('seg', '.seg', function (s, ev) { st.tab = ev.detail.v; gambar(); });
        ctx.on('change', '[name=bulan]', function (i) { if (i.value) { st.bulan = i.value; R.tampilkan({ diam: true, bingkai: true }); } });
        ctx.on('change', '[data-f=kat]', function (s) { st.kat = s.value; gambar(); });
        ctx.on('input', '[data-f=q]', MR.U.debounce(function (i) { st.q = i.value; gambar(); }, 120));
        ctx.aksi({
          input: function () { formTrx(d, null); },
          bayarHonor: function () { W.formBayarHonor({}); },
          kategori: function () { W.kelolaKategoriKas(d.kategori, function () { R.segarkanDiam(); }); },
          buka: function (t) { var x = d.rows.filter(function (y) { return y.trx_id === t.dataset.id; })[0]; if (x && x._sinkron) { MR.UI.toast('Transaksi sedang disinkronkan ke server…', 'info'); return; } if (x) detailTrx(x, d); },
          excel: function () { Xlsx.unduh('Arus_Kas_' + d.bulan, [{ nama: 'Transaksi ' + d.bulan, kolom: ['ID', 'Tanggal', 'Tipe', 'Kategori', 'Nama', 'Uraian', 'Nominal', 'Status', 'Dicatat oleh', 'Alasan batal'], baris: saring().slice().reverse().map(function (t) { return [t.trx_id, t.tanggal, t.tipe, t.kategori, t.nama, t.penjelasan, t.tipe === 'Pemasukan' ? t.nominal : -t.nominal, t.status, t.oleh, t.alasan_batal]; }) }, { nama: 'Ringkasan', kolom: ['Keterangan', 'Nilai'], baris: [['Saldo awal', rg.saldo_awal], ['Pemasukan', rg.masuk], ['Pengeluaran', rg.keluar], ['Saldo akhir', rg.saldo_akhir]] }]); },
          pdf: function (b) { MR.UI.kerja(b, function () { return API.Q('laporan.buat', { jenis: 'kas', bulan: d.bulan }, { segar: true }); }).then(unduhPdf).catch(function () { }); }
        });
        ctx.nanti(function () { gambar(); UI2.hidupkan(ctx.el); if (ctx.q.input && d.bolehInput && !st._i) { st._i = 1; formTrx(d, null); } });
      });
    }
  });
  function formTrx(d, t, isian) {
    var ubah = !!t, tipe = t ? t.tipe : (isian && isian.tipe) || 'Pemasukan', bukti = null, owner = Sesi.peran() === 'owner', bisaKat = Sesi.punya('pengaturan.master');
    /* Kategori otomatis (Pendaftaran, Perpanjangan, Penambahan Biaya, Trial) dicatat sistem saat verifikasi → tidak ditawarkan di input manual */
    function opsiKat(pilih) { pilih = pilih || (t ? t.kategori_id : isian && isian.kategori_id); return d.kategori.filter(function (k) { return k.tipe === tipe && ((k.aktif !== 'T' && k.sistem !== 'Y') || (t && t.kategori_id === k.kategori_id)); }).map(function (k) { return '<option value="' + e(k.kategori_id) + '"' + (pilih === k.kategori_id ? ' selected' : '') + '>' + e(k.nama) + '</option>'; }).join('') + (bisaKat ? '<option value="__baru">＋ Tambah kategori baru…</option>' : ''); }
    var bisaHonor = !ubah && Sesi.punya('honor.bayar');
    var m = MR.UI.modal({ judul: ubah ? 'Ubah transaksi ' + t.trx_id : 'Input transaksi', sub: ubah ? 'Hanya Owner. Nilai lama dan baru tercatat di log audit.' : 'Pendaftaran & perpanjangan sudah tercatat otomatis saat verifikasi.', isi: (bisaHonor ? '<div class="mode-input">' + UI2.seg('modeInput', [{ v: 'umum', label: 'Transaksi umum', ikon: 'dompet' }, { v: 'honor', label: 'Bayar Honor Pelatih (Dari Sesi Usai)', ikon: 'koin' }], 'umum', 'lebar') + '</div>' : '') + '<form class="form">' +
      '<div class="fld">' + UI2.seg('tipe', [{ v: 'Pemasukan', label: 'Pemasukan', ikon: 'naik' }, { v: 'Pengeluaran', label: 'Pengeluaran', ikon: 'turun' }], tipe, 'lebar') + '</div>' +
      UI2.fld({ k: 'tanggal', label: 'Tanggal', tipe: 'date', v: t ? t.tanggal : (isian && isian.tanggal) || UI2.hariIni(), l: 'l3', attr: ' max="' + UI2.hariIni() + '"' }) +
      '<div class="fld l3" data-k="kategori_id"><label>Kategori <span class="wajib">*</span></label><select class="inp" name="kategori_id"><option value="">— Pilih —</option>' + opsiKat() + '</select>' +
        '<div class="kat-baru" hidden><input class="inp" name="kat_baru" maxlength="40" placeholder="Nama kategori baru" autocomplete="off"><button type="button" class="btn primer kecil" data-x="katSimpan">Tambah</button><button type="button" class="btn hantu kecil" data-x="katBatal">Batal</button></div><span class="galat"></span></div>' +
      UI2.fld({ k: 'nama', label: 'Nama (pembayar / penerima)', v: t ? t.nama : (isian && isian.nama) || '', wajib: true }) +
      UI2.fld({ k: 'nominal', label: 'Nominal (Rp)', v: t ? F.ribuan(t.nominal) : isian && isian.nominal ? F.ribuan(isian.nominal) : '', mode: 'numeric', wajib: true, ph: '0', attr: ' data-rupiah' }) +
      UI2.fld({ k: 'penjelasan', label: 'Uraian', tipe: 'area', baris: 2, v: t ? t.penjelasan : (isian && isian.penjelasan) || '' }) +
      (ubah ? '' : '<div class="fld" data-k="bukti"><label>Bukti (opsional)</label><input class="inp" type="file" name="bukti_f" accept="image/png,image/jpeg,application/pdf"><span class="galat"></span></div>') +
      (ubah || (d.tertutup && owner) ? UI2.fld({ k: 'alasan', label: ubah ? 'Alasan perubahan' : 'Alasan (bulan sudah ditutup)', tipe: 'area', baris: 2, wajib: true }) : '') + '</form>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + (ubah ? 'Simpan perubahan' : 'Simpan transaksi') + '</button>' });
    var f = m.el.querySelector('form');
    UI2.hidupkanSeg(m.el); m.el.addEventListener('seg', function (ev) { if (ev.detail.seg === 'modeInput') { if (ev.detail.v === 'honor') { m.tutup(); W.formBayarHonor({ kembali: function () { formTrx(d, null); } }); } return; } tipe = ev.detail.v; f.kategori_id.innerHTML = '<option value="">— Pilih —</option>' + opsiKat(''); tutupKatBaru(); });
    /* Pintasan: tambah kategori tanpa keluar dari form */
    var kb = f.querySelector('.kat-baru');
    function tutupKatBaru() { kb.hidden = true; f.kategori_id.hidden = false; }
    f.kategori_id.addEventListener('change', function () { if (f.kategori_id.value !== '__baru') return; f.kategori_id.hidden = true; kb.hidden = false; f.kat_baru.value = ''; f.kat_baru.focus(); });
    f.kat_baru.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); kb.querySelector('[data-x=katSimpan]').click(); } if (ev.key === 'Escape') { ev.stopPropagation(); kb.querySelector('[data-x=katBatal]').click(); } });
    kb.querySelector('[data-x=katBatal]').addEventListener('click', function () { tutupKatBaru(); f.kategori_id.value = ''; });
    kb.querySelector('[data-x=katSimpan]').addEventListener('click', function () {
      var nama = f.kat_baru.value.trim(); if (nama.length < 2) { MR.UI.tandaiGalat(f, { kategori_id: 'Tulis nama kategori (min. 2 huruf)' }); return; }
      MR.UI.kerja(this, function () { return API.T('master.simpan', { tabel: 'Kategori_Kas', baris: { nama: nama, tipe: tipe } }, { basi: ['atur.'] }); }).then(function (r) {
        d.kategori.push(r.baris); f.kategori_id.innerHTML = '<option value="">— Pilih —</option>' + opsiKat(r.baris.kategori_id); tutupKatBaru();
        MR.UI.toast('Kategori "' + r.baris.nama + '" ditambahkan', 'ok');
      }).catch(function (er) { if (er && er.fields && er.fields.nama) MR.UI.tandaiGalat(f, { kategori_id: er.fields.nama }); });
    });
    f.nominal.addEventListener('input', function () { var n = f.nominal.value.replace(/\D/g, ''); f.nominal.value = n ? F.ribuan(Number(n)) : ''; });
    if (f.bukti_f) f.bukti_f.addEventListener('change', function () { UI2.bacaBerkas(f.bukti_f.files[0], UI2.KOMPRES_BUKTI).then(function (b) { bukti = b; }, function (er) { MR.UI.tandaiGalat(f, { bukti: er.message }); }); });
    m.el.querySelector('[data-ok]').onclick = function () {
      var v = UI2.baca(f), trx = { tipe: tipe, tanggal: v.tanggal, kategori_id: v.kategori_id, nama: v.nama, nominal: Number(String(v.nominal).replace(/\D/g, '')), penjelasan: v.penjelasan };
      var aksi = ubah ? ['kas.ubah', { trx_id: t.trx_id, trx: trx, alasan: v.alasan }] : ['kas.input', { trx: trx, alasan: v.alasan, bukti: bukti ? { nama: bukti.nama, mime: bukti.mime, base64: bukti.base64 } : null }];
      if (!ubah && !d.tertutup) { simpanOptimistik(d, trx, aksi, f, m, v); return; }
      MR.UI.kerja(this, function () { return API.T(aksi[0], aksi[1]); }, { form: f }).then(function (r) { m.tutup(); MR.UI.tutupSemua(); MR.UI.toast((ubah ? 'Transaksi diperbarui · ' : 'Tersimpan · ') + r.trx_id, 'ok'); R.muatUlang(); }).catch(function () { });
    };
  }
  /* ---------- Kelola kategori kas: dipakai di Arus Kas (laci) & Pengaturan → Kategori kas ---------- */
  W.panelKategoriKas = function (el, daftar, o) {
    o = o || {}; var tipe = o.tipe || 'Pengeluaran';
    function n(t) { return daftar.filter(function (k) { return k.tipe === t; }).length; }
    function item(k) {
      var oto = k.sistem === 'Y', mati = k.aktif === 'T';
      return '<div class="kat-item' + (mati ? ' nonaktif' : '') + '" data-id="' + e(k.kategori_id) + '"><span class="ubin ' + (k.tipe === 'Pemasukan' ? 'hijau' : 'merah') + '" style="width:34px;height:34px">' + ik(k.tipe === 'Pemasukan' ? 'naik' : 'turun', 'k') + '</span>' +
        '<div class="tumbuh tumpuk" style="min-width:0"><b class="satu-baris">' + e(k.nama) + '</b><span class="kecil redup">' + (oto ? 'Diisi otomatis saat verifikasi pendaftaran' : mati ? 'Nonaktif · tidak muncul di input transaksi' : 'Muncul di input transaksi') + '</span></div>' +
        (oto ? '<span class="tag-kecil kunci">' + ik('gembok', 'k') + 'Otomatis</span>' :
          '<button type="button" class="btn ikon kecil hantu" data-x="ganti" aria-label="Ganti nama ' + e(k.nama) + '">' + ik('pensil', 'k') + '</button>' + UI2.saklar('aktif', !mati, '', false)) + '</div>';
    }
    function gambar() {
      var rows = daftar.filter(function (k) { return k.tipe === tipe; }).sort(function (a, b) { return (a.sistem === 'Y') - (b.sistem === 'Y') || (a.aktif === 'T') - (b.aktif === 'T') || a.nama.localeCompare(b.nama); });
      el.innerHTML = UI2.seg('kk-tipe', [{ v: 'Pengeluaran', label: 'Pengeluaran', ikon: 'turun', n: n('Pengeluaran') }, { v: 'Pemasukan', label: 'Pemasukan', ikon: 'naik', n: n('Pemasukan') }], tipe, 'lebar') +
        '<form class="kat-tambah mt12" novalidate><div class="fld tumbuh" data-k="nama" style="margin:0"><input class="inp" name="nama" maxlength="40" placeholder="Kategori ' + tipe.toLowerCase() + ' baru, mis. ' + (tipe === 'Pengeluaran' ? 'Beli Pelampung' : 'Sewa Lajur') + '" autocomplete="off"><span class="galat"></span></div><button type="submit" class="btn primer">' + ik('plus') + 'Tambah</button></form>' +
        '<div class="kat-daftar mt12">' + (rows.length ? rows.map(item).join('') : '<p class="kecil redup tengah" style="padding:18px">Belum ada kategori ' + tipe.toLowerCase() + '.</p>') + '</div>' +
        '<p class="kecil redup mt12">' + ik('info', 'k') + ' Kategori yang sudah dipakai transaksi hanya bisa dinonaktifkan agar laporan lama tetap utuh.</p>';
      UI2.hidupkanSeg(el);
    }
    function simpan(baris) { return API.T('master.simpan', { tabel: 'Kategori_Kas', baris: baris }, o.basi ? { basi: o.basi } : undefined).then(function (r) { var i = daftar.map(function (k) { return k.kategori_id; }).indexOf(r.baris.kategori_id); if (i >= 0) daftar[i] = r.baris; else daftar.push(r.baris); if (o.berubah) o.berubah(r.baris); return r; }); }
    el.addEventListener('seg', function (ev) { if (ev.detail.seg !== 'kk-tipe') return; tipe = ev.detail.v; gambar(); });
    el.addEventListener('submit', function (ev) {
      ev.preventDefault(); var f = ev.target, nama = f.nama.value.trim();
      if (nama.length < 2) { MR.UI.tandaiGalat(f, { nama: 'Min. 2 huruf' }); return; }
      MR.UI.kerja(f.querySelector('[type=submit]'), function () { return simpan({ nama: nama, tipe: tipe }); }, { form: f }).then(function (r) { gambar(); MR.UI.toast('Kategori "' + r.baris.nama + '" ditambahkan', 'ok'); var i = el.querySelector('[name=nama]'); if (i) i.focus(); }).catch(function () { });
    });
    el.addEventListener('change', function (ev) {
      var cb = ev.target; if (cb.name !== 'aktif') return; var it = cb.closest('.kat-item'), k = daftar.filter(function (x) { return x.kategori_id === it.dataset.id; })[0]; if (!k) return;
      var on = cb.checked; it.classList.toggle('nonaktif', !on);   /* optimistis: tampil seketika, kembali bila gagal */
      simpan({ kategori_id: k.kategori_id, nama: k.nama, tipe: k.tipe, aktif: on ? 'Y' : 'T' }).then(function () { gambar(); MR.UI.toast('"' + k.nama + '" ' + (on ? 'diaktifkan' : 'dinonaktifkan'), 'ok'); }, function (er) { cb.checked = !on; it.classList.toggle('nonaktif', on); MR.UI.galat(er); });
    });
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-x=ganti]'); if (!b) return; var k = daftar.filter(function (x) { return x.kategori_id === b.closest('.kat-item').dataset.id; })[0];
      UI2.mintaTeks({ judul: 'Ganti nama kategori', label: 'Nama baru', tipe: 'text', ok: 'Simpan', ph: k.nama }).then(function (v) { if (!v || v.trim() === k.nama) return; simpan({ kategori_id: k.kategori_id, nama: v.trim(), tipe: k.tipe, aktif: k.aktif }).then(function () { gambar(); MR.UI.toast('Nama kategori diperbarui', 'ok'); }, MR.UI.galat); });
    });
    gambar();
  };
  W.kelolaKategoriKas = function (daftar, selesai) {
    var berubah = false;
    var m = MR.UI.laci({ judul: 'Kelola kategori kas', sub: 'Tambah, ganti nama, aktifkan atau nonaktifkan kategori.', isi: '<div id="kk-panel"></div>', saatTutup: function () { if (berubah && selesai) selesai(); } });
    W.panelKategoriKas(m.el.querySelector('#kk-panel'), daftar, { berubah: function () { berubah = true; }, basi: ['atur.'] });
  };

  /* Optimistic UI: baris & ringkasan diperbarui seketika (<100 ms), server disinkronkan di latar.
     Gagal → kembali ke data semula + toast dengan tombol "Buka lagi" (isian tidak hilang). */
  function simpanOptimistik(d, trx, aksi, f, m, v) {
    var lokal = {};
    if (!trx.kategori_id || trx.kategori_id === '__baru') lokal.kategori_id = 'Pilih kategori';
    if (!trx.nama) lokal.nama = 'Wajib diisi';
    if (!(trx.nominal > 0)) lokal.nominal = 'Nominal harus lebih dari 0';
    if (!trx.tanggal || trx.tanggal > UI2.hariIni()) lokal.tanggal = 'Tanggal tidak valid';
    if (Object.keys(lokal).length) { MR.UI.tandaiGalat(f, lokal); return; }
    var kat = d.kategori.filter(function (k) { return k.kategori_id === trx.kategori_id; })[0] || {}, bulan = trx.tanggal.slice(0, 7), masuk = trx.tipe === 'Pemasukan';
    var baris = { trx_id: 'Menyinkron…', _sinkron: true, tanggal: trx.tanggal, tipe: trx.tipe, kategori_id: trx.kategori_id, kategori: kat.nama || '-', nama: trx.nama, nominal: trx.nominal, penjelasan: trx.penjelasan, status: 'aktif', oleh: (Sesi.me || {}).nama || '', dibuat_at: '' };
    var pulihkan = API.ubahCache(function (k) { return k.indexOf('kas.list|') === 0; }, function (x) {
      if (x.bulan !== bulan) return;   /* hanya bulan yang sama dengan tanggal transaksi */
      x.rows.unshift(baris); var r = x.ringkas; r.jumlah = (r.jumlah || 0) + 1;
      if (masuk) r.masuk += trx.nominal; else r.keluar += trx.nominal;
      r.saldo_bulan = r.masuk - r.keluar; r.saldo_akhir = (r.saldo_awal || 0) + r.saldo_bulan;
    });
    m.tutup(); MR.UI.tutupSemua(); R.tampilkan({ diam: true });   /* langsung, tanpa debounce */
    MR.UI.toast('Transaksi dicatat · ' + F.rp(trx.nominal), 'ok');
    API.T(aksi[0], aksi[1], { diam: true }).then(function () { R.segarkanDiam(); }, function (er) {
      pulihkan(); R.segarkanDiam();
      MR.UI.toast((er && er.message) || 'Gagal menyimpan transaksi.', 'bahaya', { judul: 'Transaksi belum tersimpan', durasi: 9000, aksi: { label: 'Buka lagi', fn: function () { formTrx(d, null, { tipe: trx.tipe, tanggal: trx.tanggal, kategori_id: trx.kategori_id, nama: trx.nama, nominal: trx.nominal, penjelasan: trx.penjelasan }); } } });
    });
  }
  function detailTrx(t, d) {
    var owner = d.bolehUbah;
    var masuk = t.tipe === 'Pemasukan', honorTrx = t.honor && t.honor.length, uraian = t.penjelasan || '-';
    if (honorTrx && uraian.indexOf(':') > 0) uraian = uraian.split(':')[0];   /* rincian per sesi tampil di tabel di bawah */
    var info = [['Kategori', t.kategori], ['Uraian', uraian], t.metode_bayar ? ['Metode', t.metode_bayar] : null, t.enr_id ? ['Paket terkait', t.enr_id] : null, ['Dicatat oleh', t.oleh + ', ' + F.waktu(t.dibuat_at)], t.diubah_at ? ['Diubah', F.waktu(t.diubah_at)] : null].filter(Boolean);
    var m = MR.UI.laci({ judul: t.nama, sub: e(t.trx_id) + ' · ' + e(F.tglPanjang(t.tanggal)), isi:
      '<div class="trx-jumlah ' + (masuk ? 'masuk' : 'keluar') + '"><div class="kecil redup">' + e(t.tipe) + '</div><div class="trx-nominal">' + (masuk ? '+' : '−') + F.rp(t.nominal) + '</div><div class="kecil redup">' + e(Inti.dokumen.terbilang(t.nominal)) + '</div></div>' +
      (t.status === 'batal' ? '<div class="peringatan bahaya mt12">' + ik('xBulat') + '<div><b>Dibatalkan</b>' + e(t.alasan_batal) + '</div></div>' : '') +
      '<dl class="daftar-info mt16">' + info.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + e(x[1]) + '</dd></div>'; }).join('') + '</dl>' +
      (honorTrx ? '<section class="mt16"><div class="baris ujung bungkus" style="gap:8px"><b>Rincian honor · ' + t.honor.length + ' item</b>' + (t.honor.every(function (h) { return h.status === 'PAID'; }) ? '<span class="status ok">Semua lunas</span>' : '<span class="kecil redup">Nominal terkunci</span>') + '</div><p class="kecil redup mt8">Membatalkan transaksi ini mengembalikan semua item ke "Siap dibayar".</p>' +
        '<div class="tabel-wadah kartu mt8"><table class="tabel tabel-rinci"><thead><tr><th>Tanggal</th><th>Sesi</th><th class="kanan">Honor</th></tr></thead><tbody>' +
        t.honor.slice().sort(function (x, y) { return x.jenis === 'bonus' ? 1 : y.jenis === 'bonus' ? -1 : String(x.tanggal).localeCompare(String(y.tanggal)); }).map(function (h) { return '<tr><td style="white-space:nowrap">' + (h.jenis === 'bonus' ? 'Bonus target' : e(F.tgl(h.tanggal))) + '</td><td>' + e(String(h.klasifikasi || '').replace(/ · pertemuan ke-\d+$/, '')) + (h.status !== 'PAID' ? ' ' + statusHonor(h.status) : '') + '</td><td class="kanan angka" style="white-space:nowrap">' + F.rp(h.nominal) + '</td></tr>'; }).join('') +
        '</tbody></table></div></section>' : '') +
      '<div id="bukti-trx" class="mt16">' + (t.bukti_url ? UI2.muatSebaris('Memuat bukti…') : '') + '</div>',
      kaki: owner && t.status !== 'batal' && t.sumber === 'honor' ? '<button type="button" class="btn bahaya" data-x="batal">Batalkan pembayaran honor</button><span class="tumbuh"></span><button type="button" class="btn" data-tutup>Tutup</button>' : (owner && t.status !== 'batal' ? '<button type="button" class="btn bahaya" data-x="batal">Batalkan</button><button type="button" class="btn primer" data-x="ubah">' + ik('pensil', 'k') + 'Ubah</button>' : '<button type="button" class="btn" data-tutup>Tutup</button>') });
    if (t.bukti_url) API.berkas(t.bukti_url).then(function (u) { var w = m.el.querySelector('#bukti-trx'); if (w) w.innerHTML = '<div class="kecil redup">Bukti</div>' + (/pdf/.test(u) ? '<a class="btn kecil mt8" href="' + e(u) + '" target="_blank" rel="noopener">Buka PDF</a>' : '<img src="' + e(u) + '" alt="Bukti" style="width:100%;border-radius:12px;margin-top:6px;border:1px solid var(--garis)">'); }).catch(function () { });
    m.on('click', '[data-x=ubah]', function () { formTrx(d, t); });
    m.on('click', '[data-x=batal]', function () { UI2.mintaTeks({ judul: 'Batalkan transaksi?', pesan: 'Transaksi tidak dihapus — ditandai batal dan tidak dihitung di saldo.', label: 'Alasan pembatalan', ok: 'Batalkan transaksi', bahaya: true }).then(function (al) { if (al) API.T('kas.batal', { trx_id: t.trx_id, alasan: al }).then(function () { m.tutup(); MR.UI.toast('Transaksi dibatalkan.', 'ok'); R.muatUlang(); }).catch(MR.UI.galat); }); });
  }

  /* ================= Honor pelatih ================= */
  R.daftar('honor', {
    judul: 'Honor Pelatih', kerangka: 'dashboard', peran: OA,
    render: function (ctx) {
      var st = ctx.st; st.bulan = st.bulan || UI2.bulanIni(); st.htab = st.htab || ctx.q.tab || 'rekap';
      var tabs = (Sesi.punya('honor.rekap_lihat') ? [{ v: 'rekap', label: 'Rekap bulanan', ikon: 'grafik' }] : []).concat(Sesi.punya('honor.rekap_lihat') || Sesi.punya('honor.bayar') || Sesi.punya('honor.atur') ? [{ v: 'tagihan', label: 'Siap dibayar', ikon: 'koin' }] : []);
      if (Sesi.punya('honor.atur')) tabs.push({ v: 'atur', label: 'Pengaturan pencairan', ikon: 'slider' });
      if (!tabs.some(function (t) { return t.v === st.htab; })) st.htab = (tabs[0] || {}).v || 'rekap';
      ctx.on('seg', '.seg[data-seg=htab]', function (x, ev) { st.htab = ev.detail.v; R.tampilkan({ diam: true, bingkai: true }); });
      if (st.htab === 'tagihan') return W.halTagihanHonor(ctx, tabs);
      if (st.htab === 'atur') return W.halAturHonor(ctx, tabs);
      return API.Q('honor.rekap', { bulan: st.bulan }).then(function (d) {
        if (ctx.basi()) return;
        var stt = d.status_total || {};
        var multiWil = {}; d.pelatih.forEach(function (p) { p.kategori.forEach(function (k) { multiWil[k.wilayah || '-'] = 1; }); }); multiWil = Object.keys(multiWil).length > 1;
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Rekap Honor Pelatih</h1><p>Honor dihitung per pertemuan usai dari matriks kota × program × lokasi × tipe peserta (honor khusus diutamakan), ditambah bonus target bulanan.</p></div><div class="aksi">' + UI2.pilihBulan(st.bulan) +
          (Sesi.punya('laporan.ekspor') ? '<button type="button" class="btn" data-a="excel">' + ik('unduh') + 'Excel</button><button type="button" class="btn" data-a="pdf">' + ik('cetak') + 'PDF</button>' : '') +
          '</div></div>' + UI2.seg('htab', tabs, st.htab) +
          (d.tertutup ? '<div class="peringatan info mt12">' + ik('gembok') + '<div><b>Bulan sudah ditutup</b>Rekap ini terkunci dan sesuai ringkasan tutup bulan.</div></div>' : '') +
          (d.pencairan ? '<div class="status-honor mt12">' + [['lunas', 'Sudah dibayar', 'ok'], ['siap', 'Siap dibayar', 'info'], ['menunggu', 'Menunggu verifikasi', 'warn'], ['belum', 'Belum tercatat (sebelum ' + F.tgl(d.pencairan.mulai) + ')', 'netral']].filter(function (x) { return stt[x[0]]; }).map(function (x) { return '<span class="status ' + x[2] + ' polos">' + e(x[1]) + ' · ' + F.rp(stt[x[0]]) + '</span>'; }).join('') + (stt.siap && d.bolehBayar ? '<button type="button" class="btn kecil primer" data-a="bayarHonor">' + ik('koin', 'k') + 'Bayar honor</button>' : '') + '</div>' : '') +
          '<div class="grid g4 kpi-baris stagger mt16">' + UI2.kpi({ i: 0, label: 'Total honor', nilai: F.rpR(d.total), rp: true, ikon: 'koin', warna: 'hijau', sub: 'Sesi ' + F.rpR(d.honor_sesi || 0) + ' + bonus ' + F.rpR(d.bonus || 0) }) + UI2.kpi({ i: 1, label: 'Sesi dihitung', nilai: d.total_sesi, ikon: 'absen' }) + UI2.kpi({ i: 2, label: 'Bonus target', nilai: F.rpR(d.bonus || 0), rp: true, ikon: 'piala', warna: 'oranye', sub: d.pelatih.filter(function (p) { return p.bonus > 0; }).length + ' pelatih mencapai target' }) + UI2.kpi({ i: 3, label: 'Pelatih bertugas', nilai: d.pelatih.length, ikon: 'peluit', warna: 'ungu' }) + '</div>' +
          (d.bonus_target && d.bonus_target.length ? '<div class="baris bungkus mt12 kecil redup" style="gap:6px">' + ik('piala', 'k') + 'Bonus target: ' + d.bonus_target.map(function (t) { return '<span class="chip">' + t.min + (t.maks ? '–' + t.maks : '+') + ' sesi = ' + F.rp(t.bonus) + '</span>'; }).join('') + '</div>' : '') +
          (d.bolehTarif ? '<p class="kecil redup mt12">' + ik('info', 'k') + ' Ubah tarif di <a href="#/harga">Harga, Tarif & Aturan</a>. Perubahan berlaku sesuai tanggal mulai, bukan mundur.</p>' : '') +
          (d.pelatih.length ? '<div class="grid g2 mt16 stagger">' + d.pelatih.map(function (p, i) {
            return '<div class="kartu pad klik" data-a="buka" data-id="' + e(p.coach_id) + '" tabindex="0" role="button" style="--i:' + i + '"><div class="baris">' + UI2.avatar(p.nama) + '<div class="tumpuk tumbuh"><b>' + e(p.nama) + '</b><span class="kecil redup">' + e(p.lisensi || 'Tanpa lisensi') + ' · ' + p.total_sesi + ' sesi</span></div><b class="nominal" style="font:800 18px var(--f-judul)">' + F.rp(p.total) + '</b></div>' +
              '<div class="tumpuk mt12" style="gap:6px">' + p.kategori.map(function (k) { return '<div class="baris ujung kecil"><span class="baris bungkus" style="gap:6px">' + UI2.lencana(k.kategori) + (k.wilayah && multiWil ? '<span class="tag-kecil">' + e(k.wilayah) + '</span>' : '') + (k.khusus ? '<span class="status ungu polos">Tarif khusus</span>' : '') + '</span><span class="angka">' + k.sesi + ' × ' + F.rp(k.tarif) + ' = <b>' + F.rp(k.subtotal) + '</b></span></div>'; }).join('') +
              (p.status_total ? '<div class="baris bungkus kecil mt8" style="gap:6px">' + (p.status_total.lunas ? '<span class="status ok polos">Lunas ' + F.rpR(p.status_total.lunas) + '</span>' : '') + (p.status_total.siap ? '<span class="status info polos">Siap ' + F.rpR(p.status_total.siap) + '</span>' : '') + (p.status_total.menunggu ? '<span class="status warn polos">Verifikasi ' + F.rpR(p.status_total.menunggu) + '</span>' : '') + '</div>' : '') +
              '<div class="baris ujung kecil garis-atas"><span class="baris" style="gap:6px">' + ik('piala', 'k') + 'Bonus target' + (p.bonus_tier ? ' <span class="status ok polos">' + p.bonus_tier.min + (p.bonus_tier.maks ? '–' + p.bonus_tier.maks : '+') + ' sesi</span>' : '') + '</span><b class="angka">' + (p.bonus ? F.rp(p.bonus) : '<span class="redup">' + W.sisaTarget(p.total_sesi, d.bonus_target) + '</span>') + '</b></div></div>' + '</div>';
          }).join('') + '</div>' : '<div class="kartu pad mt16">' + MR.UI.kosong('Belum ada sesi dihitung', 'Rekap muncul setelah pelatih mengisi absensi.') + '</div>');
        ctx.on('change', '[name=bulan]', function (i) { if (i.value) { st.bulan = i.value; R.tampilkan({ diam: true, bingkai: true }); } });
        ctx.aksi({
          buka: function (t) { var p = d.pelatih.filter(function (x) { return x.coach_id === t.dataset.id; })[0]; if (p) rincianHonor(p, d); },
          bayarHonor: function () { W.formBayarHonor({}); },
          excel: function () {
            var tier = function (p) { return p.bonus_tier ? p.bonus_tier.min + (p.bonus_tier.maks ? '–' + p.bonus_tier.maks : '+') + ' sesi' : '-'; };
            Xlsx.unduh('Honor_Pelatih_' + d.bulan, [
              { nama: 'Rekap', kolom: ['Pelatih', 'Lisensi', 'Sesi dihitung', 'Honor sesi', 'Target tercapai', 'Bonus target', 'Total honor'], baris: d.pelatih.map(function (p) { return [p.nama, p.lisensi, p.total_sesi, p.honor_sesi, tier(p), p.bonus, p.total]; }).concat([['TOTAL', '', d.total_sesi, d.honor_sesi, '', d.bonus, d.total]]) },
              { nama: 'Per kategori', kolom: ['Pelatih', 'Kategori sesi', 'Wilayah', 'Sesi', 'Tarif', 'Subtotal', 'Tarif khusus'], baris: [].concat.apply([], d.pelatih.map(function (p) { return p.kategori.map(function (k) { return [p.nama, k.kategori, k.wilayah, k.sesi, k.tarif, k.subtotal, k.khusus ? 'Ya' : '']; }); })) },
              { nama: 'Rincian', kolom: ['Pelatih', 'Tanggal', 'Kategori', 'Wilayah', 'Kolam', 'Peserta', 'Tarif', 'Catatan inval'], baris: [].concat.apply([], d.pelatih.map(function (p) { return p.rincian.map(function (r) { return [p.nama, r.tanggal, r.kategori, r.wilayah || '', r.kolam, r.peserta, r.tarif, r.pengganti || '']; }); })) },
              { nama: 'Aturan bonus', kolom: ['Dari (sesi)', 'Sampai (sesi)', 'Bonus'], baris: (d.bonus_target || []).map(function (t) { return [t.min, t.maks || 'tanpa batas', t.bonus]; }) }]);
          },
          pdf: function (b) { MR.UI.kerja(b, function () { return API.Q('laporan.buat', { jenis: 'honor', bulan: d.bulan }, { segar: true }); }).then(unduhPdf).catch(function () { }); },
        });
        ctx.nanti(function () { UI2.hidupkan(ctx.el); });
      });
    }
  });
  function rincianHonor(p, d) {
    var m = MR.UI.laci({ lebar: true, judul: p.nama, sub: 'Rincian honor ' + e(F.bulan(d.bulan)) + ' · ' + p.total_sesi + ' sesi · ' + F.rp(p.total), isi:
      '<div class="grid g3 ringkas-honor">' + [['Honor sesi', F.rp(p.honor_sesi)], ['Bonus target', p.bonus ? F.rp(p.bonus) : W.sisaTarget(p.total_sesi, d.bonus_target), !p.bonus], ['Total honor', F.rp(p.total)]].map(function (x) { return '<div class="kartu pad"><div class="kecil redup">' + x[0] + '</div><b class="nominal' + (x[2] ? ' teks' : '') + '">' + e(x[1]) + '</b></div>'; }).join('') + '</div><div class="mt16"></div>' +
      UI2.tabel({ baris: p.rincian, kolom: [{ label: 'Tanggal', f: function (r) { return e(F.tglHari(r.tanggal)); } }, { label: 'Kategori', f: function (r) { return UI2.lencana(r.kategori) + (r.sesi_lebih ? ' <span class="status warn polos">lebih</span>' : ''); } }, { label: 'Peserta', f: function (r) { return e(r.peserta) + (r.pengganti ? '<div class="kecil redup">' + ik('info', 'k') + ' ' + e(r.pengganti) + '</div>' : ''); } }, { label: 'Kolam', f: function (r) { return e(r.kolam) + (r.wilayah ? '<div class="kecil redup">' + e(r.wilayah) + '</div>' : ''); } }, { label: 'Status', f: function (r) { return statusHonor(r.status, r.expense_id); } }, { label: 'Tarif', kanan: true, f: function (r) { return '<span class="nominal">' + F.rp(r.tarif) + '</span>'; } }] }),
      kaki: '<button type="button" class="btn" data-tutup>Tutup</button>' });
  }


  /* ================= Laporan Rekapitulasi (v1.3): harian · bulanan · tahunan ================= */
  R.daftar('laporan', {
    judul: 'Laporan Rekapitulasi', kerangka: 'dashboard', peran: OA,
    render: function (ctx) {
      var st = ctx.st; st.mode = st.mode || 'harian'; st.tanggal = st.tanggal || UI2.hariIni(); st.bulan = st.bulan || UI2.bulanIni(); st.tahun = st.tahun || UI2.hariIni().slice(0, 4);
      var arg = function () { return st.mode === 'harian' ? { mode: 'harian', tanggal: st.tanggal } : st.mode === 'bulanan' ? { mode: 'bulanan', bulan: st.bulan } : { mode: 'tahunan', tahun: st.tahun }; };
      return API.Q('laporan.rekap', arg()).then(function (r) {
        if (ctx.basi()) return;
        var th = Number(r.hariIni.slice(0, 4)), tahunOps = []; for (var y = th; y >= th - 4; y--) tahunOps.push(String(y));
        var pilih = st.mode === 'harian' ? '<input class="inp" type="date" name="tanggal" value="' + e(st.tanggal) + '" max="' + e(r.hariIni) + '" style="width:auto">' : st.mode === 'bulanan' ? UI2.pilihBulan(st.bulan) : '<select class="inp" name="tahun" style="width:auto">' + tahunOps.map(function (x) { return '<option' + (x === st.tahun ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>';
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Laporan Rekapitulasi</h1><p>Pratinjau langsung dari data terbaru. ' + (r.bisa.kas ? '' : 'Bagian kas tidak ditampilkan (butuh izin Arus Kas). ') + (r.bisa.honor ? '' : 'Bagian honor tidak ditampilkan (butuh izin Rekap Honor).') + '</p></div><div class="aksi">' +
            (r.bisa.ekspor ? '<button type="button" class="btn" data-a="excel">' + ik('unduh') + 'Unduh Excel</button><button type="button" class="btn primer" data-a="pdf">' + ik('cetak') + 'Unduh PDF</button>' : '') + '</div></div>' +
          '<div class="baris bungkus" style="gap:10px">' + UI2.seg('mode', [{ v: 'harian', label: 'Harian', ikon: 'kalender' }, { v: 'bulanan', label: 'Bulanan', ikon: 'grafik' }, { v: 'tahunan', label: 'Tahunan', ikon: 'data' }], st.mode) + pilih + '<span class="kecil redup">' + e(r.label) + '</span></div>' +
          '<div id="isi-laporan" class="mt16">' + (r.mode === 'harian' ? isiHarian(r) : r.mode === 'bulanan' ? isiBulanan(r) : isiTahunan(r)) + '</div>';
        function ganti() { R.tampilkan({ diam: true, bingkai: true }); }
        ctx.on('seg', '.seg[data-seg=mode]', function (s, ev) { st.mode = ev.detail.v; ganti(); });
        ctx.on('change', '[name=tanggal]', function (i) { if (i.value) { st.tanggal = i.value; ganti(); } });
        ctx.on('change', '[name=bulan]', function (i) { if (i.value) { st.bulan = i.value; ganti(); } });
        ctx.on('change', '[name=tahun]', function (i) { st.tahun = i.value; ganti(); });
        ctx.aksi({
          pdf: function (b) { MR.UI.kerja(b, function () { return API.Q('laporan.buat', Object.assign({ jenis: 'rekap' }, arg()), { segar: true }); }).then(unduhPdf).catch(function () { }); },
          excel: function () { Xlsx.unduh('Laporan_' + r.mode + '_' + r.periode, excelRekap(r)); }
        });
        ctx.nanti(function () {
          UI2.hidupkan(ctx.el);
          var g = ctx.el.querySelector('#g-tahunan'); if (!g) return;
          var lbl = r.bulan.map(function (x) { return x.nama.slice(0, 3); });
          if (r.bisa.kas) Grafik.kolom(g, { label: lbl, seri: [{ nama: 'Pemasukan', warna: '#0369A1', nilai: r.bulan.map(function (x) { return x.masuk; }) }, { nama: 'Pengeluaran', warna: '#C2410C', nilai: r.bulan.map(function (x) { return x.keluar; }) }], fmt: F.rp, judul: 'Pemasukan dan pengeluaran per bulan ' + r.periode });
          else Grafik.kolom(g, { label: lbl, seri: [{ nama: 'Sesi dihitung', warna: '#0369A1', nilai: r.bulan.map(function (x) { return x.sesi; }) }], judul: 'Sesi dihitung per bulan ' + r.periode });
          var g2 = ctx.el.querySelector('#g-tahunan-siswa');
          if (g2) Grafik.kolom(g2, { label: lbl, seri: [{ nama: 'Pendaftaran baru', warna: '#0369A1', nilai: r.bulan.map(function (x) { return x.pendaftaran_baru; }) }, { nama: 'Perpanjangan', warna: '#C2410C', nilai: r.bulan.map(function (x) { return x.perpanjangan; }) }], judul: 'Pendaftaran & perpanjangan per bulan' });
        });
      });
    }
  });
  function kpiRp(i, label, v, ikon, warna, sub) { return UI2.kpi({ i: i, label: label, nilai: F.rpR(v), rp: true, ikon: ikon, warna: warna, sub: sub }); }
  function isiHarian(r) {
    var k = r.ringkas, h = k.hadir;
    return '<div class="grid g4 kpi-baris stagger">' + UI2.kpi({ i: 0, label: 'Sesi terjadwal', nilai: k.sesi, ikon: 'kalender' }) + UI2.kpi({ i: 1, label: 'Sudah diabsen', nilai: k.diabsen, ikon: 'absen', warna: 'hijau', sub: k.dihitung + ' dihitung honor' }) + UI2.kpi({ i: 2, label: 'Belum diabsen', nilai: k.belum, ikon: 'jam', warna: k.belum ? 'oranye' : 'navy' }) + UI2.kpi({ i: 3, label: 'Hadir · Izin · Hangus', nilai: h.Hadir + ' · ' + h.Izin + ' · ' + h.Hangus, ikon: 'orang2', warna: 'ungu', sub: 'Pendaftaran masuk ' + r.pendaftaran.masuk + ' · diverifikasi ' + r.pendaftaran.diverifikasi }) + '</div>' +
      '<section class="kartu mt16"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Sesi / pertemuan</h2><p>' + r.sesi.length + ' sesi terjadwal</p></div></div>' +
        UI2.tabel({ baris: r.sesi, kosong: 'Tidak ada sesi terjadwal', kosongSub: 'Tidak ada jadwal pada tanggal ini.', kolom: [{ label: 'Jam', f: function (x) { return '<b class="angka" style="white-space:nowrap">' + e(x.jam) + '</b>'; } }, { label: 'Peserta', f: function (x) { return '<div class="tumpuk"><b>' + e(x.peserta) + '</b><small class="redup">' + e(x.paket) + (x.pertemuan_ke ? ' · pertemuan ke-' + x.pertemuan_ke : '') + '</small></div>'; } }, { label: 'Kategori', f: function (x) { return UI2.lencana(x.kategori); } }, { label: 'Pelatih', f: function (x) { return e(x.pelatih) + (x.pengganti ? '<div class="kecil redup">inval: ' + e(x.pengganti) + '</div>' : ''); } }, { label: 'Kolam', f: function (x) { return e(x.kolam) + (x.wilayah ? '<div class="kecil redup">' + e(x.wilayah) + '</div>' : ''); } }, { label: 'Status', f: function (x) { return '<span class="status ' + (x.status === 'Dihitung' ? 'ok' : x.status === 'Belum diabsen' ? 'warn' : 'info') + '">' + e(x.status) + '</span>'; } }] }) + '</section>' +
      (r.kas ? '<section class="kartu mt16"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Transaksi kas hari ini</h2><p>Masuk ' + F.rp(r.kas.ringkas.masuk) + ' · Keluar ' + F.rp(r.kas.ringkas.keluar) + ' · Bersih <b class="' + (r.kas.ringkas.saldo >= 0 ? 'naik' : 'turun') + '">' + F.rp(r.kas.ringkas.saldo) + '</b></p></div></div>' +
        UI2.tabel({ baris: r.kas.rows, kosong: 'Tidak ada transaksi', kosongSub: 'Belum ada transaksi kas pada tanggal ini.', kolom: [{ label: 'Kategori', f: function (t) { return '<span class="tag-kecil">' + e(t.kategori) + '</span>'; } }, { label: 'Uraian', f: function (t) { return '<div class="tumpuk"><b>' + e(t.nama) + '</b>' + (t.penjelasan ? '<small class="redup">' + e(t.penjelasan) + '</small>' : '') + '</div>'; } }, { label: 'Nominal', kanan: true, f: function (t) { return '<span class="nominal ' + (t.tipe === 'Pemasukan' ? 'masuk' : 'keluar') + '">' + (t.tipe === 'Pemasukan' ? '+' : '−') + F.rp(t.nominal) + '</span>'; } }] }) + '</section>' : '');
  }
  function isiBulanan(r) {
    var s = r.sesi, kas = r.kas, hn = r.honor;
    return '<div class="grid g4 kpi-baris stagger">' + UI2.kpi({ i: 0, label: 'Sesi dihitung', nilai: s.dihitung, ikon: 'absen', sub: s.tidak_dihitung + ' sesi tidak dihitung' }) + UI2.kpi({ i: 1, label: 'Kehadiran', nilai: s.hadir.Hadir, ikon: 'orang2', warna: 'ungu', sub: 'Izin ' + s.hadir.Izin + ' · Hangus ' + s.hadir.Hangus }) + UI2.kpi({ i: 2, label: 'Pendaftaran baru', nilai: r.pendaftaran.baru, ikon: 'tambahOrang', warna: 'hijau' }) + UI2.kpi({ i: 3, label: 'Perpanjangan', nilai: r.pendaftaran.perpanjangan, ikon: 'segar', warna: 'oranye' }) + '</div>' +
      (kas ? '<div class="grid g4 kpi-baris stagger mt16">' + kpiRp(0, 'Pemasukan', kas.ringkas.masuk, 'naik', 'hijau', kas.ringkas.jumlah + ' transaksi') + kpiRp(1, 'Pengeluaran', kas.ringkas.keluar, 'turun', 'oranye') + kpiRp(2, 'Saldo bulan ini', kas.ringkas.saldo_bulan, 'dompet', kas.ringkas.saldo_bulan >= 0 ? 'hijau' : 'merah') + kpiRp(3, 'Saldo akhir', kas.ringkas.saldo_akhir, 'uang', 'navy', 'Saldo awal ' + F.rpR(kas.ringkas.saldo_awal)) + '</div>' +
        '<div class="grid g2 mt16"><section class="kartu"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Pemasukan per kategori</h2></div></div><div class="kartu-isi">' + (kas.pemasukan.length ? Grafik.batangH(kas.pemasukan.map(function (x) { return { nama: x.nama + ' · ' + x.jumlah + '×', nilai: x.nilai, warna: '#0369A1' }; }), { fmt: F.rpR }) : '<p class="kecil redup">Belum ada pemasukan.</p>') + '</div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Pengeluaran per kategori</h2></div></div><div class="kartu-isi">' + (kas.pengeluaran.length ? Grafik.batangH(kas.pengeluaran.map(function (x) { return { nama: x.nama + ' · ' + x.jumlah + '×', nilai: x.nilai, warna: '#C2410C' }; }), { fmt: F.rpR }) : '<p class="kecil redup">Belum ada pengeluaran.</p>') + '</div></section></div>' : '') +
      '<div class="grid g-1-2 mt16"><section class="kartu"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Sesi per kategori</h2></div></div>' + UI2.tabel({ baris: s.per_kategori, kosong: 'Belum ada sesi', kosongSub: 'Belum ada sesi dihitung bulan ini.', kolom: [{ label: 'Kategori', f: function (x) { return UI2.lencana(x.kategori); } }, { label: 'Sesi', kanan: true, k: 'sesi' }] }) + '</section>' +
      (hn ? '<section class="kartu"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Honor pelatih</h2><p>Termasuk bonus target sesi · total ' + F.rp(hn.total) + '</p></div></div>' + UI2.tabel({ baris: hn.pelatih, kosong: 'Belum ada honor', kosongSub: 'Belum ada sesi dihitung.', kolom: [{ label: 'Pelatih', f: function (x) { return '<div class="tumpuk"><b>' + e(x.nama) + '</b><small class="redup">' + e(x.kategori) + '</small></div>'; } }, { label: 'Sesi', kanan: true, k: 'sesi' }, { label: 'Honor sesi', kanan: true, f: function (x) { return F.rp(x.honor_sesi); } }, { label: 'Bonus', kanan: true, f: function (x) { return x.bonus ? F.rp(x.bonus) : '<span class="redup">—</span>'; } }, { label: 'Total', kanan: true, f: function (x) { return '<b class="nominal">' + F.rp(x.total) + '</b>'; } }] }) + '</section>' : '') + '</div>';
  }
  function isiTahunan(r) {
    var t = r.total, kas = t.masuk !== undefined, hn = t.honor !== undefined;
    return '<div class="grid g4 kpi-baris stagger">' + UI2.kpi({ i: 0, label: 'Sesi dihitung', nilai: t.sesi, ikon: 'absen' }) + UI2.kpi({ i: 1, label: 'Pendaftaran baru', nilai: t.pendaftaran_baru, ikon: 'tambahOrang', warna: 'hijau', sub: 'Perpanjangan ' + t.perpanjangan }) +
        (kas ? kpiRp(2, 'Pemasukan', t.masuk, 'naik', 'hijau', 'Pengeluaran ' + F.rpR(t.keluar)) + kpiRp(3, 'Saldo bersih', t.saldo, 'dompet', t.saldo >= 0 ? 'hijau' : 'merah') : '') + (!kas && hn ? kpiRp(2, 'Honor pelatih', t.honor, 'koin', 'ungu') : '') + '</div>' +
      '<div class="grid g2 mt16"><section class="kartu"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>' + (kas ? 'Arus kas per bulan' : 'Sesi per bulan') + '</h2></div></div><div class="kartu-isi"><div id="g-tahunan"></div></div></section>' +
      '<section class="kartu"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Pendaftaran & perpanjangan</h2></div></div><div class="kartu-isi"><div id="g-tahunan-siswa"></div></div></section></div>' +
      '<section class="kartu mt16"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Tabel per bulan</h2><p>Angka lengkap di balik grafik</p></div></div>' +
        UI2.tabel({ baris: r.bulan.concat([Object.assign({ nama: 'Total', total: true }, t)]), kolom: [{ label: 'Bulan', f: function (x) { return '<b>' + e(x.nama) + '</b>'; } }, { label: 'Sesi', kanan: true, k: 'sesi' }, { label: 'Baru', kanan: true, k: 'pendaftaran_baru' }, { label: 'Perpanjangan', kanan: true, k: 'perpanjangan' }]
          .concat(kas ? [{ label: 'Pemasukan', kanan: true, f: function (x) { return '<span class="nominal masuk">' + F.rp(x.masuk) + '</span>'; } }, { label: 'Pengeluaran', kanan: true, f: function (x) { return '<span class="nominal keluar">' + F.rp(x.keluar) + '</span>'; } }, { label: 'Saldo', kanan: true, f: function (x) { return '<b class="' + (x.saldo >= 0 ? 'naik' : 'turun') + '">' + F.rp(x.saldo) + '</b>'; } }] : [])
          .concat(hn ? [{ label: 'Honor', kanan: true, f: function (x) { return F.rp(x.honor); } }] : []) }) + '</section>';
  }
  function excelRekap(r) {
    if (r.mode === 'harian') {
      var sh = [{ nama: 'Ringkasan', kolom: ['Keterangan', 'Nilai'], baris: [['Tanggal', r.periode], ['Sesi terjadwal', r.ringkas.sesi], ['Sudah diabsen', r.ringkas.diabsen], ['Dihitung', r.ringkas.dihitung], ['Belum diabsen', r.ringkas.belum], ['Hadir', r.ringkas.hadir.Hadir], ['Izin', r.ringkas.hadir.Izin], ['Hangus', r.ringkas.hadir.Hangus], ['Pendaftaran masuk', r.pendaftaran.masuk], ['Pendaftaran diverifikasi', r.pendaftaran.diverifikasi]].concat(r.kas ? [['Kas masuk', r.kas.ringkas.masuk], ['Kas keluar', r.kas.ringkas.keluar], ['Kas bersih', r.kas.ringkas.saldo]] : []) },
        { nama: 'Sesi', kolom: ['Jam', 'Peserta (status)', 'Paket', 'Kategori', 'Pelatih', 'Inval', 'Kolam', 'Wilayah', 'Pertemuan ke', 'Status'], baris: r.sesi.map(function (x) { return [x.jam, x.peserta, x.paket, x.kategori, x.pelatih, x.pengganti || '', x.kolam, x.wilayah || '', x.pertemuan_ke, x.status]; }) }];
      if (r.kas) sh.push({ nama: 'Kas', kolom: ['ID', 'Tipe', 'Kategori', 'Uraian', 'Keterangan', 'Nominal'], baris: r.kas.rows.map(function (t) { return [t.trx_id, t.tipe, t.kategori, t.nama, t.penjelasan || '', t.nominal]; }) });
      return sh;
    }
    if (r.mode === 'bulanan') {
      var b = [{ nama: 'Ringkasan', kolom: ['Keterangan', 'Nilai'], baris: [['Periode', r.label], ['Sesi total', r.sesi.total], ['Sesi dihitung', r.sesi.dihitung], ['Sesi tidak dihitung', r.sesi.tidak_dihitung], ['Hadir', r.sesi.hadir.Hadir], ['Izin', r.sesi.hadir.Izin], ['Hangus', r.sesi.hadir.Hangus], ['Pendaftaran baru', r.pendaftaran.baru], ['Perpanjangan', r.pendaftaran.perpanjangan]].concat(r.kas ? [['Pemasukan', r.kas.ringkas.masuk], ['Pengeluaran', r.kas.ringkas.keluar], ['Saldo bulan ini', r.kas.ringkas.saldo_bulan], ['Saldo awal', r.kas.ringkas.saldo_awal], ['Saldo akhir', r.kas.ringkas.saldo_akhir]] : []).concat(r.honor ? [['Total honor pelatih', r.honor.total], ['Bonus target', r.honor.bonus]] : []) },
        { nama: 'Sesi per kategori', kolom: ['Kategori', 'Sesi dihitung'], baris: r.sesi.per_kategori.map(function (x) { return [x.kategori, x.sesi]; }) }];
      if (r.kas) b.push({ nama: 'Kas per kategori', kolom: ['Tipe', 'Kategori', 'Transaksi', 'Nominal'], baris: r.kas.pemasukan.map(function (x) { return ['Pemasukan', x.nama, x.jumlah, x.nilai]; }).concat(r.kas.pengeluaran.map(function (x) { return ['Pengeluaran', x.nama, x.jumlah, x.nilai]; })) });
      if (r.honor) b.push({ nama: 'Honor', kolom: ['Pelatih', 'Rincian kategori', 'Sesi', 'Honor sesi', 'Bonus target', 'Total honor'], baris: r.honor.pelatih.map(function (x) { return [x.nama, x.kategori, x.sesi, x.honor_sesi, x.bonus, x.total]; }).concat([['TOTAL', '', r.honor.total_sesi, r.honor.honor_sesi, r.honor.bonus, r.honor.total]]) });
      return b;
    }
    var kas = r.total.masuk !== undefined, hn = r.total.honor !== undefined;
    return [{ nama: 'Per bulan', kolom: ['Bulan', 'Sesi dihitung', 'Pendaftaran baru', 'Perpanjangan'].concat(kas ? ['Pemasukan', 'Pengeluaran', 'Saldo bersih'] : []).concat(hn ? ['Honor pelatih'] : []),
      baris: r.bulan.concat([Object.assign({ nama: 'TOTAL' }, r.total)]).map(function (x) { return [x.nama, x.sesi, x.pendaftaran_baru, x.perpanjangan].concat(kas ? [x.masuk, x.keluar, x.saldo] : []).concat(hn ? [x.honor] : []); }) }];
  }

  /* ================= Tutup bulan ================= */
  R.daftar('tutup-bulan', {
    judul: 'Tutup Bulan', kerangka: 'tabel', peran: OA,
    render: function (ctx) {
      return API.Q('tutup.list').then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Tutup Bulan</h1><p>Setelah ditutup, transaksi kas dan koreksi absensi bulan tersebut hanya bisa diubah Owner dengan alasan. Ringkasan kas & honor disimpan sebagai arsip.</p></div></div>' +
          '<div class="grid g3 stagger">' + d.rows.map(function (r, i) {
            return '<div class="kartu pad" style="--i:' + i + '"><div class="baris ujung"><b style="font:700 16px var(--f-judul)">' + e(r.nama) + '</b>' + (r.tertutup ? '<span class="status ok">' + ik('gembok', 'k') + 'Ditutup</span>' : r.bisaTutup ? '<span class="status warn">Belum ditutup</span>' : '<span class="status info">Berjalan</span>') + '</div>' +
              '<div class="tumpuk mt12 kecil" style="gap:6px"><div class="baris ujung"><span class="redup">Pemasukan</span><b class="nominal masuk">' + F.rp(r.kas.masuk) + '</b></div><div class="baris ujung"><span class="redup">Pengeluaran</span><b class="nominal keluar">' + F.rp(r.kas.keluar) + '</b></div><div class="baris ujung"><span class="redup">Saldo</span><b class="nominal">' + F.rp(r.kas.saldo) + '</b></div>' +
              (r.ringkasan ? '<div class="baris ujung"><span class="redup">Honor (' + r.ringkasan.sesi + ' sesi)</span><b class="nominal">' + F.rp(r.ringkasan.honor_total) + '</b></div>' : '') + '</div>' +
              (r.tertutup ? '<p class="kecil redup mt12">Oleh ' + e(r.ditutup_oleh) + ' · ' + e(F.waktu(r.waktu)) + '</p>' : r.bisaTutup && d.boleh ? '<button type="button" class="btn primer lebar mt12" data-a="tutup" data-p="' + e(r.periode) + '">' + ik('gembok', 'k') + 'Tutup ' + e(r.nama) + '</button>' : '') + '</div>';
          }).join('') + '</div>';
        ctx.aksi({ tutup: function (b) {
          var r = d.rows.filter(function (x) { return x.periode === b.dataset.p; })[0];
          MR.UI.konfirmasi({ judul: 'Tutup ' + r.nama + '?', pesan: 'Saldo bulan ini ' + F.rp(r.kas.saldo) + '. Setelah ditutup, perubahan hanya oleh Owner dengan alasan. Tindakan ini tidak bisa dibatalkan.', ok: 'Tutup bulan' }).then(function (y) {
            if (y) MR.UI.kerja(b, function () { return API.T('tutup.tutup', { periode: r.periode }); }).then(function () { MR.UI.toast(r.nama + ' ditutup.', 'ok'); R.muatUlang(); }).catch(function () { });
          });
        } });
      });
    }
  });


  /* ================= Honor per sesi usai (v1.4): status, tagihan, pencairan ================= */
  var LABEL_ST_HONOR = { PAID: ['Lunas', 'ok'], READY_TO_PAY: ['Siap dibayar', 'info'], PENDING_VERIFICATION: ['Menunggu verifikasi', 'warn'], BATAL: ['Batal', 'netral'] };
  function statusHonor(st, exp) { var x = LABEL_ST_HONOR[st]; return x ? '<span class="status ' + x[1] + ' polos" title="' + e(exp || '') + '">' + x[0] + '</span>' : '<span class="kecil redup">belum tercatat</span>'; }
  W.statusHonor = statusHonor;
  function deskripsi(nama, items) {
    var sesi = items.filter(function (h) { return h.jenis !== 'bonus'; }).length, bonus = items.length - sesi;
    return 'Honor ' + (sesi ? sesi + ' Sesi' : '') + (sesi && bonus ? ' + ' : '') + (bonus ? 'Bonus' : '') + ' - ' + nama + ': ' + items.map(function (h) { return (h.jenis === 'bonus' ? '' : '#' + h.absen_id + ' ' + F.tgl(h.tanggal).replace(/ \d{4}$/, '') + ' ') + String(h.klasifikasi || '').replace(/ · pertemuan ke-\d+$/, '').replace(/ · /g, ' ') + ' (' + F.ribuan(h.nominal) + ')'; }).join(', ');
  }
  function alasanTidakBisa(x, cfg) { if (x.status === 'PENDING_VERIFICATION') return 'Menunggu verifikasi Admin'; if (cfg.mode === 'batch_periodic' && !x.grup_tutup) return 'Periode belum selesai'; return ''; }

  /* Form "Bayar Honor Pelatih (Dari Sesi Usai)" — terhubung langsung ke item honor, nominal terkunci */
  W.formBayarHonor = function (o) {
    o = o || {};
    return API.Q('honor.tagihan', {}, { segar: true }).then(function (t) {
      if (!t.bolehBayar) { MR.UI.toast('Anda tidak memiliki izin membayar honor (butuh izin Bayar honor & Input kas).', 'warn'); return; }
      var cfg = t.pengaturan, pel = t.pelatih.filter(function (p) { return p.siap.n || p.menunggu.n; }), pilihCoach = o.coach_id || ((pel.filter(function (p) { return p.bisa.n; })[0] || pel[0] || {}).coach_id || ''), dipilih = {}, bukti = null;
      (o.honor_ids || []).forEach(function (id) { dipilih[id] = 1; });
      var m = MR.UI.modal({ judul: 'Input pengeluaran', sub: 'Honor diambil dari sesi yang sudah usai — tidak perlu mengetik nominal.', lebar: true, isi:
        (o.kembali ? '<div class="mode-input">' + UI2.seg('modeInput', [{ v: 'umum', label: 'Transaksi umum', ikon: 'dompet' }, { v: 'honor', label: 'Bayar Honor Pelatih (Dari Sesi Usai)', ikon: 'koin' }], 'honor', 'lebar') + '</div>' : '') +
        (pel.length ? '<form class="form" novalidate>' +
          UI2.fld({ k: 'coach_id', label: 'Pelatih', tipe: 'select', opsi: pel.map(function (p) { return { v: p.coach_id, l: p.nama + ' — ' + p.bisa.n + ' siap (' + F.rp(p.bisa.total) + ')' + (p.menunggu.n ? ' · ' + p.menunggu.n + ' menunggu verifikasi' : '') }; }), v: pilihCoach, kosong: false, l: 'l4' }) +
          '<div class="fld l2"><label>Kategori</label><div class="inp terkunci">' + ik('gembok', 'k') + e(t.kategori_honor) + '</div></div>' +
          '<div class="fld" data-k="honor_ids"><label>Item honor siap dibayar <span class="wajib">*</span></label><div class="honor-pilih" id="honor-pilih"></div><span class="galat"></span></div>' +
          '<div class="fld l2"><label>Nominal (otomatis)</label><div class="inp terkunci angka" id="honor-total">Rp0</div></div>' +
          UI2.fld({ k: 'tanggal', label: 'Tanggal bayar', tipe: 'date', v: UI2.hariIni(), l: 'l2', attr: ' max="' + UI2.hariIni() + '"' }) +
          UI2.fld({ k: 'metode', label: 'Metode pembayaran', tipe: 'select', opsi: t.metode, v: 'Transfer Bank', kosong: false, l: 'l2' }) +
          '<div class="fld"><label>Deskripsi (otomatis)</label><textarea class="inp terkunci" id="honor-desk" rows="3" readonly></textarea></div>' +
          '<div class="fld l3" data-k="bukti"><label>Bukti transfer (opsional)</label><input class="inp" type="file" name="bukti_f" accept="image/png,image/jpeg,application/pdf"><span class="galat"></span></div>' +
          UI2.fld({ k: 'catatan', label: 'Catatan (opsional)', l: 'l3' }) +
          '<div class="fld" data-k="alasan" hidden id="fld-alasan"><label>Alasan (bulan sudah ditutup)</label><textarea class="inp" name="alasan" rows="2"></textarea><span class="galat"></span></div>' +
          (cfg.mode === 'batch_periodic' ? '<p class="kecil redup fld">' + ik('info', 'k') + ' Mode pencairan per periode (' + (cfg.periode === 'bulanan' ? 'bulanan' : 'mingguan') + '): satu periode dibayar sekaligus setelah periodenya selesai.</p>' : '') + '</form>'
          : MR.UI.kosong('Tidak ada honor yang menunggu dibayar', 'Honor muncul otomatis setiap pelatih menandai sesi usai.')),
        kaki: '<button type="button" class="btn" data-tutup>Batal</button>' + (pel.length ? '<button type="button" class="btn primer" data-ok>' + ik('cek', 'k') + 'Simpan pengeluaran</button>' : '') });
      UI2.hidupkanSeg(m.el);
      m.el.addEventListener('seg', function (ev) { if (ev.detail.seg === 'modeInput' && ev.detail.v === 'umum' && o.kembali) { m.tutup(); o.kembali(); } });
      if (!pel.length) return;
      var f = m.el.querySelector('form'), wadah = m.el.querySelector('#honor-pilih');
      function itemsCoach() { return t.items.filter(function (x) { return x.coach_id === pilihCoach && x.status !== 'PAID'; }); }
      function terpilih() { return itemsCoach().filter(function (x) { return dipilih[x.honor_id]; }); }
      function gambar() {
        var items = itemsCoach(), grup = {}, urutG = [];
        items.forEach(function (x) { if (!grup[x.grup]) { grup[x.grup] = { label: x.grup_label, items: [] }; urutG.push(x.grup); } grup[x.grup].items.push(x); });
        if (!Object.keys(dipilih).length) items.forEach(function (x) { if (x.bisa_bayar) dipilih[x.honor_id] = 1; });
        wadah.innerHTML = urutG.length ? urutG.map(function (k) {
          var g = grup[k], bisa = g.items.filter(function (x) { return x.bisa_bayar; }), semuaPilih = bisa.length && bisa.every(function (x) { return dipilih[x.honor_id]; });
          return '<div class="honor-grup"><label class="honor-grup-kepala"><input type="checkbox" data-grup="' + e(k) + '"' + (semuaPilih ? ' checked' : '') + (bisa.length ? '' : ' disabled') + '><b class="kecil tumbuh">' + e(g.label) + '</b><span class="kecil angka">' + F.rp(g.items.reduce(function (a, x) { return a + x.nominal; }, 0)) + '</span></label>' +
            g.items.map(function (x) { var why = alasanTidakBisa(x, cfg); return '<label class="honor-item' + (why ? ' redup' : '') + '"><input type="checkbox" data-id="' + e(x.honor_id) + '"' + (dipilih[x.honor_id] && !why ? ' checked' : '') + (why ? ' disabled' : '') + '><span class="tumpuk tumbuh" style="min-width:0"><span class="kecil">' + (x.jenis === 'bonus' ? ik('piala', 'k') + ' <b>Bonus target</b>' : '<b>' + e(F.tglHari(x.tanggal)) + '</b> · #' + e(x.absen_id)) + '</span><span class="kecil redup satu-baris">' + e(String(x.klasifikasi || '').replace(/ · pertemuan ke-\d+$/, '')) + (x.catatan ? ' · ' + e(x.catatan) : '') + (why ? ' · <span class="teks-warn">' + e(why) + '</span>' : '') + '</span></span><b class="angka kecil">' + F.rp(x.nominal) + '</b></label>'; }).join('') + '</div>';
        }).join('') : '<p class="kecil redup">Pelatih ini tidak punya honor yang menunggu.</p>';
        hitung();
      }
      function hitung() {
        var p = terpilih(), total = p.reduce(function (a, x) { return a + x.nominal; }, 0), nama = (pel.filter(function (x) { return x.coach_id === pilihCoach; })[0] || {}).nama || '';
        m.el.querySelector('#honor-total').textContent = F.rp(total);
        m.el.querySelector('#honor-desk').value = p.length ? deskripsi(nama, p) : '—';
        var ok = m.el.querySelector('[data-ok]'); if (ok) ok.disabled = !p.length;
      }
      wadah.addEventListener('change', function (ev) {
        var c = ev.target;
        if (c.dataset.grup) { itemsCoach().filter(function (x) { return x.grup === c.dataset.grup && x.bisa_bayar; }).forEach(function (x) { if (c.checked) dipilih[x.honor_id] = 1; else delete dipilih[x.honor_id]; }); gambar(); return; }
        if (c.dataset.id) {
          var x0 = itemsCoach().filter(function (x) { return x.honor_id === c.dataset.id; })[0];
          if (cfg.mode === 'batch_periodic' && x0) itemsCoach().filter(function (x) { return x.grup === x0.grup && x.bisa_bayar; }).forEach(function (x) { if (c.checked) dipilih[x.honor_id] = 1; else delete dipilih[x.honor_id]; });
          else if (c.checked) dipilih[c.dataset.id] = 1; else delete dipilih[c.dataset.id];
          gambar();
        }
      });
      f.coach_id.addEventListener('change', function () { pilihCoach = f.coach_id.value; dipilih = {}; gambar(); });
      f.bukti_f.addEventListener('change', function () { UI2.bacaBerkas(f.bukti_f.files[0], UI2.KOMPRES_BUKTI).then(function (b) { bukti = b; }, function (er) { MR.UI.tandaiGalat(f, { bukti: er.message }); }); });
      gambar();
      m.el.querySelector('[data-ok]').onclick = function () {
        var v = UI2.baca(f), ids = terpilih().map(function (x) { return x.honor_id; });
        if (!ids.length) { MR.UI.tandaiGalat(f, { honor_ids: 'Centang minimal satu item' }); return; }
        MR.UI.kerja(this, function () { return API.T('honor.bayar', { coach_id: pilihCoach, honor_ids: ids, tanggal: v.tanggal, metode: v.metode, catatan: v.catatan, alasan: v.alasan, bukti: bukti ? { nama: bukti.nama, mime: bukti.mime, base64: bukti.base64 } : null }, { basi: ['kas.', 'honor.', 'dash.admin', 'analitik.', 'laporan.', 'tutup.'] }); }, { form: f }).then(function (r) {
          m.tutup(); MR.UI.toast('Honor ' + r.n + ' item dibayar · ' + F.rp(r.total) + ' · ' + r.trx_id, 'ok', { durasi: 6000 }); R.muatUlang();
        }).catch(function (er) { if (er && /ditutup/i.test(er.message || '')) { m.el.querySelector('#fld-alasan').hidden = false; } });
      };
    }).catch(MR.UI.galat);
  };

  /* Tab "Siap dibayar": ringkasan per pelatih + item per periode */
  W.halTagihanHonor = function (ctx, tabs) {
    var st = ctx.st;
    return API.Q('honor.tagihan', { lunas: true }).then(function (t) {
      if (ctx.basi()) return;
      var cfg = t.pengaturan, total = { siap: 0, menunggu: 0, n: 0 };
      t.pelatih.forEach(function (p) { total.siap += p.siap.total; total.menunggu += p.menunggu.total; total.n += p.siap.n; });
      var lunas = t.items.filter(function (x) { return x.status === 'PAID'; });
      ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Honor Pelatih</h1><p>Honor tercatat otomatis setiap sesi usai (' + (cfg.mode === 'batch_periodic' ? 'dicairkan per periode ' + (cfg.periode === 'bulanan' ? 'bulanan' : 'mingguan') : 'bisa dicairkan per sesi') + (cfg.verifikasi ? ', perlu verifikasi Admin' : '') + '). Sejak ' + e(F.tgl(cfg.mulai)) + '.</p></div><div class="aksi">' + (t.bolehBayar ? '<button type="button" class="btn primer" data-a="bayar">' + ik('koin') + 'Bayar honor</button>' : '') + '</div></div>' + UI2.seg('htab', tabs, st.htab) +
        '<div class="grid g3 kpi-baris stagger mt16">' + UI2.kpi({ i: 0, label: 'Siap dibayar', nilai: F.rpR(total.siap), rp: true, ikon: 'koin', warna: 'hijau', sub: total.n + ' item' }) + UI2.kpi({ i: 1, label: 'Menunggu verifikasi', nilai: F.rpR(total.menunggu), rp: true, ikon: 'jam', warna: 'oranye' }) + UI2.kpi({ i: 2, label: 'Dibayar (2 bulan terakhir)', nilai: F.rpR(lunas.reduce(function (a, x) { return a + x.nominal; }, 0)), rp: true, ikon: 'cekBulat', sub: lunas.length + ' item' }) + '</div>' +
        (t.pelatih.length ? '<div class="grid g2 mt16 stagger">' + t.pelatih.map(function (p, i) {
          var g = t.grup.filter(function (x) { return x.coach_id === p.coach_id; });
          return '<section class="kartu" style="--i:' + i + '"><div class="kartu-kepala">' + UI2.avatar(p.nama) + '<div class="tumpuk tumbuh"><h2>' + e(p.nama) + '</h2><p>' + e(p.wilayah || '') + '</p></div><b class="nominal">' + F.rp(p.siap.total + p.menunggu.total) + '</b></div><div class="kartu-isi tumpuk" style="gap:6px">' +
            g.map(function (x) { return '<div class="baris ujung kecil garis-atas"><span class="tumpuk"><b>' + e(x.label) + '</b><span class="redup">' + x.n + ' item' + (x.menunggu ? ' · ' + x.menunggu + ' menunggu verifikasi' : '') + (cfg.mode === 'batch_periodic' && !x.tutup ? ' · periode berjalan' : '') + '</span></span><b class="angka">' + F.rp(x.total) + '</b></div>'; }).join('') + '</div>' +
            '<div class="kartu-kaki baris">' + (p.menunggu.n && t.bolehAtur ? '<button type="button" class="btn kecil" data-a="verif" data-id="' + e(p.coach_id) + '">' + ik('cek', 'k') + 'Setujui ' + p.menunggu.n + '</button>' : '') + '<span class="tumbuh"></span>' + (t.bolehBayar && p.bisa.n ? '<button type="button" class="btn kecil primer" data-a="bayar" data-id="' + e(p.coach_id) + '">' + ik('koin', 'k') + 'Bayar ' + F.rpR(p.bisa.total) + '</button>' : '<span class="kecil redup">' + (p.siap.n ? 'Menunggu periode selesai' : 'Menunggu verifikasi') + '</span>') + '</div></section>';
        }).join('') + '</div>' : '<div class="kartu pad mt16">' + MR.UI.kosong('Semua honor sudah dibayar', 'Honor baru muncul setiap pelatih menandai sesi usai.') + '</div>') +
        (lunas.length ? '<section class="kartu mt16"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Riwayat pembayaran terbaru</h2><p>Item lunas & transaksi Arus Kas-nya</p></div></div>' + UI2.tabel({ baris: lunas.slice(-40).reverse(), kolom: [{ label: 'Pelatih', k: 'nama_pelatih' }, { label: 'Sesi', f: function (x) { return x.jenis === 'bonus' ? ik('piala', 'k') + ' Bonus' : e(F.tgl(x.tanggal)); } }, { label: 'Klasifikasi', f: function (x) { return '<span class="kecil">' + e(String(x.klasifikasi || '').replace(/ · pertemuan ke-\d+$/, '')) + '</span>'; } }, { label: 'Nominal', kanan: true, f: function (x) { return F.rp(x.nominal); } }, { label: 'Pengeluaran', f: function (x) { return '<span class="tag-kecil">' + e(x.expense_id) + '</span>'; } }, { label: 'Dibayar', f: function (x) { return e(F.waktu(x.dibayar_at)); } }] }) + '</section>' : '');
      ctx.aksi({
        bayar: function (b) { W.formBayarHonor({ coach_id: b.dataset.id }); },
        verif: function (b) {
          var ids = t.items.filter(function (x) { return x.coach_id === b.dataset.id && x.status === 'PENDING_VERIFICATION'; }).map(function (x) { return x.honor_id; });
          MR.UI.konfirmasi({ judul: 'Setujui ' + ids.length + ' sesi?', pesan: 'Honor berubah menjadi "Siap dibayar" dan bisa dicairkan lewat Input Pengeluaran.', ok: 'Setujui' }).then(function (y) { if (y) MR.UI.kerja(b, function () { return API.T('honor.verifikasi', { honor_ids: ids }); }).then(function (r) { MR.UI.toast(r.disetujui + ' sesi disetujui.', 'ok'); R.muatUlang(); }).catch(function () { }); });
        }
      });
      ctx.nanti(function () { UI2.hidupkan(ctx.el); });
    });
  };

  /* Tab "Pengaturan pencairan" (izin honor.atur) */
  W.halAturHonor = function (ctx, tabs) {
    var st = ctx.st;
    return API.Q('honor.tagihan', {}).then(function (t) {
      if (ctx.basi()) return;
      var c = t.pengaturan;
      ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Honor Pelatih</h1><p>Atur kapan honor dari sesi usai boleh dicairkan.</p></div></div>' + UI2.seg('htab', tabs, st.htab) +
        '<div class="dua-kolom mt16"><form class="kartu pad" id="f-cair" novalidate><b>Pengaturan pencairan honor</b>' +
        '<div class="fld mt16"><label>Mode pencairan</label>' + UI2.seg('mode', [{ v: 'per_session', label: 'Per sesi (bawaan)', ikon: 'absen' }, { v: 'batch_periodic', label: 'Per periode', ikon: 'kalender' }], c.mode, 'lebar') + '<span class="bantu">Per sesi: setiap sesi usai langsung bisa dibayar. Per periode: dibayar sekaligus setelah periode berakhir.</span></div>' +
        '<div class="fld" id="fld-periode"' + (c.mode === 'batch_periodic' ? '' : ' hidden') + '><label>Periode</label>' + UI2.seg('periode', [{ v: 'mingguan', label: 'Mingguan (Senin–Minggu)' }, { v: 'bulanan', label: 'Bulanan' }], c.periode, 'lebar') + '</div>' +
        '<div class="baris ujung baris-saklar fld"><span class="tumpuk"><b class="kecil">Wajib verifikasi Admin</b><span class="kecil redup">Sesi usai berstatus "Menunggu verifikasi" sampai disetujui</span></span>' + UI2.saklar('verifikasi', !!c.verifikasi, '', false) + '</div>' +
        UI2.fld({ k: 'mulai', label: 'Honor per sesi dicatat mulai', tipe: 'date', v: c.mulai, attr: ' max="' + UI2.hariIni() + '"', bantu: 'Memundurkan tanggal akan mencatat honor sesi lama yang belum tercatat (pastikan belum dibayar manual agar tidak ganda).' }) +
        '<div class="baris mt16"><span class="tumbuh"></span><button type="submit" class="btn primer">' + ik('cek', 'k') + 'Simpan pengaturan</button></div></form>' +
        '<aside class="lengket"><div class="kartu pad"><b>Hitung ulang nominal</b><p class="kecil redup mt8">Setelah Owner mengubah matriks honor dengan tanggal berlaku mundur, item yang belum dibayar bisa disesuaikan. Item yang sudah lunas tidak berubah.</p><button type="button" class="btn lebar mt12" data-a="hitung">' + ik('segar', 'k') + 'Hitung ulang item belum dibayar</button></div>' +
        '<div class="kartu pad mt16"><b>Alur</b><ol class="kecil langkah-daftar mt8"><li>Pelatih/Admin menandai sesi usai di Absensi.</li><li>Sistem membuat item honor (unik per sesi) sesuai matriks.</li><li>Admin membuka <b>Arus Kas → Input transaksi → Bayar Honor Pelatih</b>, mencentang item.</li><li>Tersimpan → item <b>Lunas</b> & terhubung ke transaksi; tidak bisa dibayar dua kali.</li></ol></div></aside></div>';
      var f = ctx.el.querySelector('#f-cair'), seg = { mode: c.mode, periode: c.periode };
      ctx.on('seg', '#f-cair .seg', function (x, ev) { seg[ev.detail.seg] = ev.detail.v; if (ev.detail.seg === 'mode') ctx.el.querySelector('#fld-periode').hidden = ev.detail.v !== 'batch_periodic'; });
      f.addEventListener('submit', function (ev) {
        ev.preventDefault(); var v = UI2.baca(f), baru = { mode: seg.mode, periode: seg.periode, verifikasi: !!v.verifikasi, mulai: v.mulai };
        var mundur = v.mulai < c.mulai;
        (mundur ? MR.UI.konfirmasi({ judul: 'Catat honor mulai ' + F.tgl(v.mulai) + '?', pesan: 'Sesi usai sejak tanggal itu yang belum punya item honor akan dibuatkan. Pastikan honor periode itu belum pernah dibayar manual di Arus Kas.', ok: 'Ya, catat' }) : Promise.resolve(true)).then(function (y) {
          if (y) MR.UI.kerja(f.querySelector('[type=submit]'), function () { return API.T('honor.atur', { nilai: baru }); }, { form: f }).then(function (r) { MR.UI.toast('Pengaturan pencairan tersimpan' + (r.dibuat ? ' · ' + r.dibuat + ' item honor baru tercatat' : '') + '.', 'ok'); R.muatUlang(); }).catch(function () { });
        });
      });
      ctx.aksi({ hitung: function (b) { MR.UI.kerja(b, function () { return API.T('honor.hitungUlang', {}); }).then(function (r) { MR.UI.toast(r.berubah ? r.berubah + ' item disesuaikan.' : 'Semua item sudah sesuai matriks.', 'ok'); R.muatUlang(); }).catch(function () { }); } });
      ctx.nanti(function () { UI2.hidupkan(ctx.el); });
    });
  };

})(window, document);
