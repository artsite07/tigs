import Link from "next/link";

export default function KepalaSub({ judul }: { judul: string }) {
  return (
    <>
      <Link href="/dashboard/pengaturan" className="inline-block rounded-full bg-slate-100 px-4 py-1.5 text-sm font-medium text-slate-600 transition active:scale-95">
        ‹ Pengaturan
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">{judul}</h1>
    </>
  );
}
