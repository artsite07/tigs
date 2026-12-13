import { buatAdmin } from "@/lib/supabase/admin";
import { wajibSuperAdmin } from "@/lib/super-admin";
import { BUCKET_BUKTI } from "@/lib/bukti";
import type { SetoranTransfer, StatusSetoran } from "@/lib/tagihan";

export type TransferAdmin = SetoranTransfer & { usaha: string; bukti: string | null };
export type TagihanUsaha = StatusSetoran & { id: string; nama: string };

const URUT = { kunci: 0, terlambat: 1, hitung: 2, aman: 3 } as const;

// Semua setoran transfer (menunggu dulu), pengaturan kunci, dan tagihan tiap usaha. Hanya super admin.
export async function ambilSetoranAdmin() {
  await wajibSuperAdmin();
  const db = buatAdmin();
  if (!db) throw new Error("SUPABASE_SERVICE_ROLE_KEY belum diatur di environment server.");
  const [set, tf, us] = await Promise.all([
    db.from("setelan_platform").select("kunci_aktif,toleransi_hari").eq("id", true).maybeSingle(),
    db.from("setoran_transfer").select("id,usaha_id,jumlah,status,catatan,bukti_path,created_at").order("created_at", { ascending: false }).limit(50),
    db.from("usaha").select("id,nama").order("nama").limit(300),
  ]);
  for (const r of [set, tf, us]) if (r.error) throw new Error(r.error.message);
  const nama = new Map((us.data ?? []).map((u) => [u.id as string, u.nama as string]));

  const baris = tf.data ?? [];
  const url = await db.storage.from(BUCKET_BUKTI).createSignedUrls(baris.map((b) => b.bukti_path as string), 3600);
  const transfer: TransferAdmin[] = baris.map((b, i) => ({
    id: b.id, jumlah: b.jumlah, status: b.status, catatan: b.catatan, created_at: b.created_at,
    usaha: nama.get(b.usaha_id) ?? "Usaha", bukti: url.data?.[i]?.signedUrl ?? null,
  }));
  transfer.sort((a, b) => Number(b.status === "menunggu") - Number(a.status === "menunggu"));

  const tagihan = (
    await Promise.all(
      (us.data ?? []).map(async (u) => {
        const { data } = await db.rpc("hitung_setoran", { p_usaha: u.id });
        return { id: u.id as string, nama: u.nama as string, ...(data as StatusSetoran) };
      }),
    )
  )
    .filter((t) => t.terutang > 0)
    .sort((a, b) => URUT[a.tahap] - URUT[b.tahap] || b.terutang - a.terutang);

  return { kunciAktif: !!set.data?.kunci_aktif, toleransi: (set.data?.toleransi_hari as number | undefined) ?? 3, transfer, tagihan };
}
