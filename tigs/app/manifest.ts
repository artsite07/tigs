import type { MetadataRoute } from "next";

const pintasan = (name: string, url: string, ikon: string) => ({
  name,
  url,
  icons: [{ src: `/ikon/pintasan-${ikon}.png`, sizes: "96x96", type: "image/png" }],
});

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Tigs",
    short_name: "Tigs",
    description: "Pesan lewat QR dan kelola pesanan usaha",
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    categories: ["business", "food"],
    icons: [
      { src: "/ikon/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/ikon/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/ikon/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/ikon/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/ikon/monochrome-512.png", sizes: "512x512", type: "image/png", purpose: "monochrome" },
    ],
    shortcuts: [
      pintasan("Pesanan", "/dashboard", "pesanan"),
      pintasan("Produk", "/dashboard/produk", "produk"),
      pintasan("Kasir", "/kasir", "kasir"),
    ],
  };
}
