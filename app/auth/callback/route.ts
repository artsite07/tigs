import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Tujuan balik login Google (PKCE): tukar ?code dengan sesi, lalu ke /usaha (daftar usaha).
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (code) {
    const db = await createClient();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/usaha`);
  }
  return NextResponse.redirect(`${origin}/?galat=google`);
}
