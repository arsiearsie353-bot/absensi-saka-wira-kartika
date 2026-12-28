PANDUAN PEMASANGAN PWA ABSENSI SAKA WIRA KARTIKA
Koramil 0821/18 Tempursari

ISI PAKET
- index.html, styles.css, app.js: aplikasi PWA.
- manifest.webmanifest, sw.js, icons/: identitas dan dukungan instalasi PWA.
- Code.gs: backend Google Apps Script untuk database dan API.

A. SIAPKAN GOOGLE SHEETS + APPS SCRIPT
1. Buka https://script.google.com lalu buat New project.
2. Hapus kode awal dan tempel seluruh isi Code.gs dari paket ini.
3. Ubah konstanta PIN_PEMBINA menjadi PIN rahasia yang tidak mudah ditebak.
4. Simpan. Pilih fungsi setupSistem lalu klik Run dan berikan izin.
5. Buka Execution log, salin URL database Google Sheets.
6. Isi sheet ANGGOTA mulai baris 2:
   A ID ANGGOTA | B NAMA LENGKAP | C SEKOLAH/PANGKALAN | D KELAS | E WA ORANG TUA
   Contoh nomor WA: 081234567890.
7. Pilih fungsi buatSemuaQR lalu Run. QR muncul pada kolom GAMBAR QR.
8. Deploy > New deployment > Web app:
   Execute as: Me
   Who has access: Anyone
   Klik Deploy dan salin URL yang berakhiran /exec.
   Jika diminta otorisasi, setujui.
9. Jika kode backend diubah setelah deployment, buka Deploy > Manage deployments > Edit > New version > Deploy.

B. SIAPKAN FRONTEND PWA DI GITHUB PAGES
1. Ekstrak ZIP ini di komputer.
2. Buka file app.js. Ganti:
   const GAS_URL = "TEMPEL_URL_WEB_APP_APPS_SCRIPT_DI_SINI";
   dengan URL /exec yang disalin dari Apps Script. Jangan tambahkan parameter.
3. Buka https://github.com dan login/daftar.
4. Klik New repository. Nama: absensi-saka-wira-kartika.
   Pilih Public, lalu Create repository.
5. Klik Add file > Upload files. Unggah SEMUA ISI folder paket
   (index.html, app.js, styles.css, manifest.webmanifest, sw.js, folder icons).
   Jangan unggah ZIP sebagai satu file. Klik Commit changes.
6. Buka Settings > Pages.
7. Pada Build and deployment pilih Deploy from a branch.
   Branch: main; folder: /(root). Klik Save.
8. Tunggu beberapa menit. URL aplikasi akan tampil di bagian GitHub Pages,
   umumnya https://USERNAME.github.io/absensi-saka-wira-kartika/
9. Buka URL tersebut di Chrome Android.

C. PASANG DI ANDROID
1. Buka URL GitHub Pages di Chrome Android.
2. Tekan menu titik tiga > Install app / Tambahkan ke layar utama.
3. Tekan Install. Ikon Absensi SAKA akan muncul di layar HP.
4. Buka aplikasi, isi PIN dan nama kegiatan, tekan Buka Pemindai QR.
5. Izinkan akses kamera. Scan QR anggota.
6. Tekan tombol WhatsApp untuk membuka pesan, lalu tekan Kirim di WhatsApp.

D. FORMAT QR ANGGOTA
Isi kolom:
A ID ANGGOTA, B NAMA LENGKAP, C SEKOLAH/PANGKALAN, D KELAS,
E WA ORANG TUA. Jalankan buatSemuaQR.
QR berisi teks SAKAWIRA:<token unik>. Cetak QR untuk kartu anggota.

CATATAN KEAMANAN DAN OPERASIONAL
- Ganti PIN default di Code.gs sebelum penggunaan.
- URL GitHub Pages bersifat publik. PIN dikirim ke backend untuk validasi.
  Jangan memakai PIN yang sama dengan PIN pribadi atau akun lain.
- Karena PWA frontend dapat dilihat publik, jangan menaruh password Google
  atau kredensial rahasia di app.js.
- Endpoint memakai JSONP GET agar dapat dipanggil lintas domain dari GitHub Pages.
  Karena GET dapat tercatat pada log URL, gunakan PIN operasional khusus,
  rotasi PIN bila dibagikan/terekspos, dan batasi distribusi link aplikasi.
- QR attendance membutuhkan internet. Service worker menyimpan tampilan
  dasar untuk dibuka offline, tetapi pencatatan offline belum diaktifkan.
- WhatsApp tidak mengirim otomatis. Pembina tetap menekan tombol Kirim.
- Akses kamera memerlukan HTTPS; GitHub Pages menyediakan HTTPS.
- Gunakan data anggota seperlunya dan minta persetujuan orang tua sesuai kebijakan organisasi.
- Uji dengan 1-2 anggota terlebih dahulu. Pastikan tanggal/jam dan duplikasi benar.
- Bila scan gagal, pastikan QR dibuat dari fungsi buatSemuaQR, status anggota AKTIF,
  URL GAS benar, dan deployment Apps Script memakai versi terbaru.

TROUBLESHOOTING
1. "URL Apps Script belum diatur": periksa konstanta GAS_URL di app.js.
2. "Server tidak merespons": buka URL /exec?callback=test di browser;
   jika deployment benar, halaman akan menampilkan test({...}) atau JSON.
   Pastikan akses web app Anyone dan deployment versi terbaru.
3. Kamera tidak muncul: gunakan Chrome Android, HTTPS, izinkan Camera,
   tutup aplikasi kamera lain, lalu muat ulang.
4. QR tidak dikenal: jalankan buatSemuaQR setelah mengisi data anggota.
5. Absensi ganda: sistem menolak ID anggota yang sama pada tanggal dan kegiatan sama.
6. PWA belum menawarkan Install: buka lewat Chrome, bukan browser dalam aplikasi,
   lalu gunakan menu titik tiga > Install app / Tambahkan ke layar utama.
