# PETA tigs

Satu baris per item. Perbarui setiap ada perubahan struktur.

## Zip terakhir
tigs-u052.zip

## Rute (app/)
- app/layout.tsx — layout root, font Geist, metadata (lang id), memasang <Notifikasi />
- app/page.tsx — halaman utama = login (dua kolom setinggi layar di desktop, statis; user yang sudah login diarahkan ke /usaha oleh proxy)
- app/tentang/page.tsx — landing page (publik): fitur (termasuk Masukan, banyak usaha, karyawan), pengalaman pelanggan, cara kerja, tawaran (biaya layanan per pesanan); tawaran memuat rincian biaya & aturan setoran; dibuka dari TombolKenali di halaman login dan di header /usaha
- app/dashboard/layout.tsx — shell dashboard (Suspense + ambilAkses): sidebar (desktop) + bar bawah (mobile), menu pengguna; nav hanya tampil jika menu yang boleh diakses > 1 (jika tidak, header saja)
- app/dashboard/page.tsx — halaman utama = Pesanan (Suspense + ambilPesanan → PapanPesanan)
- app/dashboard/produk/page.tsx — halaman Produk (menu)
- app/dashboard/produk/actions.ts — simpanProduk(id, ProdukMasuk) termasuk sinkron varian + bersihkan file yatim, aturTersedia, hapusProduk (hapus file gambar juga), aturTersediaBanyak, hapusBanyak, tambahProdukMassal (lewati nama yang sudah ada)
- app/dashboard/laporan/page.tsx — halaman Laporan, periode lewat ?hari=1|7|30
- app/dashboard/pengaturan/page.tsx — menu Pengaturan: Profil, Usaha & cabang, Karyawan, QR tempat, Setoran, Logout
- app/dashboard/pengaturan/profil/page.tsx — profil usaha/toko
- app/dashboard/akun/page.tsx — pemberitahuan "belum ada akses" untuk karyawan tanpa izin
- app/akun/actions.ts — simpanNama, ubahSandi (dipakai modal akun)
- app/dashboard/pengaturan/usaha/page.tsx — Usaha & cabang (khusus pemilik): daftar usaha, tambah, pakai, hapus
- app/dashboard/pengaturan/usaha/actions.ts — tambahUsaha (langsung dipakai), hapusUsaha (bukan yang terakhir, tanpa karyawan; hapus file gambar/logo)
- app/dashboard/pengaturan/karyawan/page.tsx — kelola karyawan (khusus pemilik): undang lewat email + izin menu, atur izin, keluarkan
- app/dashboard/pengaturan/karyawan/actions.ts — tambahKaryawan (email saja, user_id diisi saat login), simpanKaryawan (izin), hapusKaryawan (akun tidak dihapus)
- app/dashboard/pengaturan/qr/page.tsx — kelola tempat (nama + nomor, buat/hapus massal; gambar QR menyusul)
- app/pesan/[id]/page.tsx — halaman pesan PELANGGAN (publik, tanpa login): menu_meja(id) → Pemesanan; 404 jika tempat tidak ada
- app/pesan/[id]/actions.ts — kirimPesanan(mejaId, item, catatan) → rpc buat_pesanan (hasil: id, nomor, total, biaya_admin)
- app/cetak-qr/page.tsx (instant = false, sama seperti app/pesan/[id]) — halaman cetak QR (?ids=a,b,c atau semua), di luar layout dashboard agar bersih saat print
- app/dashboard/pengaturan/setoran/page.tsx — Setoran: total biaya admin yang harus disetor per periode (?hari=1|7|30) + tombol Atur biaya admin
- app/dashboard/pengaturan/setoran/actions.ts — simpanPenanggung('pelanggan'|'toko') → upsert setelan_admin; kirimSetoran(jumlah, path) → insert setoran_transfer (pemilik saja, satu kiriman menunggu per usaha)
- supabase/migrations/20261214140000_setoran_manual.sql — setoran_transfer, setelan_platform, bucket `bukti`, hitung_setoran/status_setoran, trigger tolak pesanan bila terkunci
- app/dashboard/pengaturan/actions.ts — tambahMeja (massal), hapusMeja (banyak id), hapusSemuaMeja, simpanUsaha (termasuk unggah/hapus logo)
- app/dashboard/actions.ts — server action keluar(), ubahStatus(id, status), pilihUsaha(id) (cookie usaha_aktif, hanya pemilik)
- app/usaha/page.tsx — daftar usaha setelah login (semua akun): tab "Usaha saya" + "Tempat kerja" (bila jadi karyawan), kartu tambah usaha
- app/usaha/actions.ts — masukUsaha(id): set cookie usaha_aktif lalu buka (milik → /dashboard, tempat kerja → menu pertama yang diizinkan)
- app/dashboard/masukan/page.tsx — kotak masuk masukan pelanggan (izin Pesanan); memuat awal di server lewat ambilMasukan
- app/dashboard/masukan/actions.ts — tandaiDibaca(id?) (tanpa id = semua) / hapusMasukan(id) (usaha aktif; RLS yang memutuskan)
- components/daftar-masukan.tsx — daftar masukan (bintang, saran, tempat, waktu), rata-rata, tandai dibaca, hapus; realtime + cek cadangan (client)
- components/masukan-pelanggan.tsx — tombol Masukan melayang (kiri bawah) + lembar beri nilai 1–5 & saran di halaman pelanggan; kirim lewat rpc kirim_masukan (client)
- components/bintang.tsx — Bintang (tampilan nilai) + PilihBintang (input nilai) (client)
- lib/masukan.ts — tipe Masukan, ambilMasukan(db, usahaId), waktuMasukan()
- supabase/migrations/20261214130000_masukan.sql — tabel masukan + RLS (chat_akses) + kirim_masukan (anon) + realtime; 20261214130100_hapus_chat.sql — hapus tabel/fungsi chat + jadwal pg_cron
- app/admin/layout.tsx — shell super admin (sidebar desktop, tab mobile); penjaga: bukan super admin → /dashboard
- app/admin/page.tsx — Ringkasan platform: total usaha/pengguna/karyawan/produk/pesanan aktif, angka periode (?hari=1|7|30, bawaan 7), grafik harian, 5 usaha teratas
- app/admin/usaha/page.tsx — daftar semua usaha + cari (?q=) + angka periode; tiap baris ke detail
- app/admin/usaha/[id]/page.tsx — detail satu usaha: profil, pemilik, karyawan, produk/meja, omzet & setoran per hari
- app/admin/pengguna/page.tsx — semua akun auth + peran (super admin|pemilik|karyawan|tanpa usaha) + cari (?q=)
- app/admin/setoran/page.tsx — Setoran (super admin): saklar kunci + toleransi, antrean bukti transfer (konfirmasi/tolak), tagihan & tahap tiap usaha
- app/admin/setoran/actions.ts — putuskanSetoran(id, setuju, catatan), simpanKunci(aktif, toleransi) (service role, wajibSuperAdmin di tiap aksi)
- app/globals.css — Tailwind + tema global + kelas .tema-tigs (aksen navy logo Tigs untuk login & landing) (light mode saja) + animasi pil notifikasi

## Library (lib/)
- lib/tagihan.ts — MIN_SETOR 50.000, BATAS_TAGIH 100.000, HARI_TEMPO 7 (sama dengan SQL hitung_setoran); ambilStatusSetoran(db, usahaId) (rpc status_setoran), ambilRiwayatTransfer
- lib/bukti.ts — unggahBukti(): perkecil (1800 px, WebP) + unggah ke bucket privat `bukti`/<usaha_id>/ (browser)
- lib/admin-setoran.ts — ambilSetoranAdmin(): pengaturan kunci, transfer + URL bertanda tangan bukti, tagihan per usaha (service role, wajibSuperAdmin)
- lib/akses.ts — IZIN (pesanan|produk|laporan), izinDariPath(), bolehAkses(), rumahKaryawan(), menuTampil() (murni, dipakai proxy/layout/klien)
- lib/meta-usaha.ts — metaUsaha(nama, logo) → judul & favicon tab dari usaha; ambilIdentitasUsaha() (usaha aktif, login) dan ambilMenuMeja(id) (halaman pelanggan). Dipakai generateMetadata di dashboard/layout (title template "%s · Nama usaha"), cetak-qr, pesan/[id]. Judul halaman dashboard tanpa " · Tigs"
- lib/akses-server.ts — ambilAkses(): klaim undangan karyawan, daftar usaha milik + ikut, usaha aktif (cookie `usaha_aktif`), izin mengikuti usaha aktif; tanpa usaha & tanpa undangan otomatis dibuatkan satu. SEMUA query data wajib difilter .eq("usaha_id", usahaId) dan insert wajib mengisi usaha_id
- lib/super-admin.ts — ambilSuperAdmin(), wajibSuperAdmin() (redirect jika bukan). Super admin = email di env SUPER_ADMIN_EMAILS (koma); cek murni adalahSuperAdmin() ada di lib/akses.ts (dipakai juga proxy)
- lib/admin-data.ts — data lintas usaha lewat service role (ambilRingkasanAdmin, ambilDaftarUsaha, ambilDetailUsaha, ambilPengguna); SETIAP fungsi memanggil wajibSuperAdmin() dulu
- lib/supabase/admin.ts — buatAdmin(): klien service role (server saja, env SUPABASE_SERVICE_ROLE_KEY)
- lib/pesanan.ts — tipe Pesanan/Status, rupiah(), jam(), ambilPesanan(db) (aktif + selesai/batal hari ini)
- lib/produk.ts — tipe Produk/Varian, urlGambar(), hargaSetelahDiskon(), labelDiskon()
- lib/impor-produk.ts — PROMPT_AI, bacaHasilAi(teks) (parse JSON toleran), bersihkanItem() (dipakai browser + server)
- lib/gambar.ts — unggahGambar(): perkecil (maks 1024 px, WebP) + unggah ke bucket `produk` (browser)
- lib/setoran.ts — BIAYA_ADMIN (1000, sama dengan SQL), ambilSetoran(db, hari), ambilPenanggung(db)
- lib/laporan.ts — PERIODE, ambilLaporan(db, hari): omzet, per hari, terlaris
- components/tema.tsx — pasang warna aksen logo di dashboard & cetak QR; kelas gaya bersama (.kartu .isian .lembar dll.) di app/globals.css
- components/merek.tsx — logo bercincin gradasi + nama usaha; merek Tigs (nama "Tigs" tanpa logo) memakai public/logo-mark.png
- components/warna-logo.ts — useAksen(logoUrl): palet sampai 3 warna dominan logo (canvas, cache localStorage "palet:"), digelapkan agar teks putih terbaca; bawaan slate. Jadi CSS var --aksen/--aksen2/--aksen3, gradien lewat kelas .aksen-bg di globals.css (client)
- lib/modal.ts — useKunciScroll() (kunci scroll halaman, aman iOS & modal bertumpuk) dan useTutupLuar() (tutup hanya jika tekan+lepas di luar; Esc tidak menutup). Semua modal wajib memakainya + kelas .modal-masuk (animasi kenyal) dan tanpa blur (client)
- lib/supabase/env.ts — baca env URL + key Supabase (satu-satunya tempat)
- lib/supabase/client.ts — klien Supabase untuk browser
- lib/supabase/server.ts — klien Supabase untuk server (cookies async)
- lib/supabase/proxy.ts — updateSession: segarkan sesi + redirect (tamu ke /, user login ke /dashboard, /admin hanya super admin) + penjaga karyawan (menu tanpa izin ditolak → menu pertama yang boleh)
- proxy.ts — entry proxy Next 16 (pengganti middleware), memanggil updateSession

## Komponen (components/)
- components/admin-nav.tsx — tab/daftar navigasi super admin (client)
- components/admin-setoran.tsx — BarisTransfer (lihat bukti, konfirmasi / tolak + alasan), PengaturanKunci (aktif + toleransi hari) (client)
- components/tagihan.tsx — kartu Setoran ke Tigs: belum disetor, tahap (hitung mundur/terlambat/toleransi), FormBayar, riwayat transfer
- components/form-bayar.tsx — form jumlah (min 50.000, maks tunggakan) + gambar bukti; unggah ke Storage lalu kirimSetoran (client)
- components/terkunci.tsx — layar pengganti dashboard saat SATU usaha terkunci (tagihan + form bayar, ganti usaha, keluar)
- components/admin-ui.tsx — potongan UI bersama halaman admin: PilihPeriode, KartuAngka, RingkasanPeriode, GrafikHarian, Galat (server)
- components/dash-nav.tsx — navigasi Pesanan/Masukan/Produk/Laporan/Pengaturan (client, lencana pesanan aktif + masukan belum dibaca dari pantau-masuk), difilter prop `tampil` (pemilik: semua; karyawan: sesuai izin); item `siap: false` tampil nonaktif "Segera"
- components/pantau-masuk.tsx — PantauMasuk (di layout dashboard): jumlah pesanan aktif & masukan belum dibaca (realtime; cek cadangan 20 dtk, 4 dtk bila realtime putus; juga saat fokus/online/tersambung ulang), bunyi + notif saat ada yang baru; useJumlahMasuk() → pesanan, masukan, versiPesanan (naik tiap perubahan), segarkanPesanan(), setPesanan(n) (client)
- components/modal-akun.tsx — modal Akun saya: nama + kata sandi (client)
- lib/bunyi.ts — bunyi("pesanan"|"masukan") via Web Audio + useBukaBunyi() (client)
- components/pilih-usaha.tsx — popover ganti usaha (client); components/usaha-aktif.tsx — pembungkus server, tampil hanya untuk pemilik dengan >1 usaha (sidebar + header)
- components/daftar-usaha.tsx — grid kartu usaha (klik = masuk) + kartu tambah usaha + cari, dipakai app/usaha (client)
- components/kelola-usaha.tsx — daftar usaha + tambah/pakai/hapus (client)
- components/karyawan.tsx — TambahKaryawan, DaftarKaryawan (atur izin, kata sandi baru, hapus) (client)
- components/papan-pesanan.tsx — papan pesanan: tab status, muat segar saat dibuka, realtime Supabase + cek cadangan + ikut versiPesanan dari pantau-masuk, ubah status (lencana nav diubah seketika) (client)
- components/kartu-pesanan.tsx — kartu satu pesanan: meja, item, catatan, total, tombol lanjut/batal (client)
- components/daftar-produk.tsx — daftar produk per kategori, cari, tersedia/habis, hapus; menu ⋯ (Pilih produk → hapus/tersedia/habis massal, Tambah dengan AI) (client)
- components/tambah-ai.tsx — modal tambah dengan AI: salin prompt, tempel hasil JSON, pratinjau, tambah massal (client)
- components/form-produk.tsx — modal (<dialog>) tambah/ubah produk: gambar+nama+harga + switch Tampil/Sembunyi; opsional tersembunyi: kategori, varian (tiap varian bisa gambar), diskon. Gambar diperkecil lalu diunggah langsung dari browser ke bucket `produk` (client)
- components/isi-laporan.tsx — ringkasan, grafik omzet harian, produk terlaris
- components/isi-setoran.tsx — ringkasan setoran: total, dibayar pelanggan vs ditanggung toko, per hari (server)
- components/atur-biaya-admin.tsx — tombol + modal pilih penanggung biaya admin (client)
- components/pengaturan.tsx — KelolaMeja (tempat: buat massal, pilih, hapus terpilih/semua; tiap baris ada preview QR + Lihat (jendela KartuQr) + Salin link + Cetak) (client)
- components/pemesanan.tsx — UI pelanggan: header tengah (logo, nama usaha, Tempat + Nomor; tidak fixed), latar putih, warna aksen = palet logo (gradien .aksen-bg), gambar produk bulat, tab sticky "Semua" + kategori di atas produk (hanya jika ada kategori bernama; tombol Menu melayang sudah dihapus); menu per kategori (gambar, diskon, varian lewat lembar pilih varian), keranjang per produk+varian, lembar pesanan, layar sukses (client)
- components/kartu-qr.tsx — kartu QR satu tempat: logo + nama usaha, QR dengan logo di tengah (koreksi level H), nama tempat, panduan "Cara memesan" 3 langkah (client; dipakai cetak-qr dan jendela Lihat)
- components/pantau-pesanan.tsx — pelanggan memantau pesanan: useRiwayatPesanan(mejaId) (id pesanan di localStorage "pesanan:<meja>", 2 hari), pil "Pesanan" kanan atas (fixed), modal daftar → detail (linimasa status, item, rincian); polling rpc lacak_pesanan tiap 6 dtk selama ada pesanan aktif; pesanan berstatus selesai → langsung menampilkan nota PNG saja (gambar + tombol unduh) (client)
- lib/nota.ts — buatNota(data): nota pesanan digambar di canvas jadi PNG (logo, gradasi palet logo, item, rincian); tanpa pustaka
- components/cetak-qr.tsx — halaman cetak: deretan KartuQr, tombol Cetak (client)
- components/notifikasi.tsx — pil notifikasi global (bawah, kecil, animasi kenyal). Pakai `notif.sukses/gagal/info("...")` dari komponen client mana pun, atau `<PesanHasil h={hasil} />` untuk hasil server action { ok, error }. Dipasang sekali di app/layout.tsx; gaya di app/globals.css (.pil-*). JANGAN pakai alert() atau teks hijau/merah inline untuk pemberitahuan.
- components/tombol-kenali.tsx — tombol "Kenali Tigs" → /tentang (pil lembut + panah bulat; prop ringkas untuk header), dipakai app/page.tsx & app/usaha/page.tsx (server)
- components/foto-orang.tsx — gambar orang transparan (bawaan 3:4, kartu 1:1) + latar setengah lingkaran lembut; dipakai hero app/tentang (server)
- public/orang/*.png — 8 ilustrasi /tentang (hero-cewe|cowo 3:4; pelanggan-1..3 & langkah-1..3 1:1); PNG transparan, nama berkas = lib/tentang.ts; ukuran & prompt di docs/gambar-orang.md
- docs/gambar-orang.md — spesifikasi, daftar berkas, dan prompt ChatGPT untuk semua gambar orang
- lib/tentang.ts — isi teks /tentang (fitur, pelanggan, langkah, biaya) + nama berkas gambar
- components/kepala-sub.tsx — judul + tautan kembali untuk subhalaman Pengaturan
- components/form-usaha.tsx — form profil usaha + unggah logo dengan pratinjau (client)
- components/pengguna.tsx — ambil data user untuk menu (server)
- components/menu-pengguna.tsx — menu popover: Akun saya (buka modal-akun), Super admin (hanya super admin), Keluar (client)
- components/login-form.tsx — form login/daftar modern aksen biru, light mode (client): tombol Google (signInWithOAuth), signInWithPassword, signUp (beralih Masuk/Daftar)
- app/auth/callback/route.ts — tujuan balik OAuth Google (PKCE): exchangeCodeForSession → /dashboard, gagal → /?galat=google

## PWA & ikon
- app/manifest.ts — manifest PWA (ikon, maskable, monochrome, pintasan Pesanan/Produk)
- public/sw.js — service worker: cache berkas statis saja + halaman offline; halaman & data selalu dari jaringan (naikkan VERSI bila ikon/offline.html berubah)
- public/offline.html — halaman saat tidak ada koneksi
- components/pwa.tsx — DaftarSw (di layout root, produksi saja) + TombolPasang (hanya di Pengaturan) + TawaranPasang (modal tiap 3 hari di dashboard, tidak untuk pelanggan) (client)
- lib/splash.ts — daftar layar pembuka iOS (public/splash)
- scripts/buat-ikon.py — membuat ulang semua ikon/splash/gambar bagikan dari public/logo.png + logo2.png
- public/favicon.ico, public/ikon/favicon-tigs.png — favicon Tigs bawaan (dipasang lewat metadata.icons di app/layout.tsx agar bisa ditimpa logo usaha); app/apple-icon.png, app/opengraph-image.png — ikon iOS/PWA & gambar bagikan (tetap Tigs)
- public/ikon/ — ikon manifest; public/logo-mark(-putih).png & logo-lengkap.png — logo transparan

## Database (supabase/)
- supabase/schema.sql — skema keadaan akhir (baca ini, bukan migrasi)
- supabase/migrations/20261211150800_init_profiles.sql — tabel profiles + RLS + trigger
- supabase/migrations/20261211160000_pesanan.sql — meja, pesanan, item_pesanan + RLS + realtime
- supabase/migrations/20261211170000_produk.sql — tabel produk + RLS
- supabase/migrations/20261211180000_usaha.sql — tabel usaha + RLS
- supabase/migrations/20261212080000_logo_usaha.sql — kolom usaha.logo_path + bucket Storage publik "logo" + policy per folder owner
- supabase/migrations/20261212120000_setoran.sql — tabel setelan_admin, pesanan.biaya_admin/admin_ditanggung (snapshot per pesanan), update pesanan dibatasi kolom status, fungsi biaya_admin_pesanan(), menu_meja + buat_pesanan diperbarui
- supabase/migrations/20261212110000_produk_lengkap.sql — produk.gambar_path/diskon_tipe/diskon_nilai, tabel varian_produk + RLS, bucket Storage publik "produk" + policy per folder owner
- supabase/migrations/20261212150000_menu_varian_diskon.sql — menu_meja kirim varian + diskon; buat_pesanan hitung harga varian & diskon di server, nama item "Produk (Varian)"
- supabase/migrations/20261212140000_menu_gambar.sql — menu_meja ikut mengirim gambar_path produk
- supabase/migrations/20261212130000_produk_tampil.sql — kolom produk.tampil (default true) + menu_meja & buat_pesanan hanya memakai produk tampil
- supabase/migrations/20261212100000_pesan_publik.sql — fungsi menu_meja(uuid) + buat_pesanan(uuid,jsonb,text), security definer, grant ke anon
- supabase/migrations/20261212180000_lacak_pesanan.sql — buat_pesanan ikut mengembalikan id; fungsi lacak_pesanan(uuid[]) (security definer, grant anon; 2 hari, maks 20 id)
- supabase/migrations/20261212200000_karyawan.sql — tabel karyawan + RLS, fungsi pemilik_karyawan()/pemilik_efektif()/siapkan_meja_kasir(), policy tambahan *_karyawan (meja, pesanan, item_pesanan, produk, varian_produk, usaha, storage produk), default owner_id produk/varian
- supabase/migrations/20261213090000_cabang.sql — banyak usaha per pemilik: usaha tidak unik per owner; usaha_id di meja/pesanan/produk/setelan_admin/karyawan (backfill ke usaha tertua); unik per usaha (meja, produk); setelan_admin pk usaha_id; menu_meja + buat_pesanan per usaha; usaha_karyawan(); siapkan_meja_kasir(p_usaha)
- supabase/migrations/20261214110000_chat_dibaca.sql — (chat sudah dihapus oleh 20261214130100_hapus_chat.sql)
- supabase/migrations/20261214120000_karyawan_email.sql — karyawan cukup email, banyak usaha per akun, klaim_karyawan(), policy karyawan dibuat ulang
- supabase/seed.sql — data contoh dev (pakai user auth pertama), jalankan manual di SQL Editor

### Tabel
- public.masukan — usaha_id, meja_id (null bila tempat dihapus), nilai 1-5, isi (opsional, maks 500), dibaca, dibuat; RLS lewat chat_akses(usaha_id) (select/update dibaca/delete); tulis lewat kirim_masukan() (anon)
- public.karyawan — owner_id, usaha_id, user_id (null = belum pernah masuk), email, nama, izin text[]; unik (usaha_id,email) & (usaha_id,user_id); RLS: pemilik usaha semua operasi, karyawan select barisnya sendiri
- public.profiles — id (= auth.users.id), nama, created_at, updated_at; RLS: user hanya akses barisnya sendiri; dibuat otomatis saat signup
- public.meja — owner_id, usaha_id, nama (unik per usaha); RLS: semua operasi hanya milik owner
- public.pesanan — owner_id, usaha_id, meja_id, nomor (identity), status (baru|diproses|siap|selesai|batal), catatan, total (rupiah, tanpa biaya admin), biaya_admin (rupiah yang disetor toko), admin_ditanggung; RLS: owner select+update; insert pelanggan hanya lewat fungsi buat_pesanan (harga & total dihitung di server)
- public.item_pesanan — pesanan_id, nama, harga, jumlah, catatan; RLS: select lewat pesanan milik owner
- public.produk — owner_id, usaha_id, nama (unik per usaha), kategori, harga (rupiah), tersedia, tampil (false = disembunyikan dari menu pelanggan), gambar_path, diskon_tipe (persen|nominal) + diskon_nilai; RLS: semua operasi hanya milik owner
- public.varian_produk — owner_id, produk_id (cascade), nama (unik per produk), harga (null = ikut produk), gambar_path, urutan; RLS: milik owner (produk_id harus milik owner juga)
- public.setelan_admin — usaha_id (pk), owner_id, ditanggung (pelanggan|toko); tanpa baris = pelanggan; RLS milik owner
- public.usaha — owner_id (BUKAN unik lagi; satu pemilik banyak usaha/cabang), nama, alamat, telepon, logo_path (file di bucket `logo`); RLS: semua operasi hanya milik owner

## Konfigurasi
- AGENTS.md — aturan bawaan Next.js untuk agen (dibuat otomatis oleh next dev)
- next.config.ts, tsconfig.json, eslint.config.mjs — bawaan
