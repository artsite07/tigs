import { createServerClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";
import { NextResponse, type NextRequest } from "next/server";
import { adalahSuperAdmin, bersihkanIzin, bolehAkses, idAktif, KUKI_USAHA, rumahKaryawan } from "@/lib/akses";

// Segarkan sesi Supabase + jaga rute: /dashboard dan /cetak-qr butuh login, /usaha dan /admin juga butuh login, / (login) untuk tamu.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    SUPABASE_URL!,
    SUPABASE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (items) => {
          items.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          items.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { pathname } = request.nextUrl;

  const redirectTo = (path: string) => {
    const res = NextResponse.redirect(new URL(path, request.url));
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (!user && (pathname.startsWith("/dashboard") || pathname.startsWith("/cetak-qr") || pathname.startsWith("/admin") || pathname.startsWith("/usaha"))) return redirectTo("/");
  if (user && pathname === "/") return redirectTo("/usaha"); // setelah login: daftar usaha dulu
  // Super admin: hanya email di SUPER_ADMIN_EMAILS (dicek ulang di tiap halaman /admin)
  if (user && pathname.startsWith("/admin") && !adalahSuperAdmin(user.email)) return redirectTo("/dashboard");

  // Sedang membuka usaha sebagai karyawan: menu tanpa izin ditolak dan diarahkan ke menu pertama yang boleh.
  // Membuka usaha milik sendiri (atau tabel belum ada) → tidak dibatasi.
  if (user && (pathname.startsWith("/dashboard") || pathname.startsWith("/cetak-qr"))) {
    const { data: kar } = await supabase.from("karyawan").select("izin,usaha_id").eq("user_id", user.id).order("created_at");
    if (kar?.length) {
      const { data: milik } = await supabase.from("usaha").select("id").eq("owner_id", user.id).order("created_at");
      const aktif = idAktif((milik ?? []).map((u) => u.id), kar.map((k) => k.usaha_id), request.cookies.get(KUKI_USAHA)?.value);
      const kerja = kar.find((k) => k.usaha_id === aktif);
      if (kerja) {
        const izin = bersihkanIzin(kerja.izin);
        if (!bolehAkses(izin, pathname)) return redirectTo(rumahKaryawan(izin));
      }
    }
  }
  return response;
}
