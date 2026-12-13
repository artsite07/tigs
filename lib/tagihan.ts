import type { SupabaseClient } from "@supabase/supabase-js";

// Harus sama dengan angka di supabase/migrations/20261214140000_setoran_manual.sql (hitung_setoran).
export const MIN_SETOR = 50_000; // minimal sekali transfer
export const BATAS_TAGIH = 100_000; // tunggakan sebesar ini memulai hitung mundur
export const HARI_TEMPO = 7;

export type Tahap = "aman" | "hitung" | "terlambat" | "kunci";
export type StatusSetoran = {
  terutang: number;
  tahap: Tahap;
  sisa_hari: number | null; // hitung: hari sampai jatuh tempo; terlambat: hari sampai toleransi habis
  jatuh_tempo: string | null;
  batas: string | null;
  menunggu: boolean; // ada bukti yang belum diperiksa super admin
  kunci_aktif: boolean; // false = masa pemantauan
  terkunci: boolean;
};
export type SetoranTransfer = {
  id: string;
  jumlah: number;
  status: "menunggu" | "terkonfirmasi" | "ditolak";
  catatan: string | null;
  created_at: string;
};

export async function ambilStatusSetoran(db: SupabaseClient, usahaId: string): Promise<StatusSetoran | null> {
  const { data, error } = await db.rpc("status_setoran", { p_usaha: usahaId });
  if (error) throw new Error(error.message);
  return (data as StatusSetoran | null) ?? null;
}

export async function ambilRiwayatTransfer(db: SupabaseClient, usahaId: string): Promise<SetoranTransfer[]> {
  const { data, error } = await db
    .from("setoran_transfer")
    .select("id,jumlah,status,catatan,created_at")
    .eq("usaha_id", usahaId)
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) throw new Error(error.message);
  return (data ?? []) as SetoranTransfer[];
}
