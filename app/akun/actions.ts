"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type Hasil = { ok?: string; error?: string };

export async function simpanNama(_: Hasil, form: FormData): Promise<Hasil> {
  const nama = String(form.get("nama") ?? "").trim();
  if (!nama) return { error: "Isi nama." };
  const db = await createClient();
  const { data } = await db.auth.getUser();
  if (!data.user) return { error: "Sesi habis, masuk lagi." };
  const { error } = await db.from("profiles").upsert({ id: data.user.id, nama });
  if (error) return { error: error.message };
  refresh();
  return { ok: "Nama disimpan." };
}

export async function ubahSandi(_: Hasil, form: FormData): Promise<Hasil> {
  const sandi = String(form.get("sandi") ?? "");
  if (sandi.length < 8) return { error: "Kata sandi minimal 8 karakter." };
  if (sandi !== form.get("ulang")) return { error: "Ulangan kata sandi tidak sama." };
  const db = await createClient();
  const { error } = await db.auth.updateUser({ password: sandi });
  return error ? { error: error.message } : { ok: "Kata sandi diganti." };
}
