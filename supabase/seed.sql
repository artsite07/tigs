-- Data contoh untuk dev. Jalankan di SQL Editor Supabase (memakai user auth pertama).
do $$
declare
  u uuid := (select id from auth.users order by created_at limit 1);
  p uuid;
begin
  if u is null then raise exception 'Belum ada user. Buat user dulu di Authentication.'; end if;

  insert into public.meja (owner_id, nama)
  values (u, 'Meja 1'), (u, 'Meja 2'), (u, 'Meja 3'), (u, 'Meja 5')
  on conflict do nothing;

  insert into public.pesanan (owner_id, meja_id, status, catatan, total, created_at)
  values (u, (select id from public.meja where owner_id = u and nama = 'Meja 5'), 'baru', 'Tidak pedas ya', 58000, now() - interval '3 minutes')
  returning id into p;
  insert into public.item_pesanan (pesanan_id, nama, harga, jumlah, catatan) values
    (p, 'Nasi Goreng Spesial', 28000, 1, 'Tanpa cabai'),
    (p, 'Mie Goreng', 25000, 1, null),
    (p, 'Es Teh Manis', 5000, 1, null);

  insert into public.pesanan (owner_id, meja_id, status, total, created_at)
  values (u, (select id from public.meja where owner_id = u and nama = 'Meja 3'), 'baru', 34000, now() - interval '1 minute')
  returning id into p;
  insert into public.item_pesanan (pesanan_id, nama, harga, jumlah) values
    (p, 'Soto Ayam', 22000, 1), (p, 'Teh Tarik', 12000, 1);

  insert into public.pesanan (owner_id, meja_id, status, total, created_at)
  values (u, (select id from public.meja where owner_id = u and nama = 'Meja 2'), 'diproses', 80000, now() - interval '14 minutes')
  returning id into p;
  insert into public.item_pesanan (pesanan_id, nama, harga, jumlah) values
    (p, 'Ayam Bakar', 32000, 2), (p, 'Es Jeruk', 8000, 2);

  insert into public.pesanan (owner_id, meja_id, status, total, created_at)
  values (u, (select id from public.meja where owner_id = u and nama = 'Meja 1'), 'siap', 51000, now() - interval '22 minutes')
  returning id into p;
  insert into public.item_pesanan (pesanan_id, nama, harga, jumlah) values
    (p, 'Kopi Susu', 18000, 2), (p, 'Roti Bakar', 15000, 1);

  insert into public.pesanan (owner_id, meja_id, status, total, created_at)
  values (u, (select id from public.meja where owner_id = u and nama = 'Meja 2'), 'selesai', 56000, now() - interval '70 minutes')
  returning id into p;
  insert into public.item_pesanan (pesanan_id, nama, harga, jumlah) values
    (p, 'Nasi Goreng Spesial', 28000, 2);
end $$;
