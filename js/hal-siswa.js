/* =====================================================================
 * PENDAFTARAN (verifikasi + link resmi) & DATA SISWA (detail, paket, akun ortu)
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var e = MR.U.e, ik = W.ik, F = W.F, R = MR.Router, OA = ['owner', 'admin'];
  var LABEL_DATA = { nama: 'Nama siswa', tgl_lahir: 'Tanggal lahir', kategori: 'Kategori', jenis_kelamin: 'Jenis kelamin', nama_ortu: 'Orang tua / wali', kontak: 'WhatsApp', email: 'Email', jam: 'Jadwal diinginkan', riwayat_penyakit: 'Riwayat penyakit', takut_air: 'Takut air / trauma', alergi_dingin: 'Alergi dingin', pernah_les: 'Pernah les', catatan_kesehatan: 'Catatan kesehatan' };
  var LABEL_BAYAR = { belum: 'Belum bayar', menunggu: 'Menunggu cek', valid: 'Valid', ditolak: 'Ditolak' }, KELAS_BAYAR = { belum: 'netral', menunggu: 'warn', valid: 'ok', ditolak: 'habis' };
  function chipBayar(pb) {
    if (!pb) return '';
    if (pb.lunas) return '<span class="status ok polos">' + ik('cekBulat', 'k') + 'Lunas</span>';
    var n = pb.rincian.length, v = pb.rincian.filter(function (x) { return x.status === 'valid'; }).length, m = pb.rincian.filter(function (x) { return x.status === 'menunggu'; }).length, b = pb.rincian.filter(function (x) { return x.status === 'belum' || x.status === 'ditolak'; }).length;
    return (m ? '<span class="status warn polos">' + ik('struk', 'k') + m + ' bukti menunggu cek</span>' : '') + (b ? '<span class="status habis polos">' + ik('jam', 'k') + b + (n > 1 ? ' dari ' + n : '') + ' belum lunas</span>' : '') + (v && !m && !b ? '' : '');
  }
  var HARI = [1, 2, 3, 4, 5, 6, 7].map(function (h) { return { v: h, l: Inti.NAMA_HARI[h] }; });

  /* ---------------- Pendaftaran ---------------- */
  R.daftar('pendaftaran', {
    judul: 'Pendaftaran', kerangka: 'tabel', peran: OA,
    render: function (ctx) {
      var st = ctx.st, bisaV = Sesi.punya('pendaftaran.verifikasi'), bisaL = Sesi.punya('pendaftaran.link');
      st.tab = st.tab || (bisaV ? 'Baru' : 'Link');
      var ambil = st.tab === 'Link' ? API.Q('daftar.linkList') : API.Q('daftar.masukList', { status: st.tab });
      var hitungP = bisaV ? (API.tersimpan('daftar.masukList', { status: 'Baru' }) ? Promise.resolve(API.tersimpan('daftar.masukList', { status: 'Baru' })) : API.Q('daftar.masukList', { status: 'Baru' })) : Promise.resolve(null);
      return Promise.all([ambil, hitungP]).then(function (h) {
        if (ctx.basi()) return;
        var d = h[0], ref = st.tab === 'Link' ? h[1] : d, hit = ref ? ref.hitung : { Baru: 0, Diverifikasi: 0, Ditolak: 0 };
        var tabs = (bisaV ? [{ v: 'Baru', label: 'Menunggu', n: hit.Baru }, { v: 'Diverifikasi', label: 'Diverifikasi', n: hit.Diverifikasi }, { v: 'Ditolak', label: 'Ditolak', n: hit.Ditolak }] : []).concat(bisaL ? [{ v: 'Link', label: 'Link resmi', ikon: 'tautan' }] : []);
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Pendaftaran & Perpanjangan</h1><p>Formulir hanya bisa diisi lewat link resmi. Verifikasi mengaktifkan paket, mencatat kas, dan membuat kode akses orang tua.</p></div><div class="aksi">' +
          (bisaL ? '<button type="button" class="btn primer" data-a="buatLink" data-kunci="n">' + ik('tautan') + 'Buat link pendaftaran</button>' : '') + '</div></div>' +
          (bisaV ? '<div class="grid g4 kpi-baris stagger">' + UI2.kpi({ i: 0, label: 'Menunggu verifikasi', nilai: hit.Baru, ikon: 'jam', warna: 'oranye' }) + UI2.kpi({ i: 1, label: 'Diverifikasi', nilai: hit.Diverifikasi, ikon: 'cekBulat', warna: 'hijau' }) + UI2.kpi({ i: 2, label: 'Ditolak', nilai: hit.Ditolak, ikon: 'xBulat', warna: 'merah' }) + UI2.kpi({ i: 3, label: 'Rata-rata verifikasi', nilai: ref && ref.rataMenit ? (ref.rataMenit >= 60 ? Math.round(ref.rataMenit / 60) : ref.rataMenit) : '—', satuan: ref && ref.rataMenit >= 60 ? 'jam' : 'menit', ikon: 'segar' }) + '</div>' : '') +
          '<div class="baris ujung bungkus mt16">' + UI2.seg('tab', tabs, st.tab) + '</div><div id="daftar-isi" class="mt16"></div>';
        var isi = ctx.el.querySelector('#daftar-isi');
        if (st.tab === 'Link') isi.innerHTML = tabelLink(d.rows);
        else isi.innerHTML = d.rows.length ? '<div class="grid g2 stagger">' + d.rows.map(function (r, i) { return kartuPendaftaran(r, i); }).join('') + '</div>' : '<div class="kartu pad">' + MR.UI.kosong(st.tab === 'Baru' ? 'Tidak ada pendaftaran menunggu' : 'Belum ada data', st.tab === 'Baru' ? 'Semua pendaftaran sudah diproses. Bagikan link resmi untuk menerima pendaftaran baru.' : '') + '</div>';
        ctx.on('seg', '.seg', function (s, ev) { st.tab = ev.detail.v; R.tampilkan({ diam: true, bingkai: true }); });
        ctx.on('change', '[data-link-aktif]', function (c) {
          var on = c.checked, tok = c.dataset.linkAktif;
          API.T('daftar.linkAtur', { token: tok, aktif: on }).then(function () { MR.UI.toast(on ? 'Link diaktifkan.' : 'Link dinonaktifkan — orang yang membuka akan diminta menghubungi Admin.', 'ok'); R.segarkanDiam(); }, function (er) { c.checked = !on; MR.UI.galat(er); });
        });
        ctx.aksi({
          buatLink: function () { formLink(); },
          buatAbadi: function () { formLinkAbadi(); },
          dok: function (t) { W.bukaDokumen({ dok_id: t.dataset.id }, t); },
          buka: function (t) { var r = d.rows.filter(function (x) { return x.id === t.dataset.id; })[0]; if (r) detailPendaftaran(r, d); },
          salinLink: function (t) { UI2.salin(t.dataset.lunas ? W.urlLunas(t.dataset.token) : W.urlDaftar(t.dataset.token), 'Link disalin.'); },
          waLink: function (t) { W.open('https://wa.me/?text=' + encodeURIComponent((t.dataset.lunas ? 'Link pelunasan resmi ' : 'Link pendaftaran resmi ') + App.publik.nama_app + ':\n' + (t.dataset.lunas ? W.urlLunas(t.dataset.token) : W.urlDaftar(t.dataset.token))), '_blank', 'noopener'); }
        });
        ctx.nanti(function () {
          UI2.hidupkan(ctx.el);
          if (ctx.q.buat && bisaL && !st._buat) { st._buat = 1; formLink(); }
          if (ctx.q.id && !st._id) { st._id = 1; var r = (d.rows || []).filter(function (x) { return x.id === ctx.q.id; })[0]; if (r) detailPendaftaran(r, d); }
        });
      });
    }
  });
  function kartuPendaftaran(r, i) {
    var dt = r.data, n = 1 + (dt.peserta_tambahan || []).length, dup = r.duplikat && r.duplikat.length;
    return '<div class="kartu pad klik" data-a="buka" data-id="' + e(r.id) + '" tabindex="0" role="button" style="--i:' + i + '">' +
      '<div class="baris">' + UI2.avatar(dt.nama) + '<div class="tumpuk tumbuh" style="min-width:0"><div class="baris bungkus" style="gap:6px"><b class="satu-baris">' + e(dt.nama) + (n > 1 ? ' +' + (n - 1) : '') + '</b>' + (r.tipe === 'perpanjangan' ? '<span class="status ungu polos">Perpanjangan</span>' : '<span class="status info polos">Baru</span>') + '</div><span class="kecil redup">' + e(r.id) + ' · ' + e(F.relatif(r.dibuat_at)) + '</span></div>' + UI2.status(r.status) + '</div>' +
      '<div class="baris bungkus mt12" style="gap:8px">' + (r.paket ? UI2.lencana(r.paket.kategori) + '<b class="kecil">' + e(r.paket.nama) + '</b>' : '<span class="redup">Paket tidak valid</span>') + '</div>' +
      '<div class="baris ujung mt12"><span class="kecil redup">' + ik('pin', 'k') + ' ' + e(r.kolam) + (r.wilayah ? ' · ' + e(r.wilayah) : '') + '</span><b class="nominal">' + F.rp(r.tagihan) + '</b></div>' +
      '<div class="baris bungkus mt8" style="gap:6px">' + chipBayar(r.pembayaran) + (dup ? '<span class="status habis polos">' + ik('segitiga', 'k') + 'Mirip siswa terdaftar</span>' : '') + (r.status === 'Diverifikasi' ? '<span class="kecil redup">oleh ' + e(r.diverifikasi_oleh) + '</span>' : '') + '</div></div>';
  }
  function tabelLink(rows) {
    var abadi = rows.filter(function (l) { return l.abadi; }), lain = rows.filter(function (l) { return !l.abadi; });
    function judulLink(l) { return l.umum ? 'Perpanjangan umum (semua orang tua)' : l.tipe === 'perpanjangan' ? 'Perpanjangan · ' + l.untuk : l.tipe === 'pelunasan' ? 'Pelunasan · ' + l.untuk : 'Pendaftaran baru'; }
    return '<section class="kartu"><div class="kartu-kepala"><span class="ubin ungu">' + ik('abadi') + '</span><div class="tumpuk tumbuh"><h2>Link abadi</h2><p>Tidak kedaluwarsa & bisa dipakai berulang — cocok untuk bio Instagram, brosur, atau disimpan orang tua.</p></div><button type="button" class="btn kecil primer" data-a="buatAbadi">' + ik('plus', 'k') + 'Link abadi</button></div><div class="kartu-isi">' +
      (abadi.length ? '<div class="link-abadi-kartu">' + abadi.map(function (l) {
        var url = W.urlDaftar(l.token), on = l.status === 'Aktif';
        return '<div class="link-abadi-item' + (on ? '' : ' nonaktif') + '"><div class="baris" style="gap:8px"><span class="ubin" style="width:34px;height:34px">' + ik(l.tipe === 'perpanjangan' ? 'segar' : 'tambahOrang', 'k') + '</span><div class="tumpuk tumbuh" style="min-width:0"><b class="kecil">' + e(judulLink(l)) + '</b><span class="kecil redup satu-baris">' + e(l.catatan || '') + '</span></div><label class="saklar" title="Aktif / nonaktif"><input type="checkbox" data-link-aktif="' + e(l.token) + '"' + (on ? ' checked' : '') + ' aria-label="Aktifkan link"><i></i></label></div>' +
          '<div class="link-url">' + e(url) + '</div><div class="baris" style="gap:6px"><span class="lencana-abadi">' + ik('abadi', 'k') + 'Abadi</span><span class="kecil redup">' + l.dipakai_kali + '× dipakai</span></div>' +
          (on ? '<div class="baris" style="gap:6px"><button type="button" class="btn kecil tumbuh" data-a="salinLink" data-token="' + e(l.token) + '">' + ik('salin', 'k') + 'Salin link</button><button type="button" class="btn kecil wa" data-a="waLink" data-token="' + e(l.token) + '" aria-label="Kirim via WhatsApp">' + ik('wa', 'k') + 'WA</button></div>' : '<span class="kecil redup">Nonaktif — tidak bisa dipakai</span>') + '</div>';
      }).join('') + '</div>' : MR.UI.kosong('Belum ada link abadi', 'Buat satu link tetap untuk pendaftaran baru dan satu untuk perpanjangan umum.')) + '</div></section>' +
      '<section class="kartu mt16"><div class="kartu-kepala"><div class="tumpuk tumbuh"><h2>Link sementara</h2><p>Berbatas waktu / sekali pakai — untuk calon tertentu</p></div></div>' + UI2.tabel({ kolom: [
      { label: 'Link', f: function (l) { return '<div class="sel-utama"><span class="ubin" style="width:34px;height:34px">' + ik(l.tipe === 'perpanjangan' ? 'segar' : l.tipe === 'pelunasan' ? 'dompet' : 'tautan', 'k') + '</span><span class="tumpuk"><b class="kecil">' + e(judulLink(l)) + '</b><small>' + e(l.catatan || l.token) + '</small></span></div>'; } },
      { label: 'Status', f: function (l) { return UI2.status(l.status); } },
      { label: 'Penggunaan', f: function (l) { return (l.sekali_pakai === 'Y' ? 'Sekali pakai' : 'Berkali-kali') + (l.dipakai_kali ? ' · ' + l.dipakai_kali + '×' : ''); } },
      { label: 'Berlaku sampai', f: function (l) { return e(F.waktu(l.kedaluwarsa)); } },
      { label: 'Aksi', f: function (l) { var lu = l.tipe === 'pelunasan' ? ' data-lunas="1"' : ''; return l.status === 'Aktif' ? '<div class="baris"><button type="button" class="btn kecil" data-a="salinLink" data-token="' + e(l.token) + '"' + lu + '>' + ik('salin', 'k') + 'Salin</button><button type="button" class="btn kecil wa" data-a="waLink" data-token="' + e(l.token) + '"' + lu + ' aria-label="Kirim via WhatsApp">' + ik('wa', 'k') + '</button></div>' : '<span class="redup kecil">—</span>'; } }
    ], baris: lain, kosong: 'Belum ada link', kosongSub: 'Buat link resmi lalu bagikan ke calon siswa.' }) + '</section>';
  }
  function formLinkAbadi() {
    var m = MR.UI.modal({ judul: 'Buat link abadi', sub: 'Tidak kedaluwarsa dan bisa dipakai berkali-kali. Admin bisa menonaktifkannya kapan saja.', sempit: true, isi: '<form class="form"><div class="fld"><label>Untuk</label>' + UI2.seg('tipeAbadi', [{ v: 'baru', label: 'Pendaftaran baru', ikon: 'tambahOrang' }, { v: 'umum', label: 'Perpanjangan umum', ikon: 'segar' }], 'baru', 'lebar') + '</div>' +
      '<p class="kecil redup fld" id="ket-abadi">Satu link untuk semua calon siswa baru (mis. di bio Instagram).</p>' + UI2.fld({ k: 'catatan', label: 'Catatan (opsional)', ph: 'mis. Bio Instagram / Brosur Desember' }) + '</form>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ik('abadi', 'k') + 'Buat link abadi</button>' });
    var tipe = 'baru'; UI2.hidupkanSeg(m.el);
    m.el.addEventListener('seg', function (ev) { tipe = ev.detail.v; m.el.querySelector('#ket-abadi').textContent = tipe === 'umum' ? 'Orang tua memasukkan Kode Akses + PIN (atau masuk Google), memilih paket anaknya, lalu mengisi formulir perpanjangan.' : 'Satu link untuk semua calon siswa baru (mis. di bio Instagram).'; });
    m.el.querySelector('[data-ok]').onclick = function () {
      var v = UI2.baca(m.el.querySelector('form'));
      MR.UI.kerja(this, function () { return API.T('daftar.linkBuat', tipe === 'umum' ? { tipe: 'perpanjangan', umum: true, catatan: v.catatan } : { tipe: 'baru', abadi: true, catatan: v.catatan }); }).then(function (r) { m.tutup(); W.tampilLink(r); R.muatUlang(); }).catch(function () { });
    };
  }
  W.linkAbadiSiswa = function (siswaId, tombol) {
    return MR.UI.kerja(tombol, function () { return API.T('daftar.linkBuat', { tipe: 'perpanjangan', siswa_id: siswaId }); }).then(function (r) { W.tampilLink(r); }).catch(function () { });
  };
  function formLink() {
    API.Q('siswa.list').then(function (sl) {
      var enr = sl.rows.filter(function (s) { return s.paket && s.paket.status !== 'Selesai'; }).map(function (s) { return { v: s.paket.enr_id, l: s.nama + ' · ' + s.paket.paket + ' (' + s.paket.sesi_terpakai + '/' + s.paket.sesi_total + ')' }; });
      var m = MR.UI.modal({ judul: 'Buat link pendaftaran', sub: 'Link resmi bertanda token unik; formulir tidak bisa dibuka tanpa link ini.', isi: '<form class="form">' +
        '<div class="fld"><label>Jenis link</label>' + UI2.seg('tipe', [{ v: 'baru', label: 'Siswa baru', ikon: 'tambahOrang' }, { v: 'perpanjangan', label: 'Perpanjangan', ikon: 'segar' }], 'baru', 'lebar') + '</div>' +
        '<div class="fld" data-k="enr_id" id="fld-enr" hidden><label>Paket yang diperpanjang</label><select class="inp" name="enr_id"><option value="">— Pilih siswa —</option>' + enr.map(function (x) { return '<option value="' + e(x.v) + '">' + e(x.l) + '</option>'; }).join('') + '</select><span class="galat"></span></div>' +
        UI2.fld({ k: 'hari', label: 'Berlaku (hari)', tipe: 'number', v: 7, l: 'l3', attr: ' min="1" max="30"' }) +
        '<div class="fld l3"><label>Penggunaan</label><label class="cek" style="height:var(--tinggi-input);align-items:center"><input type="checkbox" name="sekali_pakai" checked><span>Sekali pakai</span></label></div>' +
        '<p class="kecil redup fld">' + ik('abadi', 'k') + ' Butuh link tetap tanpa kedaluwarsa? Pakai <b>Link abadi</b> di tab Link resmi.</p>' +
        UI2.fld({ k: 'catatan', label: 'Catatan (opsional)', ph: 'mis. nama calon siswa atau sumber promosi' }) + '</form>',
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ik('tautan', 'k') + 'Buat link</button>' });
      var tipe = 'baru';
      UI2.hidupkanSeg(m.el); m.el.addEventListener('seg', function (ev) { tipe = ev.detail.v; m.el.querySelector('#fld-enr').hidden = tipe !== 'perpanjangan'; });
      m.el.querySelector('[data-ok]').onclick = function () {
        var f = m.el.querySelector('form'), v = UI2.baca(f);
        if (tipe === 'perpanjangan' && !v.enr_id) return MR.UI.tandaiGalat(f, { enr_id: 'Pilih paket siswa' });
        MR.UI.kerja(this, function () { return API.T('daftar.linkBuat', { tipe: tipe, enr_id: v.enr_id, hari: Number(v.hari) || 7, sekali_pakai: v.sekali_pakai, catatan: v.catatan }); }, { form: f }).then(function (r) { m.tutup(); W.tampilLink(r); R.muatUlang(); }).catch(function () { });
      };
    });
  }
  function detailPendaftaran(r, d) {
    var dt = r.data, tam = dt.peserta_tambahan || [], baru = r.status === 'Baru', lama = r.lama, pb = r.pembayaran;
    var ekstraKey = Object.keys(dt).filter(function (k) { return !LABEL_DATA[k] && ['paket', 'kolam', 'wilayah', 'peserta_tambahan', 'bukti'].indexOf(k) < 0 && dt[k] !== ''; });
    var kolamRef = (d.kolam || []).filter(function (k) { return k.kolam_id === dt.kolam; })[0], wilayahId = kolamRef ? kolamRef.wilayah_id : dt.wilayah;
    var kolamOpsi = (d.kolam || []).filter(function (k) { return !wilayahId || !k.wilayah_id || k.wilayah_id === wilayahId; }).map(function (k) { return { v: k.kolam_id, l: k.nama + (k.tipe_air ? ' · ' + k.tipe_air : '') + (k.tipe_lokasi === 'Home Visit' ? ' (Home Visit)' : '') }; });
    var pelatihOpsi = (d.pelatih || []).slice().sort(function (a, b) { return (a.wilayah_id === wilayahId ? 0 : 1) - (b.wilayah_id === wilayahId ? 0 : 1); }).map(function (c) { return { v: c.coach_id, l: c.nama + (c.wilayah_id && c.wilayah_id !== wilayahId ? ' (wilayah lain)' : '') }; });
    var bolehV = baru && Sesi.punya('pendaftaran.verifikasi');
    var m = MR.UI.laci({ lebar: true, judul: dt.nama + (tam.length ? ' + ' + tam.length + ' peserta' : ''), sub: e(r.id) + ' · masuk ' + e(F.waktu(r.dibuat_at)) + ' WIB', isi:
      (r.duplikat && r.duplikat.length ? '<div class="peringatan bahaya">' + ik('segitiga') + '<div><b>Kemungkinan data ganda</b>' + r.duplikat.map(function (x) { return e(x.pesan); }).join('<br>') + '</div></div>' : '') +
      (lama ? '<div class="peringatan info mt8">' + ik('segar') + '<div><b>Perpanjangan dari paket ' + e(lama.paket) + '</b>Terpakai ' + lama.sesi_terpakai + '/' + lama.sesi_total + ' · sisa ' + lama.sisa + ' sesi' + (lama.status === 'HABIS' && lama.alasan_habis === 'kedaluwarsa' ? ' (lewat masa berlaku → sisa hangus)' : '') + '. Aturan saat ini: sisa sesi <b>' + e(d.aturan.sisa_sesi_perpanjangan) + '</b>' + (d.aturan.sisa_sesi_perpanjangan === 'dibawa' ? ' (maks. ' + d.aturan.maks_sesi_dibawa + ')' : '') + '.</div></div>' : '') +
      '<div class="dua-kolom mt16"><div>' +
        '<div class="kartu pad"><b>Data peserta</b><div class="grid g2 mt12">' + Object.keys(LABEL_DATA).filter(function (k) { return dt[k]; }).map(function (k) { return '<div><div class="kecil redup">' + LABEL_DATA[k] + '</div><b class="kecil putus">' + e(k === 'tgl_lahir' ? F.tgl(dt[k]) + ' (' + Inti.util.usia(dt[k], UI2.hariIni()) + ' th)' : dt[k]) + '</b></div>'; }).join('') +
          ekstraKey.map(function (k) { return '<div><div class="kecil redup">' + e(k.replace(/_/g, ' ')) + '</div><b class="kecil putus">' + e(dt[k]) + '</b></div>'; }).join('') + '</div>' +
          (tam.length ? '<hr class="garis"><b class="kecil">Peserta tambahan</b>' + tam.map(function (t, i) { var sh = [t.takut_air && t.takut_air !== 'Tidak' ? 'Takut: ' + t.takut_air : '', t.alergi_dingin === 'Ya' ? 'Alergi dingin' : '', t.pernah_les ? 'Pernah les: ' + t.pernah_les : '', t.riwayat_penyakit ? 'Riwayat: ' + t.riwayat_penyakit : ''].filter(Boolean).join(' · '); return '<div class="item-ikon mt8">' + UI2.avatar(t.nama, 'kecil') + '<div class="tumbuh"><b class="kecil">' + e(t.nama) + '</b><div class="kecil redup">' + e(F.tgl(t.tgl_lahir)) + ' · ' + e(t.kategori) + (sh ? ' · ' + e(sh) : '') + '</div></div><span class="kecil redup">Peserta ' + (i + 2) + '</span></div>'; }).join('') : '') +
          (dt.kontak ? '<a class="btn wa kecil mt12" target="_blank" rel="noopener" href="' + UI2.waLink(dt.kontak, 'Halo ' + (dt.nama_ortu || '') + ', kami dari ' + App.publik.nama_app + ' terkait pendaftaran ' + dt.nama + '.') + '">' + ik('wa', 'k') + 'Chat orang tua</a>' : '') + '</div>' +
        '<div class="kartu pad mt12"><div class="baris ujung"><b>Pembayaran</b><span>' + (r.paket ? UI2.lencana(r.paket.kategori) : '') + '</span></div><div class="baris ujung mt8"><span class="kecil">' + (r.paket ? e(r.paket.nama) : '-') + '<br><span class="redup">' + e(r.kolam) + (r.tipe_air ? ' · ' + e(r.tipe_air) : '') + (r.wilayah ? ' · ' + e(r.wilayah) : '') + '</span></span><b class="nominal">' + F.rp(r.tagihan) + '</b></div>' +
          '<div id="bayar-wadah" class="mt12"></div><div class="kecil redup mt8">Persetujuan data: ' + e(F.waktu(r.persetujuan_data_at)) + ' WIB</div></div>' +
        '<div class="kartu pad mt12"><div class="baris ujung"><b>Dokumen</b><span class="kecil redup">Invoice & kwitansi berkop</span></div><div class="baris bungkus mt8" style="gap:6px" id="dok-tombol"></div><div id="dok-daftar" class="mt8"></div></div>' +
      '</div><div>' +
        (bolehV ? '<form class="kartu pad lengket" id="f-verif"><b>Verifikasi & aktifkan</b><p class="kecil redup">Paket hanya aktif bila semua pembayaran valid (wajib lunas). Koreksi nama/tanggal lahir tercatat di log audit.</p><div id="cek-lunas" class="mt12"></div><div class="form mt12">' +
          UI2.fld({ k: 'nama', label: 'Nama siswa', v: dt.nama, l: 'l3' }) + UI2.fld({ k: 'tgl_lahir', label: 'Tanggal lahir', tipe: 'date', v: dt.tgl_lahir, l: 'l3' }) +
          UI2.fld({ k: 'coach_id', label: 'Pelatih', tipe: 'select', wajib: true, opsi: pelatihOpsi, v: lama ? lama.coach_id : '', l: 'l3' }) +
          UI2.fld({ k: 'kolam_id', label: 'Kolam / area', tipe: 'select', opsi: kolamOpsi, v: dt.kolam, l: 'l3', kosong: false }) +
          UI2.fld({ k: 'jam', label: 'Keterangan jam', v: dt.jam, l: 'l3' }) + UI2.fld({ k: 'tgl_mulai', label: 'Mulai paket', tipe: 'date', v: UI2.hariIni(), l: 'l3', bantu: r.paket && r.paket.masa_berlaku_hari ? 'Berlaku ' + r.paket.masa_berlaku_hari + ' hari sejak tanggal mulai.' : '' }) +
          (lama ? '<div class="fld"><span class="bantu">' + ik('info', 'k') + ' Jadwal mingguan paket lama otomatis dipindahkan ke paket baru.</span></div>' :
            '<div class="fld"><label>Jadwal mingguan (opsional)</label><div class="baris bungkus">' + '<select class="inp" name="hari" style="flex:1 1 120px"><option value="">Hari</option>' + HARI.map(function (h) { return '<option value="' + h.v + '">' + h.l + '</option>'; }).join('') + '</select><input class="inp" type="time" name="jam_mulai" value="08:00" style="flex:1 1 100px"><input class="inp" type="time" name="jam_selesai" value="09:00" style="flex:1 1 100px"></div><label class="cek mt8"><input type="checkbox" name="fleksibel"><span>Jam fleksibel (disepakati tiap minggu)</span></label><span class="bantu">Bila diisi, slot jadwal pelatih langsung dibuat.</span></div>') +
          '</div><div class="baris mt16"><button type="button" class="btn bahaya" data-x="tolak">' + ik('xBulat', 'k') + 'Tolak</button><button type="submit" class="btn primer tumbuh">' + ik('cekBulat', 'k') + 'Verifikasi & aktifkan</button></div></form>'
          : '<div class="kartu pad"><b>Status</b><div class="mt12">' + UI2.status(r.status) + '</div>' + (r.status === 'Ditolak' ? '<p class="kecil mt8"><b>Alasan:</b> ' + e(r.catatan) + '</p>' : '') + '<p class="kecil redup mt8">' + (r.diverifikasi_at ? 'Diproses ' + e(F.waktu(r.diverifikasi_at)) + ' oleh ' + e(r.diverifikasi_oleh) : '') + '</p>' + (r.enr_baru ? '<a class="btn kecil mt12" href="#/siswa">' + ik('orang2', 'k') + 'Lihat di data siswa</a>' : '') + '</div>') +
      '</div></div>', kaki: false });
    var muatBukti = {};
    function gambarBayar() {
      var w = m.el.querySelector('#bayar-wadah'); if (!w) return;
      w.innerHTML = pb.rincian.map(function (x) {
        var aksi = '';
        if (bolehV) {
          if (x.status === 'menunggu') aksi = '<button type="button" class="btn kecil" data-b="valid" data-i="' + x.idx + '">' + ik('cek', 'k') + 'Valid</button><button type="button" class="btn kecil bahaya" data-b="tolak" data-i="' + x.idx + '">Tolak</button>';
          else if (x.status === 'belum' || x.status === 'ditolak') aksi = '<button type="button" class="btn kecil" data-b="unggah" data-i="' + x.idx + '">' + ik('unggah', 'k') + 'Unggah bukti</button><button type="button" class="btn kecil hantu" data-b="tunai" data-i="' + x.idx + '">Tunai</button>';
          else aksi = '<button type="button" class="btn kecil hantu" data-b="reset" data-i="' + x.idx + '">Batalkan</button>';
        }
        return '<div class="bayar-item ' + x.status + '"><div class="baris ujung"><div class="tumpuk" style="min-width:0"><b class="kecil">' + e(x.untuk) + '</b><span class="kecil redup">' + (x.rekening ? 'via ' + e(x.rekening) : (x.status === 'belum' ? 'Belum ada bukti' : '')) + (x.sumber === 'link' ? ' · lewat link pelunasan' : x.sumber === 'admin' ? ' · dicatat Admin' : '') + '</span>' + (x.catatan ? '<span class="kecil teks-bahaya">' + e(x.catatan) + '</span>' : '') + '</div><span class="tumpuk" style="align-items:flex-end;gap:4px"><b class="angka">' + F.rp(x.nominal) + '</b><span class="status ' + KELAS_BAYAR[x.status] + '">' + LABEL_BAYAR[x.status] + '</span></span></div>' +
          (x.bukti_url ? '<div class="bukti-mini mt8" data-bukti="' + x.idx + '">' + UI2.muatSebaris('Memuat bukti…') + '</div>' : '') + (aksi ? '<div class="baris bungkus mt8" style="gap:6px">' + aksi + '</div>' : '') + '</div>';
      }).join('') + (bolehV && pb.sisa ? '<div class="peringatan info mt8">' + ik('tautan') + '<div><b>' + pb.sisa + ' pembayaran belum lunas</b>Kirim link pelunasan agar orang tua peserta lain mengunggah bukti sendiri.<div class="baris bungkus mt8" style="gap:6px"><button type="button" class="btn kecil primer" data-b="link">' + ik('tautan', 'k') + (r.link_lunas ? 'Salin link pelunasan' : 'Buat link pelunasan') + '</button>' + (dt.kontak ? '<button type="button" class="btn kecil wa" data-b="linkWa">' + ik('wa', 'k') + 'Kirim via WA</button>' : '') + '</div></div></div>' : '');
      pb.rincian.forEach(function (x) {
        if (!x.bukti_url) return;
        var tgt = w.querySelector('[data-bukti="' + x.idx + '"]'), sel = function (u) { tgt.innerHTML = /^data:application\/pdf|\.pdf/.test(u) ? '<a class="btn kecil" href="' + e(u) + '" target="_blank" rel="noopener">' + ik('dokumen', 'k') + 'Buka bukti (PDF)</a>' : '<a href="' + e(u) + '" target="_blank" rel="noopener"><img src="' + e(u) + '" alt="Bukti transfer ' + e(x.untuk) + '"></a>'; };
        if (muatBukti[x.bukti_url]) return sel(muatBukti[x.bukti_url]);
        API.berkas(x.bukti_url).then(function (u) { muatBukti[x.bukti_url] = u; if (tgt.isConnected) sel(u); }).catch(function () { if (tgt.isConnected) tgt.innerHTML = '<span class="kecil redup">Bukti tidak dapat dimuat.</span>'; });
      });
      var cl = m.el.querySelector('#cek-lunas');
      if (cl) cl.innerHTML = pb.lunas ? '<div class="peringatan ok">' + ik('cekBulat') + '<div><b>Lunas ' + F.rp(pb.total) + '</b>Semua pembayaran valid.</div></div>'
        : pb.rincian.filter(function (x) { return x.status === 'menunggu'; }).map(function (x) { return '<label class="cek mt8"><input type="checkbox" name="valid_' + x.idx + '" data-valid="' + x.idx + '"><span>Bukti <b>' + e(x.untuk) + '</b> (' + F.rp(x.nominal) + ') sudah dicek & valid</span></label>'; }).join('') +
          (pb.sisa ? '<div class="peringatan warn mt8">' + ik('segitiga') + '<div><b>Belum lunas</b>' + pb.sisa + ' pembayaran belum ada/ditolak. Paket belum bisa diaktifkan.</div></div>' : '');
    }
    function setPb(x) { pb = r.pembayaran = x; gambarBayar(); gambarDok(); }
    function gambarDok() {
      var w = m.el.querySelector('#dok-tombol'); if (!w) return;
      w.innerHTML = '<button type="button" class="btn kecil" data-dok="invoice" data-ref="' + e(r.id) + '">' + ik('dokumen', 'k') + 'Invoice</button>' +
        pb.rincian.filter(function (x) { return x.status === 'valid' && x.nominal > 0; }).map(function (x) { return '<button type="button" class="btn kecil" data-dok="kwitansi" data-ref="' + e(r.id + '#' + x.idx) + '">' + ik('kwitansi', 'k') + 'Kwitansi' + (pb.rincian.length > 1 ? ' · ' + e(x.untuk) : '') + '</button>'; }).join('');
      API.Q('dokumen.daftar', { ref: r.id }, { segar: true, diam: true }).then(function (h) { var el = m.el.querySelector('#dok-daftar'); if (el) el.innerHTML = W.daftarDokumen(h.rows, 'Belum ada dokumen terbit. Invoice terbit otomatis saat formulir dikirim; kwitansi saat pembayaran divalidasi.'); }).catch(function () { });
    }
    m.on('click', '[data-dok]', function (t) { W.bukaDokumen({ jenis: t.dataset.dok, ref: t.dataset.ref }, t).then(function () { gambarDok(); }); });
    m.on('click', '[data-a=dok]', function (t) { W.bukaDokumen({ dok_id: t.dataset.id }, t); });
    function bayar(aksi, idx, extra) { return API.T('daftar.bayar', Object.assign({ id: r.id, idx: idx, aksi: aksi }, extra || {})).then(function (h) { setPb(h.pembayaran); return h; }); }
    gambarBayar(); gambarDok();
    m.on('click', '[data-b]', function (t) {
      var aksi = t.dataset.b, idx = Number(t.dataset.i);
      if (aksi === 'valid' || aksi === 'reset') MR.UI.kerja(t, function () { return bayar(aksi, idx); }).then(function () { MR.UI.toast(aksi === 'valid' ? 'Bukti ditandai valid.' : 'Status pembayaran dikembalikan.', 'ok'); }).catch(function () { });
      if (aksi === 'tolak') UI2.mintaTeks({ judul: 'Tolak bukti transfer', label: 'Alasan', ph: 'mis. nominal kurang / bukti tidak terbaca', ok: 'Tolak bukti', bahaya: true, min: 3 }).then(function (al) { if (al) bayar('tolak', idx, { alasan: al }).then(function () { MR.UI.toast('Bukti ditolak. Orang tua bisa mengunggah ulang lewat link pelunasan.', 'info'); }).catch(MR.UI.galat); });
      if (aksi === 'tunai') UI2.mintaTeks({ judul: 'Tandai lunas tunai', pesan: 'Pastikan uang tunai sudah diterima. Tercatat di log audit.', label: 'Keterangan', ph: 'mis. dibayar tunai di kolam ke Admin', ok: 'Tandai lunas', min: 3 }).then(function (al) { if (al) bayar('tunai', idx, { alasan: al }).then(function () { MR.UI.toast('Ditandai lunas (tunai).', 'ok'); }).catch(MR.UI.galat); });
      if (aksi === 'unggah') unggahSusulan(idx);
      if (aksi === 'link' || aksi === 'linkWa') MR.UI.kerja(t, function () { return API.T('daftar.linkLunas', { id: r.id }); }).then(function (h) {
        r.link_lunas = h.token; var url = W.urlLunas(h.token), teks = 'Halo' + (h.nama_ortu ? ' ' + h.nama_ortu : '') + ', mohon lengkapi pembayaran ' + h.nama_app + ' untuk: ' + h.untuk.map(function (x) { return x.untuk + ' (' + F.rp(x.nominal) + ')'; }).join(', ') + '.\nUnggah bukti transfer di link resmi berikut (berlaku sampai ' + F.waktu(h.kedaluwarsa) + ' WIB):\n' + url;
        if (aksi === 'link') UI2.salin(url, 'Link pelunasan disalin.'); else W.open(UI2.waLink(h.kontak || dt.kontak, teks), '_blank', 'noopener');
        gambarBayar();
      }).catch(function () { });
    });
    function unggahSusulan(idx) {
      var x = pb.rincian.filter(function (z) { return z.idx === idx; })[0], st = { bukti: null }, rek = d.rekening || [];
      var mm = MR.UI.modal({ judul: 'Unggah bukti susulan', sub: x.untuk + ' · ' + F.rp(x.nominal), sempit: true, isi: '<form class="form">' + UI2.fld({ k: 'rekening_id', label: 'Transfer ke', tipe: 'select', wajib: true, opsi: rek.map(function (r0) { return { v: r0.id, l: UI2.labelRek(r0) }; }), v: rek.length === 1 ? rek[0].id : '' }) +
        '<div class="fld" data-k="bukti"><label>Bukti transfer <span class="wajib">*</span></label>' + UI2.htmlUnggah('susulan', 'Bukti yang dikirim orang tua lewat WhatsApp') + '<span class="galat"></span></div><p class="kecil redup">Bukti yang diunggah Admin langsung berstatus valid.</p></form>',
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ik('unggah', 'k') + 'Simpan bukti</button>' });
      UI2.zonaUnggah(mm.el.querySelector('[data-unggah=susulan]'), function (b) { st.bukti = b; });
      mm.el.querySelector('[data-ok]').onclick = function () {
        var f = mm.el.querySelector('form'), v = UI2.baca(f), lokal = {};
        if (!v.rekening_id) lokal.rekening_id = 'Pilih rekening'; if (!st.bukti) lokal.bukti = 'Pilih berkas bukti';
        if (Object.keys(lokal).length) return MR.UI.tandaiGalat(f, lokal);
        MR.UI.kerja(this, function () { return bayar('unggah', idx, { rekening_id: v.rekening_id, bukti: { nama: st.bukti.nama, mime: st.bukti.mime, base64: st.bukti.base64 } }); }, { form: f }).then(function () { mm.tutup(); MR.UI.toast('Bukti susulan tersimpan & valid.', 'ok'); }).catch(function () { });
      };
    }
    var f = m.el.querySelector('#f-verif'); if (!f) return;
    f.addEventListener('submit', function (ev) {
      ev.preventDefault(); var v = UI2.baca(f), tombol = f.querySelector('[type=submit]');
      var valid = MR.qsa('[data-valid]', f).filter(function (c) { return c.checked; }).map(function (c) { return Number(c.dataset.valid); });
      var kurang = pb.rincian.filter(function (x) { return x.status !== 'valid' && valid.indexOf(x.idx) < 0; });
      if (kurang.length) { MR.UI.toast('Belum lunas: ' + kurang.map(function (x) { return x.untuk; }).join(', ') + '. Centang bukti yang valid atau lengkapi pembayaran.', 'warn', { judul: 'Wajib lunas sebelum latihan' }); return; }
      var muatan = { id: r.id, valid: valid, koreksi: { nama: v.nama, tgl_lahir: v.tgl_lahir }, coach_id: v.coach_id, kolam_id: v.kolam_id, jam: v.jam, tgl_mulai: v.tgl_mulai };
      if (v.hari) muatan.jadwal = { hari: Number(v.hari), jam_mulai: v.fleksibel ? '' : v.jam_mulai, jam_selesai: v.fleksibel ? '' : v.jam_selesai, fleksibel: v.fleksibel ? 'Y' : 'T' };
      muatan.portal = W.urlPortal();
      MR.UI.kerja(tombol, function () { return API.T('daftar.verifikasi', muatan); }, { form: f }).then(function (h) { m.tutup(); hasilVerifikasi(h, dt); R.muatUlang(); }).catch(function () { });
    });
    f.querySelector('[data-x=tolak]').onclick = function () {
      UI2.mintaTeks({ judul: 'Tolak pendaftaran', pesan: 'Alasan dikirim ke orang tua lewat pesan WhatsApp manual.', label: 'Alasan penolakan', ph: 'mis. kuota kelas penuh', ok: 'Tolak pendaftaran', bahaya: true, min: 3 }).then(function (al) {
        if (!al) return;
        API.T('daftar.tolak', { id: r.id, alasan: al }).then(function (h) { m.tutup(); MR.UI.toast('Pendaftaran ditolak.', 'info', { aksi: { label: 'Kabari via WA', fn: function () { W.open('https://wa.me/' + h.wa.nomor + '?text=' + encodeURIComponent(h.wa.teks), '_blank', 'noopener'); } } }); R.muatUlang(); }).catch(MR.UI.galat);
      });
    };
  }
  function hasilVerifikasi(h, dt) {
    var m = MR.UI.modal({ judul: 'Paket aktif! 🎉', sub: 'Kirim kode akses portal ke orang tua lewat WhatsApp.', isi:
      '<div class="peringatan ok">' + ik('cekBulat') + '<div><b>Verifikasi berhasil</b>Paket ' + e(h.enr_id) + ' aktif' + (h.sesi_bawaan ? ' · ' + h.sesi_bawaan + ' sisa sesi dibawa dari paket lama' : '') + '. ' + h.trx.length + ' transaksi kas tercatat otomatis.</div></div>' +
      '<div class="mt16 daftar-ikon">' + h.siswa.map(function (x) { return '<div class="item-ikon">' + UI2.avatar(x.nama) + '<div class="tumbuh"><b class="kecil">' + e(x.nama) + '</b><div class="kecil redup">Kode akses portal</div></div><b class="kotak-kode" style="padding:6px 10px">' + e(x.kode_akses) + '</b></div>'; }).join('') +
      '<div class="item-ikon"><span class="ubin">' + ik('kunci') + '</span><div class="tumbuh"><b class="kecil">PIN orang tua</b><div class="kecil redup">' + (h.pin ? 'Akun orang tua baru dibuat' : 'Akun orang tua sudah ada (saudara terhubung)') + '</div></div><b class="kotak-kode" style="padding:6px 10px">' + e(h.pin || 'PIN lama') + '</b></div></div>' +
      '<div class="kartu pad mt16" style="background:#F8FAFC"><div class="kecil redup">Pratinjau pesan</div><p class="kecil mt8" style="white-space:pre-line">' + e(h.wa.teks) + '</p></div>',
      kaki: '<button type="button" class="btn" data-x="salin">' + ik('salin', 'k') + 'Salin pesan</button><a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/' + e(h.wa.nomor) + '?text=' + encodeURIComponent(h.wa.teks) + '">' + ik('wa', 'k') + 'Kirim via WhatsApp</a>' });
    m.on('click', '[data-x=salin]', function () { UI2.salin(h.wa.teks, 'Pesan disalin.'); });
    m.on('click', 'a[href^="#"]', function () { m.tutup(); });
  }

  /* ---------------- Data siswa ---------------- */
  var STATUS = ['Aktif', 'HABIS', 'Tanpa paket', 'Selesai', 'Nonaktif'];
  R.daftar('siswa', {
    judul: 'Data Siswa', kerangka: 'tabel', peran: OA,
    render: function (ctx) {
      var st = ctx.st;
      if (ctx.q.status && !st._q) { st.status = ctx.q.status; st._q = 1; }
      st.status = st.status || ''; st.tampil = st.tampil || MR.Pref.ambil('siswa_tampil', W.innerWidth < 860 ? 'kartu' : 'tabel');
      return API.Q('siswa.list').then(function (d) {
        if (ctx.basi()) return;
        var fc = d.facet.status, kelola = Sesi.punya('siswa.kelola');
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Data Siswa</h1><p>' + d.total + ' siswa terdaftar · ' + (fc.Aktif || 0) + ' aktif · ' + (fc.HABIS || 0) + ' paket HABIS</p></div><div class="aksi">' +
          (Sesi.punya('laporan.ekspor') ? '<button type="button" class="btn" data-a="ekspor">' + ik('unduh') + 'Excel</button>' : '') +
          (kelola ? '<button type="button" class="btn primer" data-a="tambah" data-kunci="n">' + ik('tambahOrang') + 'Tambah siswa</button>' : '') + '</div></div>' +
          '<div class="kartu pad"><div class="baris bungkus" style="gap:10px"><div class="inp-ikon tumbuh" style="min-width:220px">' + ik('cari') + '<input class="inp" data-f="q" placeholder="Cari nama, kode akses, orang tua, atau nomor WA…" value="' + e(st.q || '') + '"></div>' +
            (d.wilayah && d.wilayah.length > 1 ? '<select class="inp" data-f="wilayah" style="width:auto"><option value="">Semua wilayah</option>' + d.wilayah.map(function (w) { return '<option value="' + e(w.wilayah_id) + '"' + (st.wilayah === w.wilayah_id ? ' selected' : '') + '>' + e(w.nama) + '</option>'; }).join('') + '</select>' : '') +
            '<select class="inp" data-f="kolam" style="width:auto"><option value="">Semua kolam</option>' + d.kolam.filter(function (k) { return !st.wilayah || k.wilayah_id === st.wilayah; }).map(function (k) { return '<option value="' + e(k.kolam_id) + '"' + (st.kolam === k.kolam_id ? ' selected' : '') + '>' + e(k.nama) + '</option>'; }).join('') + '</select>' +
            '<select class="inp" data-f="coach" style="width:auto"><option value="">Semua pelatih</option>' + d.pelatih.map(function (c) { return '<option value="' + e(c.coach_id) + '"' + (st.coach === c.coach_id ? ' selected' : '') + '>' + e(c.nama) + '</option>'; }).join('') + '</select>' +
            '<select class="inp" data-f="jenis" style="width:auto"><option value="">Semua jenis</option>' + d.jenis.map(function (j) { return '<option' + (st.jenis === j ? ' selected' : '') + '>' + e(j) + '</option>'; }).join('') + '</select>' +
            UI2.seg('tampil', [{ v: 'tabel', label: 'Tabel', ikon: 'daftar' }, { v: 'kartu', label: 'Kartu', ikon: 'grid' }], st.tampil) + '</div>' +
            '<div class="deret-chip mt12">' + [{ v: '', l: 'Semua', n: d.total }].concat(STATUS.map(function (s) { return { v: s, l: s === 'HABIS' ? 'Paket HABIS' : s, n: fc[s] || 0 }; })).map(function (c) { return '<button type="button" class="chip' + (st.status === c.v ? ' aktif' : '') + '" data-a="status" data-v="' + e(c.v) + '">' + e(c.l) + '<span class="n">' + c.n + '</span></button>'; }).join('') + '</div></div>' +
          '<div id="siswa-isi" class="mt16"></div>';
        function saring() {
          var q = (st.q || '').toLowerCase();
          return d.rows.filter(function (s) {
            if (st.status && s.status !== st.status) return false; if (st.kolam && (!s.paket || s.paket.kolam_id !== st.kolam)) return false;
            if (st.wilayah && (!s.paket || s.paket.wilayah_id !== st.wilayah)) return false;
            if (st.coach && (!s.paket || s.paket.coach_id !== st.coach)) return false; if (st.jenis && (!s.paket || s.paket.jenis !== st.jenis)) return false;
            return !q || (s.nama + ' ' + s.kode_akses + ' ' + s.nama_ortu + ' ' + s.kontak_ortu).toLowerCase().indexOf(q) >= 0;
          });
        }
        function gambar() {
          var rows = saring(), w = ctx.el.querySelector('#siswa-isi');
          if (!rows.length) { w.innerHTML = '<div class="kartu pad">' + MR.UI.kosong('Tidak ada siswa yang cocok', 'Ubah kata kunci atau filter.') + '</div>'; return; }
          w.innerHTML = st.tampil === 'kartu' ? '<div class="grid g3 stagger">' + rows.slice(0, 120).map(function (s, i) { return kartuSiswa(s, i); }).join('') + '</div>'
            : '<div class="kartu">' + UI2.tabel({ klik: 'buka', id: 'siswa_id', baris: rows, kelasBaris: function (s) { return s.status === 'HABIS' ? 'baris-habis' : ''; }, kolom: [
              { label: 'Siswa', f: function (s) { return '<div class="sel-utama">' + UI2.avatar(s.nama, 'kecil') + '<span class="tumpuk"><b>' + e(s.nama) + '</b><small>' + e(s.kode_akses) + ' · ' + e(s.kategori) + (s.usia != null ? ', ' + s.usia + ' th' + (s.usia_perkiraan ? '*' : '') : '') + '</small></span></div>'; } },
              { label: 'Paket', f: function (s) { return s.paket ? '<div class="tumpuk" style="gap:3px">' + UI2.lencana(s.paket.kategori) + '<span class="kecil">' + e(s.paket.paket) + '</span></div>' : '<span class="redup">—</span>'; } },
              { label: 'Pemakaian', f: function (s) { return s.paket ? '<div style="min-width:120px">' + UI2.progres(s.paket, { tanpaLabel: true }) + '<span class="kecil angka">' + s.paket.sesi_terpakai + '/' + s.paket.sesi_total + ' · sisa ' + s.paket.sisa + '</span></div>' : ''; } },
              { label: 'Pelatih', f: function (s) { return s.paket ? e(s.paket.pelatih) : ''; } },
              { label: 'Kolam', f: function (s) { return s.paket ? e(s.paket.kolam_singkat || s.paket.kolam) : ''; } },
              { label: 'Status', f: function (s) { return s.paket && s.status !== 'Nonaktif' ? UI2.sisaChip(s.paket) : UI2.status(s.status); } },
              { label: 'Orang tua', f: function (s) { return '<span class="tumpuk"><span class="kecil">' + e(s.nama_ortu || '-') + '</span><small class="redup angka">' + e(s.kontak_ortu || '') + '</small></span>'; } },
              { label: 'Pesan', f: function (s) { return s.kontak_ortu ? '<button type="button" class="btn ikon kecil wa" data-a="wa" data-id="' + e(s.siswa_id) + '" aria-label="Pesan WhatsApp ke orang tua ' + e(s.nama) + '" title="Pengingat jadwal / sisa sesi">' + ik('wa', 'k') + '</button>' : ''; } }
            ] }) + '</div>';
          UI2.hidupkan(w);
        }
        ctx.on('input', '[data-f=q]', MR.U.debounce(function (i) { st.q = i.value; gambar(); }, 120));
        ctx.on('change', 'select[data-f]', function (s) { st[s.dataset.f] = s.value; if (s.dataset.f === 'wilayah') { st.kolam = ''; R.tampilkan({ diam: true }); return; } gambar(); });
        ctx.on('seg', '.seg', function (s, ev) { st.tampil = ev.detail.v; MR.Pref.simpan('siswa_tampil', st.tampil); gambar(); });
        ctx.aksi({
          wa: function (b, ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); W.pesanWA(b.dataset.id); },
          status: function (b) { st.status = b.dataset.v; MR.qsa('.chip', ctx.el).forEach(function (c) { c.classList.toggle('aktif', c === b); }); gambar(); },
          buka: function (t) { W.detailSiswa(t.dataset.id); },
          tambah: function () { formSiswa(); },
          ekspor: function () {
            var rows = saring();
            Xlsx.unduh('Data_Siswa_' + UI2.hariIni(), [{ nama: 'Siswa', kolom: ['Kode akses', 'Nama', 'Kategori', 'Usia', 'Jenis kelamin', 'Status', 'Paket', 'Kategori sesi', 'Terpakai', 'Total sesi', 'Sisa', 'Pelatih', 'Kolam', 'Mulai', 'Orang tua', 'WhatsApp'],
              baris: rows.map(function (s) { var p = s.paket || {}; return [s.kode_akses, s.nama, s.kategori, s.usia == null ? '' : s.usia, s.jenis_kelamin, s.status, p.paket || '', p.kategori || '', p.sesi_terpakai || 0, p.sesi_total || 0, p.sisa || 0, p.pelatih || '', p.kolam || '', p.tgl_mulai || '', s.nama_ortu, s.kontak_ortu]; }) }]);
          }
        });
        ctx.nanti(function () {
          gambar(); UI2.hidupkan(ctx.el);
          if (ctx.q.tambah && kelola && !st._t) { st._t = 1; formSiswa(); }
          if (ctx.q.id && st._id !== ctx.q.id) { st._id = ctx.q.id; W.detailSiswa(ctx.q.id); }
        });
      });
    }
  });
  function kartuSiswa(s, i) {
    var p = s.paket;
    return '<div class="kartu kartu-paket klik' + (s.status === 'HABIS' ? ' habis' : '') + '" data-a="buka" data-id="' + e(s.siswa_id) + '" tabindex="0" role="button" style="--i:' + i + '">' +
      '<div class="baris">' + UI2.avatar(s.nama) + '<div class="tumpuk tumbuh" style="min-width:0"><b class="satu-baris">' + e(s.nama) + '</b><span class="kecil redup">' + e(s.kode_akses) + ' · ' + e(s.kategori) + (s.usia != null ? ', ' + s.usia + ' th' : '') + '</span></div>' + (p && s.status !== 'Nonaktif' ? UI2.sisaChip(p) : UI2.status(s.status)) + '</div>' +
      (p ? '<div class="baris bungkus" style="gap:6px">' + UI2.lencana(p.kategori) + '<span class="kecil tebal satu-baris">' + e(p.paket) + '</span></div>' + UI2.progres(p) + '<div class="meta"><span>' + ik('peluit', 'k') + ' ' + e(p.pelatih) + '</span> · <span>' + e(p.kolam_singkat || p.kolam) + '</span></div>' : '<p class="kecil redup">Belum memiliki paket.</p>') + '</div>';
  }

  /* Detail siswa (laci lebar) — dipakai dari mana saja */
  var laciDetail = null;
  /* lama = laci yang sudah terbuka → isinya diperbarui di tempat (tanpa tutup-buka ulang) */
  W.detailSiswa = function (id, lama) {
    var m = lama || MR.UI.laci({ lebar: true, judul: 'Memuat…', isi: UI2.muatSebaris('Mengambil data siswa…'), kaki: false, saatTutup: function () { if (laciDetail === m) laciDetail = null; } });
    m._id = id; laciDetail = m;
    API.Q('siswa.detail', { siswa_id: id }).then(function (d) {
      if (m.tertutup) return;
      m._data = d;
      var s = d.siswa, aktif = d.paket.filter(function (p) { return p.status !== 'Selesai'; })[0], b = d.bisa;
      m.el.querySelector('.ov-kepala h2').textContent = s.nama;
      m.isi.innerHTML = '<div class="baris" style="gap:14px">' + UI2.avatar(s.nama, 'besar') + '<div class="tumpuk tumbuh"><b style="font:700 18px var(--f-judul)">' + e(s.nama) + '</b><span class="redup kecil">' + e(s.kategori) + (d.usia_teks ? ' · ' + e(d.usia_teks) + (d.usia_perkiraan ? ' (perkiraan)' : '') : '') + ' · ' + e(s.jenis_kelamin || '-') + ' · lahir ' + e(F.tgl(s.tgl_lahir)) + '</span>' +
        '<div class="baris bungkus mt8" style="gap:6px">' + (s.kode_akses ? '<button type="button" class="chip" data-x="salinKode">' + ik('kunci', 'k') + e(s.kode_akses) + '</button>' : '') + (s.aktif === 'T' ? '<span class="status netral">Nonaktif</span>' : '') + '</div></div>' +
        (b.kelola ? '<button type="button" class="btn kecil" data-x="edit">' + ik('pensil', 'k') + 'Ubah data</button>' : '') + '</div>' +
        (d.ortu || s.nama_ortu ? '<div class="kartu pad mt16"><div class="baris"><span class="ubin hijau">' + ik('orang') + '</span><div class="tumpuk tumbuh"><b class="kecil">' + e(s.nama_ortu || (d.ortu || {}).nama || '-') + '</b><span class="kecil redup angka">' + e(s.kontak_ortu || '') + (s.email_ortu ? ' · ' + e(s.email_ortu) : '') + '</span><span class="kecil redup">Portal: ' + (d.ortu && d.ortu.login_terakhir ? 'terakhir masuk ' + e(F.relatif(d.ortu.login_terakhir)) : 'belum pernah masuk') + '</span></div>' +
          (s.kontak_ortu ? '<button type="button" class="btn kecil wa" data-x="pesanWA" aria-label="Kirim pesan WhatsApp">' + ik('wa', 'k') + '<span class="sembunyi-hp">Pesan</span></button>' : '') +
          (b.akun && d.ortu ? '<button type="button" class="btn kecil" data-x="resetPin">' + ik('kunci', 'k') + '<span class="sembunyi-hp">Reset PIN</span></button>' : '') + '</div></div>' : '') +
        W.kartuKesehatan(d.kesehatan, 'mt12') +
        '<div class="judul-seksi"><h2>Paket</h2><span class="tumbuh"></span>' + (b.kelola ? '<button type="button" class="btn kecil primer" data-x="paketBaru">' + ik('plus', 'k') + (aktif ? 'Perpanjang' : 'Paket baru') + '</button>' : '') + '</div>' +
        (d.paket.length ? d.paket.map(function (p, i) {
          return '<div class="kartu pad' + (i ? ' mt12' : '') + (p.status === 'HABIS' ? ' kartu-paket habis' : '') + '"><div class="baris bungkus ujung"><div class="baris bungkus" style="gap:6px">' + UI2.lencana(p.kategori) + '<b>' + e(p.paket) + '</b><span class="kecil redup">' + e(p.tipe) + ' · ' + e(p.enr_id) + '</span></div>' + UI2.sisaChip(p) + '</div>' +
            '<div class="mt12">' + UI2.progres(p) + '</div>' +
            '<div class="grid g4 mt12 kecil">' + [['Pelatih', p.pelatih], ['Lokasi', (p.lokasi === 'Home Visit' ? 'HV · ' : '') + p.kolam + (p.tipe_air ? ' · ' + p.tipe_air : '')], ['Mulai', F.tgl(p.tgl_mulai)], ['Berlaku sampai', p.tgl_kedaluwarsa ? F.tgl(p.tgl_kedaluwarsa) : 'Tanpa batas']].concat(p.wilayah ? [['Wilayah', p.wilayah]] : []).map(function (x) { return '<div><div class="redup">' + x[0] + '</div><b>' + e(x[1]) + '</b></div>'; }).join('') + '</div>' +
            (p.sesi_bawaan ? '<p class="kecil redup mt8">Termasuk ' + p.sesi_bawaan + ' sesi dibawa dari paket sebelumnya.</p>' : '') + (p.sesi_lebih ? '<p class="kecil teks-warn mt8">' + p.sesi_lebih + ' sesi lebih (absen setelah paket HABIS).</p>' : '') +
            (p.status !== 'Selesai' && b.kelola ? '<div class="baris bungkus mt12"><button type="button" class="btn kecil" data-x="ubahPaket" data-enr="' + e(p.enr_id) + '">' + ik('pensil', 'k') + 'Ubah pelatih/kolam</button><button type="button" class="btn kecil" data-x="peserta" data-enr="' + e(p.enr_id) + '">' + ik('orang2', 'k') + 'Peserta (' + p.peserta.length + ')</button>' + (b.link ? '<button type="button" class="btn kecil wa" data-x="link" data-enr="' + e(p.enr_id) + '">' + ik('wa', 'k') + 'Link perpanjangan</button><button type="button" class="btn kecil" data-x="linkAbadi" title="Link tetap untuk siswa ini — selalu memakai paket terbarunya">' + ik('abadi', 'k') + 'Link abadi</button>' : '') + '<button type="button" class="btn kecil bahaya" data-x="selesai" data-enr="' + e(p.enr_id) + '">Selesaikan</button></div>' : '') +
            (p.riwayat && p.riwayat.length ? '<details class="mt12"><summary class="kecil tebal" style="cursor:pointer">Riwayat kehadiran (' + p.riwayat.length + ')</summary>' + UI2.tabel({ baris: p.riwayat, kolom: [{ label: 'Ke', f: function (a) { return '#' + a.pertemuan_ke; } }, { label: 'Tanggal', f: function (a) { return e(F.tglHari(a.tanggal)); } }, { label: 'Status', f: function (a) { return a.peserta.filter(function (x) { return x.siswa_id === s.siswa_id; }).map(function (x) { return UI2.status(x.status); }).join(' ') + (a.dihitung ? '' : ' <span class="kecil redup">tidak dihitung</span>') + (a.sesi_lebih ? ' <span class="status warn polos">lebih</span>' : '') + (a.koreksi ? ' <span class="status netral polos">koreksi</span>' : ''); } }, { label: 'Pelatih', k: 'pelatih' }, { label: 'Catatan latihan', f: function (a) { return W.teksCatatan(a, s.siswa_id) || '<span class="redup">—</span>'; } }, { label: 'Waktu server', f: function (a) { return e(F.jam(a.waktu_server)) + (a.via_buka_kunci ? ' · buka kunci' : ''); } }] }) + '</details>' : '') +
            '</div>';
        }).join('') : '<div class="kartu pad">' + MR.UI.kosong('Belum ada paket', 'Tambahkan paket untuk mulai menjadwalkan latihan.') + '</div>') +
        (d.jadwal.length ? '<div class="judul-seksi"><h2>Jadwal mingguan</h2></div><div class="daftar-ikon">' + d.jadwal.map(function (j) { return '<div class="item-ikon"><span class="ubin">' + ik('kalender') + '</span><div class="tumbuh"><b class="kecil">' + e(j.nama_hari) + ', ' + (j.fleksibel && !j.jam_mulai ? 'jam fleksibel' : e(j.jam_mulai) + '–' + e(j.jam_selesai)) + '</b><div class="kecil redup">' + e(j.pelatih) + ' · ' + e(j.kolam) + '</div></div></div>'; }).join('') + '</div>' : '');
      if (m._pasang) return; m._pasang = 1;
      m.on('click', '[data-x]', function (t) {
        var d = m._data, s = d.siswa, aktif = d.paket.filter(function (q) { return q.status !== 'Selesai'; })[0];
        var x = t.dataset.x, enr = t.dataset.enr, p = d.paket.filter(function (q) { return q.enr_id === enr; })[0];
        if (x === 'salinKode') UI2.salin(s.kode_akses, 'Kode akses disalin.');
        if (x === 'pesanWA') W.pesanWA(s.siswa_id);
        if (x === 'edit') formSiswa(s);
        if (x === 'paketBaru') formPaket([s], aktif);
        if (x === 'ubahPaket') ubahPaket(p);
        if (x === 'peserta') ubahPeserta(p, s);
        if (x === 'link') W.buatLinkPerpanjangan(enr, t);
        if (x === 'linkAbadi') W.linkAbadiSiswa(s.siswa_id, t);
        if (x === 'selesai') UI2.mintaTeks({ judul: 'Selesaikan paket?', pesan: 'Paket ditutup (status Selesai) dan slot jadwal dinonaktifkan. Riwayat tetap tersimpan.', label: 'Alasan', ph: 'mis. tidak melanjutkan / pindah kota', ok: 'Selesaikan paket', bahaya: true, min: 3 }).then(function (al) { if (al) API.T('paket.selesai', { enr_id: enr, alasan: al }).then(function () { MR.UI.toast('Paket diselesaikan.', 'ok'); m.tutup(); R.muatUlang(); }).catch(MR.UI.galat); });
        if (x === 'resetPin') MR.UI.konfirmasi({ judul: 'Reset PIN orang tua?', pesan: 'PIN lama langsung tidak berlaku dan sesi orang tua di semua perangkat berakhir.', ok: 'Reset PIN', bahaya: true }).then(function (y) { if (y) API.T('akun.reset', { user_id: d.ortu.user_id }).then(W.tampilRahasiaBaru).catch(MR.UI.galat); });
      });
    }).catch(function (er) { m.isi.innerHTML = MR.UI.kosong('Gagal memuat', er.message); });
  };
  W.tampilRahasiaBaru = function (r) {
    var ortu = r.peran === 'ortu', teks = ortu ? 'Halo ' + r.nama + ', PIN portal orang tua ' + App.publik.nama_app + ' telah direset.\nKode akses: ' + r.kode_akses.join(', ') + '\nPIN baru: *' + r.rahasia + '*' : 'Halo ' + r.nama + ', sandi akun ' + App.publik.nama_app + ' Anda direset. Sandi sementara: *' + r.rahasia + '* — segera ganti setelah masuk.';
    var m = MR.UI.modal({ judul: ortu ? 'PIN baru' : 'Sandi sementara', sempit: true, sub: 'Hanya ditampilkan sekali. Kirim langsung ke pemilik akun.', isi: '<div class="kotak-kode" style="justify-content:center;font-size:24px">' + e(r.rahasia) + '</div>', kaki: '<button type="button" class="btn" data-x="salin">' + ik('salin', 'k') + 'Salin</button>' + (r.kontak ? '<a class="btn wa" target="_blank" rel="noopener" href="' + UI2.waLink(r.kontak, teks) + '">' + ik('wa', 'k') + 'Kirim via WA</a>' : '') });
    m.on('click', '[data-x=salin]', function () { UI2.salin(r.rahasia); });
  };
  function segarkanDetail(id) { if (laciDetail && !laciDetail.tertutup && laciDetail._id === id) W.detailSiswa(id, laciDetail); else { MR.UI.tutupSemua(); W.detailSiswa(id); } }
  /* Optimistic UI: detail & daftar siswa berubah seketika; server di latar; gagal → data semula + "Buka lagi" */
  function ubahOptimistik(s, v, f, m) {
    var lokal = {};
    if (!String(v.nama || '').trim()) lokal.nama = 'Wajib diisi';
    if (!Inti.util.hpValid(Inti.util.hp08(v.kontak_ortu || ''))) lokal.kontak_ortu = 'Nomor WhatsApp tidak valid';
    if (Object.keys(lokal).length) { MR.UI.tandaiGalat(f, lokal); return; }
    var baru = { nama: v.nama.trim(), jenis_kelamin: v.jenis_kelamin, tgl_lahir: v.tgl_lahir, kategori: v.kategori, nama_ortu: v.nama_ortu, kontak_ortu: Inti.util.hp08(v.kontak_ortu), email_ortu: v.email_ortu, aktif: v.aktif, catatan: v.catatan, riwayat_penyakit: v.riwayat_penyakit, takut_air: v.takut_air, alergi_dingin: v.alergi_dingin, pernah_les: v.pernah_les };
    var pulihkan = API.ubahCache(function (k) { return k.indexOf('siswa.detail|') === 0 || k.indexOf('siswa.list|') === 0; }, function (d) {
      if (d.siswa && d.siswa.siswa_id === s.siswa_id) { Object.assign(d.siswa, baru); if (d.kesehatan) Object.assign(d.kesehatan, { riwayat_penyakit: baru.riwayat_penyakit, takut_air: baru.takut_air, alergi_dingin: baru.alergi_dingin, pernah_les: baru.pernah_les, catatan: baru.catatan }); }
      (d.rows || []).forEach(function (r) { if (r.siswa_id === s.siswa_id) Object.keys(baru).forEach(function (k) { if (k in r) r[k] = baru[k]; }); });
    });
    m.tutup(); segarkanDetail(s.siswa_id);
    requestAnimationFrame(function () { setTimeout(function () { R.tampilkan({ diam: true }); }, 0); });   /* laci detail dilukis dulu, daftar di belakangnya menyusul */
    MR.UI.toast('Data ' + baru.nama + ' disimpan.', 'ok');
    API.T('siswa.simpan', { siswa: v }, { diam: true }).then(function () { R.segarkanDiam(); }, function (er) {
      pulihkan(); R.segarkanDiam(); segarkanDetail(s.siswa_id);
      MR.UI.toast((er && er.message) || 'Gagal menyimpan data siswa.', 'bahaya', { judul: 'Perubahan belum tersimpan', durasi: 9000, aksi: { label: 'Buka lagi', fn: function () { formSiswa(Object.assign({}, s, v)); } } });
    });
  }
  function formSiswa(s) {
    s = s || {}; var baru = !s.siswa_id;
    var m = MR.UI.modal({ judul: baru ? 'Tambah siswa' : 'Ubah data siswa', sub: baru ? 'Akun orang tua dibuat otomatis (satu nomor WA = satu akun, saudara terhubung).' : 'Perubahan nama & tanggal lahir tercatat di log audit.', isi: '<form class="form">' +
      UI2.fld({ k: 'nama', label: 'Nama lengkap', v: s.nama, wajib: true, l: 'l4' }) + UI2.fld({ k: 'jenis_kelamin', label: 'Jenis kelamin', tipe: 'select', opsi: ['Laki-laki', 'Perempuan'], v: s.jenis_kelamin, l: 'l2' }) +
      UI2.fld({ k: 'tgl_lahir', label: 'Tanggal lahir', tipe: 'date', v: s.tgl_lahir, l: 'l2', attr: ' max="' + UI2.hariIni() + '"', bantu: 'Kosongkan bila belum pasti' }) +
      UI2.fld({ k: 'usia_tahun', label: 'Usia (tahun)', tipe: 'number', mode: 'numeric', v: s.tgl_lahir ? '' : s.usia_tahun, l: 'l1', attr: ' min="0" max="99"' + (s.tgl_lahir ? ' disabled' : '') }) + UI2.fld({ k: 'usia_bulan', label: 'Bulan', tipe: 'number', mode: 'numeric', v: s.tgl_lahir ? '' : s.usia_bulan, l: 'l1', attr: ' min="0" max="11"' + (s.tgl_lahir ? ' disabled' : '') }) +
      UI2.fld({ k: 'kategori', label: 'Kategori', tipe: 'select', opsi: ['Anak', 'Dewasa'], v: s.kategori || 'Anak', l: 'l2', kosong: false, bantu: '15 tahun ke atas = Dewasa' }) +
      UI2.fld({ k: 'nama_ortu', label: 'Nama orang tua / wali', v: s.nama_ortu, l: 'l3' }) + UI2.fld({ k: 'kontak_ortu', label: 'WhatsApp orang tua', tipe: 'tel', mode: 'tel', v: s.kontak_ortu, wajib: true, l: 'l3', ph: '08xxxxxxxxxx' }) +
      UI2.fld({ k: 'email_ortu', label: 'Email orang tua', tipe: 'email', v: s.email_ortu, l: 'l3' }) + (baru ? '' : UI2.fld({ k: 'aktif', label: 'Status siswa', tipe: 'select', opsi: [{ v: 'Y', l: 'Aktif' }, { v: 'T', l: 'Nonaktif' }], v: s.aktif || 'Y', l: 'l3', kosong: false })) +
      UI2.fld({ k: 'takut_air', label: 'Takut air / trauma', tipe: 'select', opsi: Inti.TAKUT_AIR, v: s.takut_air, l: 'l2' }) + UI2.fld({ k: 'alergi_dingin', label: 'Alergi dingin', tipe: 'select', opsi: ['Tidak', 'Ya'], v: s.alergi_dingin, l: 'l2' }) + UI2.fld({ k: 'pernah_les', label: 'Pernah les renang', tipe: 'select', opsi: ['Tidak', 'Ya'], v: s.pernah_les, l: 'l2' }) +
      UI2.fld({ k: 'riwayat_penyakit', label: 'Riwayat penyakit', v: s.riwayat_penyakit, ph: 'mis. asma, epilepsi · "Tidak ada"' }) +
      UI2.fld({ k: 'catatan', label: 'Catatan (kesehatan/kebutuhan khusus)', tipe: 'area', v: s.catatan, baris: 2 }) + '</form>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + (baru ? 'Simpan & lanjut paket' : 'Simpan perubahan') + '</button>' });
    var f = m.el.querySelector('form');
    f.tgl_lahir.addEventListener('change', function () { var u = Inti.util.usia(f.tgl_lahir.value, UI2.hariIni()), ada = !!f.tgl_lahir.value; f.usia_tahun.disabled = ada; f.usia_bulan.disabled = ada; if (ada) { f.usia_tahun.value = ''; f.usia_bulan.value = ''; } if (u != null) f.kategori.value = u >= 15 ? 'Dewasa' : 'Anak'; });
    f.usia_tahun.addEventListener('change', function () { var u = Number(f.usia_tahun.value); if (f.usia_tahun.value !== '' && !isNaN(u)) f.kategori.value = u >= 15 ? 'Dewasa' : 'Anak'; });
    m.el.querySelector('[data-ok]').onclick = function () {
      var v = UI2.baca(f); v.siswa_id = s.siswa_id;
      if (!baru) { ubahOptimistik(s, v, f, m); return; }
      MR.UI.kerja(this, function () { return API.T('siswa.simpan', { siswa: v }); }, { form: f }).then(function (r) {
        m.tutup(); R.muatUlang();
        if (!baru) { MR.UI.toast('Data siswa disimpan.', 'ok'); MR.UI.tutupSemua(); W.detailSiswa(s.siswa_id); return; }
        MR.UI.toast('Siswa ditambahkan · kode akses ' + r.kode_akses + (r.pin ? ' · PIN ' + r.pin : ''), 'ok', { durasi: 9000 });
        formPaket([{ siswa_id: r.siswa_id, nama: v.nama }], null, r);
      }).catch(function () { });
    };
  }
  function formPaket(peserta, induk, akunBaru) {
    Promise.all([API.Q('pub.config', {}, { umur: 300000 }), API.Q('siswa.list'), API.Q('owner.harga').catch(function () { return null; })]).then(function (h) {
      var sl = h[1], hr = h[2], paketList = h[0].paket, harga = {};
      (hr ? hr.paket : []).forEach(function (p) { harga[p.paket_id] = p; });
      var m = MR.UI.modal({ lebar: true, judul: induk ? 'Perpanjang paket' : 'Paket latihan baru', sub: induk ? 'Paket lama ditutup; sisa sesi mengikuti Aturan Bisnis saat ini. Jadwal lama dipindahkan.' : 'Transaksi kas pendaftaran dicatat otomatis sesuai harga resmi.', isi: '<form class="form">' +
        (akunBaru ? '<div class="fld"><div class="peringatan ok">' + ik('cekBulat') + '<div><b>Siswa tersimpan</b>Kode akses <b>' + e(akunBaru.kode_akses) + '</b>' + (akunBaru.pin ? ' · PIN orang tua <b>' + e(akunBaru.pin) + '</b>' : ' · akun orang tua sudah ada') + '</div></div></div>' : '') +
        '<div class="fld" data-k="paket_id"><label>Paket <span class="wajib">*</span></label><div class="pilihan-kartu" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">' + paketList.map(function (p) { var hp = harga[p.paket_id]; return '<label class="pilih dengan-gambar' + (induk && induk.paket_id === p.paket_id ? ' aktif' : '') + '"><input type="radio" name="paket_id" value="' + e(p.paket_id) + '"' + (induk && induk.paket_id === p.paket_id ? ' checked' : '') + '><img src="' + UI2.gambarPaket(p.kategori) + '" alt="" loading="lazy"><span class="tumpuk" style="gap:3px;min-width:0">' + UI2.lencana(p.kategori) + '<b class="kecil">' + e(p.nama) + '</b><span class="kecil redup">' + p.jumlah_sesi + ' sesi' + (p.maks_peserta > 1 ? ' · maks ' + p.maks_peserta + ' peserta' : '') + '</span>' + '<b class="kecil teks-merek angka" data-harga-paket="' + e(p.paket_id) + '"></b></span></label>'; }).join('') + '</div><span class="galat"></span></div>' +
        '<div class="fld" id="fld-peserta"><label>Peserta</label><div id="daftar-peserta" class="baris bungkus"></div><select class="inp mt8" id="tambah-peserta" hidden><option value="">+ Tambah peserta lain (Couple/Kelas)</option>' + sl.rows.filter(function (s) { return !peserta.some(function (p) { return p.siswa_id === s.siswa_id; }); }).map(function (s) { return '<option value="' + e(s.siswa_id) + '">' + e(s.nama) + ' · ' + e(s.kode_akses) + '</option>'; }).join('') + '</select></div>' +
        UI2.fld({ k: 'coach_id', label: 'Pelatih', tipe: 'select', opsi: sl.pelatih.map(function (c) { return { v: c.coach_id, l: c.nama }; }), v: induk ? induk.coach_id : '', l: 'l3' }) +
        UI2.fld({ k: 'kolam_id', label: 'Kolam / area', tipe: 'select', wajib: true, opsi: kolamOpsi(sl, null), v: induk ? induk.kolam_id : '', l: 'l3' }) +
        '<div class="fld" id="tagihan-paket"></div>' +
        UI2.fld({ k: 'tgl_mulai', label: 'Mulai', tipe: 'date', v: UI2.hariIni(), l: 'l2' }) + UI2.fld({ k: 'jam', label: 'Keterangan jam', v: induk ? induk.jam : '', ph: 'mis. Sabtu 08:00', l: 'l4' }) +
        (induk ? '' : '<div class="fld"><label>Jadwal mingguan (opsional)</label><div class="baris"><select class="inp" name="hari"><option value="">Hari</option>' + HARI.map(function (x) { return '<option value="' + x.v + '">' + x.l + '</option>'; }).join('') + '</select><input class="inp" type="time" name="jam_mulai" value="08:00"><input class="inp" type="time" name="jam_selesai" value="09:00"></div><label class="cek mt8"><input type="checkbox" name="fleksibel"><span>Jam fleksibel (disepakati tiap minggu)</span></label></div>') +
        '<div class="fld"><label class="cek"><input type="checkbox" name="catat_kas" checked><span>Catat pemasukan kas otomatis sesuai harga resmi (pilih tidak bila pembayaran sudah dicatat manual)</span></label></div></form>',
        kaki: '<button type="button" class="btn" data-tutup>Nanti saja</button><button type="button" class="btn primer" data-ok>' + ik('cekBulat', 'k') + (induk ? 'Perpanjang paket' : 'Aktifkan paket') + '</button>' });
      var f = m.el.querySelector('form'), ps = peserta.slice();
      function hitungHarga() {
        var p = paketList.filter(function (x) { return x.paket_id === (f.querySelector('[name=paket_id]:checked') || {}).value; })[0], k = sl.kolam.filter(function (x) { return x.kolam_id === f.kolam_id.value; })[0], rows = hr ? hr.harga : [];
        MR.qsa('[data-harga-paket]', f).forEach(function (b) { var pp = paketList.filter(function (x) { return x.paket_id === b.dataset.hargaPaket; })[0], t = k ? UI2.tagihan(rows, pp, k, 1) : null, rg = UI2.rentangHarga(rows, pp.paket_id, k ? k.wilayah_id : ''); b.textContent = t && t.ada ? F.rp(t.harga) + (t.mode === 'per_peserta' ? '/org' : '') : rg ? F.rp(rg.min) + (rg.min !== rg.maks ? '–' + F.rp(rg.maks) : '') : ''; });
        var w = m.el.querySelector('#tagihan-paket'), t = p && k ? UI2.tagihan(rows, p, k, ps.length) : null;
        w.innerHTML = t ? (t.ada ? '<div class="info-aturan">' + ik('struk') + '<span>Tagihan ' + ps.length + ' peserta: <b class="angka">' + F.rp(t.total) + '</b>' + (t.mode === 'per_peserta' ? ' (' + ps.length + ' × ' + F.rp(t.harga) + ')' : '') + (p.masa_berlaku_hari ? ' · berlaku ' + p.masa_berlaku_hari + ' hari' : '') + '</span></div>' : '<div class="peringatan warn">' + ik('segitiga') + '<div>Harga paket ini belum diatur untuk lokasi tersebut (Owner: Harga, Tarif & Aturan).</div></div>') : '';
      }
      function saringKolam() {
        var p = paketList.filter(function (x) { return x.paket_id === (f.querySelector('[name=paket_id]:checked') || {}).value; })[0], sel = f.kolam_id, v = sel.value;
        sel.innerHTML = '<option value="">— Pilih —</option>' + kolamOpsi(sl, p).map(function (o) { return '<option value="' + e(o.v) + '">' + e(o.l) + '</option>'; }).join('');
        if (MR.qsa('option', sel).some(function (o) { return o.value === v; })) sel.value = v;
      }
      function gambarPeserta() {
        var p = paketList.filter(function (x) { return x.paket_id === (f.querySelector('[name=paket_id]:checked') || {}).value; })[0], maks = p ? (p.maks_peserta || 1) : 1;
        m.el.querySelector('#daftar-peserta').innerHTML = ps.map(function (x, i) { return '<span class="chip aktif">' + e(x.nama) + (i && !induk ? '<button type="button" data-hapus="' + i + '" style="background:none;border:0;color:#fff;cursor:pointer;padding:0 0 0 4px" aria-label="Hapus">×</button>' : '') + '</span>'; }).join('');
        m.el.querySelector('#tambah-peserta').hidden = !!induk || ps.length >= maks;
        hitungHarga();
      }
      f.addEventListener('change', function (ev) {
        if (ev.target.name === 'paket_id') { MR.qsa('.pilih', f).forEach(function (x) { x.classList.toggle('aktif', !!x.querySelector('input:checked')); }); saringKolam(); gambarPeserta(); }
        if (ev.target.name === 'kolam_id') hitungHarga();
        if (ev.target.id === 'tambah-peserta' && ev.target.value) { var o = ev.target.selectedOptions[0]; ps.push({ siswa_id: o.value, nama: o.textContent.split(' · ')[0] }); o.remove(); ev.target.value = ''; gambarPeserta(); }
      });
      m.on('click', '[data-hapus]', function (b) { ps.splice(Number(b.dataset.hapus), 1); gambarPeserta(); });
      if (induk) ps = (induk.peserta || peserta).map(function (x) { return { siswa_id: x.siswa_id, nama: x.nama }; });
      gambarPeserta();
      m.el.querySelector('[data-ok]').onclick = function () {
        var v = UI2.baca(f), paket = (f.querySelector('[name=paket_id]:checked') || {}).value;
        var muatan = { paket_id: paket, siswa_ids: ps.map(function (x) { return x.siswa_id; }), coach_id: v.coach_id, kolam_id: v.kolam_id, jam: v.jam, tgl_mulai: v.tgl_mulai, catat_kas: v.catat_kas, induk_enr_id: induk ? induk.enr_id : '' };
        if (v.hari) muatan.jadwal = { hari: Number(v.hari), jam_mulai: v.fleksibel ? '' : v.jam_mulai, jam_selesai: v.fleksibel ? '' : v.jam_selesai, fleksibel: v.fleksibel ? 'Y' : 'T' };
        MR.UI.kerja(this, function () { return API.T('paket.buat', muatan); }, { form: f }).then(function (r) { m.tutup(); MR.UI.toast('Paket ' + r.enr.paket + ' aktif' + (r.trx ? ' · ' + r.trx + ' transaksi kas tercatat' : '') + (r.sesi_bawaan ? ' · ' + r.sesi_bawaan + ' sesi dibawa' : '') + '.', 'ok'); MR.UI.tutupSemua(); R.muatUlang(); }).catch(function () { });
      };
    });
  }
  function kolamOpsi(sl, p) {
    var wil = {}; (sl.wilayah || []).forEach(function (w) { wil[w.wilayah_id] = w.nama; });
    return sl.kolam.filter(function (k) { return !p || !p.lokasi || (p.lokasi === 'Home Visit' ? k.tipe_lokasi === 'Home Visit' || !sl.kolam.some(function (z) { return z.tipe_lokasi === 'Home Visit'; }) : k.tipe_lokasi !== 'Home Visit'); })
      .map(function (k) { return { v: k.kolam_id, l: k.nama + (wil[k.wilayah_id] && (sl.wilayah || []).length > 1 ? ' · ' + wil[k.wilayah_id] : '') }; });
  }
  /* Kartu kesehatan & pengalaman (profil siswa, detail sesi pelatih) */
  W.kartuKesehatan = function (k, kelas) {
    if (!k) return '';
    var isi = [['Riwayat penyakit', k.riwayat_penyakit], ['Takut air / trauma', k.takut_air], ['Alergi dingin', k.alergi_dingin], ['Pernah les', k.pernah_les]].filter(function (x) { return x[1]; });
    var waspada = (k.takut_air && k.takut_air !== 'Tidak') || k.alergi_dingin === 'Ya' || (k.riwayat_penyakit && !/^(tidak|tidak ada|-|ga|gak)$/i.test(k.riwayat_penyakit.trim()));
    if (!isi.length && !k.catatan) return '';
    return '<div class="kartu-sehat ' + (waspada ? 'waspada ' : '') + (kelas || '') + '"><div class="baris" style="gap:8px"><span class="ubin ' + (waspada ? 'oranye' : 'hijau') + '" style="width:30px;height:30px">' + ik(waspada ? 'segitiga' : 'tameng', 'k') + '</span><b class="kecil">Kesehatan & pengalaman</b></div>' +
      (isi.length ? '<div class="grid g2 mt8 kecil">' + isi.map(function (x) { return '<div><div class="redup">' + x[0] + '</div><b>' + e(x[1]) + '</b></div>'; }).join('') + '</div>' : '') + (k.catatan ? '<p class="kecil mt8"><span class="redup">Catatan:</span> ' + e(k.catatan) + '</p>' : '') + '</div>';
  };
  /* v1.3: Admin mengatur jumlah & nama peserta paket berjalan */
  function ubahPeserta(p, sw) {
    API.Q('siswa.list').then(function (sl) {
      var ps = p.peserta.map(function (x) { return { siswa_id: x.siswa_id, nama: x.nama }; }), baru = [], maks = 0;
      API.Q('atur.ambil').catch(function () { return null; }).then(function (at) {
        var pk = at && at.master ? at.master.paket.filter(function (x) { return x.paket_id === p.paket_id; })[0] : null; maks = pk ? pk.maks_peserta : 0;
        var m = MR.UI.modal({ judul: 'Peserta paket', sub: p.paket + (maks ? ' · maksimal ' + maks + ' peserta (diatur di Pengaturan → Paket)' : ''), isi: '<form class="form"><div class="fld"><label>Peserta saat ini</label><div id="ps-daftar" class="daftar-ikon"></div></div>' +
          '<div class="fld l3"><label>Tambah siswa terdaftar</label><select class="inp" id="ps-lama"><option value="">— Pilih siswa —</option>' + sl.rows.filter(function (x) { return x.aktif !== 'T'; }).map(function (x) { return '<option value="' + e(x.siswa_id) + '">' + e(x.nama) + ' · ' + e(x.kode_akses || '') + '</option>'; }).join('') + '</select></div>' +
          '<div class="fld l3"><label>Atau peserta baru</label><button type="button" class="btn lebar" data-x="baru">' + ik('tambahOrang', 'k') + 'Tambah peserta baru</button></div><div id="ps-baru" class="fld"></div>' +
          UI2.fld({ k: 'alasan', label: 'Catatan perubahan (opsional)', ph: 'mis. adik ikut bergabung mulai minggu ini' }) + '<p class="kecil redup">Riwayat absensi peserta yang dilepas tetap tersimpan. Harga & kas tidak berubah otomatis.</p></form>',
          kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan peserta</button>' });
        var f = m.el.querySelector('form');
        function gambar() {
          m.el.querySelector('#ps-daftar').innerHTML = ps.map(function (x, i) { return '<div class="item-ikon">' + UI2.avatar(x.nama, 'kecil') + '<div class="tumbuh"><b class="kecil">' + e(x.nama) + '</b></div><button type="button" class="btn ikon hantu kecil" data-lepas="' + i + '" aria-label="Lepas ' + e(x.nama) + '"' + (ps.length + baru.length <= 1 ? ' disabled' : '') + '>' + ik('x', 'k') + '</button></div>'; }).join('');
          m.el.querySelector('#ps-baru').innerHTML = baru.map(function (b, i) { return '<div class="peserta-absen mt8"><div class="form">' + UI2.fld({ k: 'nb_nama_' + i, label: 'Nama peserta baru', v: b.nama, l: 'l3', wajib: true }) + UI2.fld({ k: 'nb_tgl_' + i, label: 'Tanggal lahir', tipe: 'date', v: b.tgl_lahir, l: 'l3' }) + UI2.fld({ k: 'nb_th_' + i, label: 'atau usia (th)', tipe: 'number', v: b.usia_tahun, l: 'l2' }) + UI2.fld({ k: 'nb_bl_' + i, label: 'bulan', tipe: 'number', v: b.usia_bulan, l: 'l2' }) + UI2.fld({ k: 'nb_jk_' + i, label: 'Jenis kelamin', tipe: 'select', opsi: ['Laki-laki', 'Perempuan'], v: b.jenis_kelamin, l: 'l2' }) + '</div></div>'; }).join('');
          var penuh = maks && ps.length + baru.length >= maks; m.el.querySelector('#ps-lama').disabled = penuh; m.el.querySelector('[data-x=baru]').disabled = penuh;
        }
        function bacaBaru() { baru = baru.map(function (b, i) { var v = UI2.baca(f); return { nama: v['nb_nama_' + i], tgl_lahir: v['nb_tgl_' + i], usia_tahun: v['nb_th_' + i], usia_bulan: v['nb_bl_' + i], jenis_kelamin: v['nb_jk_' + i] }; }); }
        m.on('click', '[data-lepas]', function (b) { bacaBaru(); ps.splice(Number(b.dataset.lepas), 1); gambar(); });
        m.on('click', '[data-x=baru]', function () { bacaBaru(); baru.push({ nama: '', jenis_kelamin: '' }); gambar(); });
        m.el.querySelector('#ps-lama').addEventListener('change', function (ev) { var o = ev.target.selectedOptions[0]; if (!o.value || ps.some(function (x) { return x.siswa_id === o.value; })) return; bacaBaru(); ps.push({ siswa_id: o.value, nama: o.textContent.split(' · ')[0] }); ev.target.value = ''; gambar(); });
        gambar();
        m.el.querySelector('[data-ok]').onclick = function () {
          bacaBaru(); var v = UI2.baca(f), muatan = { enr_id: p.enr_id, siswa_ids: ps.map(function (x) { return x.siswa_id; }), baru: baru.filter(function (b) { return b.nama; }), alasan: v.alasan };
          MR.UI.kerja(this, function () { return API.T('paket.peserta', muatan); }, { form: f }).then(function (r) { m.tutup(); MR.UI.toast('Peserta paket diperbarui · ' + r.enr.peserta.length + ' peserta' + (r.baru.length ? ' · kode akses baru: ' + r.baru.map(function (x) { return x.kode_akses; }).join(', ') : ''), 'ok', { durasi: 8000 }); segarkanDetail(sw.siswa_id); R.segarkanDiam(); }).catch(function () { });
        };
      });
    });
  }
  function ubahPaket(p) {
    API.Q('siswa.list').then(function (sl) {
      var m = MR.UI.modal({ judul: 'Ubah pelatih / kolam', sempit: true, sub: 'Pergantian pelatih juga memindahkan slot jadwal paket ini.', isi: '<form class="form">' +
        UI2.fld({ k: 'coach_id', label: 'Pelatih', tipe: 'select', opsi: sl.pelatih.map(function (c) { return { v: c.coach_id, l: c.nama }; }), v: p.coach_id }) +
        UI2.fld({ k: 'kolam_id', label: 'Kolam / area', tipe: 'select', opsi: kolamOpsi(sl, p), v: p.kolam_id, kosong: false }) +
        UI2.fld({ k: 'jam', label: 'Keterangan jam', v: p.jam }) + '</form>', kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
      m.el.querySelector('[data-ok]').onclick = function () { var f = m.el.querySelector('form'), v = UI2.baca(f); v.enr_id = p.enr_id; MR.UI.kerja(this, function () { return API.T('paket.ubah', v); }, { form: f }).then(function () { m.tutup(); MR.UI.toast('Paket diperbarui.', 'ok'); MR.UI.tutupSemua(); R.muatUlang(); }).catch(function () { }); };
    });
  }

  /* ================= Generator pesan WhatsApp (wa.me manual) =================
     Pengingat jadwal H-1 & peringatan sisa sesi/HABIS + link perpanjangan resmi.
     Teks bisa disunting sebelum dikirim; dikirim lewat WhatsApp Admin sendiri. */
  W.pesanWA = function (siswaId, jenisAwal) {
    var m = MR.UI.modal({ judul: 'Pesan WhatsApp', sub: 'Menyusun pesan…', isi: UI2.muatSebaris('Mengambil jadwal & paket siswa…'), kaki: '<button type="button" class="btn" data-tutup>Tutup</button>' });
    API.Q('siswa.detail', { siswa_id: siswaId }).then(function (d) {
      if (m.tertutup) return;
      var sw = d.siswa, p = d.paket.filter(function (x) { return x.status !== 'Selesai'; })[0] || d.paket[0] || null, nx = (d.berikutnya || [])[0] || null, app = d.nama_app || App.publik.nama_app, link = '';
      var sapaan = 'Halo Bapak/Ibu ' + (sw.nama_ortu || '').split(' ')[0];
      var besok = Inti.util.geserTgl(UI2.hariIni(), 1);
      var jenis = jenisAwal || (p && (p.status === 'HABIS' || p.sisa <= 1) ? 'sisa' : 'h1');
      function teksH1() {
        if (!nx) return '';
        var kapan = nx.tanggal === besok ? 'besok' : nx.tanggal === UI2.hariIni() ? 'hari ini' : 'pada';
        return sapaan.trim() + ' 👋\nMengingatkan jadwal latihan renang *' + sw.nama + '* ' + kapan + ':\n' +
          '📅 ' + F.tglHari(nx.tanggal) + '\n⏰ ' + (nx.jam_mulai ? nx.jam_mulai + '–' + nx.jam_selesai + ' WIB' : 'jam fleksibel (sesuai kesepakatan)') + '\n📍 ' + nx.kolam + (nx.tipe_air ? ' (' + nx.tipe_air + ')' : '') + '\n👤 Coach ' + nx.pelatih + '\n\n' +
          'Mohon hadir 10 menit lebih awal ya. Bila berhalangan, mohon kabari kami sebelum jadwal. Terima kasih 🙏\n— ' + app;
      }
      function teksSisa() {
        if (!p) return '';
        var awal = p.status === 'HABIS' ? 'paket *' + p.paket + '* ' + sw.nama + ' sudah selesai (' + p.sesi_terpakai + '/' + p.sesi_total + ' sesi). Terima kasih atas semangat latihannya! 🏊'
          : 'sisa sesi paket *' + p.paket + '* ' + sw.nama + ' tinggal *' + p.sisa + ' sesi* (' + p.sesi_terpakai + '/' + p.sesi_total + ' terpakai).';
        return sapaan.trim() + ',\n' + awal.charAt(0).toUpperCase() + awal.slice(1) + '\n\n' +
          'Agar jadwal latihan tidak terputus, silakan perpanjang paket melalui link resmi berikut:\n' + (link || '[link perpanjangan]') + '\n\nAda pertanyaan? Cukup balas pesan ini ya. Terima kasih 🙏\n— ' + app;
      }
      function susun() {
        var t = jenis === 'h1' ? teksH1() : teksSisa(), area = m.el.querySelector('[name=pesan]');
        area.value = t; perbarui();
        m.el.querySelector('#wa-catatan').innerHTML = jenis === 'h1' ? (nx ? ik('kalender', 'k') + ' Sesi berikutnya: ' + e(F.tglHari(nx.tanggal)) + ' · ' + e(nx.jam_mulai || 'jam fleksibel') : '<span class="teks-bahaya">' + ik('info', 'k') + ' Belum ada jadwal dalam 14 hari ke depan.</span>')
          : (p ? UI2.sisaChip(p) + (d.bisa.link && p.enr_id ? (link ? ' <span class="status ok polos">' + ik('cekBulat', 'k') + 'Link berlaku 7 hari</span>' : ' <button type="button" class="btn kecil lembut" data-x="link">' + ik('tautan', 'k') + 'Sisipkan link perpanjangan</button>') : ' <span class="kecil redup">Link dibuat oleh Admin yang berizin.</span>') : '<span class="redup">Belum ada paket.</span>');
      }
      function perbarui() {
        var v = m.el.querySelector('[name=pesan]').value, a = m.el.querySelector('[data-kirim]');
        a.href = UI2.waLink(sw.kontak_ortu, v); a.classList.toggle('mati', !v.trim() || (jenis === 'sisa' && v.indexOf('[link perpanjangan]') >= 0));
      }
      m.el.querySelector('.ov-kepala h2').textContent = 'Pesan ke orang tua ' + sw.nama.split(' ')[0];
      var sub = m.el.querySelector('.ov-kepala p'); if (sub) sub.textContent = (sw.nama_ortu || 'Orang tua') + ' · ' + Inti.util.hp08(sw.kontak_ortu || '');
      m.isi.innerHTML = UI2.seg('wa-jenis', [{ v: 'h1', label: 'Pengingat jadwal H-1', ikon: 'kalender' }, { v: 'sisa', label: 'Sisa sesi / perpanjangan', ikon: 'segitiga' }], jenis, 'lebar') +
        '<div class="baris bungkus mt12" id="wa-catatan" style="gap:6px;min-height:32px"></div>' +
        '<div class="fld mt12"><label for="wa-pesan">Isi pesan <span class="kecil redup">(boleh disunting)</span></label><textarea class="inp" id="wa-pesan" name="pesan" rows="10" style="font-size:14px;line-height:1.5"></textarea></div>';
      m.kaki.innerHTML = '<button type="button" class="btn" data-x="salin">' + ik('salin', 'k') + 'Salin</button><a class="btn wa" data-kirim target="_blank" rel="noopener" href="#">' + ik('wa', 'k') + 'Buka WhatsApp</a>';
      UI2.hidupkanSeg(m.el); susun();
      m.el.addEventListener('seg', function (ev) { if (ev.detail.seg === 'wa-jenis') { jenis = ev.detail.v; susun(); } });
      m.el.querySelector('[name=pesan]').addEventListener('input', perbarui);
      m.el.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-x]');
        if (ev.target.closest('[data-kirim].mati')) { ev.preventDefault(); MR.UI.toast(jenis === 'sisa' && !link ? 'Sisipkan link perpanjangan dulu, atau hapus baris [link perpanjangan].' : 'Pesan masih kosong.', 'warn'); return; }
        if (!b) return;
        if (b.dataset.x === 'salin') UI2.salin(m.el.querySelector('[name=pesan]').value, 'Pesan disalin.');
        if (b.dataset.x === 'link') MR.UI.kerja(b, function () { return API.T('daftar.linkBuat', { tipe: 'perpanjangan', enr_id: p.enr_id, hari: 7 }); }).then(function (r) { link = W.urlDaftar(r.token); susun(); MR.UI.toast('Link perpanjangan dibuat (berlaku 7 hari).', 'ok'); }).catch(function () { });
      });
    }).catch(function (er) { m.tutup(); MR.UI.galat(er); });
  };
})(window, document);
