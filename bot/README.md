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

**Pertanyaan lain apa pun dijawab AI** (Google Gemini gratis, atau Claude), misalnya "villa yang muat 30 orang ada?", "ada kolam renang air panas?", "dekat Taman Safari nggak?", "bisa bawa hewan?", atau "kalau batal DP-nya kembali?". AI menjawab dari isi website: villa, fasilitas, FAQ, aturan bayar & batal, wisata sekitar, dan kalender. Data itu diambil langsung dari database, jadi begitu Anda mengubah teks di panel admin, AI ikut tahu. Aturannya:
- **Harga**: AI menyebut *harga dasar per malam* dari panel admin (Villa → harga), lalu menghitung total dan DP kalau tamu memberi tanggal. AI selalu menambahkan bahwa harga bisa beda saat akhir pekan atau libur panjang, dan admin mengonfirmasi total akhirnya. Balasan *cek tanggal* juga menampilkan harga. Villa yang harganya kosong di panel admin tidak diberi harga. Untuk tawar-menawar atau diskon, chat diserahkan ke admin. Agar bot tidak menyebut harga sama sekali, tambahkan `BOT_SHOW_PRICES=0` di `.env.local`. **Pastikan harga di panel admin benar**, karena angka itulah yang dikirim ke tamu.
- AI tidak mengarang. Kalau informasinya tidak ada di website, AI bilang admin akan memastikan.
- Untuk soal harga, nego, refund, keluhan, bukti transfer, atau hal yang AI tidak yakin, AI membalas "aku cek dulu ya kak" dan **tetap menjawab pertanyaan lain** di chat itu. Kalau `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID` diisi di `.env.local` (nilainya sama dengan yang di Vercel), Anda mendapat pemberitahuan Telegram "chat butuh admin" beserta tombol untuk membuka chatnya. Bot baru diam setelah Anda sendiri membalas dari HP.
- AI mengingat percakapan 6 jam terakhir di chat yang sama (hanya di memori, tidak disimpan ke disk).

Tanpa kunci AI, pertanyaan lain tidak dibalas dan admin yang melanjutkan.

**Gaya membalas seperti admin.** AI menulis seperti admin yang chat dari HP: singkat, santai, dan mengikuti gaya tamu. Tamu formal dibalas sopan, tamu gaul dibalas santai. AI paham bahasa gaul dan Gen Z (brp, spill, gaskeun, mager, wkwk, bestie, dan seterusnya), typo, campuran Inggris, serta bahasa Sunda dan Jawa. Jawaban panjang dipecah menjadi beberapa gelembung chat, dengan jeda mengetik yang wajar. Bot tidak menulis "balasan otomatis", tapi kalau tamu bertanya langsung "ini bot ya?", bot menjawab jujur bahwa ini asisten yang membantu admin.

Supaya gayanya makin mirip Anda:
- **Bot belajar dari balasan Anda sendiri.** Setiap kali Anda membalas tamu dari HP, kalimat Anda disimpan sebagai contoh gaya (40 terakhir, hanya di `bot/data/` di laptop ini). Pesan yang berisi harga, angka besar, nomor rekening, atau link tidak disimpan.
- **Tulis gaya dan info tambahan di `bot/gaya-admin.txt`**, misalnya "panggil tamu kak", "parkir bus hanya di Zio 2", atau "hewan peliharaan boleh di Dinar 1 dan 2". AI menganggap isi file itu benar, jadi tulis hanya yang pasti. Perubahan langsung dipakai tanpa menyalakan ulang bot.

**Konfirmasi DP otomatis.** Saat status sebuah reservasi diubah di panel admin menjadi *dikonfirmasi*, *lunas*, atau *batal*, bot mengirim pesan ke tamu itu dalam satu menit. Pesan hanya bisa dikirim kalau tamu pernah mengirim kode booking-nya di WhatsApp, atau nomornya tercatat di reservasi. Setelah tamu mengirim kode, nomornya otomatis disimpan di reservasi.

**Admin ambil alih.** Begitu admin membalas sendiri di sebuah chat (dari HP), bot diam di chat itu sampai 60 menit setelah pesan admin yang terakhir, lalu membalas lagi. Lamanya bisa diubah dengan `BOT_PAUSE_MINUTES=60`.

**Bot tidak pernah diam.** Kalau semua AI sedang penuh atau gagal, bot tetap membalas dengan kalimat wajar ("bentar ya kak, aku cek dulu 🙏") dan memberi tahu admin lewat Telegram (kalau diatur). Voice note dibalas "boleh diketik aja?". Lokasi dan kontak juga dibalas. Stiker tidak dibalas, seperti manusia. Bot hanya diam kalau: bot dimatikan (`bot off`), admin sedang membalas di chat itu, satu chat mengirim lebih dari 20 pesan dalam 10 menit (pengaman anti-spam), atau laptop mati atau internet putus.

**Perintah admin.** Buka chat *Kirim pesan ke diri sendiri* (chat dengan nomor sendiri), lalu ketik:
- `bot off`: bot berhenti membalas siapa pun
- `bot on`: bot aktif lagi
- `bot status`: cek apakah bot aktif
- `bot reset`: aktifkan lagi semua chat yang sedang diam (setelah diserahkan ke admin atau setelah Anda membalas dari HP)

Semua kejadian (pesan masuk, balasan, alasan tidak membalas, error AI) dicatat di `bot/data/bot.log`.

## Cara menyalakan

1. Pasang **Node.js 22** atau lebih baru (nodejs.org).
2. Pastikan file `.env.local` di folder proyek berisi `KV_REST_API_URL` dan `KV_REST_API_TOKEN`, supaya bot membaca reservasi dan kalender yang sama dengan website. Isinya bisa diambil dengan `vercel env pull .env.local`.
3. Klik dua kali **`mulai-bot.bat`**. Saat pertama kali dijalankan, file ini memasang bot lalu menampilkan QR.
4. Di HP: WhatsApp → **Perangkat tertaut** → **Tautkan perangkat**, lalu scan QR-nya.
   Bila QR sulit di-scan, jalankan `npm start -- --kode` untuk mendapat kode 8 huruf, lalu pilih *Tautkan dengan nomor telepon* di HP.
5. Biarkan jendela bot terbuka. Muncul tulisan **✅ Bot tersambung**.

### Menyalakan jawaban AI

**Gratis: Google Gemini**
1. Buka **aistudio.google.com** dan masuk dengan akun Google.
2. Klik **Get API key**, lalu **Create API key**, dan salin kuncinya.
3. Buka file `.env.local` di folder proyek (`vila`) dengan Notepad, lalu tambahkan satu baris:
   ```
   GEMINI_API_KEY=kunci-anda
   ```
4. Tutup jendela bot, lalu klik dua kali `mulai-bot.bat` lagi. Muncul tulisan **🧠 Jawaban AI aktif: gemini-3.8-flash (gratis)**.

Hal yang perlu diketahui tentang paket gratis Gemini:
- Google boleh memakai isi chat (termasuk pesan tamu) untuk meningkatkan produknya. Di paket berbayar tidak.
- Ada batas pemakaian per menit dan per hari, yang bisa berubah sewaktu-waktu. Kalau batasnya habis, jendela bot menulis "batas gratis tercapai". AI berhenti menjawab sampai batasnya pulih, tapi balasan tetap (cek tanggal, kode booking, QRIS) tetap jalan.
- Untuk memakai model Gemini lain, tambahkan `BOT_GEMINI_MODEL=nama-model`.

**Cadangan gratis tambahan (disarankan): Groq dan OpenRouter**
Paket gratis sering penuh atau kena batas. Karena itu bot bisa memakai beberapa layanan sekaligus. Kalau satu gagal, sibuk, atau kena batas, bot **otomatis memakai yang berikutnya**. Layanan yang gagal dilewati sementara (10 sampai 15 menit, atau 1 jam kalau kuncinya salah). Semuanya gratis dan cukup daftar dengan akun Google atau email, tanpa kartu kredit:

| Layanan | Cara dapat kunci | Baris di `.env.local` | Model (open source) |
|---|---|---|---|
| Google Gemini | aistudio.google.com → Get API key | `GEMINI_API_KEY=...` | Gemini 3.8 Flash, 3.6 Flash, 3.5 Flash-Lite |
| Groq | console.groq.com → API Keys → Create API Key | `GROQ_API_KEY=...` | gpt-oss-120b, Qwen 3.8 27B |
| OpenRouter | openrouter.ai → Keys → Create Key | `OPENROUTER_API_KEY=...` | Gemma 4 31B, Nemotron 3 Ultra, GLM 5.3 (model ":free") |
| Ollama (di laptop sendiri) | ollama.com → Download, pilih model di ollama.com/library (misalnya keluarga Gemma atau Qwen), lalu jalankan `ollama pull nama-model` di Command Prompt | `OLLAMA_MODEL=nama-model` | model apa pun yang sudah di-*pull* |

Urutan pemakaiannya: Claude (kalau diisi) → Groq (paling cepat) → Gemini → OpenRouter → Ollama. Saat bot menyala, jendelanya menulis urutan yang aktif, misalnya **🧠 Jawaban AI aktif: Groq (gratis) → Gemini (gratis) → OpenRouter (gratis)**. Setiap balasan AI dicatat bersama nama layanan yang menjawab.

Catatan:
- Batas gratis setiap layanan bisa berubah sewaktu-waktu. Groq kira-kira 100 permintaan per hari per model. OpenRouter 50 permintaan per hari untuk model gratis, dan naik menjadi 1.000 kalau Anda pernah membeli kredit minimal 10 dolar.
- Layanan gratis boleh menyimpan atau memakai isi chat untuk meningkatkan produknya. Ollama tidak, karena berjalan sepenuhnya di laptop Anda. Tapi Ollama butuh RAM besar (minimal 16 GB untuk model yang lumayan) dan jawabannya lebih lambat.
- Nama model bisa diganti kalau layanan menghapus modelnya. Pisahkan dengan koma: `BOT_GROQ_MODEL=...`, `BOT_OPENROUTER_MODEL=...`, `BOT_GEMINI_MODEL=...`. Kalau sebuah model tidak ditemukan, jendela bot menulis "model tidak ditemukan" dan model itu dilewati.

**Berbayar (opsional): Claude**
Kalau `ANTHROPIC_API_KEY=...` diisi (kunci dari console.anthropic.com → API Keys, perlu saldo), bot memakai Claude Opus 5.5 lebih dulu, dan layanan gratis menjadi cadangan. Perkiraan biayanya sekitar Rp200 sampai Rp500 per jawaban. Pemakaiannya bisa dipantau di console.anthropic.com → Usage.

Pengaman agar tidak ada chat yang menghabiskan kuota: maksimal 200 jawaban AI per chat per hari dan 3.000 per hari untuk semua chat. Setelah itu bot membalas dengan kalimat cadangan. Batas ini bisa diubah di `.env.local`:
```
BOT_AI_PER_CHAT_DAY=200
BOT_AI_PER_DAY=3000
```

Jangan bagikan kunci-kunci itu ke siapa pun. File `.env.local` tidak ikut di-commit.

Login tersimpan di `bot/data/`, jadi lain kali cukup klik `mulai-bot.bat` tanpa scan lagi. **Jangan bagikan folder `bot/data/`**: siapa pun yang memegangnya bisa membaca dan mengirim WhatsApp dari nomor admin.

Supaya bot tetap jalan:
- Atur Windows → Pengaturan → Sistem → Daya agar laptop **tidak tidur** saat dicolok.
- Agar bot menyala otomatis saat laptop dinyalakan, tekan `Win + R`, ketik `shell:startup`, lalu taruh *shortcut* `mulai-bot.bat` di folder itu.
- Saat laptop mati atau internet putus, bot tidak membalas. Pesan tetap masuk ke HP seperti biasa, hanya tanpa balasan otomatis.

Untuk melepas bot: HP → WhatsApp → Perangkat tertaut → pilih perangkat bot → **Keluar**.

## Untuk pengembang

- `replies.js`: balasan tetap dan cara membaca tanggal/villa (bisa dites tanpa WhatsApp)
- `ai.js`: jawaban AI dengan urutan cadangan Claude → Groq → Gemini → OpenRouter → Ollama; isi website dan kalender masuk ke prompt sistem
- `bot.js`: koneksi WhatsApp, batas balasan, ambil alih oleh admin, pemantauan status reservasi
- `npm test`: tes balasan
- Folder `bot/` tidak ikut di-deploy ke Vercel (`.vercelignore`).
