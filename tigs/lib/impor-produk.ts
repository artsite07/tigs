import type { TipeDiskon } from "@/lib/produk";

export type ProdukImpor = {
  nama: string;
  kategori: string;
  harga: number;
  diskon_tipe: TipeDiskon | null;
  diskon_nilai: number | null;
  varian: { nama: string; harga: number | null }[];
};

export const MAKS_IMPOR = 200;
const MAKS_VARIAN = 20;

export const PROMPT_AI = `Tugasmu: ubah daftar menu yang saya lampirkan (foto, tangkapan layar, PDF, atau teks) menjadi data produk dalam format JSON.

ATURAN:
- Balas HANYA dengan JSON valid. Tanpa penjelasan, tanpa teks lain.
- Bentuknya array berisi objek produk.
- Setiap produk punya field:
  - "nama": teks, wajib.
  - "kategori": teks, misalnya "Makanan" atau "Minuman". Kalau tidak ada, isi "Lainnya".
  - "harga": angka bulat dalam rupiah, tanpa titik, koma, atau "Rp". Contoh: 15000. Wajib.
  - "diskon": null kalau tidak ada. Kalau ada: {"tipe": "persen", "nilai": 10} atau {"tipe": "nominal", "nilai": 2000}.
  - "varian": array kosong [] kalau tidak ada. Kalau ada, isi {"nama": "Large", "harga": 20000}. Isi "harga" dengan null kalau harga varian sama dengan harga produk.
- Jangan mengarang produk, harga, atau diskon yang tidak ada di menu.
- Kalau satu menu punya beberapa ukuran atau rasa dengan harga berbeda, jadikan satu produk dengan varian. Harga produk adalah harga varian termurah.

CONTOH HASIL:
[
  {"nama": "Nasi Goreng", "kategori": "Makanan", "harga": 20000, "diskon": null, "varian": []},
  {"nama": "Es Teh", "kategori": "Minuman", "harga": 5000, "diskon": {"tipe": "persen", "nilai": 10}, "varian": [{"nama": "Reguler", "harga": null}, {"nama": "Jumbo", "harga": 8000}]}
]

Menu saya:
`;

function angka(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? Math.round(v) : null;
  if (typeof v === "string") {
    const d = v.replace(/[^\d]/g, "");
    return d ? Number(d) : null;
  }
  return null;
}

const teks = (v: unknown, maks: number) => (typeof v === "string" ? v.trim().slice(0, maks) : "");

// Satu objek mentah -> produk bersih. Dipakai di browser (pratinjau) dan server (validasi ulang).
export function bersihkanItem(raw: unknown): { item?: ProdukImpor; galat?: string } {
  if (!raw || typeof raw !== "object") return { galat: "bukan objek produk" };
  const r = raw as Record<string, unknown>;
  const nama = teks(r.nama, 100);
  if (!nama) return { galat: "nama kosong" };
  const harga = angka(r.harga);
  if (harga === null || harga < 0) return { galat: `"${nama}": harga tidak valid` };

  let diskon_tipe: TipeDiskon | null = null;
  let diskon_nilai: number | null = null;
  const d = r.diskon;
  if (d && typeof d === "object") {
    const t = (d as Record<string, unknown>).tipe;
    const n = angka((d as Record<string, unknown>).nilai);
    if ((t === "persen" || t === "nominal") && n !== null && n >= 1 && (t === "persen" ? n <= 100 : n <= harga)) {
      diskon_tipe = t;
      diskon_nilai = n;
    }
  }

  const varian: ProdukImpor["varian"] = [];
  const dipakai = new Set<string>();
  if (Array.isArray(r.varian)) {
    for (const v of r.varian.slice(0, MAKS_VARIAN)) {
      if (!v || typeof v !== "object") continue;
      const vn = teks((v as Record<string, unknown>).nama, 100);
      if (!vn || dipakai.has(vn.toLowerCase())) continue;
      dipakai.add(vn.toLowerCase());
      const vh = angka((v as Record<string, unknown>).harga);
      varian.push({ nama: vn, harga: vh !== null && vh >= 0 ? vh : null });
    }
  }

  return { item: { nama, kategori: teks(r.kategori, 50) || "Lainnya", harga, diskon_tipe, diskon_nilai, varian } };
}

export function bacaHasilAi(masuk: string): { items: ProdukImpor[]; galat: string[] } {
  let t = masuk.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const awal = t.search(/[[{]/);
  const akhir = Math.max(t.lastIndexOf("]"), t.lastIndexOf("}"));
  if (awal < 0 || akhir < awal) return { items: [], galat: ["Hasil tidak berisi JSON. Salin seluruh jawaban AI."] };
  t = t.slice(awal, akhir + 1);

  let data: unknown;
  try {
    data = JSON.parse(t);
  } catch {
    return { items: [], galat: ["JSON tidak valid. Minta AI mengulang dan balas hanya dengan JSON."] };
  }
  const daftar = Array.isArray(data) ? data : Array.isArray((data as { produk?: unknown })?.produk) ? (data as { produk: unknown[] }).produk : null;
  if (!daftar) return { items: [], galat: ["Format tidak dikenali: harus berupa array produk."] };

  const items: ProdukImpor[] = [];
  const galat: string[] = [];
  const nama = new Set<string>();
  daftar.forEach((raw, i) => {
    const h = bersihkanItem(raw);
    if (!h.item) return void galat.push(`Item ${i + 1} dilewati: ${h.galat}.`);
    const k = h.item.nama.toLowerCase();
    if (nama.has(k)) return void galat.push(`"${h.item.nama}" muncul dua kali, yang kedua dilewati.`);
    nama.add(k);
    items.push(h.item);
  });
  if (items.length > MAKS_IMPOR) {
    galat.push(`Maksimal ${MAKS_IMPOR} produk sekali tambah, sisanya diabaikan.`);
    items.length = MAKS_IMPOR;
  }
  return { items, galat };
}
