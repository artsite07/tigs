import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ambilMenuMeja, metaUsaha } from "@/lib/meta-usaha";
import Pemesanan, { type DataMenu } from "@/components/pemesanan";

// Halaman menunggu data di server (bukan prerender) — tanpa ini `next build` gagal.
export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!UUID.test(id)) return {};
  const { data, logo } = await ambilMenuMeja(id);
  return metaUsaha((data as DataMenu | null)?.usaha?.nama, logo);
}

export default async function HalamanPesan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { data, error, logo } = await ambilMenuMeja(id);
  if (error) return <p className="p-6 text-center text-sm text-red-600">Gagal memuat menu: {error.message}</p>;
  if (!data) notFound();

  const menu = data as DataMenu;

  return <Pemesanan mejaId={id} menu={menu} logo={logo} masukan />;
}
