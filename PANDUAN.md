# Panduan Instalasi — Swim Academy: Dashboard Terintegrasi

Versi aplikasi 1.4.2 · mengikuti PRD v1.1 + revisi operasional klien (3, 4 & 5 Des 2026)

Aplikasi terdiri dari dua bagian:

| Bagian | Isi | Tempat |
| --- | --- | --- |
| **Frontend** (tampilan) | `index.html`, `css/`, `js/`, `assets/`, `config/`, `sw.js`, `manifest.webmanifest`, `vercel.json` | GitHub Pages **atau** Vercel (keduanya gratis) |
| **Backend** (data & logika) | isi folder `apps-script/` | Google Apps Script milik akun Google **Owner** |

Data disimpan di Google Sheets "Database — Swim Academy" dan folder Google Drive `SwimAcademy/` milik Owner. Tidak ada biaya server.

---

## 0. Coba dulu tanpa backend (mode demo)

Frontend sudah bisa dipakai penuh tanpa backend. `js/config.js` berisi `MODE: 'demo'`, sehingga data contoh dibuat di browser dan logikanya **sama persis** dengan server (berkas `js/inti.js` identik dengan `apps-script/Inti.gs`).

Akun demo:

| Peran | Masuk dengan |
| --- | --- |
| Owner | `owner` / `demo1234` |
| Admin | `admin` / `demo1234` |
| Pelatih | `budi`, `meilin`, `hendra`, `doni`, `rina`, `sari` / `demo1234` |
| Orang tua | kode akses `SA-8829` + PIN `123456` (2 anak: Kenzo & Aisyah) |
| Formulir pendaftaran contoh | `#/daftar/DEMO-BARU` |
| Link pelunasan contoh | `#/lunas/DEMO-LUNAS` (peserta Kayla belum bayar) |
| Link abadi (v1.4) | `#/daftar/ABADI-DAFTAR` (pendaftaran baru) · `#/daftar/ABADI-PERPANJANG` (perpanjangan umum, isi SA-8829 + 123456) |
| Cek keaslian dokumen | `#/cek` lalu masukkan kode di bawah QR invoice/kwitansi |
| Masuk dengan Google (simulasi) | Owner menyalakan **Pengaturan → Login Google**, lalu di halaman masuk mode Orang Tua ketik email `maya.kartika@mail.id` |

Data demo tersimpan di browser dan **dibuat ulang setiap hari** supaya tanggal jadwal & absensi selalu relevan. Tombol **Reset data** di pita atas mengembalikannya kapan saja.

---

## 1. Pasang backend (Google Apps Script)

> Lakukan dengan akun Google **Owner**. Semua file Drive dan Sheets akan dimiliki akun ini.

1. Buka <https://script.google.com> → **Proyek baru**. Beri nama `Swim Academy API`.
2. Buka **Setelan Proyek** (ikon gerigi) → centang **Tampilkan file manifes "appsscript.json" di editor**.
3. Kembali ke **Editor**. Buat file-file berikut (tombol **+** → **Skrip**) lalu tempel isinya dari folder `apps-script/`:

   | File di editor | Sumber |
   | --- | --- |
   | `Kode.gs` (ganti isi `Code.gs`, lalu ganti namanya) | `apps-script/Kode.gs` |
   | `Inti.gs` | `apps-script/Inti.gs` |
   | `DemoSeed.gs` | `apps-script/DemoSeed.gs` |
   | `appsscript.json` | `apps-script/appsscript.json` (ganti seluruh isinya) |

4. Klik **Simpan** (ikon disket).
5. Pilih fungsi **`setupAppEnvironment`** di bilah atas → **Jalankan** → izinkan akses (Google akan menampilkan peringatan "aplikasi belum diverifikasi" karena ini skrip milik Anda sendiri: klik **Lanjutan → Buka Swim Academy API**).
6. Buka **Log eksekusi**. Catat **sandi Owner awal** yang hanya tampil sekali. Fungsi ini otomatis:
   - membuat folder `SwimAcademy/{Logo, Logo/Masuk, Logo/Dokumen, BuktiBayar, Materi, Backup, FotoProfil, Dokumen}` dan spreadsheet `Database — Swim Academy` berisi 31 sheet (termasuk `Wilayah` sejak v1.3.0; `Klasifikasi`, `Honor_Pelatih`, `Dokumen` sejak v1.4.0);
   - memasang proteksi pada sheet terkunci (`Config_Terkunci`, `Harga_Paket`, `Tarif_Honor`, `Aturan_Bisnis`, `Hak_Akses`, `Log_Audit`, `Pengguna`);
   - mengisi matriks Hak Akses, Aturan Bisnis (termasuk bonus target sesi), kategori kas (termasuk **Pemasukan Lain**, **Tiket & Member Kolam**, **Reimburse**, **Fee Admin**, **Perlengkapan Latihan**, **Lomba/Event**, **Refund**), rekening **BNI** & **DANA**, dan form pendaftaran;
   - pada database baru: mengisi **katalog operasional klien v1.4** (kota Bandung & Cimahi dan Jakarta, 23 lokasi kolam/Home Visit, 42 paket, harga per kota & tier, matriks honor) dan **master klasifikasi 6 variabel**;
   - membuat rahasia di Script Properties dan memasang satu pemicu harian (00:10 WIB: paket kedaluwarsa + backup 30 hari).

   Aman dijalankan ulang: rahasia yang sudah ada **tidak ditimpa**, sheet/kolom hanya ditambah bila belum ada.

7. *(Opsional)* Jalankan **`isiDataDemo`** bila ingin database berisi data contoh (hanya untuk database kosong).
8. **Deploy → Deployment baru** → jenis **Aplikasi web**:
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja**

   Klik **Deploy**, lalu salin URL yang berakhiran `/exec`.

### Script Properties (rahasia)

Rahasia hanya disimpan di **Setelan Proyek → Properti skrip**, tidak pernah di kode, Sheets, atau GitHub.

| Kunci | Diisi oleh | Fungsi |
| --- | --- | --- |
| `TOKEN_SECRET` | otomatis | Kunci tanda tangan token sesi (HMAC, 12 jam) |
| `PEPPER` | otomatis | Bumbu hash sandi/PIN |
| `SYNC_SECRET` | otomatis | Rahasia laporan balik GitHub Actions → salin ke GitHub Secret |
| `SPREADSHEET_ID`, `ROOT_FOLDER_ID` | otomatis | Lokasi database & folder Drive |
| `GITHUB_TOKEN` | **Anda** | Token GitHub *fine-grained*, hanya repo ini, izin **Contents: Read and write** |
| `GITHUB_REPO` | **Anda** | `username/nama-repo` |
| `GOOGLE_CLIENT_ID` | **Owner, dari aplikasi** (Pengaturan → Login Google) | OAuth Client ID untuk tombol "Masuk dengan Google" (opsional). Bukan rahasia, tetapi hanya bisa diganti Owner |

Jangan menambah editor proyek Apps Script sembarangan: setiap editor bisa melihat Script Properties.

---

## 2. Pasang frontend di GitHub Pages

> Ingin memakai Vercel? Lakukan langkah 1–3 di bawah (isi `config.js` & kirim ke GitHub), lalu lanjut ke **bagian 2b**.

1. Edit `js/config.js`:

   ```js
   MODE: 'live',
   GAS_API_URL: 'https://script.google.com/macros/s/ID_ANDA/exec',
   ```

   URL `/exec` bukan rahasia; keamanan dijaga token sesi dan cek izin di server.

2. Buat repository **Public** baru di GitHub (jangan centang README).
3. Dari folder proyek di komputer, kirim lewat terminal. **Jangan** pakai "Upload files" di web GitHub karena struktur folder akan rusak.

   ```bash
   git init
   git add .
   git commit -m "Upload pertama"
   git branch -M main
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git
   git push -u origin main
   ```

   Saat diminta password, tempel **Personal Access Token** (layar memang tidak menampilkan karakter apa pun saat menempel).

4. Di GitHub: **Settings → Pages → Source: GitHub Actions**.
5. **Settings → Secrets and variables → Actions → New repository secret**: nama `SYNC_SECRET`, isi dengan nilai `SYNC_SECRET` dari Script Properties.
6. Buka tab **Actions**: workflow **Sinkron & Deploy** berjalan. Situs tayang di `https://USERNAME.github.io/NAMA-REPO/`.
7. Di Apps Script, isi `GITHUB_TOKEN` dan `GITHUB_REPO` (lihat tabel di atas).

Folder `apps-script/` ikut tersimpan di repository sebagai arsip, tetapi **tidak ikut dipublikasikan** ke Pages (workflow hanya menerbitkan berkas frontend).

## 2b. Alternatif: pasang frontend di Vercel

Semua jalur berkas sudah relatif (`css/…`, `js/…`), jadi aplikasi jalan di domain utama Vercel tanpa perubahan kode. `vercel.json` sudah mengatur cache:

| Berkas | Cache |
| --- | --- |
| `sw.js`, `index.html`, `js/config.js`, `config/app-config.json` | selalu dicek ulang (tidak ditahan browser) |
| `js/*.js` & `css/*.css` yang dipanggil dengan `?v=1.4.2` | 1 tahun (versi baru = alamat baru) |
| `assets/` (ikon, ilustrasi) | 7 hari · `assets/brand/` (logo & foto halaman masuk hasil sinkron) 5 menit |

`.vercelignore` membuat folder `apps-script/`, `.github/`, dan berkas `*.md` tidak ikut dipublikasikan.

1. Pastikan repo sudah ada di GitHub (bagian 2 langkah 1–3).
2. Masuk <https://vercel.com> dengan akun GitHub yang **sama dengan pemilik repo** → **Add New… → Project** → pilih repo → **Import**.
3. Biarkan *Framework Preset* **Other**, *Build Command* dan *Output Directory* kosong → **Deploy**. Situs tayang di `https://NAMA-PROYEK.vercel.app`.
4. Di GitHub: **Settings → Secrets and variables → Actions**:
   - tab **Variables** → **New repository variable**: nama `DEPLOY_TARGET`, isi `vercel`;
   - tab **Secrets**: pastikan `SYNC_SECRET` sudah ada (sama seperti bagian 2 langkah 5).
5. Di Apps Script, isi `GITHUB_TOKEN` dan `GITHUB_REPO` seperti biasa. Sinkronisasi pengaturan tetap lewat GitHub Actions: workflow menulis `config/app-config.json` dan `assets/brand/`, lalu commit ke `main`; Vercel otomatis mendeploy commit itu.
6. Bila sebelumnya memakai GitHub Pages, matikan Pages di **Settings → Pages** agar tidak ada dua alamat berbeda.

Catatan Vercel:
- Dengan `DEPLOY_TARGET=vercel`, langkah deploy ke GitHub Pages di workflow dilewati. Commit sinkron dibuat **atas nama pemilik repo** (email `…@users.noreply.github.com`), karena di paket Vercel Hobby commit dari akun lain (termasuk bot) bisa tidak dideploy.
- *(Opsional)* Bila setelah sinkron situs Vercel tidak ikut berubah, buat **Deploy Hook** di Vercel (**Project → Settings → Git → Deploy Hooks**, cabang `main`), lalu simpan URL-nya sebagai GitHub Secret `VERCEL_DEPLOY_HOOK`. Workflow memanggilnya setelah commit sinkron. Jangan diisi bila auto-deploy sudah jalan, supaya tidak dideploy dua kali.
- Status sinkron di **Pengaturan → Sinkronisasi** menjadi *Tersinkron* setelah commit terkirim; tampilan baru muncul ±1 menit kemudian setelah Vercel selesai membangun.

### Cara kerja sinkronisasi pengaturan

Saat Admin/Owner menyimpan identitas, tema, halaman masuk, paket, atau form:

1. Backend menyimpan ke sheet `Pengaturan` (versi naik) lalu memeriksa snapshot publik. Snapshot ditolak bila memuat kunci di luar whitelist, nomor rekening, atau nominal harga.
2. Backend memanggil GitHub `repository_dispatch` (event `settings-updated`).
3. Workflow mengambil `?action=publicSettings`, menggagalkan diri bila **nama kunci** memuat `rekening/harga/tarif/nominal/honor`, menulis `config/app-config.json` + logo/favicon + foto slide halaman masuk (file Drive disalin ke `assets/brand/`), commit sebagai `github-actions[bot]`, deploy, lalu lapor balik (`sync.ack`).
4. Status **Menunggu publikasi / Tersinkron / Gagal** tampil di **Pengaturan → Sinkronisasi**. Bila gagal, aplikasi tetap memakai pengaturan langsung dari backend, jadi tidak ada perubahan yang hilang.

---

## 3. Langkah pertama setelah tayang (Owner)

1. Masuk dengan `owner` dan sandi awal dari log → **Akun Saya → Ganti sandi**.
2. **Harga, Tarif & Aturan**: periksa harga per kota & tier kolam, rekening/e-wallet resmi, **matriks honor**, honor khusus pelatih/paket, bonus target sesi, dan Aturan Bisnis. Setiap simpan menampilkan ringkasan perubahan dan tercatat di Log Audit.
3. **Pengaturan**: identitas (isi **Email Owner** bila ingin diberi tahu saat kunci absensi dibuka atau sinkron gagal berulang; nama, alamat, dan logo ini juga menjadi kop invoice/kwitansi), logo, tema (dengan uji kontras otomatis), **halaman masuk**, **klasifikasi**, **kolam & pelatih** (isi **tipe air** tiap kolam), paket (masa berlaku), **kategori kas**, **invoice & kwitansi** (tanda tangan & stempel), **login Google** (opsional), **foto profil**, form pendaftaran.
4. **Akun Pengguna**: buat akun Admin dan Pelatih (sandi sementara tampil sekali).
5. **Hak Akses**: sesuaikan izin peran bila perlu.
6. **Materi Latihan**: buka setiap materi → **Ubah** → pilih **Tampil untuk** (*Pelatih saja / Orang tua saja / Pelatih & orang tua*). Materi lama otomatis *Pelatih saja* sampai diubah.

---

## 4. Mengganti foto halaman masuk (tanpa menyentuh kode)

Admin/Owner: **Pengaturan → Halaman masuk**.

1. **Unggah foto** (JPG/PNG/WEBP, maks. 3 MB, otomatis diperkecil ke 1600 px dengan mutu 75%) atau **tempel URL** gambar / tautan Google Drive. File Drive harus dibagikan ke "Siapa saja yang memiliki link".
2. Atur urutan dengan ↑ ↓, isi **judul** dan **teks pendukung**, lalu **durasi** tiap gambar (3.000–15.000 ms, bawaan 5.000).
3. Klik **Simpan halaman masuk**. Pratinjau di kanan langsung memutar slideshow.

Maksimal 6 gambar. Bila daftar dikosongkan, 4 ilustrasi bawaan yang tampil. Saat sinkron, gambar dari Drive disalin ke situs (`assets/brand/masuk-N.jpg`) supaya cepat dimuat dan tidak bergantung pada Drive.

### WhatsApp

Semua tombol WhatsApp membuka WhatsApp Admin (wa.me) dengan pesan siap kirim, sesuai PRD v1.1 (pengiriman WA otomatis di luar cakupan).

---

## 4a. Fitur baru versi 1.2.0

| Fitur | Letak | Siapa |
| --- | --- | --- |
| **Kelola kategori kas** | Tombol **Kelola kategori** di Arus Kas, tab **Pengaturan → Kategori kas**, dan pilihan **＋ Tambah kategori baru** di dropdown Input Transaksi | Owner & Admin (izin *Paket tanpa harga, kategori kas, data master*) |
| **Pesan WhatsApp cepat** | Kolom **Pesan** di daftar siswa dan tombol WhatsApp di detail siswa | Owner & Admin |
| **Perlu perhatian cepat** | Kartu di Beranda dengan 4 filter satu klik | Owner & Admin |
| **Info kolam hari ini** | Tombol **Info kolam** di halaman Jadwal, atau **Atur info kolam** di Beranda | Owner & Admin (izin *Mengelola jadwal*) |
| **Simpan instan** | Input transaksi kas, absensi (Admin & Pelatih), dan ubah data siswa | Semua yang berhak |
| **Jadwal pelatih tanpa sinyal** | Portal Pelatih → **Hari Ini** | Pelatih (mode live) |

**Kategori kas.** Pendaftaran, Perpanjangan, Penambahan Biaya, dan Trial dicatat otomatis oleh sistem saat verifikasi pendaftaran, jadi **tidak muncul** di dropdown input manual dan tidak bisa dinonaktifkan (berlabel *Otomatis*). Honor Pelatih tetap bisa diinput manual. Kategori yang dinonaktifkan hilang dari dropdown, tetapi transaksi lamanya tetap utuh. Nama kategori tidak boleh kembar dalam satu jenis (Pemasukan/Pengeluaran).

**Pesan WhatsApp cepat.** Ada dua templat yang bisa diedit sebelum dikirim:
- **Pengingat H-1**: jadwal latihan berikutnya (hari, jam, kolam, pelatih).
- **Sisa sesi / paket habis**: sisa sesi anak, bisa disisipi **link perpanjangan resmi** (berlaku 7 hari) dengan satu klik.

Klik **Buka WhatsApp** untuk membuka chat orang tua dengan pesan terisi, atau **Salin** untuk menempelnya sendiri.

**Perlu perhatian cepat** (Beranda):
- **Perlu perpanjangan**: daftar seperti sebelumnya.
- **HABIS > 3 hari**: paket sudah habis lebih dari 3 hari dan belum diperpanjang.
- **Izin/Hangus 2x**: siswa yang dua sesi terakhirnya berstatus Izin atau Hangus.
- **Belum diabsen**: sesi hari ini yang jam mulainya sudah lewat tetapi belum diabsen.

**Info kolam hari ini.** Pilih tanggal (bawaan hari ini, paling jauh 30 hari ke depan), kolam (atau **Semua kolam**), tingkat (*Info / Waspada / Penting*), lalu tulis pesan (4–200 karakter) atau pilih contoh cepat. Banner hanya tampil **pada tanggal itu** dan hilang sendiri keesokan harinya. Pelatih melihat semua info; orang tua hanya melihat info kolam anaknya dan info **Semua kolam**.

**Simpan instan.** Setelah klik simpan, jendela langsung tertutup dan data baru langsung tampil dengan tanda **Menyinkron…**, sementara pengiriman ke server berjalan di latar. Bila server menolak (misalnya batas waktu absensi lewat), tampilan kembali seperti semula dan muncul pesan merah dengan tombol **Buka lagi** berisi isian Anda, jadi tidak ada yang perlu diketik ulang.

**Jadwal pelatih tanpa sinyal.** Jadwal **Hari Ini** disimpan di HP pelatih, sehingga langsung tampil saat dibuka walau sinyal di kolam lemah, lalu diperbarui otomatis begitu tersambung. Saat tidak tersambung muncul tanda **Mode offline** beserta waktu data terakhir. Absensi tetap harus dikirim saat ada sinyal.

**Lainnya.** Foto bukti transfer diperkecil di HP ke 1200 px (mutu 70%) sebelum diunggah, jadi lebih cepat walau sinyal lemah. Jam di bilah atas sekarang selalu mengikuti **jam server WIB**, bukan jam HP. Indikator memuat yang tersangkut lebih dari 100 detik dibersihkan otomatis.

---

## 4b. Fitur baru versi 1.3.0

| Fitur | Letak | Siapa |
| --- | --- | --- |
| **Wilayah** (Bandung & Cimahi, Jakarta, bisa ditambah) | **Pengaturan → Wilayah, kolam & pelatih** | Owner & Admin |
| **Kolam: wilayah, tier harga, tipe air, jenis lokasi** | Tombol **Ubah** di daftar kolam | Owner & Admin |
| **Harga per wilayah × tier kolam × paket** (mode *Per orang* / *Total*) | **Harga, Tarif & Aturan → Harga paket** | Ubah: Owner · lihat: Admin |
| **Rekening & e-wallet** (BNI, DANA, bisa ditambah) | **Harga, Tarif & Aturan → Rekening & e-wallet** | Owner |
| **Bayar sekaligus atau per peserta**, link pelunasan | Formulir pendaftaran, detail pendaftaran | Orang tua, Admin |
| **Ubah jumlah & nama peserta paket berjalan** | Profil siswa → tombol **Peserta (n)** di kartu paket | Owner & Admin |
| **Masa berlaku per paket** (4x = 42 hari, 8x = 84 hari, Trial = 30 hari) | **Pengaturan → Paket latihan** | Owner |
| **Tarif honor per wilayah** (+ Baby Swim, Hydrotherapy, HV Trial) | **Harga, Tarif & Aturan → Tarif honor** | Owner |
| **Bonus target sesi bulanan** | **Harga, Tarif & Aturan → Bonus target** | Owner |
| **Pelatih inval** | Jendela absensi → kolom **Pelatih pengganti / inval (opsional)** | Pelatih, Admin |
| **Kesehatan & pengalaman peserta** | Formulir, profil siswa, detail sesi pelatih | Semua yang berhak |
| **Jam fleksibel** & label **OFF / Libur** | Form slot jadwal | Owner & Admin |
| **Foto profil** | **Akun Saya → Foto profil**, **Akun Pengguna** (klik avatar), saklar di **Pengaturan → Foto profil** | Semua peran |
| **Laporan Rekapitulasi** harian/bulanan/tahunan + PDF/Excel | Menu **Laporan Rekap** | Owner & Admin (izin *laporan.lihat*) |

**Harga paket.** Formulir mencari harga dengan urutan: *wilayah + tier kolam* → *wilayah, semua tier* → harga lama. Mode **Per orang** = harga × jumlah peserta (dipakai Couple/Kelas Bandung), mode **Total** = satu harga untuk seluruh paket (dipakai semua paket Jakarta). Kolom tier yang dikosongkan mengikuti kolom **Semua tier**. Perubahan berlaku sejak tanggal mulai dan tidak mengubah paket yang sudah berjalan. Untuk database lama, tombol **Pratinjau & terapkan** pada banner *Katalog operasional klien v1.3* menambahkan lokasi, paket, harga, dan tarif yang belum ada — data lama tidak diubah.

**Pembayaran wajib lunas.** Bila pendaftar lebih dari satu peserta, orang tua memilih **Sekaligus semua peserta** atau **Per peserta**. Pada mode per peserta, tiap peserta bisa **Sudah transfer** (pilih BNI/DANA + unggah bukti) atau **Menyusul**. Di detail pendaftaran Admin bisa: **Valid / Tolak** tiap bukti, **Unggah bukti** susulan (mis. dikirim lewat WhatsApp), **Tunai**, atau **Buat link pelunasan** (`#/lunas/…`, berlaku 7 hari) lalu **Kirim via WA**. Tombol **Verifikasi & aktifkan** baru berhasil setelah **semua** pembayaran valid; kas tercatat satu transaksi per pembayaran.

**Masa berlaku.** Saat paket dibuat, tanggal kedaluwarsa = tanggal mulai + masa berlaku paket. Lewat tanggal itu paket otomatis **HABIS** (sisa sesi hangus, tidak dibawa) dan absensi ditolak sampai diperpanjang. Paket yang habis karena sesi penuh mengikuti aturan *Sisa sesi saat perpanjangan* (Hangus / Dibawa). Jendela absensi menampilkan pengingat: *izin wajib sebelum hari H atau min. 2–3 jam sebelum sesi; izin mendadak (H-1 jam) dicatat Hangus*.

**Honor & inval.** Honor dihitung dari sesi yang **dihitung** (status Hadir/Hangus sesuai Aturan Bisnis) × tarif wilayah lokasi paket; tarif khusus pelatih tetap diutamakan. Bila ada pelatih pengganti, **pelatih pemegang jadwal** tetap yang mengisi absensi dan menerima honor sesi itu; nama pengganti cukup ditulis di kolom **Pelatih pengganti / inval** (opsional) dan tampil di rincian honor. Bonus target ditambahkan otomatis ke total honor bulanan (bawaan: 50–79 sesi = Rp100.000, ≥ 80 sesi = Rp150.000) dan ikut di ekspor PDF/Excel. Pelatih melihat jarak ke bonus di **Rekap Saya**.

**Foto profil.** JPG/PNG/WEBP maksimal 2 MB, disarankan persegi 1:1. Foto dipotong tengah dan dikompres di browser menjadi 400×400 px sebelum disimpan di folder Drive `SwimAcademy/FotoProfil`; foto lama dibuang ke Sampah Drive saat diganti. Tombol **Hapus Foto** mengembalikan avatar inisial.

**Laporan Rekapitulasi.** Pilih **Harian** (sesi/pertemuan, absensi, transaksi kas hari itu), **Bulanan** (sesi per kategori, kas per kategori, saldo, honor + bonus), atau **Tahunan** (grafik & tabel 12 bulan). Pratinjau langsung tampil; **Unduh PDF** dibuat server (mode demo: dialog cetak browser) dan **Unduh Excel** dibuat di browser. Bagian kas dan honor hanya tampil bagi yang punya izin Arus Kas / Rekap Honor.

**Tampilan.** Logo di sidebar, halaman masuk, dan layar pemuat kini berlatar putih penuh tanpa celah. Sidebar ciut/lebar bergerak serempak 280 ms (lebar, konten, panah, label). Semua tabel lebar, jadwal mingguan, dan deret kartu bisa **diseret dengan mouse**, digeser dengan **tombol panah** di tepi, dan digulir horizontal dengan **roda mouse** pada baris pendek (tabel panjang: tahan **Shift** + roda, agar gulir halaman tidak tersendat).

## 4c. Fitur baru versi 1.4.0

| Fitur | Letak | Siapa |
| --- | --- | --- |
| **Master klasifikasi 6 variabel**: kota, kategori program, lokasi layanan, tier kolam, tipe peserta, jumlah pertemuan | **Pengaturan → Klasifikasi** | Ubah: Owner · lihat: Admin |
| **Buat paket dari kombinasi** (program × lokasi × tipe × pertemuan) | **Pengaturan → Klasifikasi → Buat paket dari kombinasi** | Owner |
| **Matriks honor** kota × program × lokasi × tipe peserta (tanpa tier) + **honor khusus** per pelatih / per paket | **Harga, Tarif & Aturan → Matriks honor** | Owner |
| **Honor per sesi usai** otomatis + status *Menunggu verifikasi / Siap dibayar / Lunas* | **Honor Pelatih → Siap dibayar** | Admin & Owner |
| **Bayar Honor Pelatih (Dari Sesi Usai)** langsung dari Input Pengeluaran | **Arus Kas → Input transaksi → tab kedua**, atau tombol **Bayar honor** | Izin *Bayar honor* + *Input kas* |
| **Pengaturan pencairan**: per sesi / per periode (mingguan, bulanan), wajib verifikasi Admin, tanggal mulai | **Honor Pelatih → Pengaturan pencairan** | Izin *Atur pencairan honor* |
| **Invoice tagihan & kwitansi** berkop Swim Academy, QR cek keaslian, link untuk orang tua | Detail pendaftaran → kartu **Dokumen**; portal orang tua → **Invoice & kwitansi** | Admin, Owner, orang tua |
| **Editor tata letak & isian dokumen** (kop, warna, garis, huruf, A4/A5, 3 tata letak, nomor, isian tampil, TTD & stempel) + **template Google Docs** opsional | **Pengaturan → Invoice & kwitansi** | Izin *Atur dokumen* (bawaan: Owner & Admin) |
| **Link abadi** pendaftaran baru, perpanjangan umum, dan per siswa (tidak kedaluwarsa, bisa dinonaktifkan) | **Pendaftaran → Link resmi → Link abadi**; profil siswa → **Link abadi** | Admin |
| **Masuk dengan Google** untuk orang tua & formulir (opsional) | **Pengaturan → Login Google** | Owner |
| Ikon **koin**, **peluit**, **WhatsApp**, dan **akun** diperbaiki | Seluruh aplikasi | — |

**Master klasifikasi.** Satu sumber nilai untuk paket, harga, dan honor. *Kode* (mis. `bandung_cimahi`, `tier_1`, `home_visit`, `privat`) tetap selamanya agar data lama tetap terhubung; *label* boleh diganti kapan saja. Tier kolam dicatat per kota: Bandung & Cimahi `tier_1` (13 kolam termasuk **Tirta Mulya** dan **Ujung Berung** yang kini terpisah), `tier_2` (Setiabudi Regensi, Pandiga, Sari Ater Kamboti, Saraga ITB), `tier_3` (Sampoerna, Cipaku Swimming), `home_visit`; Jakarta `jakarta_umum` (Arcici Sport Center, Kolam Tirta Mas) dan `home_visit`. Form Paket dan Kolam kini memilih dari master ini, sehingga tidak ada isian bebas yang salah ketik.

**Honor per sesi usai.** Setiap sesi yang dihitung (Hadir/Hangus sesuai Aturan Bisnis) otomatis membuat **satu** item honor — unik per sesi, jadi simpan ganda tidak menggandakan honor. Nominal mengikuti matriks pada tanggal sesi (honor khusus pelatih/paket diutamakan). Status awal **Siap dibayar**, atau **Menunggu verifikasi** bila saklar *Wajib verifikasi Admin* menyala. Bonus target bulanan menjadi item tersendiri setelah bulannya berakhir.

**Membayar honor.** Arus Kas → **Input transaksi** → tab **Bayar Honor Pelatih (Dari Sesi Usai)** → pilih pelatih → centang item (dikelompokkan per minggu/bulan) → isi tanggal & metode (Transfer Bank / E-Wallet / Tunai), bukti opsional → **Simpan pengeluaran**. Kategori **Honor Pelatih**, nominal, dan deskripsi (mis. *Honor 2 Sesi - Budi Santoso: #ABS-… 3 Des Bandung & Cimahi Reguler Kolam Privat (55.000), …*) terisi otomatis dan terkunci. Item langsung **Lunas** dan terhubung ke transaksi; item yang sama tidak bisa dibayar dua kali. Bila salah, Owner membatalkan transaksinya di Arus Kas → item kembali *Siap dibayar*. Koreksi absensi untuk sesi yang honornya sudah dibayar ditolak sampai transaksinya dibatalkan.

**Mode per periode.** Bila dipilih, satu periode (Senin–Minggu atau satu bulan) dibayar sekaligus setelah periodenya selesai. **Tanggal mulai** = sejak kapan honor per sesi dicatat (saat update otomatis diisi tanggal update, supaya honor lama yang sudah ditransfer manual tidak tercatat dua kali). Memundurkan tanggal ini akan mencatat sesi lama yang belum punya item — lakukan hanya bila periode itu belum pernah dibayar.

**Invoice & kwitansi.** Invoice terbit otomatis saat formulir pendaftaran dikirim (orang tua langsung mendapat tombol *Lihat & simpan invoice*); statusnya (*Belum lunas / Sebagian / Lunas*) mengikuti pembayaran terkini. Kwitansi terbit otomatis saat pembayaran ditandai **Valid** (satu per bukti/peserta) dan **dibekukan**; bila validasi dibatalkan, kwitansi berstatus **DIBATALKAN** dan validasi ulang menerbitkan nomor baru. Kwitansi juga bisa dibuat dari transaksi pemasukan Arus Kas. Setiap dokumen punya:
- nomor menurut format (bawaan `INV/{TAHUN}/{BULAN}/{URUT}` dan `KW/{TAHUN}/{BULAN}/{URUT}`, urut per tahun; token lain: `{TAHUN2}`, `{BULAN_ROMAWI}`);
- **QR + kode cek** yang membuka `#/cek/KODE` — siapa pun bisa memastikan dokumen asli (nama disamarkan);
- **link rahasia orang tua** `#/dok/…` (tombol *Salin link orang tua* / *Kirim via WA*) yang bisa dicetak atau disimpan sebagai PDF dari browser.

**Mengatur tampilan dokumen.** **Pengaturan → Invoice & kwitansi**: tab *Kop & TTD* (logo dari Identitas, nama/sub/alamat/kontak — kosong = ikut Identitas, posisi kop, warna, garis, huruf, kertas A4/A5, kota/jabatan/nama penanda tangan, unggah **gambar tanda tangan** & **stempel** PNG, saklar QR, catatan kaki), tab *Invoice* dan *Kwitansi* (judul, format nomor, jatuh tempo, tata letak **Klasik / Modern / Ringkas**, isian yang ditampilkan, catatan). Pratinjau di kanan berubah langsung dengan data contoh.

**Template Google Docs (opsional).** Untuk desain sendiri: buat Google Docs di akun Owner, tulis placeholder seperti `{{NOMOR}}`, `{{KEPADA}}`, `{{TOTAL}}`, `{{TOTAL|terbilang:rupiah}}`, `{{KEPADA|kapital}}`; untuk rincian, buat tabel dan tulis `{{#ITEM}}{{ITEM.NO}}`, `{{ITEM.URAIAN}}`, `{{ITEM.JUMLAH}}` di satu baris (baris digandakan otomatis); gambar `{{LOGO}}`, `{{QR}}`, `{{TTD}}`, `{{STEMPEL}}` ditaruh sendirian di satu paragraf. Tempel URL-nya di tab Invoice/Kwitansi → **Pindai** (daftar placeholder lengkap ada di bawah tombol). Server selalu membuat **salinan** template, mengisinya, mengekspor PDF ke folder Drive `SwimAcademy/Dokumen/`, lalu membuang salinan Docs — template asli tidak pernah diubah. PDF dibuat saat tombol *PDF (template Google Docs)* diklik (±5–10 detik) dan dipakai ulang selama datanya sama.

**Link abadi.** Di **Pendaftaran → Link resmi → Link abadi**:
- *Pendaftaran baru* — satu link untuk semua calon siswa (bio Instagram, brosur);
- *Perpanjangan umum* — orang tua memasukkan **Kode Akses + PIN** (atau masuk Google), memilih paket anaknya, lalu formulir terisi otomatis;
- *Per siswa* — dari profil siswa → **Link abadi**; selalu memakai paket terbaru siswa itu.

Link abadi tidak kedaluwarsa dan bisa dipakai berulang; saklar di kartunya menonaktifkan/mengaktifkan kembali. Link sementara (berbatas waktu / sekali pakai) tetap tersedia.

**Masuk dengan Google (opsional).** Owner membuat OAuth Client ID (lihat langkah di **Pengaturan → Login Google**: Google Cloud Console → *OAuth consent screen* → *Credentials → OAuth client ID* tipe **Web application**, *Authorized JavaScript origins* = alamat situs Anda, mis. `https://swim-academy.vercel.app`), menempelkannya, lalu menyalakan saklar **Portal orang tua** dan/atau **Formulir pendaftaran**. Client ID disimpan di **Script Properties** (`GOOGLE_CLIENT_ID`), dan setiap token Google diverifikasi server ke Google (aplikasi, penerbit, email terverifikasi, masa berlaku). Orang tua bisa masuk bila email Google-nya sama dengan email di formulir, atau setelah menghubungkannya di **Akun Saya → Akun Google**. Kode Akses + PIN tetap berlaku.

## 4d. Fitur baru versi 1.4.1

| Fitur | Letak | Siapa |
| --- | --- | --- |
| **Materi per sasaran**: setiap materi diatur tampil untuk *Pelatih saja*, *Orang tua saja*, atau *Pelatih & orang tua* | **Materi Latihan → Tambah/Ubah materi → Tampil untuk**; kartu ringkas di atas daftar untuk menyaring | Izin *Mengunggah dan mengatur materi* (bawaan: Owner) |
| **Materi di portal orang tua** — sebatas bacaan (tanpa tombol "paham" atau progres baca) | Portal orang tua → menu **Materi** + kartu **Materi untuk orang tua** di Anak Saya | Orang tua |
| Saklar utama materi untuk orang tua | **Hak Akses** → baris *Mencari dan membuka materi* → kolom **Orang Tua** (bawaan nyala) | Owner |
| **Catatan latihan** saat absensi: satu catatan untuk sesi + catatan khusus per anak (Couple/Kelas), semuanya **opsional** | Lembar absensi (Hari Ini / Monitoring Absensi) | Pelatih, Admin |
| **Ubah catatan** setelah absensi tersimpan — juga setelah jam batas, tanpa mengubah status, sesi, maupun honor | Pelatih: ketuk kartu sesi yang sudah terkunci · Admin: tombol **Tambah/Ubah catatan** di Monitoring Absensi | Pelatih (sesinya sendiri), Admin |
| **Progres latihan hari ini** (atau latihan terakhir) dengan catatan pelatih | Portal orang tua → **Anak Saya** | Orang tua |
| **Progres & Kehadiran** dalam tampilan **Kartu** atau **Tabel** (pilihan diingat), lengkap dengan pertemuan ke-N dari total dan catatan pelatih | Portal orang tua → menu **Progres** | Orang tua |

**Materi per sasaran.** Owner/Admin selalu melihat semua materi beserta lencana sasarannya. Pelatih melihat *Pelatih saja* dan *Pelatih & orang tua*; orang tua melihat *Orang tua saja* dan *Pelatih & orang tua*. Kategori yang hanya berisi materi pelatih tidak ikut tampil di filter orang tua. Materi baru bawaannya *Pelatih saja*, supaya panduan internal tidak terbuka tanpa sengaja. Perubahan sasaran tercatat di Log Audit (`MATERI_SASARAN`). Untuk mematikan materi bagi semua orang tua sekaligus, matikan kolom **Orang Tua** di Hak Akses.

**Catatan latihan.** Di lembar absensi ada isian **Catatan latihan (opsional)** — terlihat oleh orang tua. Untuk Couple/Kelas, tombol **Catatan khusus <nama>** di bawah setiap anak membuka isian per anak; orang tua hanya membaca catatan sesi + catatan khusus anaknya sendiri, tidak pernah catatan anak lain. Batas 500 karakter per sesi dan 300 per anak. **Alasan koreksi** dan catatan sesi dari versi sebelumnya tetap **internal** (hanya staf), jadi tidak ada catatan lama yang tiba-tiba terbaca orang tua. Perubahan catatan tercatat di Log Audit (`CATATAN_LATIHAN`).

## 4e. Tampilan baru versi 1.4.2

Tampilan dirapikan supaya tenang dan mudah dibaca, tanpa mengubah data maupun alur kerja.

- **Latar polos dan kartu datar bergaris tipis**: gradasi bergerak, pola gelombang, efek kaca, dan kilau tombol dihapus.
- **Huruf kalimat**: label menu, judul kolom tabel, dan lencana kategori tidak lagi ditulis KAPITAL berjarak. Lencana kategori (Privat, Couple, Kelas, Trial, Baby Swim, Hydrotherapy) memakai warna lembut.
- **Satu warna aksen** (biru kolam dari Tema); warna lain hanya untuk makna, misalnya status dan kategori. Ikon hiasan di judul kartu dihapus.
- **Banner sambutan** satu warna dengan motif tali lintasan kolam.
- **Teks selalu muat di wadahnya**: teks bonus di Rincian honor, nominal di kartu Pembayaran, nama anak di Akun Pengguna (HP), tombol di kepala halaman (HP), dan pilihan mode harga.
- **Monitoring Absensi**: tombol *Input atas nama pelatih* / *Koreksi* / *Catatan* kini di dalam kartu sesi.
- **Detail transaksi**: info disusun per baris (kategori, uraian, metode, pencatat). Transaksi honor menampilkan rincian per sesi sebagai tabel, bukan paragraf tebal panjang.
- **Arus Kas**: uraian honor yang panjang dipendekkan di daftar, sehingga kolom nominal, tanggal, dan status tidak terdorong keluar layar.
- **Tabel di laptop 1100–1320 px**: kolom pelengkap (Orang tua dan Kolam di Data Siswa; Trial dan Siswa hadir di Analitik) disembunyikan sementara supaya tabel tidak perlu digulir ke samping. Datanya tetap ada di halaman detail dan ekspor Excel.
- Perbaikan kecil: progres sesi di lembar absensi kini terisi, label *Baru* pada kartu pendaftaran menjadi *Siswa baru*, dan tagline di Pengaturan memakai kotak dua baris.

Warna & huruf tetap bisa diatur Owner di **Pengaturan → Tampilan**.

---

## 5. Pembaruan kode

- **Backend**: tempel kode baru → Simpan → **Deploy → Kelola deployment → ✏️ Edit → Versi baru → Deploy**. Jangan buat deployment baru, karena URL `/exec` akan berubah.
- **Frontend**: robot GitHub Actions (`github-actions[bot]`) ikut menyimpan perubahan ke repo setiap kali pengaturan disimpan dari aplikasi. Karena itu, selalu ambil perubahan dari GitHub **sebelum** menyalin berkas baru:

  1. Ambil dulu perubahan dari GitHub:

     ```bash
     git pull --rebase origin main
     ```

  2. Salin berkas baru ke folder repo, **kecuali** tiga hal ini, yang isinya milik Anda atau dibuat robot:
     - `js/config.js` (berisi URL backend & mode live)
     - `config/app-config.json`
     - folder `assets/brand/`
  3. Kirim:

     ```bash
     git add .
     git commit -m "Pembaruan"
     git push
     ```

  Bila push ditolak dengan pesan `fetch first`, jalankan `git pull --rebase origin main` lalu `git push` lagi. Bila muncul `CONFLICT` pada `config/app-config.json`, pilih versi GitHub: `git checkout --ours config/app-config.json` → `git add config/app-config.json` → `git rebase --continue`.

  Naikkan juga `?v=` di `index.html` dan `VERSI` di `sw.js` bila mengubah CSS/JS. Bila tampilan belum berubah, tekan **Ctrl+Shift+R**.

## 6. Fungsi darurat (jalankan dari editor Apps Script)

| Fungsi | Kegunaan |
| --- | --- |
| `setupAppEnvironment` | Pasang/perbaiki sheet, folder, rahasia, pemicu (idempoten) |
| `isiDataDemo` | Isi data contoh ke database kosong |
| `resetSandiOwner` | Sandi Owner baru tampil di log (sesi lama Owner dicabut) |
| `rotasiTokenSecret` | Keluarkan semua pengguna dari semua perangkat |
| `cekPerforma` | Memanaskan cache & menampilkan pemicu |

## 7. Kendala umum

| Gejala | Penyebab | Solusi |
| --- | --- | --- |
| "Backend belum di-setup" | `setupAppEnvironment` belum dijalankan | Jalankan dari editor |
| "Server tidak dapat dihubungi" | URL `/exec` salah atau akses deployment bukan "Siapa saja" | Periksa `js/config.js` & setelan deployment |
| Status sinkron "Gagal" | `GITHUB_TOKEN`/`GITHUB_REPO` belum diisi, token kedaluwarsa, atau `SYNC_SECRET` beda | Periksa Script Properties & GitHub Secret, lalu klik **Sinkron ulang** |
| Halaman tanpa gaya (CSS 404) | Berkas diunggah lewat web GitHub sehingga folder hilang | Kirim ulang lewat terminal (`git add .`) |
| Absensi ditolak padahal belum jam 22.00 di HP | Batas memakai **jam server WIB**, bukan jam HP | Cek jam di topbar aplikasi; Admin bisa **Buka kunci** 24 jam |
| PIN orang tua terkunci | Salah 5× | Tunggu 15 menit atau Admin **Reset PIN** |
| "Sheet Info_Kolam belum ada" saat menyimpan info kolam | Kode 1.2.0 sudah ditempel tetapi `setupAppEnvironment` belum dijalankan ulang | Jalankan `setupAppEnvironment` sekali (Beranda tetap jalan tanpa banner) |
| Pesan merah "Transaksi / Absensi / Perubahan belum tersimpan" setelah simpan | Server menolak atau koneksi putus saat sinkron di latar | Klik **Buka lagi**: isian lama sudah terisi, perbaiki lalu simpan ulang |
| Dropdown Input Transaksi tidak memuat Pendaftaran/Perpanjangan | Disengaja: kategori itu dicatat otomatis saat verifikasi | Pakai kategori manual (mis. *Pemasukan Lain*) atau tambah kategori baru |
| Formulir menulis "Harga paket ini belum diatur untuk lokasi tersebut" | Kolam belum punya wilayah/tier, atau harga wilayah itu belum diisi | Isi wilayah & tier kolam di Pengaturan, lalu harga di **Harga, Tarif & Aturan** (atau **Terapkan katalog**) |
| **Verifikasi & aktifkan** ditolak "Belum lunas" | Masih ada pembayaran peserta yang belum valid | Tandai **Valid**, unggah bukti susulan, **Tunai**, atau kirim link pelunasan |
| Absensi ditolak "lewat masa berlaku" | Paket melewati tanggal kedaluwarsa | Orang tua memperpanjang paket (sisa sesi lama hangus) |
| `git push` ditolak: *refusing to allow a Personal Access Token to create or update workflow* | v1.3.0 mengubah `.github/workflows/deploy.yml`; token tidak punya izin workflow | Buat token baru dengan centang **workflow** (token classic) atau izin **Workflows: Read and write** (fine-grained), lalu push ulang |
| Situs Vercel tidak berubah setelah pengaturan disimpan | Variable `DEPLOY_TARGET` belum `vercel`, atau auto-deploy Vercel tidak memproses commit sinkron | Periksa variable, lihat tab **Deployments** di Vercel, atau isi secret `VERCEL_DEPLOY_HOOK` |
| Unggah foto profil ditolak "dinonaktifkan untuk peran Anda" | Saklar peran itu dimatikan | **Pengaturan → Foto profil**, atau Admin mengunggah dari **Akun Pengguna** |
| Setelah update 1.4.0 muncul izin baru Google ("Lihat & kelola dokumen Google Docs") | Fitur template Google Docs membutuhkan izin Docs | Izinkan saat menjalankan `setupAppEnvironment`, lalu deploy versi baru |
| Tombol "Masuk dengan Google" tidak muncul | Saklar belum dinyalakan, Client ID kosong, atau mode Staf yang dipilih | **Pengaturan → Login Google**; tombol hanya tampil di mode **Orang Tua** |
| Jendela Google menulis *origin_mismatch* / *invalid_client* | Alamat situs belum terdaftar di *Authorized JavaScript origins* | Tambahkan alamat persis (mis. `https://nama.vercel.app`, tanpa garis miring di akhir) di Google Cloud Console |
| "Akun Google … belum terhubung ke akun orang tua" | Email Google beda dengan email di formulir | Masuk dengan Kode Akses + PIN → **Akun Saya → Akun Google** → hubungkan |
| Pindai template: "Template tidak bisa dibuka" | Berkas bukan Google Docs, atau bukan milik/terbagi ke akun Owner | Buka berkas → **File → Simpan sebagai Google Dokumen**, bagikan ke akun Owner, pindai ulang |
| Item honor bernilai Rp0 | Matriks honor kombinasi itu belum diisi pada tanggal sesi | Isi di **Harga, Tarif & Aturan → Matriks honor** (tanggal berlaku ≤ tanggal sesi), lalu **Honor Pelatih → Pengaturan pencairan → Hitung ulang** |
| Bayar honor ditolak "Periode … belum selesai" | Mode pencairan per periode | Tunggu periode berakhir, atau ubah ke mode **Per sesi** |
| Koreksi absensi ditolak "Honor sesi ini sudah dibayar" | Item honor sesi itu sudah Lunas | Owner membatalkan transaksi honor di Arus Kas, koreksi absensi, lalu bayar ulang |
| Admin tidak melihat **Rekap bulanan** di Honor Pelatih | Izin *Melihat rekap honor semua pelatih* bawaannya hanya Owner | Owner menambah izin di **Hak Akses** bila perlu; tab *Siap dibayar* tetap tersedia |
| Link abadi: "sudah dinonaktifkan Admin" | Saklar kartu link dimatikan | **Pendaftaran → Link resmi** → nyalakan lagi |
| Orang tua tidak melihat menu **Materi** | Kolom Orang Tua pada izin *Mencari dan membuka materi* mati | **Hak Akses** → nyalakan, lalu minta orang tua muat ulang |
| Menu Materi orang tua kosong | Belum ada materi bersasaran *Orang tua saja* atau *Pelatih & orang tua* (materi lama = *Pelatih saja*) | **Materi Latihan** → Ubah materi → **Tampil untuk** |
| Catatan lama tidak muncul di portal orang tua | Catatan sebelum v1.4.1 disimpan sebagai catatan internal | Tambahkan ulang lewat **Ubah catatan** pada sesi itu bila perlu |

## 8. Pembaruan ke versi 1.4.2

**Dari 1.4.1:** cukup perbarui **frontend** (ikuti bagian 5). Di Apps Script, ganti isi **`Inti.gs`** dengan versi 1.4.2 lalu **Deploy → Kelola deployment → ✏️ Edit → Versi baru** (hanya nomor versi yang berubah). Tidak perlu menjalankan `setupAppEnvironment`, dan tidak ada data atau izin baru.

```bash
git pull --rebase origin main
```

Salin semua berkas baru **kecuali** `js/config.js`, `config/app-config.json`, dan folder `assets/brand/`, lalu:

```bash
git add .
git commit -m "Pembaruan v1.4.2"
git push
```

Setelah deploy selesai, tekan **Ctrl+Shift+R** sekali. Sidebar akan menampilkan **v1.4.2**.

**Dari 1.4.0:** ikuti langkah 8a di bawah memakai berkas versi 1.4.2 (sudah termasuk semua perubahan 1.4.1).

## 8a. Pembaruan dari versi 1.4.0 ke 1.4.1

Data lama tidak dihapus. Yang ditambahkan hanya tiga kolom: `untuk` di sheet `Materi`, `catatan_latihan` di `Absensi_Sesi`, dan `catatan` di `Absensi_Peserta`, plus izin *Mencari dan membuka materi* untuk peran **Orang Tua** (otomatis nyala).

**Backend**

1. Di editor Apps Script, ganti seluruh isi **`Inti.gs`** dan **`DemoSeed.gs`** dengan versi 1.4.1 → **Simpan**. `Kode.gs` dan `appsscript.json` tidak berubah (boleh tetap ditimpa).
2. Jalankan **`setupAppEnvironment`** sekali. Log menampilkan `+ kolom Materi: untuk`, `+ kolom Absensi_Sesi: catatan_latihan`, `+ kolom Absensi_Peserta: catatan`, dan `+ izin baru (nilai bawaan): Orang Tua · materi.lihat`. Izin lain yang sudah Anda atur tidak berubah.
3. **Deploy → Kelola deployment → ✏️ Edit → Versi baru → Deploy**. URL `/exec` tetap sama.
4. Masuk sebagai Owner → **Materi Latihan** → atur **Tampil untuk** pada materi yang boleh dibaca orang tua. Semua materi lama otomatis *Pelatih saja*.

**Frontend** (ikuti bagian 5). Tidak ada berkas baru.

```bash
git pull --rebase origin main
```

Salin semua berkas baru **kecuali** `js/config.js`, `config/app-config.json`, dan folder `assets/brand/`, lalu:

```bash
git add .
git commit -m "Pembaruan v1.4.1"
git push
```

Versi di sidebar kini dibaca dari kode (`js/inti.js`), jadi akan tampil **v1.4.1** walau `VERSI` di `js/config.js` tidak diubah. Setelah deploy selesai, tekan **Ctrl+Shift+R** sekali.

Urutan aman: backend dulu, baru frontend. Tampilan 1.4.1 dengan backend 1.4.0 tetap berjalan, tetapi menu Materi belum muncul untuk orang tua, catatan latihan tidak tersimpan, dan tombol **Ubah catatan** menampilkan galat sampai backend diperbarui.

## 8b. Pembaruan dari versi 1.3.0 ke 1.4.0

Data lama tidak dihapus. Yang ditambahkan: sheet `Klasifikasi`, `Honor_Pelatih`, `Dokumen`, kolom baru (program/lokasi/tipe di Paket & Tarif_Honor, kode kota, `google_email`, link abadi, metode bayar transaksi), folder Drive `Dokumen` & `Logo/Dokumen`, dan izin baru *Bayar honor*, *Atur pencairan honor*, *Atur dokumen*. Tier kolam lama `1/2/3` diubah otomatis menjadi `tier_1/2/3`, Home Visit menjadi `home_visit`, kolam Jakarta menjadi `jakarta_umum` (harga ikut).

**Backend**

1. Di editor Apps Script, ganti seluruh isi **`Inti.gs`**, **`Kode.gs`**, **`DemoSeed.gs`**, dan **`appsscript.json`** (ada izin baru Google Docs) dengan versi 1.4.0 → **Simpan**.
2. Jalankan **`setupAppEnvironment`** sekali dan **izinkan** akses Google Docs yang baru diminta. Log menampilkan antara lain `+ sheet Klasifikasi`, `+ sheet Honor_Pelatih`, `+ sheet Dokumen`, `+ migrasi v1.4: … · honor per sesi mulai <tanggal hari ini>`, dan `+ izin baru (nilai bawaan): honor.bayar, honor.atur, dokumen.atur` (Admin otomatis mendapat izin bayar honor, atur pencairan, dan atur dokumen; izin lain tidak berubah — atur di **Hak Akses** bila perlu). Rahasia dan sandi tidak berubah.
3. **Deploy → Kelola deployment → ✏️ Edit → Versi baru → Deploy**. URL `/exec` tetap sama.
4. Masuk sebagai **Owner** → **Harga, Tarif & Aturan** → banner *Katalog klien v1.4 belum diterapkan* → **Pratinjau & terapkan**. Katalog menambah kolam **Ujung Berung** (terpisah dari Tirta Mulya), paket Baby Swim & Hydrotherapy Couple/Kelas Jakarta, harga & matriks honor yang belum ada, dan menyesuaikan nama kolam bawaan (mis. *Kytos → Hotel Kytos*) serta honor HV Baby/Hydro (Rp60.000 / Rp200.000) **hanya bila nilainya masih bawaan v1.3**. ID kolam tetap, jadi riwayat absensi tetap terhubung. Siswa lama di "Tirta Mulya Ujung Berung" tetap di **Tirta Mulya**; pindahkan ke **Ujung Berung** lewat profil siswa → *Ubah pelatih/kolam* bila perlu.
5. Periksa **Pengaturan → Klasifikasi** dan **Matriks honor**. Honor per sesi dicatat **mulai hari update**; honor sesi sebelum tanggal itu tetap dibayar seperti cara lama (input pengeluaran manual).

**Frontend** (ikuti bagian 5). Berkas baru: `js/hal-dokumen.js`, `js/hal-klasifikasi.js`.

```bash
git pull --rebase origin main
```

Salin semua berkas baru **kecuali** `js/config.js`, `config/app-config.json`, dan folder `assets/brand/`, lalu:

```bash
git add .
git commit -m "Pembaruan v1.4.0"
git push
```

`?v=` di `index.html` dan `VERSI` di `sw.js` sudah 1.4.0 — bila tidak menyalin `js/config.js`, ubah sendiri `VERSI: '1.3.0'` menjadi `VERSI: '1.4.0'`. Setelah deploy selesai, tekan **Ctrl+Shift+R** sekali.

Urutan aman: backend dulu, baru frontend. Tampilan 1.4.0 dengan backend 1.3.0 akan menampilkan galat di menu baru (Klasifikasi, Siap dibayar, Invoice & kwitansi) sampai backend diperbarui.

## 8c. Pembaruan dari versi 1.2.0 ke 1.3.0

Data lama tidak dihapus atau diubah. Yang ditambahkan: sheet `Wilayah`, kolom baru (wilayah/tier/tipe air kolam, wilayah pelatih, masa berlaku paket, data kesehatan siswa, rincian pembayaran, foto profil, catatan inval), rekening BNI & DANA, kategori kas baru, jenis paket Baby Swim & Hydrotherapy, folder Drive `FotoProfil`. Paket lama yang belum punya masa berlaku diberi otomatis (4x = 42, 8x = 84, Trial = 30 hari) **sekali saja**; paket aktif yang sudah berjalan tidak berubah tanggalnya.

**Backend**

1. Di editor Apps Script, ganti seluruh isi **`Inti.gs`**, **`Kode.gs`**, dan **`DemoSeed.gs`** dengan versi 1.3.0 → **Simpan**. (`appsscript.json` tidak berubah.)
2. Jalankan **`setupAppEnvironment`** sekali. Log menampilkan antara lain `+ sheet Wilayah`, `+ Wilayah: Bandung & Cimahi, Jakarta`, `+ masa berlaku … paket`, `+ jenis paket Baby Swim & Hydrotherapy`, `+ rekening/e-wallet: BNI 1477397802, DANA 0813 1178 375`, dan `+ Kategori_Kas: …`. Rahasia dan sandi tidak berubah.
3. **Deploy → Kelola deployment → ✏️ Edit → Versi baru → Deploy**. URL `/exec` tetap sama.
4. Masuk sebagai **Owner** → **Harga, Tarif & Aturan** → banner *Katalog operasional klien v1.3 belum lengkap* → **Pratinjau & terapkan**. Katalog hanya menambah lokasi, paket, harga, dan tarif yang belum ada.
5. **Pengaturan → Wilayah, kolam & pelatih**: isi **wilayah** untuk kolam & pelatih lama, **tipe air** tiap kolam, lalu nonaktifkan kolam/paket lama yang sudah tergantikan katalog supaya formulir tidak menampilkan pilihan ganda.

**Frontend** (ikuti bagian 5). Berkas baru: `vercel.json`, `.vercelignore`; berkas workflow `.github/workflows/deploy.yml` dan `.github/scripts/lapor.py` ikut berubah, jadi token GitHub yang dipakai untuk `git push` harus punya izin **workflow** (lihat Kendala umum).

```bash
git pull --rebase origin main
```

Salin semua berkas baru **kecuali** `js/config.js`, `config/app-config.json`, dan folder `assets/brand/`, lalu:

```bash
git add .
git commit -m "Pembaruan v1.3.0"
git push
```

`?v=` di `index.html`, `VERSI` di `sw.js`, dan `VERSI` di `js/config.js` sudah 1.3.0 — bila Anda tidak menyalin `js/config.js`, ubah sendiri baris `VERSI: '1.2.0'` menjadi `VERSI: '1.3.0'`. Setelah deploy selesai, buka aplikasi lalu tekan **Ctrl+Shift+R** sekali.

Urutan aman: backend dulu, baru frontend. Tampilan 1.3.0 dengan backend 1.2.0 akan menampilkan galat pada menu baru (Laporan Rekap, harga per wilayah) sampai backend diperbarui.

## 8d. Pembaruan dari versi 1.1.0 ke 1.2.0

Data lama tidak diubah. Yang ditambahkan hanya sheet `Info_Kolam` dan kategori **Pemasukan Lain** (hanya bila belum ada kategori Pemasukan manual).

**Backend**

1. Di editor Apps Script, ganti seluruh isi **`Inti.gs`** dengan `apps-script/Inti.gs` versi 1.2.0 → **Simpan**. (`Kode.gs`, `DemoSeed.gs`, dan `appsscript.json` tidak berubah; boleh ditempel ulang bila ragu.)
2. Jalankan **`setupAppEnvironment`** sekali. Log menampilkan `+ sheet Info_Kolam` dan, bila perlu, `+ Kategori_Kas Pemasukan Lain`. Rahasia dan sandi tidak berubah.
3. **Deploy → Kelola deployment → ✏️ Edit → Versi baru → Deploy**. URL `/exec` tetap sama.

**Frontend** (ikuti bagian 5):

```bash
git pull --rebase origin main
```

Salin semua berkas baru **kecuali** `js/config.js`, `config/app-config.json`, dan folder `assets/brand/`, lalu:

```bash
git add .
git commit -m "Pembaruan v1.2.0"
git push
```

`?v=` di `index.html` dan `VERSI` di `sw.js` sudah dinaikkan ke 1.2.0. Setelah workflow selesai, buka aplikasi lalu tekan **Ctrl+Shift+R** sekali.

Urutan aman: backend dulu, baru frontend. Bila terbalik, tampilan baru tetap jalan dengan backend lama; hanya info kolam dan filter perhatian yang belum berfungsi sampai backend diperbarui.

## 8e. Pembaruan dari versi 1.0.0

Bila backend versi 1.0.0 sudah terpasang:

1. Di editor Apps Script, **hapus** file `Notifikasi.gs`, `Dokumen.gs`, dan `QrLib.gs`.
2. Tempel ulang `Kode.gs`, `Inti.gs`, `DemoSeed.gs`, dan `appsscript.json` versi baru → Simpan.
3. Jalankan `setupAppEnvironment` sekali. Pemicu antrean 1 menit yang lama otomatis dihapus.
4. **Deploy → Kelola deployment → ✏️ Edit → Versi baru → Deploy**.
5. Hapus juga `FONNTE_TOKEN` dari Script Properties bila pernah diisi.

Sheet lama (`AntrianNotif`, `BlastWA`, `CRM_*`, `DE_*`) dan folder `Dokumen`/`Template` di Drive tidak dipakai lagi. Data lain tidak berubah. Sheet dan folder lama boleh dihapus manual setelah dicadangkan.

## 9. Cakupan & batasan versi ini

- Dibangun: seluruh P0 & P1 PRD, Tutup Bulan (P2), email ringkas ke Owner (P2), dan menu **Analitik** baru. Laporan kas bulanan & rekap honor dapat diunduh PDF/Excel dari halaman Arus Kas dan Honor Pelatih (PRD 4.5).
- Versi 1.1.0 menghapus modul Dokumen (kwitansi, slip, sertifikat, PIN & QR verifikasi) serta CRM & WhatsApp Fonnte, supaya sesuai PRD v1.1.
- Versi 1.2.0 menambah kelola kategori kas, pesan WhatsApp cepat (wa.me, dikirim manual oleh Admin), filter perhatian cepat, info kolam harian, simpan instan, dan cache jadwal pelatih. Cache tanpa sinyal hanya untuk **melihat** jadwal Hari Ini; pengiriman absensi tetap butuh koneksi.
- Versi 1.3.0 menambah wilayah, harga per wilayah & tier kolam, multi-rekening, pembayaran per peserta + link pelunasan (wajib lunas, tanpa DP), atur peserta paket berjalan, masa berlaku per paket, honor per wilayah + bonus target, data kesehatan, jam fleksibel, foto profil, Laporan Rekapitulasi, dan dukungan Vercel. Tetap **tanpa** WhatsApp gateway: semua pesan dikirim manual lewat wa.me.
- Versi 1.4.0 menambah master klasifikasi 6 variabel, matriks honor per pertemuan usai yang terhubung langsung ke Input Pengeluaran (opsi pencairan per periode & verifikasi), invoice & kwitansi berkop dengan editor tata letak + template Google Docs opsional + QR cek keaslian, link abadi, dan login Google opsional untuk orang tua.
- Versi 1.4.1 menambah sasaran materi (Pelatih / Orang tua / keduanya), menu Materi di portal orang tua (sebatas bacaan), catatan latihan opsional per sesi & per anak, ubah catatan setelah absensi terkunci, kartu **Progres latihan hari ini**, serta halaman **Progres & Kehadiran** dengan tampilan kartu/tabel.
- Versi 1.4.2 merapikan tampilan (latar polos, kartu datar, huruf kalimat, lencana lembut, banner tali lintasan) dan memperbaiki teks yang keluar dari kartu, tanpa mengubah data maupun alur kerja.
- Asumsi 1.4.1 (bisa diubah): materi lama & materi baru bawaannya *Pelatih saja*; orang tua langsung mendapat izin materi saat update; catatan sesi dari versi sebelumnya tetap internal; pelatih boleh mengubah catatan sesinya sendiri kapan saja karena catatan tidak memengaruhi sesi, paket, atau honor.
- Asumsi 1.4.0 (bisa diubah): honor per sesi dicatat sejak tanggal update; bonus target menjadi item tersendiri setelah bulannya berakhir; akun Google dicocokkan dengan email formulir atau dihubungkan dari Akun Saya; Baby Swim & Hydrotherapy Couple/Kelas hanya dijual di Jakarta. Di mode demo, tombol Google & PDF Google Docs berupa simulasi/tidak tersedia — keduanya berjalan penuh di server Apps Script.
- Asumsi 1.3.0 yang bisa diubah Owner kapan saja: tarif **HV Trial** = tarif Trial wilayahnya (Bandung Rp40.000, Jakarta Rp150.000); honor memakai wilayah lokasi paket/sesi, bukan wilayah domisili pelatih; **tipe air** kolam nyata dikosongkan dan perlu diisi Admin (contoh di mode demo hanya ilustrasi).
- Gambar referensi dipakai sebagai acuan gaya. Fitur yang hanya ada di gambar dan tidak ada di PRD **tidak** dibangun: PIN di setiap simpan, pencocokan mutasi BCA, saldo multi-rekening, geo-tagging, alamat IP di log, penjadwal otomatis, kapasitas lajur/suhu kolam, dan aturan "batal < 4 jam = Hangus".
- Belum ada: mode gelap (J4) dan pengecualian izin per akun (A6, P2).
- Sesi login tidak ikut berpindah antarperangkat. Apps Script tidak bisa membaca IP, jadi pembatasan login berlaku per username/kode akses.
