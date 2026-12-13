import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { adalahSuperAdmin } from "@/lib/akses";
import MenuPengguna from "./menu-pengguna";

export default async function Pengguna({ ringkas = false }: { ringkas?: boolean }) {
  await io(); // klien Supabase membaca Date.now() saat memeriksa sesi
  const db = await createClient();
  const [{ data: auth }, { data: profil }] = await Promise.all([
    db.auth.getUser(),
    db.from("profiles").select("nama").maybeSingle(),
  ]);
  const email = auth.user?.email ?? "";
  return <MenuPengguna nama={profil?.nama || email || "Pengguna"} email={email} ringkas={ringkas} superAdmin={adalahSuperAdmin(email)} />;
}
