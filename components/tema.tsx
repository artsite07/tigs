"use client";

import { useAksen } from "./warna-logo";

// Warna aksen dari logo untuk seluruh isinya (termasuk modal dan popover).
export default function Tema({ logo, children }: { logo: string | null; children: React.ReactNode }) {
  const [a, b, c] = useAksen(logo);
  return (
    <div className="contents" style={{ "--aksen": a, "--aksen2": b, "--aksen3": c } as React.CSSProperties}>
      {children}
    </div>
  );
}
