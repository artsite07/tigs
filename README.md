# tigs — README untuk AI

Dokumen ini ditulis untuk AI, bukan manusia. Baca file ini dulu, lalu `PETA.md`. Jangan memindai seluruh proyek.

Stack: Next.js 16 (App Router, TypeScript), Tailwind 4, Supabase (`@supabase/ssr`). Dev di GitHub Codespaces. Bahasa dengan user: Indonesia.

---

## ATURAN 1 — HEMAT TOKEN (wajib)

**Baca**
- Mulai dari `README.md` + `PETA.md`. Peta menunjuk file yang tepat; jangan `ls -R`, `find .` atau baca semua file.
- Cari dengan `grep -rn "kata" app lib components --include=*.ts*` (batasi folder dan tipe file). Baca hanya rentang baris yang perlu.
- Jangan pernah membaca atau mencari di `node_modules/`, `.next/`, `package-lock.json`, `*.zip`, `public/`.
- `AGENTS.md` meminta membaca docs Next.js: buka hanya file docs yang spesifik untuk API yang dipakai (`grep -rl "kata" node_modules/next/dist/docs/`), bukan seluruh folder.
- Skema database: baca `supabase/schema.sql` saja, bukan semua migrasi.

**Tulis**
- Satu file = satu tanggung jawab, target < 150 baris. Pecah bila lebih.
- Nama file dan folder pendek, huruf kecil, dapat ditebak: `app/<rute>/page.tsx`, `components/<nama>.tsx`, `lib/<area>/<nama>.ts`.
- Komentar hanya untuk hal yang tidak jelas dari kodenya. Tanpa boilerplate, tanpa contoh kode mati.
- Ubah dengan edit minimal pada file yang ada; jangan menulis ulang file utuh kecuali user meminta kode lengkap.
- Jangan membuat file/folder tanpa alasan. Jangan menambah dependensi bila bisa tanpa itu.

**Peta (wajib dijaga)**
- Setiap menambah, memindah, atau menghapus file/rute/tabel, perbarui `PETA.md` pada pembaruan yang sama (satu baris per item: path — fungsi).
- Setiap menambah tabel/kolom, perbarui `supabase/schema.sql` dan buat migrasi baru (lihat bawah).

**Balasan**
- Langsung bertindak. Jawaban singkat: apa yang berubah + kode terminal. Tanpa rencana panjang atau penjelasan berulang.

---

## ATURAN 2 — PEMBARUAN SELALU BERUPA ZIP + KODE TERMINAL (paling utama)

Setiap kali AI mengubah proyek, AI **wajib** menyerahkan:

1. **File zip** berisi hanya file yang baru/berubah (path relatif dari root proyek, tanpa folder pembungkus).
2. **Kode terminal** untuk dijalankan user di root proyek.

User akan menaruh zip di root proyek lalu menjalankan kode terminal itu.

**Nama zip harus selalu berbeda**: `tigs-uNNN.zip`, NNN naik satu setiap pembaruan (001, 002, ...). Nomor terakhir dicatat di `PETA.md` bagian "Zip terakhir"; perbarui di setiap zip (file `PETA.md` ikut di dalam zip).

**Isi zip**
- Hanya file yang berubah. Jangan sertakan `node_modules`, `.next`, `.env*`, `*.zip`, `package-lock.json` (kecuali sengaja diubah).
- Jangan menimpa `.env.local` milik user.

**Format kode terminal** (hanya perintah terbaru, tanpa mengulang perintah pembaruan lama):

```bash
unzip -o tigs-uNNN.zip && rm tigs-uNNN.zip
```

Tambahkan baris hanya bila memang perlu pada pembaruan itu:
- Hapus file lama: `rm -f path/lama.ts`
- Dependensi baru: `npm install nama-paket`
- Migrasi database: `npx supabase db push` (atau tempel isi migrasi ke SQL Editor Supabase; sebut file yang mana)

**Jangan** sertakan `npm run build` di kode terminal.

Setelah zip dan kode terminal, tulis ringkasan 1–3 baris tentang apa yang berubah.

---

## Supabase

- Skema saat ini (keadaan akhir): `supabase/schema.sql`.
- Migrasi: `supabase/migrations/YYYYMMDDHHMMSS_nama_singkat.sql`, satu perubahan per file, tidak pernah mengedit migrasi lama; buat yang baru.
- Setiap tabel: `enable row level security` + policy eksplisit. Kolom standar: `id uuid pk default gen_random_uuid()`, `created_at`, `updated_at` (trigger `public.set_updated_at()`).
- Klien: `lib/supabase/client.ts` (browser), `lib/supabase/server.ts` (server; `cookies()` bersifat async di Next 16). Jangan membuat klien baru di tempat lain.
- Env (di `.env.local`, jangan ditulis ulang oleh AI): `NEXT_PUBLIC_SUPABASE_URL` + salah satu dari `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (dibaca hanya lewat `lib/supabase/env.ts`; ubah env di `.env.local` butuh restart dev server). Jangan pernah memakai service role key di kode klien.

## Perintah

- `npm run dev` — jalankan dev server
- `npm run lint` — lint

## Konvensi

- Server Component secara default; `"use client"` hanya bila perlu state/event.
- Styling hanya Tailwind (tanpa CSS file baru). Tema global di `app/globals.css`.
- Alias impor: `@/` = root proyek.
