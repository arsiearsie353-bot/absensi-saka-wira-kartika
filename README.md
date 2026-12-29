# Absensi Digital SAKA WIRA KARTIKA
## Koramil 0821/18 Tempursari

Paket ini berisi PWA (GitHub Pages) dan backend Google Apps Script + Google Sheets.

### Fitur
- QR unik per anggota, data anggota dan kartu cetak.
- Scanner kamera HP pembina (HTTPS).
- Rekap otomatis di Google Sheets.
- Anti-absensi-ganda per anggota + kegiatan + tanggal.
- Link WhatsApp orang tua setelah scan (dikirim manual dengan menekan tautan WhatsApp).
- PWA dapat dipasang di layar utama Android.

## A. Siapkan database Google Sheets
1. Buat Google Sheet baru, beri nama `DATABASE ABSENSI SAKA WIRA KARTIKA`.
2. Buka **Ekstensi > Apps Script**.
3. Hapus kode contoh, salin seluruh isi file `Code.gs` dari paket ini ke editor `Code.gs`.
4. Klik Simpan.
5. Pilih fungsi `setupSistem` lalu klik **Jalankan**. Beri izin Google saat diminta.
6. Kembali ke Google Sheets. Pastikan ada sheet `ANGGOTA`, `ABSENSI`, dan `PENGATURAN`.
7. Di sheet `PENGATURAN`, ubah PIN awal `SWK2027GANTI` menjadi PIN rahasia minimal 6 karakter. Jangan membagikan PIN kepada anggota.

## B. Deploy Apps Script
1. Di Apps Script klik **Deploy > New deployment**.
2. Pilih jenis **Web app**.
3. Description: `Absensi SWK`.
4. Execute as: **Me**.
5. Who has access: **Anyone**.
6. Klik Deploy, berikan izin bila diminta.
7. Salin URL Web app yang berakhiran `/exec`. Jangan gunakan URL `/dev`.
8. Jika mengubah kode Apps Script setelah deploy: **Deploy > Manage deployments > Edit (ikon pensil) > Version: New version > Deploy**. URL /exec biasanya tetap sama.

## C. Pasang PWA di GitHub Pages
1. Buka repository GitHub `absensi-saka-wira-kartika`.
2. Upload seluruh isi folder ini dengan struktur yang sama (jangan upload folder induk sebagai satu folder bertingkat).
3. Pastikan `index.html`, `app.js`, `styles.css`, `manifest.webmanifest`, dan `sw.js` ada di root repository; folder `icons` juga ikut.
4. Buka **Settings > Pages**.
5. Pada **Build and deployment**, pilih **Deploy from a branch**.
6. Branch: `main`; folder: `/(root)`, lalu **Save**.
7. Tunggu hingga GitHub Pages menampilkan URL. Untuk repository ini bentuk URL biasanya `https://arsiearsie353-bot.github.io/absensi-saka-wira-kartika/` (gunakan URL aktual yang ditampilkan GitHub).
8. Buka URL tersebut di Chrome Android.

## D. Hubungkan aplikasi
1. Di halaman PWA, masukkan URL Web App `/exec` dan PIN pembina.
2. Klik **Hubungkan Aplikasi**.
3. Jika berhasil, panel Pemindai, Anggota, Rekap, dan Pengaturan akan terbuka.
4. Tambahkan anggota dari tab **Anggota**. Setiap anggota memperoleh QR unik.
5. Cetak kartu melalui tombol **Cetak Kartu**. Pastikan gambar QR selesai dimuat sebelum mencetak.
6. Pada hari kegiatan, pembina isi nama kegiatan, klik **Mulai Kamera**, lalu arahkan kamera ke QR kartu anggota.
7. Hasil scan tersimpan ke sheet `ABSENSI`. Jika nomor WhatsApp orang tua tersedia, aplikasi menampilkan tautan WhatsApp siap kirim.

## E. Pasang di layar utama Android
1. Buka situs GitHub Pages melalui Chrome Android.
2. Tekan menu titik tiga.
3. Pilih **Tambahkan ke layar utama** atau **Install app**.
4. Buka ikon Absensi SWK dari layar utama.

## Troubleshooting
- **Gagal menghubungi server Apps Script**: pastikan URL yang dimasukkan berakhiran `/exec`; deployment access = Anyone; Execute as = Me; jalankan `setupSistem()`; dan deploy versi terbaru. Tes URL dengan menambahkan `?action=ping` di belakang `/exec`; respons harus memuat `ok:true`.
- **Kamera tidak muncul**: izin kamera harus diizinkan dan situs harus dibuka melalui HTTPS (GitHub Pages sudah HTTPS).
- **QR tidak terbaca**: tingkatkan kecerahan layar/kartu, bersihkan kamera, dan pastikan QR tidak terpotong.
- **Data anggota belum ada**: tambahkan melalui tab Anggota; jangan mengedit atau menghapus kolom header.
- **WhatsApp**: aplikasi hanya membuka pesan siap kirim; pembina tetap menekan tombol Kirim di WhatsApp. Nomor WA orang tua harus menggunakan nomor aktif.

## Catatan keamanan dan batasan
- Aplikasi ini adalah sistem absensi sederhana untuk penggunaan internal. PIN adalah penghalang dasar, bukan sistem autentikasi tingkat tinggi.
- Web App dibuat dapat diakses Anyone agar PWA dapat mengaksesnya; jangan simpan data sensitif yang tidak diperlukan.
- QR memuat token acak, bukan nama atau nomor anggota. Bila kartu hilang, nonaktifkan token tersebut secara manual dengan mengganti token di sheet `ANGGOTA`.
- QR dibuat memakai layanan QuickChart dan scanner memakai pustaka html5-qrcode dari CDN; keduanya memerlukan koneksi internet saat digunakan.
- Link WhatsApp tidak mengirim otomatis tanpa tindakan pembina.
