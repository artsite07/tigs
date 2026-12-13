import type { SupabaseClient } from "@supabase/supabase-js";

export type Masukan = { id: number; meja_id: string | null; meja: string; nilai: number; isi: string | null; dibaca: boolean; dibuat: string };

// Semua masukan usaha, terbaru di atas (RLS: pemilik / karyawan berizin Pesanan).
export async function ambilMasukan(db: SupabaseClient, usahaId: string): Promise<Masukan[]> {
  const [p, m] = await Promise.all([
    db.from("masukan").select("id,meja_id,nilai,isi,dibaca,dibuat").eq("usaha_id", usahaId).order("id", { ascending: false }).limit(500),
    db.from("meja").select("id,nama").eq("usaha_id", usahaId),
  ]);
  if (p.error) throw new Error(p.error.message);
  const nama = new Map(((m.data ?? []) as { id: string; nama: string }[]).map((x) => [x.id, x.nama]));
  return ((p.data ?? []) as Omit<Masukan, "meja">[]).map((x) => ({ ...x, meja: (x.meja_id && nama.get(x.meja_id)) || "Tempat" }));
}

const fmtJam = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false });
const fmtTgl = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" });

// "14.05" untuk hari ini, "13 Des, 14.05" untuk hari lain.
export function waktuMasukan(iso: string) {
  const d = new Date(iso);
  const n = new Date();
  const sama = d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
  return sama ? fmtJam.format(d) : `${fmtTgl.format(d)}, ${fmtJam.format(d)}`;
}
