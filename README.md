# LS AI STUDIO

Starter PWA hitam-emas untuk web dan instalasi Android melalui browser.

## Jalankan
1. Install Node.js 20 atau lebih baru.
2. `npm install`
3. Terminal pertama: `npm run dev`
4. Terminal kedua: `npm run server`
5. Buka URL Vite yang tampil (umumnya http://localhost:5173).

## Status fitur
- Antarmuka responsif dan PWA: tersedia.
- Mode demo: tersedia.
- Login: hanya simulasi tampilan, BELUM autentikasi sungguhan.
- AI image/video: endpoint backend dan validasi dasar tersedia, BELUM tersambung ke penyedia AI.
- Pembayaran/kredit: belum diaktifkan.

## Agar produksi
- Hubungkan Firebase Authentication dan database.
- Pilih penyedia image dan video AI; implementasikan adaptor sesuai dokumentasi resminya.
- Simpan API key hanya di environment server, jangan di browser atau aplikasi Android.
- Tambahkan kuota, pembayaran, validasi, rate limiting, dan kebijakan privasi.
- Deploy frontend dan backend pada hosting yang mendukung Node.js.
- Uji HTTPS dan manifest untuk instalasi PWA.

Jangan menganggap mode demo sebagai layanan AI sungguhan atau login aman.
