# villapuncak_paz — Sewa Villa di Puncak Bogor (Website + Admin Panel)

Website satu halaman untuk sewa villa rombongan & keluarga di kawasan Puncak (Cisarua, Tugu Selatan, Megamendung), dengan **admin panel** untuk mengelola daftar villa, teks, dan reservasi. Pemesanan lewat WhatsApp, tanpa pembayaran online dan tanpa harga di website. Dibuat untuk **Vercel**: HTML/CSS/JS murni di sisi depan dan Vercel Functions di sisi server, tanpa framework.

- **Website**: `/`. Urutan bagian: Hero (`#top`), Tentang (`#tentang`), Daftar villa + filter (`#villa`), Fasilitas (`#fasilitas`), Area & wisata (`#lokasi`), Cara pesan (`#cara`), Formulir (`#pesan`), FAQ (`#faq`), penutup, dan footer. Halaman di-render di server dari data admin dan di-cache CDN.
- **Formulir** memvalidasi tanggal secara langsung, menampilkan jumlah malam, lalu membuka `wa.me/6285129427471` dengan pesan yang sudah terisi. Pesanan juga tercatat di admin → Reservasi.
- **Admin panel**: `/admin`, dilindungi password.

## Fitur admin panel

| Menu | Isi |
|---|---|
| **Ringkasan** | Pesanan baru, check-in 7 hari ke depan, jumlah tamu bulan ini, tamu yang akan datang, dan daftar langkah "Mulai di sini" |
| **Reservasi** | Pesanan dari formulir website: villa, tanggal, jumlah tamu, catatan. Alur status (Konfirmasi → Sudah bayar → Selesai), catatan internal, pencarian, filter, dan unduh Excel (CSV) |
| **Daftar Villa** | Kartu villa. *Edit* membuka panel berisi nama, area, kamar tidur, kamar mandi, maksimal tamu (boleh kosong), fasilitas (centang), keterangan, dan foto |
| **Teks & Konten** | Sub-tab Bagian atas, Tentang kami, Fasilitas, Area & wisata, Pembayaran & pembatalan, Tanya jawab, dan Penutup |
| **Kontak & Pengaturan** | Nomor WhatsApp, email, Instagram, titik peta, jam check-in/out, judul & deskripsi Google |
| **Panduan** | Langkah demi langkah memakai admin panel |

Setiap perubahan memunculkan bar **"Ada perubahan yang belum disimpan"**. Klik **Simpan**, dan website ikut berubah dalam ±30 detik.

**Data villa yang belum diketahui dibiarkan kosong.** Website lalu menulis "Detail kamar & kapasitas via admin", tidak mengarang angka. Villa tanpa kapasitas tidak muncul di filter "20+ orang" / "30+ orang".

**Foto ilustrasi:** foto bawaan (Unsplash, tema pegunungan, kabut, dan pinus) otomatis diberi label "Foto ilustrasi". Foto yang diunggah lewat admin dianggap foto asli dan tampil tanpa label.

## Publish ke Vercel (langkah demi langkah)

1. **Push ke GitHub**: repo `pazroompodomorogolfview-droid/vila`.
2. Buka [vercel.com/new](https://vercel.com/new), lalu **Import** repo tersebut. Framework Preset: **Other**. Biarkan build command kosong, lalu klik **Deploy**.
3. **Hubungkan database** (untuk konten & reservasi): di project Vercel, buka **Storage → Create / Connect → Upstash (Redis)**. Pilih paket Free, lalu **Connect to project**. Variabel `KV_REST_API_URL` dan `KV_REST_API_TOKEN` akan terisi otomatis.
4. **Hubungkan penyimpanan foto**: masih di **Storage**, pilih **Blob → Create**, lalu **Connect to project**. Variabel `BLOB_READ_WRITE_TOKEN` akan terisi otomatis.
5. **Atur password admin**: buka **Settings → Environment Variables**, lalu tambahkan `ADMIN_PASSWORD` dengan password yang kuat (minimal 12 karakter).
6. Buka **Deployments**, klik **⋯** pada deployment terakhir, lalu pilih **Redeploy**. Langkah ini wajib supaya variabel baru terbaca.
7. Buka `https://<project>.vercel.app/admin`, login, lalu mulai unggah foto asli dan sesuaikan harga.

Badge di pojok kanan atas admin menunjukkan status penyimpanan:

- 🟢 **Database terhubung**: siap dipakai.
- 🔴 **Database belum terhubung**: langkah 3 belum dilakukan, atau belum di-redeploy.

**Domain sendiri (opsional):** buka Vercel → Settings → Domains, lalu isi kolom *Domain website* di Admin → Pengaturan.

**Setelah tayang:** daftarkan situs di [Google Search Console](https://search.google.com/search-console) dan kirim `https://<domain>/sitemap.xml`. Buat juga **Google Business Profile** agar muncul di Google Maps.

## Bot balasan otomatis WhatsApp (opsional)

Folder `bot/` berisi bot yang membalas WhatsApp secara otomatis: cek tanggal kosong, status kode booking, info, QRIS, konfirmasi DP saat status diubah di admin, dan pertanyaan lain lewat AI (Gemini, Groq, OpenRouter, Ollama gratis, atau Claude; otomatis pindah bila satu gagal). Bot berjalan di laptop/PC, bukan di Vercel. Bot ini **tidak resmi**, jadi nomornya bisa diblokir WhatsApp. Cara menyalakan ada di [bot/README.md](bot/README.md).

## Development lokal

Butuh Node.js 22 atau lebih baru.

```bash
npm install
npm run dev      # website: http://localhost:5173  ·  admin: http://localhost:5173/admin
npm run check    # cek sintaks + uji render halaman + aturan konten (10 villa, kata terlarang, label form)
```

Tanpa variabel Redis/Blob, data lokal disimpan di folder `.data/` dan foto di `uploads/`. Keduanya tidak ikut di-commit. Password admin lokal adalah `admin123`. Untuk menggantinya, salin `.env.example` menjadi `.env.local` lalu isi `ADMIN_PASSWORD`.

## Struktur

```
api/page.js        GET /            render website dari konten admin
api/content.js     GET/PUT          baca & simpan konten (admin)
api/bookings.js    POST (publik) · GET/PATCH/DELETE (admin)  reservasi
api/auth.js        login / logout / status sesi
api/upload.js      unggah foto → Vercel Blob
api/seo.js         /robots.txt & /sitemap.xml dinamis
lib/defaults.js    konten awal + data 10 villa (dipakai sampai admin menyimpan perubahan)
lib/page.js        template HTML website
lib/validate.js    validasi & pembersihan data dari admin
lib/store.js       penyimpanan: Upstash Redis atau file lokal
lib/http.js        helper respons + autentikasi sesi
admin/             admin panel (HTML/CSS/JS)
assets/            CSS & JS website publik
serve.mjs          server lokal yang meniru Vercel
vercel.json        rewrite & header keamanan
```

## Keamanan

- Sesi admin memakai cookie `HttpOnly`, `Secure`, dan `SameSite=Strict` yang ditandatangani HMAC, berlaku 7 hari. Jika password diganti, semua sesi lama otomatis keluar.
- Login dikunci 15 menit setelah 8 kali password salah dari IP yang sama.
- Semua aksi admin memerlukan header khusus sebagai perlindungan CSRF.
- Form publik dilengkapi honeypot anti-bot, batas 10 permintaan per jam per IP, dan validasi di server. Tanggal yang sudah lewat dan villa yang tidak dikenal ditolak di server.
- Semua konten di-escape saat render, dan URL `javascript:` ditolak.
- `/admin` dan `/api` tidak diindeks mesin pencari.

## Catatan

- Konten tersimpan memiliki nomor versi (`version: 2`). Konten dari desain lama (Podomoro Golf View) otomatis diabaikan sehingga teks lama tidak muncul kembali.
- Foto yang dihapus tidak otomatis terhapus dari Vercel Blob. Bersihkan sesekali di Vercel → Storage → Blob bila perlu.
