import type { SupabaseClient } from "@supabase/supabase-js";

export const PERIODE = [
  { hari: 1, label: "Hari ini" },
  { hari: 7, label: "7 hari" },
  { hari: 30, label: "30 hari" },
];

type Baris = {
  status: "selesai" | "batal";
  total: number;
  created_at: string;
  item_pesanan: { nama: string; harga: number; jumlah: number }[];
};

const WIB = 7 * 3600e3;
const HARI = 86400e3;
const tanggal = (ms: number) => new Date(ms + WIB).toISOString().slice(0, 10);

export async function ambilLaporan(db: SupabaseClient, hari: number, usahaId: string) {
  const kini = Date.now();
  const awal = new Date(`${tanggal(kini - (hari - 1) * HARI)}T00:00:00+07:00`).toISOString();

  // Supabase membatasi jumlah baris per permintaan, jadi diambil bertahap sampai kosong
  const data: Baris[] = [];
  for (;;) {
    const { data: hal, error } = await db
      .from("pesanan")
      .select("status,total,created_at,item_pesanan(nama,harga,jumlah)")
      .eq("usaha_id", usahaId)
      .in("status", ["selesai", "batal"])
      .gte("created_at", awal)
      .order("created_at")
      .order("id")
      .range(data.length, data.length + 999);
    if (error) throw new Error(error.message);
    if (!hal.length) break;
    data.push(...(hal as Baris[]));
  }

  const perHari = new Map<string, number>();
  for (let i = hari - 1; i >= 0; i--) perHari.set(tanggal(kini - i * HARI), 0);
  const produk = new Map<string, { jumlah: number; omzet: number }>();
  const selesai = data.filter((p) => p.status === "selesai");
  let omzet = 0;

  for (const p of selesai) {
    omzet += p.total;
    const t = tanggal(Date.parse(p.created_at));
    perHari.set(t, (perHari.get(t) ?? 0) + p.total);
    for (const i of p.item_pesanan) {
      const x = produk.get(i.nama) ?? { jumlah: 0, omzet: 0 };
      produk.set(i.nama, { jumlah: x.jumlah + i.jumlah, omzet: x.omzet + i.jumlah * i.harga });
    }
  }

  return {
    omzet,
    pesanan: selesai.length,
    rata: selesai.length ? Math.round(omzet / selesai.length) : 0,
    batal: data.length - selesai.length,
    perHari: [...perHari],
    terlaris: [...produk].sort((a, b) => b[1].jumlah - a[1].jumlah).slice(0, 10),
  };
}
