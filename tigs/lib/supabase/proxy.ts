import { createServerClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";
import { NextResponse, type NextRequest } from "next/server";
import { adalahSuperAdmin, bersihkanIzin, bolehAkses, rumahKaryawan } from "@/lib/akses";

// Segarkan sesi Supabase + jaga rute: /dashboard, /cetak-qr, dan /kasir butuh login, / (login) untuk tamu.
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

  if (!user && (pathname.startsWith("/dashboard") || pathname.startsWith("/cetak-qr") || pathname.startsWith("/kasir") || pathname.startsWith("/admin"))) return redirectTo("/");
  if (user && pathname === "/") return redirectTo("/dashboard");
  // Super admin: hanya email di SUPER_ADMIN_EMAILS (dicek ulang di tiap halaman /admin)
  if (user && pathname.startsWith("/admin") && !adalahSuperAdmin(user.email)) return redirectTo("/dashboard");

  // Karyawan: menu tanpa izin ditolak dan diarahkan ke menu pertama yang boleh dibuka.
  // Tanpa baris karyawan (pemilik) atau tabel belum ada → tidak dibatasi.
  if (user && (pathname.startsWith("/dashboard") || pathname.startsWith("/kasir") || pathname.startsWith("/cetak-qr"))) {
    const { data: kar, error } = await supabase.from("karyawan").select("izin").eq("user_id", user.id).maybeSingle();
    if (kar && !error) {
      const izin = bersihkanIzin(kar.izin);
      if (!bolehAkses(izin, pathname)) return redirectTo(rumahKaryawan(izin));
    }
  }
  return response;
}
