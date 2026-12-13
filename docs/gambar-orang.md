# Gambar orang untuk halaman /tentang

Letak berkas: `public/orang/<nama>.png`. Timpa placeholder dengan nama yang sama; tidak ada kode yang perlu diubah.
Teks (judul, alt) ada di `lib/tentang.ts`; tata letak di `app/tentang/page.tsx` + `components/foto-orang.tsx`.

## Aturan semua gambar
- PNG, latar transparan (alpha), tanpa teks, logo, bayangan lantai, atau bingkai.
- Gaya: FOTO REALISTIS (bukan ilustrasi/kartun). Jangan menulis kata "illustration", "vector", atau "flat" di prompt.
- Generate semuanya dalam SATU chat ChatGPT. Setelah hasil pertama bagus, unggah sebagai referensi dan minta "same lighting, same photo style" untuk gambar berikutnya.
- Tangan sering cacat: periksa jumlah jari, ulangi (regenerate) bila janggal. Layar ponsel/tablet tanpa teks agar tidak muncul huruf rusak.
- Bila latar tidak benar-benar transparan (kotak-kotak ikut tergambar atau ada garis putih di tepi), hapus latar di remove.bg lalu simpan PNG. Kompres (< 500 KB) di tinypng.com.
- Hero: 3:4, 1200×1600, dipotong dari paha ke atas, tepi bawah rata. Kartu: 1:1, 1000×1000, dari pinggang ke atas.

## Awalan gaya (sudah ada di tiap prompt)
`Photorealistic professional photograph, shot on an 85mm lens, soft natural window light, natural skin texture with visible pores, real fabric textures, shallow depth of field, high detail, looks like a real stock photo of a real person (not an illustration, not 3D, not cartoon). Natural hands with five fingers. Clothing in deep navy and white tones. Isolated on a fully transparent background (PNG with alpha channel), clean cutout with no halo, no text, no logos, no ground shadow, no border.`

## Daftar berkas

| Berkas | Ukuran | Dipakai di |
| --- | --- | --- |
| hero-cewe.png | 1200×1600 | Hero, kiri |
| hero-cowo.png | 1200×1600 | Hero, kanan |
| pelanggan-1.png | 1000×1000 | Pengalaman pelanggan — Tanpa aplikasi & akun |
| pelanggan-2.png | 1000×1000 | Pengalaman pelanggan — Pantau pesanan |
| pelanggan-3.png | 1000×1000 | Pengalaman pelanggan — Beri masukan |
| langkah-1.png | 1000×1000 | Cara kerja — Daftar |
| langkah-2.png | 1000×1000 | Cara kerja — Isi menu & cetak QR |
| langkah-3.png | 1000×1000 | Cara kerja — Terima pesanan |

## Prompt

### hero-cewe.png (1200×1600)
```
Young Indonesian woman, about 27, shoulder-length dark hair, bright genuine smile, smart-casual navy blouse. She holds a smartphone up in one hand, scanning a QR code, and her other hand makes a small excited gesture. Cropped at mid-thigh with a flat straight cut at the bottom. Portrait 1200x1600 (3:4). Photorealistic professional photograph, shot on an 85mm lens, soft natural window light, natural skin texture with visible pores, real fabric textures, shallow depth of field, high detail, looks like a real stock photo of a real person (not an illustration, not 3D, not cartoon). Natural hands with five fingers. Clothing in deep navy and white tones. Isolated on a fully transparent background (PNG with alpha channel), clean cutout with no halo, no text, no logos, no ground shadow, no border.
```

### hero-cowo.png (1200×1600)
```
Indonesian man in his 30s, a cafe owner, short neat dark hair, warm confident smile, navy apron over a white shirt. He holds a tablet in one hand (screen shows a simple abstract order list, no readable text) and gives a thumbs-up with the other hand. Cropped at mid-thigh with a flat straight cut at the bottom. Portrait 1200x1600 (3:4). Photorealistic professional photograph, shot on an 85mm lens, soft natural window light, natural skin texture with visible pores, real fabric textures, shallow depth of field, high detail, looks like a real stock photo of a real person (not an illustration, not 3D, not cartoon). Natural hands with five fingers. Clothing in deep navy and white tones. Isolated on a fully transparent background (PNG with alpha channel), clean cutout with no halo, no text, no logos, no ground shadow, no border.
```

### pelanggan-1.png (1000×1000) — Tanpa aplikasi & akun
```
Young Indonesian man, about 24, casual shirt, curious smile, pointing his smartphone camera down at a small QR code stand on a cafe table (table edge and stand visible). Cropped at the waist with a flat straight cut at the bottom. Square 1000x1000. Photorealistic professional photograph, shot on an 85mm lens, soft natural window light, natural skin texture with visible pores, real fabric textures, shallow depth of field, high detail, looks like a real stock photo of a real person (not an illustration, not 3D, not cartoon). Natural hands with five fingers. Clothing in deep navy and white tones. Isolated on a fully transparent background (PNG with alpha channel), clean cutout with no halo, no text, no logos, no ground shadow, no border.
```

### pelanggan-2.png (1000×1000) — Pantau pesanan
```
Young Indonesian woman, about 26, relaxed happy expression, holding her smartphone toward the viewer; the screen shows an abstract order-status timeline with dots and a green check (no readable text). Cropped at the waist with a flat straight cut at the bottom. Square 1000x1000. Photorealistic professional photograph, shot on an 85mm lens, soft natural window light, natural skin texture with visible pores, real fabric textures, shallow depth of field, high detail, looks like a real stock photo of a real person (not an illustration, not 3D, not cartoon). Natural hands with five fingers. Clothing in deep navy and white tones. Isolated on a fully transparent background (PNG with alpha channel), clean cutout with no halo, no text, no logos, no ground shadow, no border.
```

### pelanggan-3.png (1000×1000) — Beri masukan
```
Cheerful Indonesian woman, about 30, delighted expression, giving a thumbs-up with one hand; five golden star icons float above her head. Cropped at the waist with a flat straight cut at the bottom. Square 1000x1000. Photorealistic professional photograph, shot on an 85mm lens, soft natural window light, natural skin texture with visible pores, real fabric textures, shallow depth of field, high detail, looks like a real stock photo of a real person (not an illustration, not 3D, not cartoon). Natural hands with five fingers. Clothing in deep navy and white tones. Isolated on a fully transparent background (PNG with alpha channel), clean cutout with no halo, no text, no logos, no ground shadow, no border.
```

### langkah-1.png (1000×1000) — Daftar
```
Indonesian woman, about 32, small-business owner, focused and optimistic expression, typing on an open laptop seen from the back (no logo). Cropped at the waist with a flat straight cut at the bottom. Square 1000x1000. Photorealistic professional photograph, shot on an 85mm lens, soft natural window light, natural skin texture with visible pores, real fabric textures, shallow depth of field, high detail, looks like a real stock photo of a real person (not an illustration, not 3D, not cartoon). Natural hands with five fingers. Clothing in deep navy and white tones. Isolated on a fully transparent background (PNG with alpha channel), clean cutout with no halo, no text, no logos, no ground shadow, no border.
```

### langkah-2.png (1000×1000) — Isi menu & cetak QR
```
Indonesian man, about 35, navy apron over a white shirt, proud smile, holding up a printed square QR code card (abstract pattern, no text) in one hand and a tablet in the other. Cropped at the waist with a flat straight cut at the bottom. Square 1000x1000. Photorealistic professional photograph, shot on an 85mm lens, soft natural window light, natural skin texture with visible pores, real fabric textures, shallow depth of field, high detail, looks like a real stock photo of a real person (not an illustration, not 3D, not cartoon). Natural hands with five fingers. Clothing in deep navy and white tones. Isolated on a fully transparent background (PNG with alpha channel), clean cutout with no halo, no text, no logos, no ground shadow, no border.
```

### langkah-3.png (1000×1000) — Terima pesanan
```
Young Indonesian woman, about 25, barista in a navy apron and white shirt, alert friendly expression, looking at a tablet in her hands showing an abstract new-order notification (no readable text). Cropped at the waist with a flat straight cut at the bottom. Square 1000x1000. Photorealistic professional photograph, shot on an 85mm lens, soft natural window light, natural skin texture with visible pores, real fabric textures, shallow depth of field, high detail, looks like a real stock photo of a real person (not an illustration, not 3D, not cartoon). Natural hands with five fingers. Clothing in deep navy and white tones. Isolated on a fully transparent background (PNG with alpha channel), clean cutout with no halo, no text, no logos, no ground shadow, no border.
```
