# Villa Pazroom Podomoro Golf View — Website + Admin Panel

Website villa premium satu halaman dengan **admin panel** untuk mengelola konten, harga, galeri, dan reservasi. Dibuat untuk **Vercel**: HTML/CSS/JS murni di sisi depan dan Vercel Serverless Functions di sisi server, tanpa framework.

- **Website**: `/`. Halaman di-render di server dari data admin, jadi Google selalu membaca konten terbaru. Hasilnya di-cache CDN agar tetap cepat.
- **Admin panel**: `/admin`, dilindungi password.

## Fitur admin panel

| Menu | Isi |
|---|---|
| **Ringkasan** | Sapaan, peringatan jika ada pesanan baru, angka penting (permintaan baru, check-in 7 hari, pendapatan bulan ini), tamu yang akan datang, dan daftar langkah "Mulai di sini" |
| **Reservasi** | Pesanan dari form website. Ada tombol langkah berikutnya (Konfirmasi pesanan → Tandai sudah bayar → Tandai selesai), *Balas via WhatsApp*, catatan internal, pencarian, filter status, urutan, dan unduh Excel (CSV) |
| **Kamar & Harga** | Kartu kamar berisi foto dan harga. Klik *Edit* untuk membuka panel samping berisi nama, kapasitas, harga hari biasa/akhir pekan, dan foto; lalu *Simpan* |
| **Galeri Foto** | Unggah banyak foto sekaligus (seret & lepas; otomatis diperkecil), keterangan, kategori, ukuran, dan urutan |
| **Teks & Konten** | Sub-tab Bagian atas, Angka unggulan, Tentang kami, Fasilitas (pilih ikon), Lokasi, Tanya jawab, dan Penutup. Masing-masing punya tautan *Lihat di website* |
| **Kontak & Pengaturan** | Nomor WhatsApp (dengan pratinjau dan tombol tes), email, Instagram, alamat & peta, jam check-in/out, judul & deskripsi Google (penghitung karakter dan pratinjau hasil pencarian) |
| **Panduan** | Langkah demi langkah: menangani pesanan, mengubah harga, mengganti foto, arti status, dan cara ganti password |

Setiap perubahan memunculkan bar **"Ada perubahan yang belum disimpan"**. Klik **Simpan**, dan website ikut berubah dalam ±30 detik. Di HP, admin memakai navigasi bawah (Ringkasan, Reservasi, Kamar, Galeri, Lainnya).

Setiap pesanan dari form website tetap dikirim ke **WhatsApp 0851-2942-7471** seperti biasa. Bedanya, sekarang pesanan itu juga tercatat di menu Reservasi.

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

## Development lokal

Butuh Node.js 20 atau lebih baru.

```bash
npm install
npm run dev      # website: http://localhost:5173  ·  admin: http://localhost:5173/admin
npm run check    # cek sintaks semua file + uji render halaman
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
lib/defaults.js    konten awal (dipakai sampai admin menyimpan perubahan)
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
- Form publik dilengkapi honeypot anti-bot, batas 10 permintaan per jam per IP, dan validasi di server. Harga dihitung ulang di server, tidak memakai angka dari browser.
- Semua konten di-escape saat render, dan URL `javascript:` ditolak.
- `/admin` dan `/api` tidak diindeks mesin pencari.

## Catatan

- **Foto bawaan masih contoh dari Unsplash.** Ganti dengan foto asli villa lewat Admin → Galeri, Kamar & Harga, dan Konten.
- Data bawaan (harga, statistik 4.9/5, jarak, kebijakan FAQ) adalah contoh. Sesuaikan lewat admin.
- Foto yang dihapus dari galeri tidak otomatis terhapus dari Vercel Blob. Bersihkan sesekali di Vercel → Storage → Blob bila perlu.
