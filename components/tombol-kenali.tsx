import Link from "next/link";

// Tombol menuju /tentang. `ringkas` untuk header (lebih kecil).
export default function TombolKenali({ ringkas = false }: { ringkas?: boolean }) {
  return (
    <Link
      href="/tentang"
      className={`group inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-lembut font-semibold text-(--aksen) ring-1 ring-(--aksen)/15 transition hover:ring-(--aksen)/40 hover:shadow-sm active:scale-95 ${
        ringkas ? "py-1.5 pr-1.5 pl-4 text-sm" : "py-2 pr-2 pl-5 text-sm"
      }`}
    >
      Kenali Tigs
      <span
        aria-hidden
        className={`flex items-center justify-center rounded-full aksen-bg text-white transition group-hover:translate-x-0.5 ${
          ringkas ? "size-6" : "size-7"
        }`}
      >
        <svg viewBox="0 0 20 20" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 10h12M11 5l5 5-5 5" />
        </svg>
      </span>
    </Link>
  );
}
