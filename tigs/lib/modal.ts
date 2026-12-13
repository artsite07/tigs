"use client";

import { useEffect, useRef } from "react";

// Kunci scroll halaman di belakang modal. Aman untuk modal bertumpuk dan untuk iOS:
// body dibuat fixed pada posisi scroll saat ini, lalu dipulihkan persis saat modal terakhir tertutup.
let jumlah = 0;
let simpan: { y: number; css: string } | null = null;

function kunci() {
  if (jumlah++ > 0) return;
  const b = document.body;
  simpan = { y: window.scrollY, css: b.style.cssText };
  b.style.position = "fixed";
  b.style.top = `-${simpan.y}px`;
  b.style.left = "0";
  b.style.right = "0";
  b.style.width = "100%";
}

function buka() {
  if (--jumlah > 0 || !simpan) return;
  document.body.style.cssText = simpan.css;
  window.scrollTo(0, simpan.y);
  simpan = null;
}

export function useKunciScroll(aktif = true) {
  useEffect(() => {
    if (!aktif) return;
    kunci();
    return buka;
  }, [aktif]);
}

// Modal hanya tertutup bila tekan DAN lepas di area luar (backdrop). Menyeret teks dari dalam
// modal sampai keluar tidak menutupnya. Esc tidak menutup (onCancel di-preventDefault).
export function useTutupLuar(onTutup: () => void, terkunci = false) {
  const mulaiDiLuar = useRef(false);
  return {
    onPointerDown: (e: React.PointerEvent) => {
      mulaiDiLuar.current = e.target === e.currentTarget;
    },
    onClick: (e: React.MouseEvent) => {
      if (e.target === e.currentTarget && mulaiDiLuar.current && !terkunci) onTutup();
    },
  };
}
