# Bot balasan otomatis WhatsApp

Bot ini berjalan di laptop/PC dan tersambung ke nomor WhatsApp admin sebagai **perangkat tertaut**, seperti WhatsApp Web. Admin tetap bisa membalas dari HP seperti biasa.

> ⚠️ **Tidak resmi.** Bot memakai WhatsApp Web (library Baileys), bukan API resmi WhatsApp. WhatsApp dapat membatasi atau memblokir nomor yang dipakai. Untuk memperkecil risiko, bot hanya membalas pesan yang masuk, mengetik pelan seperti manusia, dibatasi 6 balasan per chat per 10 menit, dan tidak pernah mengirim pesan massal. Jangan dipakai untuk broadcast.

## Yang dibalas otomatis

| Tamu mengirim | Bot membalas |
|---|---|
| Pesan pertama (atau *halo*, *menu*) | Salam dan menu |
| *cek Dinar 2 20-22 Des* | Villa itu kosong atau terisi pada tanggal itu, sesuai kalender website |
| *yang kosong 24-25 Des* | Semua villa yang kosong dan yang terisi |
| Kode booking, misalnya *A1B2C3D4* (termasuk pesan otomatis dari website setelah DP) | Status pesanan: DP sedang dicek, dikonfirmasi, lunas, dan seterusnya |
| *daftar villa* | Daftar villa beserta link halamannya |
| *info*, *jam check-in*, *survey* | Jam check-in/out, aturan DP, area |
| *qris*, *rekening*, *bayar* | Gambar QRIS dan cara bayar DP |
| *admin* | "Admin akan membalas", lalu bot diam di chat itu |
| Foto/berkas (misalnya bukti transfer) | "Sudah kami terima, admin akan mengecek" |

Pesan lain tidak dibalas: admin yang melanjutkan. Bot tidak pernah menyebut harga, karena harga dikonfirmasi admin.

**Konfirmasi DP otomatis.** Saat status sebuah reservasi diubah di panel admin menjadi *dikonfirmasi*, *lunas*, atau *batal*, bot mengirim pesan ke tamu itu dalam satu menit. Pesan hanya bisa dikirim kalau tamu pernah mengirim kode booking-nya di WhatsApp, atau nomornya tercatat di reservasi. Setelah tamu mengirim kode, nomornya otomatis disimpan di reservasi.

**Admin ambil alih.** Begitu admin membalas sendiri di sebuah chat (dari HP), bot diam di chat itu selama 12 jam.

**Perintah admin.** Buka chat *Kirim pesan ke diri sendiri* (chat dengan nomor sendiri), lalu ketik:
- `bot off`: bot berhenti membalas siapa pun
- `bot on`: bot aktif lagi
- `bot status`: cek apakah bot aktif

## Cara menyalakan

1. Pasang **Node.js 22** atau lebih baru (nodejs.org).
2. Pastikan file `.env.local` di folder proyek berisi `KV_REST_API_URL` dan `KV_REST_API_TOKEN`, supaya bot membaca reservasi dan kalender yang sama dengan website. Isinya bisa diambil dengan `vercel env pull .env.local`.
3. Klik dua kali **`mulai-bot.bat`**. Saat pertama kali dijalankan, file ini memasang bot lalu menampilkan QR.
4. Di HP: WhatsApp → **Perangkat tertaut** → **Tautkan perangkat**, lalu scan QR-nya.
   Bila QR sulit di-scan, jalankan `npm start -- --kode` untuk mendapat kode 8 huruf, lalu pilih *Tautkan dengan nomor telepon* di HP.
5. Biarkan jendela bot terbuka. Muncul tulisan **✅ Bot tersambung**.

Login tersimpan di `bot/data/`, jadi lain kali cukup klik `mulai-bot.bat` tanpa scan lagi. **Jangan bagikan folder `bot/data/`**: siapa pun yang memegangnya bisa membaca dan mengirim WhatsApp dari nomor admin.

Supaya bot tetap jalan:
- Atur Windows → Pengaturan → Sistem → Daya agar laptop **tidak tidur** saat dicolok.
- Agar bot menyala otomatis saat laptop dinyalakan, tekan `Win + R`, ketik `shell:startup`, lalu taruh *shortcut* `mulai-bot.bat` di folder itu.
- Saat laptop mati atau internet putus, bot tidak membalas. Pesan tetap masuk ke HP seperti biasa, hanya tanpa balasan otomatis.

Untuk melepas bot: HP → WhatsApp → Perangkat tertaut → pilih perangkat bot → **Keluar**.

## Untuk pengembang

- `replies.js`: semua isi balasan dan cara membaca tanggal/villa (bisa dites tanpa WhatsApp)
- `bot.js`: koneksi WhatsApp, batas balasan, ambil alih oleh admin, pemantauan status reservasi
- `npm test`: tes balasan
- Folder `bot/` tidak ikut di-deploy ke Vercel (`.vercelignore`).
