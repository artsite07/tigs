import type { SupabaseClient } from "@supabase/supabase-js";
import { kecilkan } from "@/lib/gambar";

export const BUCKET_BUKTI = "bukti";

// Unggah bukti transfer dari browser ke bucket privat "bukti", folder <usaha_id>/.
// Sisi dibiarkan lebih besar (1800 px) supaya tulisan di tangkapan layar tetap terbaca.
export async function unggahBukti(db: SupabaseClient, usahaId: string, file: File): Promise<string> {
  let blob: Blob;
  try {
    blob = await kecilkan(file, 1800);
  } catch {
    throw new Error("Gambar tidak bisa dibaca. Coba file PNG, JPG, atau WebP lain.");
  }
  const path = `${usahaId}/${crypto.randomUUID()}.webp`;
  const { error } = await db.storage.from(BUCKET_BUKTI).upload(path, blob, { contentType: blob.type });
  if (error) throw new Error(`Gagal mengunggah bukti: ${error.message}`);
  return path;
}
