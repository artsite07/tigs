-- Skema keadaan akhir. Perbarui bersama setiap migrasi baru.

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- profiles: 1 baris per user auth
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nama text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy profiles_select_own on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- buat profil otomatis saat user mendaftar
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nama)
  values (new.id, new.raw_user_meta_data ->> 'nama');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- pesanan dari QR meja (migrasi 20261211160000)
create table public.meja (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nama text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, nama)
);

create table public.pesanan (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meja_id uuid references public.meja (id) on delete set null,
  nomor bigint generated always as identity,
  status text not null default 'baru'
    check (status in ('baru', 'diproses', 'siap', 'selesai', 'batal')),
  catatan text,
  total integer not null default 0 check (total >= 0), -- rupiah
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index pesanan_owner_status_idx on public.pesanan (owner_id, status, created_at);

create table public.item_pesanan (
  id uuid primary key default gen_random_uuid(),
  pesanan_id uuid not null references public.pesanan (id) on delete cascade,
  nama text not null,
  harga integer not null check (harga >= 0), -- rupiah per satuan
  jumlah integer not null check (jumlah > 0),
  catatan text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index item_pesanan_pesanan_idx on public.item_pesanan (pesanan_id);

alter table public.meja enable row level security;
alter table public.pesanan enable row level security;
alter table public.item_pesanan enable row level security;

create policy meja_own on public.meja
  for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create policy pesanan_select_own on public.pesanan
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy pesanan_update_own on public.pesanan
  for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create policy item_pesanan_select_own on public.item_pesanan
  for select to authenticated
  using (exists (
    select 1 from public.pesanan p
    where p.id = pesanan_id and p.owner_id = (select auth.uid())
  ));

create trigger meja_set_updated_at before update on public.meja
  for each row execute function public.set_updated_at();
create trigger pesanan_set_updated_at before update on public.pesanan
  for each row execute function public.set_updated_at();
create trigger item_pesanan_set_updated_at before update on public.item_pesanan
  for each row execute function public.set_updated_at();

-- dashboard menerima pesanan baru secara langsung
alter publication supabase_realtime add table public.pesanan, public.item_pesanan;

-- menu / produk (migrasi 20261211170000)
create table public.produk (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nama text not null check (length(trim(nama)) > 0),
  kategori text not null default 'Lainnya',
  harga integer not null check (harga >= 0), -- rupiah
  tersedia boolean not null default true,
  tampil boolean not null default true, -- false = disembunyikan dari menu pelanggan (migrasi 20261212130000)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, nama)
);

alter table public.produk enable row level security;

create policy produk_own on public.produk
  for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create trigger produk_set_updated_at before update on public.produk
  for each row execute function public.set_updated_at();

-- produk lengkap (migrasi 20261212110000)
-- produk: + gambar_path (bucket "produk"), diskon_tipe ('persen'|'nominal') + diskon_nilai (keduanya null atau keduanya terisi)
-- varian_produk: id, owner_id, produk_id (cascade), nama (unik per produk), harga (null = ikut produk), gambar_path, urutan; RLS milik owner
-- bucket Storage publik "produk": maks 1 MB, png/jpeg/webp, tulis hanya di folder <auth.uid()>/

-- profil usaha/toko (migrasi 20261211180000)
create table public.usaha (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  nama text not null check (length(trim(nama)) > 0),
  telepon text,
  logo_path text, -- path di bucket Storage "logo": <owner_id>/logo-<waktu>.<ext>
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.usaha enable row level security;

create policy usaha_own on public.usaha
  for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create trigger usaha_set_updated_at before update on public.usaha
  for each row execute function public.set_updated_at();

-- logo usaha (migrasi 20261212080000): bucket publik "logo", maks 1 MB, png/jpeg/webp
-- policy storage.objects: select/insert/update/delete hanya untuk folder <auth.uid()>/

-- setoran (migrasi 20261212120000)
-- setelan_admin: owner_id (pk), ditanggung ('pelanggan'|'toko'); tidak ada baris = pelanggan; RLS milik owner
-- pesanan: + biaya_admin (rupiah yang harus disetor toko, 0 untuk pesanan lama), admin_ditanggung ('pelanggan'|'toko', null jika biaya_admin = 0)
-- pesanan: authenticated hanya boleh update kolom status (grant per kolom)
-- fungsi biaya_admin_pesanan() = 1000; menu_meja + buat_pesanan di bawah sudah memakainya

-- halaman pesan pelanggan (migrasi 20261212100000, diperbarui di 20261212120000)
-- Tabel tetap tertutup (RLS); fungsi berjalan sebagai pemilik tabel (security definer).

-- Biaya admin per pesanan (rupiah). Satu-satunya tempat angka ini di SQL; di TypeScript: BIAYA_ADMIN di lib/setoran.ts.
create or replace function public.biaya_admin_pesanan()
returns integer
language sql
immutable
set search_path = ''
as $$ select 1000 $$;

-- Menu untuk satu tempat: nama tempat, profil usaha, produk yang tersedia,
-- dan biaya admin yang dibayar pelanggan (0 kalau ditanggung toko).
-- Hasil null jika tempat tidak ada.
create or replace function public.menu_meja(p_meja uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'meja', m.nama,
    'usaha', (
      select jsonb_build_object('nama', u.nama, 'logo_path', u.logo_path)
      from public.usaha u where u.id = m.usaha_id
    ),
    'biaya_admin', case
      when coalesce((select s.ditanggung from public.setelan_admin s where s.usaha_id = m.usaha_id), 'pelanggan') = 'pelanggan'
      then public.biaya_admin_pesanan()
      else 0
    end,
    'produk', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', p.id, 'nama', p.nama, 'kategori', p.kategori, 'harga', p.harga, 'gambar_path', p.gambar_path,
          'diskon_tipe', p.diskon_tipe, 'diskon_nilai', p.diskon_nilai,
          'varian', coalesce((
            select jsonb_agg(
              jsonb_build_object('id', v.id, 'nama', v.nama, 'harga', v.harga, 'gambar_path', v.gambar_path)
              order by v.urutan, v.nama
            )
            from public.varian_produk v where v.produk_id = p.id
          ), '[]'::jsonb)
        )
        order by p.kategori, p.nama
      )
      from public.produk p
      where p.usaha_id = m.usaha_id and p.owner_id = m.owner_id and p.tersedia and p.tampil
    ), '[]'::jsonb)
  )
  from public.meja m
  where m.id = p_meja;
$$;

-- Buat pesanan. p_item = [{"produk_id": uuid, "varian_id": uuid?, "jumlah": int, "catatan": text?}, ...]
-- Nama, varian, diskon, dan harga diambil dari tabel produk (bukan dari klien); nama item = "Produk (Varian)", harga = harga satuan setelah diskon; total (tanpa biaya admin) dihitung di sini.
-- Biaya admin dicatat per pesanan beserta siapa penanggungnya saat itu.
-- Mengembalikan {"id": uuid, "nomor": bigint, "total": int, "biaya_admin": int}; biaya_admin = yang dibayar pelanggan.
create or replace function public.buat_pesanan(p_meja uuid, p_item jsonb, p_catatan text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
  v_usaha uuid;
  v_id uuid;
  v_nomor bigint;
  v_total integer := 0;
  v_admin integer := public.biaya_admin_pesanan();
  v_tanggung text;
  r jsonb;
  v_produk public.produk;
  v_varian public.varian_produk;
  v_varian_id uuid;
  v_nvarian integer;
  v_harga integer;
  v_nama text;
  v_jumlah integer;
begin
  select owner_id, usaha_id into v_owner, v_usaha from public.meja where id = p_meja;
  if v_owner is null then
    raise exception 'Tempat tidak ditemukan.';
  end if;

  if jsonb_typeof(p_item) is distinct from 'array'
     or jsonb_array_length(p_item) = 0
     or jsonb_array_length(p_item) > 50 then
    raise exception 'Pesanan kosong atau terlalu banyak item.';
  end if;

  v_tanggung := coalesce((select s.ditanggung from public.setelan_admin s where s.usaha_id = v_usaha), 'pelanggan');

  insert into public.pesanan (owner_id, usaha_id, meja_id, catatan, total, biaya_admin, admin_ditanggung)
  values (v_owner, v_usaha, p_meja, nullif(left(trim(coalesce(p_catatan, '')), 300), ''), 0, v_admin, v_tanggung)
  returning id, nomor into v_id, v_nomor;

  for r in select * from jsonb_array_elements(p_item) loop
    v_jumlah := (r ->> 'jumlah')::integer;
    if v_jumlah is null or v_jumlah < 1 or v_jumlah > 99 then
      raise exception 'Jumlah tidak valid.';
    end if;

    select * into v_produk
    from public.produk
    where id = (r ->> 'produk_id')::uuid and owner_id = v_owner and usaha_id = v_usaha and tersedia and tampil;
    if not found then
      raise exception 'Ada menu yang sudah habis atau tidak ada. Muat ulang halaman.';
    end if;

    v_varian_id := nullif(r ->> 'varian_id', '')::uuid;
    select count(*) into v_nvarian from public.varian_produk where produk_id = v_produk.id;
    v_harga := v_produk.harga;
    v_nama := v_produk.nama;
    if v_nvarian > 0 then
      if v_varian_id is null then
        raise exception 'Pilih varian untuk %.', v_produk.nama;
      end if;
      select * into v_varian from public.varian_produk where id = v_varian_id and produk_id = v_produk.id;
      if not found then
        raise exception 'Varian tidak ditemukan. Muat ulang halaman.';
      end if;
      v_harga := coalesce(v_varian.harga, v_produk.harga);
      v_nama := v_produk.nama || ' (' || v_varian.nama || ')';
    elsif v_varian_id is not null then
      raise exception 'Varian tidak ditemukan. Muat ulang halaman.';
    end if;

    if v_produk.diskon_tipe = 'persen' then
      v_harga := greatest(0, v_harga - round(v_harga * v_produk.diskon_nilai / 100.0)::integer);
    elsif v_produk.diskon_tipe = 'nominal' then
      v_harga := greatest(0, v_harga - v_produk.diskon_nilai);
    end if;

    insert into public.item_pesanan (pesanan_id, nama, harga, jumlah, catatan)
    values (v_id, v_nama, v_harga, v_jumlah, nullif(left(trim(coalesce(r ->> 'catatan', '')), 200), ''));

    v_total := v_total + v_harga * v_jumlah;
  end loop;

  update public.pesanan set total = v_total where id = v_id;
  return jsonb_build_object(
    'id', v_id,
    'nomor', v_nomor,
    'total', v_total,
    'biaya_admin', case when v_tanggung = 'pelanggan' then v_admin else 0 end
  );
end $$;

revoke all on function public.menu_meja(uuid) from public;
revoke all on function public.buat_pesanan(uuid, jsonb, text) from public;
grant execute on function public.menu_meja(uuid) to anon, authenticated;
grant execute on function public.buat_pesanan(uuid, jsonb, text) to anon, authenticated;

-- Pantau pesanan oleh pelanggan (tanpa login). Hanya pesanan yang id-nya dipegang browser pelanggan
-- (disimpan setelah buat_pesanan) dan dibuat dalam 2 hari terakhir; maksimal 20 id sekali panggil.
-- Mengembalikan array pesanan terbaru dulu: id, nomor, status, catatan, total, biaya_admin (yang dibayar pelanggan),
-- dibuat, diubah, meja (nama), item [{nama, harga, jumlah, catatan}].
create or replace function public.lacak_pesanan(p_ids uuid[])
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(x.j order by x.dibuat desc), '[]'::jsonb)
  from (
    select
      p.created_at as dibuat,
      jsonb_build_object(
        'id', p.id,
        'nomor', p.nomor,
        'status', p.status,
        'catatan', p.catatan,
        'total', p.total,
        'biaya_admin', case when p.admin_ditanggung = 'pelanggan' then p.biaya_admin else 0 end,
        'dibuat', p.created_at,
        'diubah', p.updated_at,
        'meja', (select m.nama from public.meja m where m.id = p.meja_id),
        'item', coalesce((
          select jsonb_agg(
            jsonb_build_object('nama', i.nama, 'harga', i.harga, 'jumlah', i.jumlah, 'catatan', i.catatan)
            order by i.created_at, i.nama
          )
          from public.item_pesanan i where i.pesanan_id = p.id
        ), '[]'::jsonb)
      ) as j
    from public.pesanan p
    where p.id = any (p_ids[1:20])
      and p.created_at > now() - interval '2 days'
  ) x;
$$;

revoke all on function public.lacak_pesanan(uuid[]) from public;
grant execute on function public.lacak_pesanan(uuid[]) to anon, authenticated;

-- karyawan (migrasi 20261212200000)
-- karyawan: id, owner_id, user_id (unik, akun auth karyawan), email, nama, izin text[] (pesanan|produk|laporan); RLS: pemilik semua operasi, karyawan hanya select barisnya sendiri
-- fungsi pemilik_karyawan(variadic izin) → owner_id jika pemanggil karyawan berizin; pemilik_efektif() → default owner_id produk & varian_produk
-- policy tambahan *_karyawan di meja (select), pesanan (select/update), item_pesanan (select), produk & varian_produk (semua), usaha (select), storage bucket produk
-- (fitur Kasir dihapus dari aplikasi; fungsi siapkan_meja_kasir() tidak lagi dipakai dan boleh di-drop). Isi lengkap: supabase/migrations/20261212200000_karyawan.sql

-- banyak usaha / cabang (migrasi 20261213090000)
-- usaha: tidak lagi unik per owner_id; satu pemilik boleh punya banyak baris (cabang)
-- meja, pesanan, produk, setelan_admin, karyawan: + usaha_id (not null, fk usaha on delete cascade); varian_produk ikut produk
-- unik per usaha: meja (usaha_id, nama), produk (usaha_id, nama); setelan_admin primary key = usaha_id
-- menu_meja + buat_pesanan (di atas) sudah memakai usaha_id dari tempat; fungsi usaha_karyawan(variadic izin) → usaha_id karyawan
-- siapkan_meja_kasir(p_usaha uuid) menggantikan siapkan_meja_kasir()

-- masukan pelanggan (migrasi 20261214130000; menggantikan chat, tabel chat dihapus di 20261214130100)
-- masukan: id (bigint identity), usaha_id, meja_id (null bila tempat dihapus), nilai 1-5, isi (opsional, maks 500), dibaca, dibuat; RLS: select/update(dibaca)/delete lewat chat_akses(usaha_id) (pemilik / karyawan berizin pesanan; fungsi ini dipertahankan)
-- fungsi kirim_masukan(p_meja, p_nilai, p_isi) → id (anon; batas 5/menit per tempat); realtime aktif untuk masukan

-- karyawan lewat email (migrasi 20261214120000); menggantikan aturan karyawan di atas
-- karyawan: user_id boleh null sampai pemilik email masuk; unik (usaha_id, email) dan (usaha_id, user_id); satu akun boleh di banyak usaha
-- fungsi klaim_karyawan() (hanya email terkonfirmasi), karyawan_di(usaha, izin...), anggota_usaha(usaha), pemilik_usaha(usaha), karyawan_folder(folder)
-- trigger produk_isi_pemilik / varian_isi_pemilik mengisi owner_id dari usaha/produk; pemilik_efektif() = auth.uid()
-- policy *_karyawan dibuat ulang per usaha; pemilik_karyawan(), usaha_karyawan(), siapkan_meja_kasir() dihapus

-- setoran manual (migrasi 20261214140000)
-- setoran_transfer: id, usaha_id, jumlah (>= 50000), bukti_path (bucket privat `bukti`, folder <usaha_id>/), status (menunggu|terkonfirmasi|ditolak), catatan, diputuskan_at; RLS: pemilik select + insert (status menunggu); konfirmasi/tolak lewat service role
-- setelan_platform: satu baris (id = true): kunci_aktif (false = masa pemantauan, tidak ada yang dikunci), toleransi_hari (bawaan 3); tanpa policy
-- hitung_setoran(usaha) → jsonb {terutang, tahap aman|hitung|terlambat|kunci, sisa_hari, jatuh_tempo, batas, menunggu, kunci_aktif, terkunci} (service role); status_setoran(usaha) = versi untuk pemilik/karyawan
-- terutang = biaya admin pesanan tak batal - setoran terkonfirmasi; hitung mundur 7 hari mulai saat tunggakan >= 100.000; terkunci = kunci_aktif + lewat toleransi + tak ada bukti menunggu
-- trigger pesanan_tolak_terkunci: pesanan baru ditolak untuk usaha terkunci
