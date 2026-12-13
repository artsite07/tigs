import type { SupabaseClient } from "@supabase/supabase-js";
import { BUCKET_PRODUK } from "@/lib/produk";

const SISI_MAKS = 1024;

// Perkecil di browser supaya foto HP (beberapa MB) lolos batas 1 MB bucket.
export async function kecilkan(file: File, sisiMaks = SISI_MAKS): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const skala = Math.min(1, sisiMaks / Math.max(bmp.width, bmp.height));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.max(1, Math.round(bmp.width * skala));
  kanvas.height = Math.max(1, Math.round(bmp.height * skala));
  kanvas.getContext("2d")!.drawImage(bmp, 0, 0, kanvas.width, kanvas.height);
  bmp.close();
  const blob = await new Promise<Blob | null>((ok) => kanvas.toBlob(ok, "image/webp", 0.82));
  if (!blob) throw new Error("Gagal memproses gambar.");
  return blob;
}

// Unggah langsung dari browser ke Storage (tidak lewat Server Action, jadi tidak kena batas 2 MB).
export async function unggahGambar(db: SupabaseClient, userId: string, file: File): Promise<string> {
  let blob: Blob;
  try {
    blob = await kecilkan(file);
  } catch {
    throw new Error("Gambar tidak bisa dibaca. Coba file PNG, JPG, atau WebP lain.");
  }
  const ext = blob.type === "image/webp" ? "webp" : "png";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await db.storage.from(BUCKET_PRODUK).upload(path, blob, { contentType: blob.type });
  if (error) throw new Error(`Gagal mengunggah gambar: ${error.message}`);
  return path;
}
