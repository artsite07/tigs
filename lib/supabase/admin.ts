import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

// Klien admin (service role) HANYA untuk server: membuat/menghapus akun karyawan.
// Kunci dibaca dari SUPABASE_SERVICE_ROLE_KEY (tanpa NEXT_PUBLIC_, jangan pernah dikirim ke browser).
export function buatAdmin() {
  const kunci = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !kunci) return null;
  return createClient(SUPABASE_URL, kunci, { auth: { autoRefreshToken: false, persistSession: false } });
}
