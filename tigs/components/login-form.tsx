"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { notif } from "@/components/notifikasi";
import { createClient } from "@/lib/supabase/client";

const input = "isian w-full";
const label = "mb-1.5 block text-sm font-medium text-slate-700";

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".3" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export default function LoginForm() {
  const router = useRouter();
  const [daftar, setDaftar] = useState(false);
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [ulang, setUlang] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("galat") === "google") {
      notif.gagal("Masuk dengan Google gagal. Coba lagi.");
      window.history.replaceState(null, "", "/");
    }
  }, []);

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    const db = createClient();
    if (daftar) {
      if (sandi.length < 6) return notif.gagal("Kata sandi minimal 6 karakter.");
      if (sandi !== ulang) return notif.gagal("Konfirmasi kata sandi tidak sama.");
      setLoading(true);
      const { data, error } = await db.auth.signUp({
        email: email.trim(),
        password: sandi,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) {
        notif.gagal(
          error.message.includes("already registered")
            ? "Email ini sudah terdaftar. Silakan masuk."
            : error.message,
        );
        setLoading(false);
        return;
      }
      // Email sudah terdaftar (Supabase menyamarkan): identities kosong.
      if (data.user && data.user.identities?.length === 0) {
        notif.gagal("Email ini sudah terdaftar. Silakan masuk.");
        setLoading(false);
        return;
      }
      if (!data.session) {
        notif.info("Pendaftaran berhasil. Cek email Anda untuk konfirmasi.");
        setDaftar(false);
        setSandi("");
        setUlang("");
        setLoading(false);
        return;
      }
      notif.sukses("Akun dibuat");
      router.replace("/dashboard");
      router.refresh();
      return;
    }

    setLoading(true);
    const { error } = await db.auth.signInWithPassword({
      email: email.trim(),
      password: sandi,
    });
    if (error) {
      notif.gagal(
        error.message === "Invalid login credentials"
          ? "Email atau kata sandi salah."
          : error.message === "Email not confirmed"
            ? "Email belum dikonfirmasi. Cek kotak masuk Anda."
            : error.message,
      );
      setLoading(false);
      return;
    }
    notif.sukses("Berhasil masuk");
    router.replace("/dashboard");
    router.refresh();
  }

  async function google() {
    setLoadingGoogle(true);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      notif.gagal(error.message);
      setLoadingGoogle(false);
    }
  }

  return (
    <div className="space-y-4 lg:space-y-3.5">
      <button
        type="button"
        onClick={google}
        disabled={loadingGoogle || loading}
        className="flex w-full items-center justify-center gap-3 rounded-full border border-slate-300 bg-white px-4 py-3.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-[0.99] disabled:opacity-70"
      >
        {loadingGoogle ? <Spinner /> : <GoogleIcon />}
        {daftar ? "Daftar dengan Google" : "Masuk dengan Google"}
      </button>

      <div className="flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        atau dengan email
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <form onSubmit={kirim} className="space-y-4 lg:space-y-3">
        <div>
          <label htmlFor="email" className={label}>
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className={input}
          />
        </div>
        <div>
          <label htmlFor="sandi" className={label}>
            Kata sandi
          </label>
          <input
            id="sandi"
            type="password"
            autoComplete={daftar ? "new-password" : "current-password"}
            required
            minLength={daftar ? 6 : undefined}
            value={sandi}
            onChange={(e) => setSandi(e.target.value)}
            placeholder="••••••••"
            className={input}
          />
        </div>
        {daftar && (
          <div>
            <label htmlFor="ulang" className={label}>
              Ulangi kata sandi
            </label>
            <input
              id="ulang"
              type="password"
              autoComplete="new-password"
              required
              value={ulang}
              onChange={(e) => setUlang(e.target.value)}
              placeholder="••••••••"
              className={input}
            />
          </div>
        )}
        <button
          type="submit"
          disabled={loading || loadingGoogle}
          className="flex w-full items-center justify-center gap-2 rounded-full aksen-bg px-4 py-3.5 text-sm font-semibold text-white shadow-md shadow-black/15 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-70"
        >
          {loading && <Spinner />}
          {loading ? "Memproses" : daftar ? "Daftar" : "Masuk"}
        </button>
      </form>

      <p className="text-center text-sm text-slate-500">
        {daftar ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
        <button
          type="button"
          onClick={() => {
            setDaftar(!daftar);
            setUlang("");
          }}
          className="font-semibold text-(--aksen) hover:underline"
        >
          {daftar ? "Masuk" : "Daftar"}
        </button>
      </p>
    </div>
  );
}
