import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Merek from "@/components/merek";
import AdminNav from "@/components/admin-nav";
import { ambilSuperAdmin } from "@/lib/super-admin";
import { keluar } from "@/app/dashboard/actions";

export const metadata: Metadata = { title: { default: "Super admin", template: "%s · Super admin" } };

async function Penjaga({ children }: { children: React.ReactNode }) {
  const sa = await ambilSuperAdmin();
  if (!sa) redirect("/dashboard");
  return (
    <div className="tema-tigs flex flex-1 bg-white text-slate-900">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-100 bg-white p-4 lg:flex">
        <div className="mb-6 px-2 pt-1">
          <Merek nama="Tigs" />
          <p className="mt-2 inline-block rounded-full bg-lembut px-3 py-0.5 text-xs font-semibold text-(--aksen)">Super admin</p>
        </div>
        <AdminNav tegak />
        <div className="mt-auto space-y-1">
          <p className="truncate px-3 text-xs text-slate-500">{sa.email}</p>
          <Link href="/dashboard" className="block rounded-full px-3 py-2 text-sm font-medium hover:bg-slate-100">Ke dashboard</Link>
          <form action={keluar}>
            <button className="block w-full rounded-full px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-slate-100">Keluar</button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2">
            <Merek nama="Tigs" />
            <span className="rounded-full bg-lembut px-2.5 py-0.5 text-xs font-semibold text-(--aksen)">Super admin</span>
          </div>
          <Link href="/dashboard" className="rounded-full bg-slate-100 px-4 py-1.5 text-sm font-medium text-slate-600">Dashboard</Link>
        </header>
        <div className="px-4 lg:hidden"><AdminNav /></div>
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-slate-500">Memuat...</p>}>
      <Penjaga>{children}</Penjaga>
    </Suspense>
  );
}
