import type { NextConfig } from "next";

// Di Codespaces, proxy GitHub meneruskan permintaan dengan header origin "localhost:3000" sementara
// x-forwarded-host berisi alamat app.github.dev, sehingga Next menolak Server Actions.
// Daftar ini hanya terisi saat berjalan di Codespaces.
const originCodespaces = process.env.CODESPACE_NAME
  ? [
      "localhost:3000",
      `${process.env.CODESPACE_NAME}-3000.${process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN ?? "app.github.dev"}`,
    ]
  : [];

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    serverActions: {
      bodySizeLimit: "2mb", // unggah logo maks 1 MB
      allowedOrigins: originCodespaces,
    },
  },
  // service worker tidak boleh tersimpan di cache peramban agar pembaruan langsung terpakai
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
