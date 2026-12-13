"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ambilAkses } from "@/lib/akses-server";
import { BUCKET_PRODUK, type TipeDiskon } from "@/lib/produk";
import { bersihkanItem, MAKS_IMPOR } from "@/lib/impor-produk";

type Hasil = { error: string | null };

export type VarianMasuk = {
  id: string | null; // null = varian baru
  nama: string;
  harga: number | null;
  gambar_path: string | null;
};

export type ProdukMasuk = {
  nama: string;
  kategori: string;
  harga: number;
  tampil: boolean;
  gambar_path: string | null;
  diskon_tipe: TipeDiskon | null;
  diskon_nilai: number | null;
  varian: VarianMasuk[];
};

const MAKS_VARIAN = 20;

function selesai(error: { code?: string; message: string } | null): Hasil {
  if (error) return { error: error.code === "23505" ? "Nama produk sudah dipakai." : error.message };
  refresh();
  return { error: null };
}

const bulat = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n);

export async function simpanProduk(id: string | null, d: ProdukMasuk): Promise<Hasil> {
  const nama = String(d.nama ?? "").trim();
  const kategori = String(d.kategori ?? "").trim() || "Lainnya";
  if (!nama) return { error: "Isi nama produk." };
  if (!bulat(d.harga) || d.harga < 0) return { error: "Harga harus angka bulat, minimal 0." };

  let diskonTipe: TipeDiskon | null = null;
  let diskonNilai: number | null = null;
  if (d.diskon_tipe) {
    if (d.diskon_tipe !== "persen" && d.diskon_tipe !== "nominal") return { error: "Jenis diskon tidak valid." };
    if (!bulat(d.diskon_nilai) || d.diskon_nilai < 1) return { error: "Nilai diskon harus angka bulat, minimal 1." };
    if (d.diskon_tipe === "persen" && d.diskon_nilai > 100) return { error: "Diskon persen maksimal 100." };
    if (d.diskon_tipe === "nominal" && d.diskon_nilai > d.harga) return { error: "Diskon tidak boleh lebih besar dari harga." };
    diskonTipe = d.diskon_tipe;
    diskonNilai = d.diskon_nilai;
  }

  const varian = Array.isArray(d.varian) ? d.varian : [];
  if (varian.length > MAKS_VARIAN) return { error: `Maksimal ${MAKS_VARIAN} varian.` };
  const namaVarian = varian.map((v) => String(v.nama ?? "").trim());
  if (namaVarian.some((n) => !n)) return { error: "Isi nama untuk setiap varian." };
  if (new Set(namaVarian.map((n) => n.toLowerCase())).size !== namaVarian.length)
    return { error: "Nama varian tidak boleh kembar." };
  if (varian.some((v) => v.harga !== null && (!bulat(v.harga) || v.harga < 0)))
    return { error: "Harga varian harus angka bulat, minimal 0." };

  const db = await createClient();
  const { userId, pemilikId, usahaId } = await ambilAkses();
  if (!userId) return { error: "Sesi habis, masuk lagi." };

  // gambar hanya boleh dari folder milik pemilik (karyawan memakai folder pemilik)
  const sahPath = (p: string | null) => p === null || (p.startsWith(`${pemilikId}/`) && !p.includes(".."));
  if (!sahPath(d.gambar_path) || varian.some((v) => !sahPath(v.gambar_path))) return { error: "Gambar tidak valid." };

  type Lama = { gambar_path: string | null; varian: { id: string; gambar_path: string | null }[] };
  let lama: Lama | null = null;
  if (id) {
    const { data, error } = await db
      .from("produk")
      .select("gambar_path, varian:varian_produk(id,gambar_path)")
      .eq("id", id)
      .maybeSingle();
    if (error) return { error: error.message };
    if (!data) return { error: "Produk tidak ditemukan." };
    lama = data as Lama;
  }

  const isi = { nama, kategori, harga: d.harga, tampil: d.tampil !== false, gambar_path: d.gambar_path, diskon_tipe: diskonTipe, diskon_nilai: diskonNilai };
  let produkId = id;
  if (id) {
    const { error } = await db.from("produk").update(isi).eq("id", id);
    if (error) return selesai(error);
  } else {
    const { data, error } = await db.from("produk").insert({ ...isi, usaha_id: usahaId }).select("id").single();
    if (error) return selesai(error);
    produkId = data.id;
  }

  // sinkronkan varian: hapus yang dibuang, ubah yang ada, tambah yang baru
  const gagal = async (pesan: string): Promise<Hasil> => {
    if (!id) await db.from("produk").delete().eq("id", produkId!); // produk baru jangan tersisa setengah jadi
    return { error: pesan };
  };

  const dipakai = new Set(varian.map((v) => v.id).filter(Boolean));
  const dibuang = (lama?.varian ?? []).filter((v) => !dipakai.has(v.id)).map((v) => v.id);
  if (dibuang.length) {
    const { error } = await db.from("varian_produk").delete().in("id", dibuang);
    if (error) return gagal(error.message);
  }

  const baris = varian.map((v, i) => ({ v, i }));
  for (const { v, i } of baris.filter(({ v }) => v.id)) {
    const { error } = await db
      .from("varian_produk")
      .update({ nama: namaVarian[i], harga: v.harga, gambar_path: v.gambar_path, urutan: i })
      .eq("id", v.id!)
      .eq("produk_id", produkId!);
    if (error) return gagal(error.code === "23505" ? "Nama varian tidak boleh kembar." : error.message);
  }
  const baru = baris.filter(({ v }) => !v.id);
  if (baru.length) {
    const { error } = await db.from("varian_produk").insert(
      baru.map(({ v, i }) => ({ produk_id: produkId!, nama: namaVarian[i], harga: v.harga, gambar_path: v.gambar_path, urutan: i })),
    );
    if (error) return gagal(error.code === "23505" ? "Nama varian tidak boleh kembar." : error.message);
  }

  // hapus file yang tidak dipakai lagi
  if (lama) {
    const masih = new Set([d.gambar_path, ...varian.map((v) => v.gambar_path)]);
    const yatim = [lama.gambar_path, ...lama.varian.map((v) => v.gambar_path)].filter((p): p is string => !!p && !masih.has(p));
    if (yatim.length) await db.storage.from(BUCKET_PRODUK).remove(yatim);
  }

  refresh();
  return { error: null };
}

export async function aturTersedia(id: string, tersedia: boolean) {
  const db = await createClient();
  const { error } = await db.from("produk").update({ tersedia }).eq("id", id);
  return selesai(error);
}

export async function hapusProduk(id: string) {
  const db = await createClient();
  const { data } = await db.from("produk").select("gambar_path, varian:varian_produk(gambar_path)").eq("id", id).maybeSingle();
  const { error } = await db.from("produk").delete().eq("id", id);
  if (!error && data) {
    const d = data as { gambar_path: string | null; varian: { gambar_path: string | null }[] };
    const files = [d.gambar_path, ...d.varian.map((v) => v.gambar_path)].filter((p): p is string => !!p);
    if (files.length) await db.storage.from(BUCKET_PRODUK).remove(files);
  }
  return selesai(error);
}

const MAKS_PILIH = 500;
const idSah = (ids: unknown): ids is string[] =>
  Array.isArray(ids) && ids.length > 0 && ids.length <= MAKS_PILIH && ids.every((i) => typeof i === "string");

export async function aturTersediaBanyak(ids: string[], tersedia: boolean) {
  if (!idSah(ids)) return { error: "Pilih produk dulu." };
  const db = await createClient();
  const { error } = await db.from("produk").update({ tersedia }).in("id", ids);
  return selesai(error);
}

export async function hapusBanyak(ids: string[]) {
  if (!idSah(ids)) return { error: "Pilih produk dulu." };
  const db = await createClient();
  const { data } = await db.from("produk").select("gambar_path, varian:varian_produk(gambar_path)").in("id", ids);
  const { error } = await db.from("produk").delete().in("id", ids);
  if (!error && data) {
    const files = (data as { gambar_path: string | null; varian: { gambar_path: string | null }[] }[])
      .flatMap((d) => [d.gambar_path, ...d.varian.map((v) => v.gambar_path)])
      .filter((p): p is string => !!p);
    if (files.length) await db.storage.from(BUCKET_PRODUK).remove(files);
  }
  return selesai(error);
}

// Tambah banyak produk sekaligus (hasil AI). Nama yang sudah ada dilewati.
export async function tambahProdukMassal(mentah: unknown): Promise<{ error: string | null; ditambah: number; dilewati: number }> {
  const gagal = (error: string) => ({ error, ditambah: 0, dilewati: 0 });
  if (!Array.isArray(mentah) || mentah.length === 0) return gagal("Tidak ada produk untuk ditambahkan.");
  if (mentah.length > MAKS_IMPOR) return gagal(`Maksimal ${MAKS_IMPOR} produk sekali tambah.`);

  const db = await createClient();
  const { usahaId } = await ambilAkses();
  const { data: ada, error: e0 } = await db.from("produk").select("nama").eq("usaha_id", usahaId);
  if (e0) return gagal(e0.message);
  const dipakai = new Set((ada ?? []).map((r) => r.nama.toLowerCase()));

  const items = [];
  let dilewati = 0;
  for (const raw of mentah) {
    const { item } = bersihkanItem(raw);
    if (!item || dipakai.has(item.nama.toLowerCase())) {
      dilewati++;
      continue;
    }
    dipakai.add(item.nama.toLowerCase());
    items.push(item);
  }
  if (!items.length) return { error: "Semua produk sudah ada atau tidak valid.", ditambah: 0, dilewati };

  const { data: baru, error } = await db
    .from("produk")
    .insert(items.map((i) => ({ usaha_id: usahaId, nama: i.nama, kategori: i.kategori, harga: i.harga, diskon_tipe: i.diskon_tipe, diskon_nilai: i.diskon_nilai })))
    .select("id,nama");
  if (error) return gagal(error.code === "23505" ? "Ada nama produk yang sudah dipakai." : error.message);

  const idPerNama = new Map(baru.map((b) => [b.nama, b.id]));
  const varian = items.flatMap((i) =>
    i.varian.map((v, urutan) => ({ produk_id: idPerNama.get(i.nama)!, nama: v.nama, harga: v.harga, gambar_path: null, urutan })),
  );
  if (varian.length) {
    const { error: e2 } = await db.from("varian_produk").insert(varian);
    if (e2) {
      await db.from("produk").delete().in("id", baru.map((b) => b.id)); // jangan tersisa setengah jadi
      return gagal(e2.message);
    }
  }

  refresh();
  return { error: null, ditambah: items.length, dilewati };
}
