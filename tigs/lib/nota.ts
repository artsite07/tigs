import { jam, rupiah } from "@/lib/pesanan";

// Nota pesanan sebagai gambar PNG (digambar di canvas: tanpa pustaka, bisa dilihat dan diunduh).
export type DataNota = {
  usaha: string;
  logo: string | null;
  palet: [string, string, string];
  nomor: number;
  meja: string | null;
  dibuat: string;
  total: number; // tanpa biaya layanan
  biayaAdmin: number; // yang dibayar pelanggan
  catatan: string | null;
  item: { nama: string; harga: number; jumlah: number; catatan: string | null }[];
};

const W = 640;
const PAD = 40;
const SKALA = 2;

const fmtTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

function muatLogo(url: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // tanpa ini canvas "tainted" dan PNG tidak bisa dibuat
    img.onload = () => ok(img);
    img.onerror = () => ok(null);
    img.src = url;
  });
}

function bungkus(c: CanvasRenderingContext2D, teks: string, lebar: number) {
  const baris: string[] = [];
  let kini = "";
  for (const kata of teks.split(/\s+/).filter(Boolean)) {
    const coba = kini ? `${kini} ${kata}` : kata;
    if (!kini || c.measureText(coba).width <= lebar) kini = coba;
    else {
      baris.push(kini);
      kini = kata;
    }
  }
  if (kini) baris.push(kini);
  return baris;
}

export async function buatNota(d: DataNota): Promise<Blob> {
  await document.fonts?.ready;
  const fam = getComputedStyle(document.body).fontFamily || "sans-serif";
  const logo = d.logo ? await muatLogo(d.logo) : null;

  const tinggiMaks = 900 + d.item.length * 130;
  const besar = document.createElement("canvas");
  besar.width = W * SKALA;
  besar.height = tinggiMaks * SKALA;
  const c = besar.getContext("2d");
  if (!c) throw new Error("Canvas tidak tersedia");
  c.scale(SKALA, SKALA);

  const font = (ukuran: number, tebal = false) => `${tebal ? 600 : 400} ${ukuran}px ${fam}`;
  const teks = (s: string, x: number, y: number, o: { ukuran?: number; tebal?: boolean; warna?: string; rata?: CanvasTextAlign } = {}) => {
    c.font = font(o.ukuran ?? 15, o.tebal);
    c.fillStyle = o.warna ?? "#0f172a";
    c.textAlign = o.rata ?? "left";
    c.fillText(s, x, y);
  };
  const garis = (y: number) => {
    c.save();
    c.strokeStyle = "#cbd5e1";
    c.lineWidth = 1.5;
    c.setLineDash([6, 5]);
    c.beginPath();
    c.moveTo(PAD, y);
    c.lineTo(W - PAD, y);
    c.stroke();
    c.restore();
  };
  const baris = (kiri: string, kanan: string, y: number, o: { ukuran?: number; tebal?: boolean; warna?: string } = {}) => {
    teks(kiri, PAD, y, { ukuran: o.ukuran, tebal: o.tebal, warna: o.warna ?? "#64748b" });
    teks(kanan, W - PAD, y, { ukuran: o.ukuran, tebal: o.tebal, warna: o.tebal ? o.warna : "#0f172a", rata: "right" });
  };

  // latar putih + pita gradasi warna logo
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, W, tinggiMaks);
  const g = c.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, d.palet[0]);
  g.addColorStop(0.55, d.palet[1]);
  g.addColorStop(1, d.palet[2]);
  c.fillStyle = g;
  c.fillRect(0, 0, W, 10);

  let y = 44;
  if (logo) {
    const r = 36;
    c.save();
    c.beginPath();
    c.arc(W / 2, y + r, r, 0, Math.PI * 2);
    c.clip();
    const s = Math.max((r * 2) / logo.width, (r * 2) / logo.height);
    c.drawImage(logo, W / 2 - (logo.width * s) / 2, y + r - (logo.height * s) / 2, logo.width * s, logo.height * s);
    c.restore();
    y += r * 2 + 26;
  } else {
    y += 8;
  }
  teks(d.usaha, W / 2, y, { ukuran: 26, tebal: true, rata: "center" });
  y += 26;
  teks("NOTA PESANAN", W / 2, y, { ukuran: 13, warna: "#94a3b8", rata: "center" });
  y += 24;
  garis(y);
  y += 30;

  baris("No. pesanan", `#${d.nomor}`, y, { tebal: true, warna: "#0f172a" });
  y += 28;
  if (d.meja) {
    baris("Tempat", d.meja, y);
    y += 28;
  }
  baris("Tanggal", fmtTanggal.format(new Date(d.dibuat)), y);
  y += 28;
  baris("Jam", `${jam(d.dibuat)} WIB`, y);
  y += 22;
  garis(y);
  y += 32;

  const lebarNama = W - PAD * 2 - 140;
  for (const i of d.item) {
    c.font = font(16, true);
    const nama = bungkus(c, `${i.jumlah}× ${i.nama}`, lebarNama);
    teks(rupiah(i.harga * i.jumlah), W - PAD, y, { ukuran: 16, rata: "right" });
    nama.forEach((b, n) => teks(b, PAD, y + n * 22, { ukuran: 16, tebal: true }));
    y += (nama.length - 1) * 22;
    if (i.jumlah > 1) {
      y += 20;
      teks(`${rupiah(i.harga)} per item`, PAD, y, { ukuran: 13, warna: "#94a3b8" });
    }
    if (i.catatan) {
      c.font = font(13);
      for (const b of bungkus(c, i.catatan, lebarNama)) {
        y += 20;
        teks(b, PAD, y, { ukuran: 13, warna: "#94a3b8" });
      }
    }
    y += 30;
  }

  y -= 8;
  garis(y);
  y += 30;
  baris("Subtotal", rupiah(d.total), y);
  y += 28;
  if (d.biayaAdmin > 0) {
    baris("Layanan Tigs", rupiah(d.biayaAdmin), y);
    y += 28;
  }
  y += 8;
  baris("Total", rupiah(d.total + d.biayaAdmin), y, { ukuran: 24, tebal: true, warna: d.palet[0] });
  y += 14;

  if (d.catatan) {
    y += 14;
    c.font = font(14);
    for (const b of bungkus(c, `Catatan: ${d.catatan}`, W - PAD * 2)) {
      y += 22;
      teks(b, PAD, y, { ukuran: 14, warna: "#64748b" });
    }
    y += 6;
  }

  y += 22;
  garis(y);
  y += 38;
  teks("Terima kasih!", W / 2, y, { ukuran: 20, tebal: true, rata: "center" });
  y += 26;
  teks("Simpan nota ini sebagai bukti pesanan.", W / 2, y, { ukuran: 13, warna: "#94a3b8", rata: "center" });
  y += 44;

  const tinggi = Math.min(Math.ceil(y), tinggiMaks);
  const hasil = document.createElement("canvas");
  hasil.width = W * SKALA;
  hasil.height = tinggi * SKALA;
  hasil.getContext("2d")!.drawImage(besar, 0, 0, W * SKALA, tinggi * SKALA, 0, 0, W * SKALA, tinggi * SKALA);
  return new Promise((ok, gagal) => hasil.toBlob((b) => (b ? ok(b) : gagal(new Error("Gagal membuat nota"))), "image/png"));
}
