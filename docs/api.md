# API Photobox

Semua respons JSON. Sukses: `{ "data": ... }`. Gagal: `{ "error": { "code", "message", "details?" } }`.
Foto tidak pernah dikirim ke server; tidak ada endpoint upload.

## GET /api/templates

Query opsional: `access` = `free` | `premium` | `soon`.

- 200 `{ data: { items: PublicTemplate[], total } }`
- 400 `VALIDATION_ERROR` bila query tidak valid
  Cache publik (`s-maxage=3600`).

## GET /api/templates/[slug]

- 200 `{ data: { template: PublicTemplate } }` (hanya template gratis)
- 403 `TEMPLATE_LOCKED` (`details.access` = `premium` | `soon`)
- 404 `NOT_FOUND`
- 400 `VALIDATION_ERROR` bila slug tidak valid
  Cache publik hanya untuk respons 200.

## GET /api/health

- 200 `{ data: { status: "ok", time } }`, tidak di-cache.

## Catatan

- Aturan akses template ada di `src/config/templates.ts` (`FREE_TEMPLATE_COUNT`).
- Rate limiting belum dipasang; menunggu keputusan target deploy
  (Vercel Firewall, reverse proxy, atau Redis). Jangan pakai limiter in-memory untuk multi-instance.
- CORS tidak diaktifkan (hanya same-origin).
