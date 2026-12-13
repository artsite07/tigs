import type { SupabaseClient } from "@supabase/supabase-js";

// Harus sama dengan public.biaya_admin_pesanan() di SQL. Dipakai untuk teks di halaman Setoran;
// nilai yang ditagihkan tetap datang dari database (kolom pesanan.biaya_admin).
export const BIAYA_ADMIN = 1000;

export type Penanggung = "pelanggan" | "toko";

const WIB = 7 * 3600e3;
const HARI = 86400e3;
const tanggal = (ms: number) => new Date(ms + WIB).toISOString().slice(0, 10);

type Baris = { created_at: string; biaya_admin: number; admin_ditanggung: Penanggung };

export async function ambilPenanggung(db: SupabaseClient, usahaId: string): Promise<Penanggung> {
  const { data, error } = await db.from("setelan_admin").select("ditanggung").eq("usaha_id", usahaId).maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.ditanggung as Penanggung | undefined) ?? "pelanggan";
}

// Setoran = jumlah biaya admin semua pesanan yang tidak dibatalkan, menurut tanggal pesanan (WIB).
export async function ambilSetoran(db: SupabaseClient, hari: number, usahaId: string) {
  const kini = Date.now();
  const awal = new Date(`${tanggal(kini - (hari - 1) * HARI)}T00:00:00+07:00`).toISOString();

  const data: Baris[] = [];
  for (;;) {
    const { data: hal, error } = await db
      .from("pesanan")
      .select("created_at,biaya_admin,admin_ditanggung")
      .eq("usaha_id", usahaId)
      .neq("status", "batal")
      .gt("biaya_admin", 0)
      .gte("created_at", awal)
      .order("created_at")
      .order("id")
      .range(data.length, data.length + 999);
    if (error) throw new Error(error.message);
    if (!hal.length) break;
    data.push(...(hal as Baris[]));
  }

  const perHari = new Map<string, { pesanan: number; setor: number }>();
  for (let i = hari - 1; i >= 0; i--) perHari.set(tanggal(kini - i * HARI), { pesanan: 0, setor: 0 });
  let total = 0;
  let dariPelanggan = 0;
  for (const p of data) {
    total += p.biaya_admin;
    if (p.admin_ditanggung === "pelanggan") dariPelanggan += p.biaya_admin;
    const t = tanggal(Date.parse(p.created_at));
    const x = perHari.get(t) ?? { pesanan: 0, setor: 0 };
    perHari.set(t, { pesanan: x.pesanan + 1, setor: x.setor + p.biaya_admin });
  }

  return { total, pesanan: data.length, dariPelanggan, ditanggungToko: total - dariPelanggan, perHari: [...perHari] };
}
