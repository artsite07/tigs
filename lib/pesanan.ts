import type { SupabaseClient } from "@supabase/supabase-js";

export const STATUS = ["baru", "diproses", "siap", "selesai", "batal"] as const;
export type Status = (typeof STATUS)[number];
export const AKTIF: Status[] = ["baru", "diproses", "siap"];

export type Item = {
  id: string;
  nama: string;
  harga: number;
  jumlah: number;
  catatan: string | null;
};

export type Pesanan = {
  id: string;
  nomor: number;
  status: Status;
  catatan: string | null;
  total: number;
  biaya_admin: number;
  admin_ditanggung: "pelanggan" | "toko" | null;
  created_at: string;
  meja: { nama: string } | null;
  item_pesanan: Item[];
};

const WIB = 7 * 3600e3;

// awal hari ini (WIB) sebagai ISO UTC
function awalHariIni() {
  const d = new Date(Date.now() + WIB);
  d.setUTCHours(0, 0, 0, 0);
  return new Date(d.getTime() - WIB).toISOString();
}

const fmtRp = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
export const rupiah = (n: number) => fmtRp.format(n);

const fmtJam = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});
export const jam = (iso: string) => fmtJam.format(new Date(iso));

// Pesanan aktif (semua) + yang selesai/batal hari ini, terlama dulu.
export async function ambilPesanan(db: SupabaseClient, usahaId: string): Promise<Pesanan[]> {
  const { data, error } = await db
    .from("pesanan")
    .select(
      "id,nomor,status,catatan,total,biaya_admin,admin_ditanggung,created_at,meja(nama),item_pesanan(id,nama,harga,jumlah,catatan)",
    )
    .eq("usaha_id", usahaId)
    .or(`status.in.(baru,diproses,siap),created_at.gte.${awalHariIni()}`)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Pesanan[];
}
