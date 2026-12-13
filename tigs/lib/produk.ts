import { SUPABASE_URL } from "@/lib/supabase/env";
import { rupiah } from "@/lib/pesanan";

export type Varian = {
  id: string;
  nama: string;
  harga: number | null; // null = ikut harga produk
  gambar_path: string | null;
};

export type TipeDiskon = "persen" | "nominal";

export type Produk = {
  id: string;
  nama: string;
  kategori: string;
  harga: number;
  tersedia: boolean;
  tampil: boolean; // false = disembunyikan dari menu pelanggan
  gambar_path: string | null;
  diskon_tipe: TipeDiskon | null;
  diskon_nilai: number | null;
  varian: Varian[];
};

export const BUCKET_PRODUK = "produk";

export function urlGambar(path: string | null): string | null {
  return path ? `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_PRODUK}/${path}` : null;
}

export function hargaSetelahDiskon(harga: number, tipe: TipeDiskon | null, nilai: number | null): number {
  if (!tipe || !nilai) return harga;
  const potong = tipe === "persen" ? Math.round((harga * nilai) / 100) : nilai;
  return Math.max(0, harga - potong);
}

export function labelDiskon(tipe: TipeDiskon, nilai: number): string {
  return tipe === "persen" ? `${nilai}%` : rupiah(nilai);
}
