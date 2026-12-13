// Logo bercincin gradasi + nama usaha; tanpa logo memakai huruf awal. Merek Tigs sendiri (tanpa logo usaha) memakai logo-mark.png.
export default function Merek({ nama = "Tigs", logo = null, besar = false }: { nama?: string; logo?: string | null; besar?: boolean }) {
  const ukuran = besar ? "size-24 text-3xl" : "size-9 text-sm";
  if (!logo && nama === "Tigs") {
    return (
      <div className={besar ? "flex justify-center" : "flex min-w-0 items-center gap-2.5"}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-mark.png" alt="" className={`${besar ? "size-24" : "size-9"} shrink-0 object-contain`} />
        {!besar && <span className="truncate text-base font-semibold tracking-tight">Tigs</span>}
      </div>
    );
  }
  return (
    <div className={besar ? "flex justify-center" : "flex min-w-0 items-center gap-2.5"}>
      <div className={`cincin ${besar ? "p-[3px] shadow-lg shadow-slate-900/15" : ""}`}>
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className={`${ukuran} rounded-full border-2 border-white bg-white object-cover`} />
        ) : (
          <div className={`${ukuran} aksen-bg flex items-center justify-center rounded-full border-2 border-white font-bold`}>{nama.trim()[0]?.toUpperCase()}</div>
        )}
      </div>
      {!besar && <span className="truncate text-base font-semibold tracking-tight">{nama}</span>}
    </div>
  );
}
