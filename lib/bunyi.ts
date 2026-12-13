"use client";

import { useEffect } from "react";

// Bunyi pemberitahuan dibuat langsung dengan Web Audio (tanpa file suara).
// Browser hanya mengizinkan suara setelah pengguna pernah mengetuk/menekan tombol di halaman.
let ctx: AudioContext | null = null;

function buka() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  } catch {
    // browser tanpa Web Audio: diam saja
  }
}

const GERAK = ["pointerup", "touchend", "keydown"] as const;

export function useBukaBunyi() {
  useEffect(() => {
    GERAK.forEach((g) => window.addEventListener(g, buka));
    return () => GERAK.forEach((g) => window.removeEventListener(g, buka));
  }, []);
}

// [frekuensi Hz, mulai (detik)]
const NADA = {
  pesanan: [[988, 0], [784, 0.18], [988, 0.55], [784, 0.73]], // ting-tong dua kali
  masukan: [[880, 0], [1175, 0.11]], // dua nada pendek
};

export function bunyi(jenis: keyof typeof NADA) {
  if (!ctx || ctx.state !== "running") return;
  for (const [f, mulai] of NADA[jenis]) {
    const t = ctx.currentTime + mulai;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.4);
  }
}
