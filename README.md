# Photobox

Pilih template, berfoto lewat kamera browser dengan hitung mundur, lalu unduh atau bagikan photostrip-mu.
**Foto diproses di perangkatmu dan tidak pernah diunggah ke server.** Tanpa login.

## Fitur (MVP)

- Landing page dan galeri template (gratis / premium / segera hadir) dengan filter
- Studio kamera: izin kamera, pratinjau, hitung mundur 3 detik, efek kilat, batal, ulangi sesi, ganti kamera depan/belakang
- Hasil photostrip PNG: ukuran Standar/Tinggi, tanggal opsional, unduh, dan bagikan (Web Share bila didukung browser)
- Mode terang dan gelap
- Template API: `/api/templates`, `/api/templates/[slug]`, `/api/health` (lihat [docs/api.md](docs/api.md))

## Teknologi

Next.js 16 (App Router, Cache Components), React, TypeScript, Tailwind CSS v4, shadcn/ui, Zod, next-themes, pnpm.

## Prasyarat

- Node.js 20.9 atau lebih baru
- pnpm (`corepack enable`)

## Menjalankan di lokal

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Kamera berfungsi di `localhost` meski tanpa HTTPS. Untuk mencoba dari ponsel, pakai alamat HTTPS (mis. hasil deploy preview).

| Perintah         | Fungsi                                                       |
| ---------------- | ------------------------------------------------------------ |
| `pnpm dev`       | Server pengembangan                                          |
| `pnpm build`     | Build production                                             |
| `pnpm start`     | Jalankan hasil build (`pnpm start -p 8080` untuk ganti port) |
| `pnpm lint`      | ESLint                                                       |
| `pnpm typecheck` | Hasilkan tipe rute lalu cek TypeScript                       |

## Struktur

```
src/app          halaman dan Route Handlers (api/)
src/components   ui, landing, templates, camera, photobox, layout
src/config       site, templates, photobox (konstanta kamera)
src/hooks        use-camera, use-photo-session
src/lib          api-response, api-client, validations, photobox/ (compose, export)
src/services     logika template
src/types        tipe bersama
```

## Konfigurasi

- Daftar template dan status akses: `src/config/templates.ts`. Jumlah template gratis diatur oleh `FREE_TEMPLATE_COUNT`.
- Nama brand dan teks utama: `src/config/site.ts`.
- Hitung mundur, jeda, ukuran jepretan: `src/config/photobox.ts`.
- **Environment variable: tidak ada yang wajib.** Lihat `.env.example`. Jangan beri awalan `NEXT_PUBLIC_` pada rahasia karena nilainya terkirim ke browser.

### Tema (tweakcn)

```bash
pnpm dlx shadcn@latest add https://tweakcn.com/r/themes/cmw15sxfp000104jq9o5yd9uw
```

Setelah dipasang, periksa: kontras teks di atas `--primary` minimal 4,5:1; `--sticker-foreground` dan `--shadow-pop`/`--shadow-soft` di blok `.dark` masih ada.

## Deploy ke Vercel

1. Push repo ke GitHub/GitLab/Bitbucket.
2. Di dashboard Vercel, buat project baru dan impor repo. Next.js terdeteksi otomatis; biarkan perintah build/install default.
3. Tidak ada environment variable yang perlu diisi. Deploy.
4. **Domain:** Project → **Settings → Domains** → tambahkan domain, lalu atur DNS sesuai nilai yang ditampilkan Vercel. Sertifikat HTTPS dibuat otomatis.
5. **Rate limit `/api/*`:** Project → **Firewall → Configure → + New Rule**. Kondisi: Request Path diawali `/api/`. Aksi: Rate Limit, strategi Fixed Window, saran 60 detik / 60 request. Save Rule, lalu Publish.
6. Buka hasil deploy dari ponsel lewat HTTPS dan jalankan checklist di bawah.

> Paket **Hobby** hanya untuk penggunaan personal non-komersial. Untuk proyek komersial (mis. template premium berbayar) gunakan Pro.

## Build dan start sendiri (VPS/Docker)

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm start -p 3000
```

Jalankan di belakang reverse proxy (Nginx/Caddy) yang melayani **HTTPS**. Pasang rate limit `/api/*` di proxy.

## HTTPS dan kamera

Browser hanya mengizinkan kamera di halaman HTTPS (atau `localhost`). Di `http://` biasa, studio menampilkan petunjuk dan kamera tidak menyala. Vercel melayani HTTPS otomatis dan mengalihkan HTTP ke HTTPS.
Aplikasi mengirim `Permissions-Policy: camera=(self)`, sehingga kamera hanya bisa dipakai halaman ini sendiri. Menyematkannya di iframe situs lain diblokir (`X-Frame-Options: DENY`).

## Privasi

Foto hanya ada di memori browser (Blob dan object URL), dibersihkan saat ulang sesi atau keluar halaman, dan kamera dimatikan otomatis setelah sesi selesai. Tidak ada endpoint upload; log server tidak merekam foto.

## Keterbatasan

- **Serverless:** server tidak menyimpan state apa pun di memori. Tidak ada database atau penyimpanan file.
- **Rate limit:** dibuat di platform/proxy, bukan di kode. Di Vercel, penghitung dihitung per region, jadi bukan batas presisi global.
- **Template statis:** menambah atau mengubah template butuh deploy ulang.
- **Pembatasan template** hanya berdasarkan konfigurasi; belum ada login atau pembayaran.
- **Browser:** butuh dukungan kamera, Canvas, dan `createImageBitmap`. Tombol Bagikan hanya muncul jika browser mendukung berbagi file.
- Foto jepretan dibatasi lebar 1280 px agar memori ponsel tetap ringan.
- Belum ada CSP; perlu nonce karena Next memakai skrip inline.

## Checklist sebelum go-live

- [ ] `pnpm typecheck && pnpm lint && pnpm build` lolos
- [ ] Buka lewat HTTPS dari ponsel; izin kamera muncul dan berfungsi
- [ ] Sesi penuh sampai unduh (Android Chrome dan iOS Safari)
- [ ] Rate limit `/api/*` aktif; domain dan HTTPS valid
- [ ] Ukur performa dengan PageSpeed Insights pada URL production
- [ ] Jalankan `pnpm audit` dan tinjau hasilnya

## Troubleshooting

- **Kamera tidak menyala:** pastikan alamat HTTPS, izinkan Kamera di pengaturan situs browser, tutup aplikasi lain yang memakai kamera.
- **iOS Safari:** izinkan kamera untuk situs ini di Pengaturan Safari; bila unduhan tidak berjalan, buka halaman langsung di Safari (bukan di dalam aplikasi lain).
- **`PageProps`/`RouteContext` tidak dikenal saat `tsc`:** jalankan `pnpm typecheck` (otomatis menghasilkan tipe rute).
