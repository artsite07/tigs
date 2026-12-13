-- Setoran manual: toko transfer + unggah bukti, super admin konfirmasi, kunci otomatis PER USAHA.
-- Angka di bawah harus sama dengan lib/tagihan.ts: minimal setor 50.000, hitung mundur mulai 100.000, tempo 7 hari.

-- Setelan platform (satu baris). Tanpa policy = hanya service role & fungsi security definer.
create table if not exists public.setelan_platform (
  id boolean primary key default true check (id),
  kunci_aktif boolean not null default false, -- false = masa pemantauan, tidak ada usaha yang dikunci
  toleransi_hari integer not null default 3 check (toleransi_hari between 0 and 60)
);
insert into public.setelan_platform default values on conflict do nothing;
alter table public.setelan_platform enable row level security;

create table public.setoran_transfer (
  id uuid primary key default gen_random_uuid(),
  usaha_id uuid not null references public.usaha (id) on delete cascade,
  jumlah integer not null check (jumlah >= 50000),
  bukti_path text not null,
  status text not null default 'menunggu' check (status in ('menunggu', 'terkonfirmasi', 'ditolak')),
  catatan text,
  diputuskan_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index setoran_transfer_usaha_idx on public.setoran_transfer (usaha_id, created_at desc);
alter table public.setoran_transfer enable row level security;

-- Pemilik usaha: lihat riwayat + kirim setoran baru (hanya status menunggu). Konfirmasi/tolak lewat service role.
create policy setoran_transfer_select on public.setoran_transfer
  for select to authenticated
  using (exists (select 1 from public.usaha u where u.id = usaha_id and u.owner_id = (select auth.uid())));
create policy setoran_transfer_insert on public.setoran_transfer
  for insert to authenticated
  with check (
    status = 'menunggu' and catatan is null and diputuskan_at is null
    and bukti_path like usaha_id::text || '/%'
    and exists (select 1 from public.usaha u where u.id = usaha_id and u.owner_id = (select auth.uid()))
  );
create trigger setoran_transfer_set_updated_at before update on public.setoran_transfer
  for each row execute function public.set_updated_at();

-- Bukti transfer: bucket privat, folder <usaha_id>/, maks 2 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bukti', 'bukti', false, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;
create policy bukti_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'bukti' and exists (
    select 1 from public.usaha u where u.id::text = (storage.foldername(name))[1] and u.owner_id = (select auth.uid())));
create policy bukti_select on storage.objects
  for select to authenticated
  using (bucket_id = 'bukti' and exists (
    select 1 from public.usaha u where u.id::text = (storage.foldername(name))[1] and u.owner_id = (select auth.uid())));

-- Hitung tagihan satu usaha. Terutang = biaya admin pesanan tak batal - setoran terkonfirmasi.
-- Hitung mundur 7 hari mulai saat pesanan yang membuat tunggakan mencapai 100.000 (setoran menutup biaya terlama dulu).
-- tahap: aman | hitung (belum jatuh tempo) | terlambat (dalam toleransi) | kunci (toleransi habis).
-- Terkunci hanya bila kunci_aktif, tahap kunci, dan tidak ada setoran yang menunggu diperiksa.
create or replace function public.hitung_setoran(p_usaha uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_total bigint; v_bayar bigint; v_hutang bigint;
  v_mulai timestamptz; v_tempo timestamptz; v_batas timestamptz;
  v_tol integer := 3; v_aktif boolean := false; v_tunggu boolean; v_tahap text; v_sisa integer;
begin
  select coalesce(sum(biaya_admin), 0) into v_total from public.pesanan
    where usaha_id = p_usaha and status <> 'batal' and biaya_admin > 0;
  select coalesce(sum(jumlah), 0) into v_bayar from public.setoran_transfer
    where usaha_id = p_usaha and status = 'terkonfirmasi';
  v_hutang := greatest(v_total - v_bayar, 0);
  if v_hutang >= 100000 then
    select min(created_at) into v_mulai from (
      select created_at, sum(biaya_admin) over (order by created_at, id) as kum
      from public.pesanan where usaha_id = p_usaha and status <> 'batal' and biaya_admin > 0
    ) x where kum >= v_bayar + 100000;
  end if;
  select kunci_aktif, toleransi_hari into v_aktif, v_tol from public.setelan_platform where id;
  v_tempo := v_mulai + interval '7 days';
  v_batas := v_tempo + make_interval(days => coalesce(v_tol, 3));
  v_tahap := case when v_mulai is null then 'aman' when now() < v_tempo then 'hitung'
                  when now() < v_batas then 'terlambat' else 'kunci' end;
  v_sisa := case v_tahap
    when 'hitung' then ceil(extract(epoch from v_tempo - now()) / 86400)::integer
    when 'terlambat' then ceil(extract(epoch from v_batas - now()) / 86400)::integer end;
  v_tunggu := exists (select 1 from public.setoran_transfer where usaha_id = p_usaha and status = 'menunggu');
  return jsonb_build_object(
    'terutang', v_hutang, 'tahap', v_tahap, 'sisa_hari', v_sisa, 'jatuh_tempo', v_tempo, 'batas', v_batas,
    'menunggu', v_tunggu, 'kunci_aktif', coalesce(v_aktif, false),
    'terkunci', coalesce(v_aktif, false) and v_tahap = 'kunci' and not v_tunggu);
end $$;
revoke all on function public.hitung_setoran(uuid) from public, anon, authenticated;
grant execute on function public.hitung_setoran(uuid) to service_role;

-- Untuk aplikasi: hanya pemilik atau karyawan usaha itu (service role bebas).
create or replace function public.status_setoran(p_usaha uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is not null
    and not exists (select 1 from public.usaha u where u.id = p_usaha and u.owner_id = auth.uid())
    and not exists (select 1 from public.karyawan k where k.usaha_id = p_usaha and k.user_id = auth.uid())
  then return null; end if;
  return public.hitung_setoran(p_usaha);
end $$;
revoke all on function public.status_setoran(uuid) from public, anon;
grant execute on function public.status_setoran(uuid) to authenticated, service_role;

-- Usaha terkunci tidak menerima pesanan baru dari pelanggan.
create or replace function public.tolak_pesanan_terkunci()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (public.hitung_setoran(new.usaha_id) ->> 'terkunci')::boolean then
    raise exception 'Usaha ini sedang tidak menerima pesanan.';
  end if;
  return new;
end $$;
revoke all on function public.tolak_pesanan_terkunci() from public, anon, authenticated;
create trigger pesanan_tolak_terkunci before insert on public.pesanan
  for each row execute function public.tolak_pesanan_terkunci();
