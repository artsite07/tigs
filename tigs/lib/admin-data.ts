import type { SupabaseClient } from "@supabase/supabase-js";
import { buatAdmin } from "@/lib/supabase/admin";
import { adalahSuperAdmin } from "@/lib/akses";
import { wajibSuperAdmin } from "@/lib/super-admin";

// Data lintas usaha untuk halaman super admin. Memakai klien service role (melewati RLS),
// jadi SETIAP fungsi di sini wajib memanggil wajibSuperAdmin() lebih dulu.

const WIB = 7 * 3600e3;
const HARI = 86400e3;
const tanggal = (ms: number) => new Date(ms + WIB).toISOString().slice(0, 10);
const awalPeriode = (kini: number, hari: number) =>
  new Date(`${tanggal(kini - (hari - 1) * HARI)}T00:00:00+07:00`).toISOString();

async function klien(): Promise<SupabaseClient> {
  await wajibSuperAdmin();
  const db = buatAdmin();
  if (!db) throw new Error("SUPABASE_SERVICE_ROLE_KEY belum diatur di environment server.");
  return db;
}

// Supabase membatasi baris per permintaan, jadi diambil bertahap sampai kosong
async function semua<T>(
  ambil: (dari: number, sampai: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const hasil: T[] = [];
  for (;;) {
    const { data, error } = await ambil(hasil.length, hasil.length + 999);
    if (error) throw new Error(error.message);
    if (!data?.length) break;
    hasil.push(...data);
    if (data.length < 1000) break;
  }
  return hasil;
}

// Hitung baris; saring opsional: kolom = nilai, atau kolom termasuk daftar nilai
async function hitung(db: SupabaseClient, tabel: string, saring?: [string, string | string[]]) {
  const q = db.from(tabel).select("id", { count: "exact", head: true });
  const [kolom, nilai] = saring ?? [];
  const { count, error } = await (kolom ? (Array.isArray(nilai) ? q.in(kolom, nilai) : q.eq(kolom, nilai!)) : q);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export type UsahaAdmin = {
  id: string;
  owner_id: string;
  nama: string;
  alamat: string | null;
  telepon: string | null;
  logo: string | null;
  created_at: string;
  pemilik: string; // email pemilik
};

type Pengguna = { id: string; email: string; nama: string; dibuat: string; masukTerakhir: string | null };

// Semua akun auth (dengan nama dari profiles)
async function semuaPengguna(db: SupabaseClient): Promise<Pengguna[]> {
  const akun: { id: string; email: string; dibuat: string; masukTerakhir: string | null }[] = [];
  for (let halaman = 1; ; halaman++) {
    const { data, error } = await db.auth.admin.listUsers({ page: halaman, perPage: 1000 });
    if (error) throw new Error(error.message);
    akun.push(
      ...data.users.map((u) => ({ id: u.id, email: u.email ?? "(tanpa email)", dibuat: u.created_at, masukTerakhir: u.last_sign_in_at ?? null })),
    );
    if (data.users.length < 1000) break;
  }
  const profil = await semua<{ id: string; nama: string | null }>((a, b) =>
    db.from("profiles").select("id,nama").order("id").range(a, b),
  );
  const nama = new Map(profil.map((p) => [p.id, p.nama ?? ""]));
  return akun.map((a) => ({ ...a, nama: nama.get(a.id) ?? "" }));
}

async function semuaUsaha(db: SupabaseClient): Promise<UsahaAdmin[]> {
  const [baris, pengguna] = await Promise.all([
    semua<{ id: string; owner_id: string; nama: string; alamat: string | null; telepon: string | null; logo_path: string | null; created_at: string }>((a, b) =>
      db.from("usaha").select("id,owner_id,nama,alamat,telepon,logo_path,created_at").order("created_at").order("id").range(a, b),
    ),
    semuaPengguna(db),
  ]);
  const email = new Map(pengguna.map((p) => [p.id, p.email]));
  return baris.map((u) => ({
    id: u.id,
    owner_id: u.owner_id,
    nama: u.nama,
    alamat: u.alamat,
    telepon: u.telepon,
    logo: u.logo_path ? db.storage.from("logo").getPublicUrl(u.logo_path).data.publicUrl : null,
    created_at: u.created_at,
    pemilik: email.get(u.owner_id) ?? "(akun dihapus)",
  }));
}

type BarisPesanan = { usaha_id: string; status: string; total: number; biaya_admin: number; created_at: string };

async function pesananPeriode(db: SupabaseClient, hari: number, kini: number, usahaId?: string) {
  const awal = awalPeriode(kini, hari);
  return semua<BarisPesanan>((a, b) => {
    let q = db.from("pesanan").select("usaha_id,status,total,biaya_admin,created_at").gte("created_at", awal);
    if (usahaId) q = q.eq("usaha_id", usahaId);
    return q.order("created_at").order("id").range(a, b);
  });
}

export type Angka = { pesanan: number; selesai: number; batal: number; omzet: number; setoran: number };
const kosong = (): Angka => ({ pesanan: 0, selesai: 0, batal: 0, omzet: 0, setoran: 0 });

// pesanan & setoran = tidak batal; omzet = hanya selesai (sama dengan halaman Laporan dan Setoran pemilik)
function tambah(a: Angka, p: BarisPesanan) {
  if (p.status === "batal") {
    a.batal++;
    return;
  }
  a.pesanan++;
  a.setoran += p.biaya_admin;
  if (p.status === "selesai") {
    a.selesai++;
    a.omzet += p.total;
  }
}

function perHariKosong(kini: number, hari: number) {
  const m = new Map<string, Angka>();
  for (let i = hari - 1; i >= 0; i--) m.set(tanggal(kini - i * HARI), kosong());
  return m;
}

export async function ambilRingkasanAdmin(hari: number) {
  const db = await klien();
  const kini = Date.now();
  const [pesanan, usaha, pengguna, jumlahKaryawan, jumlahProduk, jumlahAktif, jumlahPesananSemua] = await Promise.all([
    pesananPeriode(db, hari, kini),
    semuaUsaha(db),
    semuaPengguna(db),
    hitung(db, "karyawan"),
    hitung(db, "produk"),
    hitung(db, "pesanan", ["status", ["baru", "diproses", "siap"]]),
    hitung(db, "pesanan"),
  ]);

  const total = kosong();
  const perHari = perHariKosong(kini, hari);
  const perUsaha = new Map<string, Angka>();
  for (const p of pesanan) {
    tambah(total, p);
    const t = tanggal(Date.parse(p.created_at));
    if (!perHari.has(t)) perHari.set(t, kosong());
    tambah(perHari.get(t)!, p);
    if (!perUsaha.has(p.usaha_id)) perUsaha.set(p.usaha_id, kosong());
    tambah(perUsaha.get(p.usaha_id)!, p);
  }

  const papan = usaha
    .map((u) => ({ usaha: u, angka: perUsaha.get(u.id) ?? kosong() }))
    .sort((x, y) => y.angka.omzet - x.angka.omzet || y.angka.pesanan - x.angka.pesanan)
    .slice(0, 5);

  const pemilik = new Set(usaha.map((u) => u.owner_id)).size;
  const sebulanLalu = Date.now() - 30 * HARI;
  return {
    total,
    perHari: [...perHari],
    papan,
    usaha: usaha.length,
    pemilik,
    karyawan: jumlahKaryawan,
    pengguna: pengguna.length,
    penggunaBaru: pengguna.filter((p) => Date.parse(p.dibuat) >= sebulanLalu).length,
    produk: jumlahProduk,
    aktif: jumlahAktif,
    pesananSemua: jumlahPesananSemua,
  };
}

export async function ambilDaftarUsaha(hari: number) {
  const db = await klien();
  const kini = Date.now();
  const [pesanan, usaha, karyawan] = await Promise.all([
    pesananPeriode(db, hari, kini),
    semuaUsaha(db),
    semua<{ usaha_id: string }>((a, b) => db.from("karyawan").select("usaha_id").order("id").range(a, b)),
  ]);
  const perUsaha = new Map<string, Angka>();
  for (const p of pesanan) {
    if (!perUsaha.has(p.usaha_id)) perUsaha.set(p.usaha_id, kosong());
    tambah(perUsaha.get(p.usaha_id)!, p);
  }
  const jmlKaryawan = new Map<string, number>();
  for (const k of karyawan) jmlKaryawan.set(k.usaha_id, (jmlKaryawan.get(k.usaha_id) ?? 0) + 1);
  return usaha.map((u) => ({ usaha: u, angka: perUsaha.get(u.id) ?? kosong(), karyawan: jmlKaryawan.get(u.id) ?? 0 }));
}

export async function ambilDetailUsaha(id: string, hari: number) {
  const db = await klien();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const kini = Date.now();
  const { data: u, error } = await db
    .from("usaha")
    .select("id,owner_id,nama,alamat,telepon,logo_path,created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!u) return null;

  const [pesanan, pemilik, karyawan, jmlProduk, jmlMeja, penanggung, terakhir] = await Promise.all([
    pesananPeriode(db, hari, kini, id),
    db.auth.admin.getUserById(u.owner_id),
    semua<{ email: string; nama: string | null; izin: string[] | null }>((a, b) =>
      db.from("karyawan").select("email,nama,izin").eq("usaha_id", id).order("created_at").range(a, b),
    ),
    hitung(db, "produk", ["usaha_id", id]),
    hitung(db, "meja", ["usaha_id", id]),
    db.from("setelan_admin").select("ditanggung").eq("usaha_id", id).maybeSingle(),
    db.from("pesanan").select("created_at").eq("usaha_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  const total = kosong();
  const perHari = perHariKosong(kini, hari);
  for (const p of pesanan) {
    tambah(total, p);
    const t = tanggal(Date.parse(p.created_at));
    if (!perHari.has(t)) perHari.set(t, kosong());
    tambah(perHari.get(t)!, p);
  }

  const emailPemilik = pemilik.data.user?.email ?? "(akun dihapus)";
  return {
    usaha: {
      id: u.id as string,
      nama: u.nama as string,
      alamat: u.alamat as string | null,
      telepon: u.telepon as string | null,
      created_at: u.created_at as string,
      logo: u.logo_path ? db.storage.from("logo").getPublicUrl(u.logo_path as string).data.publicUrl : null,
      pemilik: emailPemilik,
    },
    total,
    perHari: [...perHari],
    karyawan: karyawan.map((k) => ({ email: k.email, nama: k.nama ?? "", izin: k.izin ?? [] })),
    produk: jmlProduk,
    meja: jmlMeja,
    ditanggung: ((penanggung.data?.ditanggung as string | undefined) ?? "pelanggan") as "pelanggan" | "toko",
    pesananTerakhir: (terakhir.data?.created_at as string | undefined) ?? null,
  };
}

export type PenggunaAdmin = Pengguna & { peran: "super admin" | "pemilik" | "karyawan" | "tanpa usaha"; usaha: string[] };

export async function ambilPengguna(): Promise<PenggunaAdmin[]> {
  const db = await klien();
  const [pengguna, usaha, karyawan] = await Promise.all([
    semuaPengguna(db),
    semua<{ id: string; owner_id: string; nama: string }>((a, b) => db.from("usaha").select("id,owner_id,nama").order("created_at").order("id").range(a, b)),
    semua<{ user_id: string; usaha_id: string }>((a, b) => db.from("karyawan").select("user_id,usaha_id").order("id").range(a, b)),
  ]);
  const namaUsaha = new Map(usaha.map((u) => [u.id, u.nama]));
  const milik = new Map<string, string[]>();
  for (const u of usaha) milik.set(u.owner_id, [...(milik.get(u.owner_id) ?? []), u.nama]);
  const kerja = new Map(karyawan.map((k) => [k.user_id, namaUsaha.get(k.usaha_id) ?? "-"]));

  return pengguna
    .map((p): PenggunaAdmin => {
      if (kerja.has(p.id)) return { ...p, peran: "karyawan", usaha: [kerja.get(p.id)!] };
      const m = milik.get(p.id) ?? [];
      const peran = adalahSuperAdmin(p.email) ? "super admin" : m.length ? "pemilik" : "tanpa usaha";
      return { ...p, peran, usaha: m };
    })
    .sort((a, b) => Date.parse(b.dibuat) - Date.parse(a.dibuat));
}
