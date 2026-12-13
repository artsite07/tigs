// Akses karyawan: murni (tanpa server), dipakai proxy, layout, dan komponen klien.

export const IZIN = [
  { kunci: "pesanan", nama: "Pesanan", href: "/dashboard" },
  { kunci: "produk", nama: "Produk", href: "/dashboard/produk" },
  { kunci: "laporan", nama: "Laporan", href: "/dashboard/laporan" },
] as const;

export type Izin = (typeof IZIN)[number]["kunci"];

export const KUKI_USAHA = "usaha_aktif"; // usaha (cabang) yang sedang dipakai pemilik

export type UsahaRingkas = { id: string; nama: string };

export type UsahaIkut = UsahaRingkas & { pemilikId: string; izin: Izin[] };

// userId kosong = belum login. Satu akun bisa punya usaha sendiri (milik) sekaligus jadi karyawan di banyak usaha (ikut).
// usahaId = usaha yang sedang dibuka; karyawan/izin/pemilikId mengikuti usaha itu. usaha = milik + ikut.
export type Akses = {
  userId: string;
  pemilikId: string;
  usahaId: string;
  karyawan: boolean;
  izin: Izin[];
  usaha: UsahaRingkas[];
  milik: UsahaRingkas[];
  ikut: UsahaIkut[];
};

// Usaha yang dibuka: pilihan di cookie; bila tidak sah, usaha milik pertama, lalu usaha yang diikuti pertama.
export const idAktif = (milik: string[], ikut: string[], kuki?: string) =>
  kuki && (milik.includes(kuki) || ikut.includes(kuki)) ? kuki : (milik[0] ?? ikut[0] ?? "");

export function bersihkanIzin(x: unknown): Izin[] {
  const daftar = Array.isArray(x) ? x.map(String) : [];
  return IZIN.map((i) => i.kunci).filter((k) => daftar.includes(k));
}

// Izin yang dibutuhkan sebuah rute. "pemilik" = khusus pemilik, null = semua yang login.
export function izinDariPath(path: string): Izin | "pemilik" | null {
  if (path === "/dashboard" || path === "/dashboard/") return "pesanan";
  if (path.startsWith("/dashboard/masukan")) return "pesanan"; // masukan pelanggan ikut izin Pesanan
  if (path.startsWith("/dashboard/produk")) return "produk";
  if (path.startsWith("/dashboard/laporan")) return "laporan";
  if (path.startsWith("/dashboard/akun")) return null;
  return "pemilik"; // /dashboard/pengaturan, /cetak-qr, dan rute dashboard lain
}

export const bolehAkses = (izin: Izin[], path: string) => {
  const perlu = izinDariPath(path);
  return perlu === null || (perlu !== "pemilik" && izin.includes(perlu));
};

// Halaman awal karyawan: menu pertama yang boleh dibuka, atau halaman akun jika belum diberi akses.
export const rumahKaryawan = (izin: Izin[]) => IZIN.find((i) => izin.includes(i.kunci))?.href ?? "/dashboard/akun";

// Kunci menu navigasi yang tampil. Pemilik: Pesanan, Masukan, Produk, Laporan, Pengaturan.
// Masukan ikut izin Pesanan (karyawan yang menangani pesanan juga melihat masukan pelanggan).
export type KunciMenu = Izin | "pengaturan" | "masukan";
export const menuTampil = (a: Pick<Akses, "karyawan" | "izin">): KunciMenu[] =>
  a.karyawan ? a.izin.flatMap((i): KunciMenu[] => (i === "pesanan" ? ["pesanan", "masukan"] : [i])) : ["pesanan", "masukan", "produk", "laporan", "pengaturan"];

// Super admin = email yang tercantum di env SUPER_ADMIN_EMAILS (dipisah koma), mis. "saya@tigs.id,rekan@tigs.id".
// Tanpa env = tidak ada super admin. Tidak perlu migrasi database.
export function adalahSuperAdmin(email: string | null | undefined) {
  if (!email) return false;
  const daftar = (process.env.SUPER_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return daftar.includes(email.trim().toLowerCase());
}

