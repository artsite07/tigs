"use client";

import { useEffect, useState } from "react";

// Warna aksen halaman pelanggan = palet dari logo toko (sampai 3 warna dominan).
// Tiap warna digelapkan secukupnya agar teks putih di atasnya terbaca.
export type Palet = [string, string, string];
export const PALET_BAWAAN: Palet = ["#0f172a", "#1e293b", "#334155"];

const kunciCache = (url: string) => `palet:${url}`;

type RGB = [number, number, number];

function luminans([r, g, b]: RGB) {
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

const skala = ([r, g, b]: RGB, k: number): RGB => [r * k, g * k, b * k];
const hex = ([r, g, b]: RGB) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

// Campur dengan hitam sampai kontras terhadap putih ≥ 4,5 — hue tetap terjaga.
function cukupGelap(c: RGB): RGB {
  let k = 1;
  while (k > 0.2 && 1.05 / (luminans(skala(c, k)) + 0.05) < 4.5) k -= 0.05;
  return skala(c, k);
}

const jarak = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function paletDariGambar(img: HTMLImageElement): Palet | null {
  const ukuran = 56;
  const kanvas = document.createElement("canvas");
  kanvas.width = kanvas.height = ukuran;
  const ctx = kanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, ukuran, ukuran);
  const { data } = ctx.getImageData(0, 0, ukuran, ukuran); // error jika kanvas "tainted" → ditangkap pemanggil

  // kelompokkan piksel per kotak warna 16×16×16
  const kotak = new Map<number, { w: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
    if (a < 128) continue;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const l = (mx + mn) / 510;
    if (l > 0.93) continue; // putih / latar terang
    const d = mx - mn;
    const s = d === 0 ? 0 : d / (255 * (1 - Math.abs(2 * l - 1)) || 1);
    const w = 0.25 + s; // warna pekat lebih berat, abu/hitam tetap dihitung
    const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const x = kotak.get(k) ?? { w: 0, r: 0, g: 0, b: 0 };
    x.w += w; x.r += r * w; x.g += g * w; x.b += b * w;
    kotak.set(k, x);
  }

  const urut = [...kotak.values()].sort((a, b) => b.w - a.w);
  if (urut.length === 0) return null;

  // ambil sampai 3 warna yang benar-benar berbeda, abaikan bercak kecil (anti-alias)
  const pilih: RGB[] = [];
  for (const x of urut) {
    if (x.w < urut[0].w * 0.12) break;
    const c: RGB = [x.r / x.w, x.g / x.w, x.b / x.w];
    if (pilih.every((p) => jarak(p, c) > 60)) pilih.push(c);
    if (pilih.length === 3) break;
  }

  const gelap = pilih.map(cukupGelap);
  // logo satu warna → warna kedua/ketiga berupa tingkat lebih gelap dari warna yang sama
  while (gelap.length < 3) gelap.push(skala(gelap[gelap.length - 1], 0.75));
  return gelap.map(hex) as Palet;
}

const valid = (x: unknown): x is Palet => Array.isArray(x) && x.length === 3 && x.every((c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c));

export function useAksen(url: string | null): Palet {
  const [palet, setPalet] = useState<Palet>(PALET_BAWAAN);

  useEffect(() => {
    if (!url) return;
    try {
      const c = JSON.parse(localStorage.getItem(kunciCache(url)) ?? "null");
      if (valid(c)) {
        queueMicrotask(() => setPalet(c));
        return;
      }
    } catch {}
    let batal = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const p = paletDariGambar(img);
        if (!p || batal) return;
        setPalet(p);
        try {
          localStorage.setItem(kunciCache(url), JSON.stringify(p));
        } catch {}
      } catch {
        // gambar tak bisa dibaca (CORS): pakai palet bawaan
      }
    };
    img.src = url;
    return () => {
      batal = true;
    };
  }, [url]);

  return url ? palet : PALET_BAWAAN;
}
