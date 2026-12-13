import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Notifikasi from "@/components/notifikasi";
import { DaftarSw } from "@/components/pwa";
import { SPLASH } from "@/lib/splash";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tigs",
  description: "Masuk ke Tigs",
  applicationName: "Tigs",
  icons: { icon: [{ url: "/favicon.ico", sizes: "48x48" }, { url: "/ikon/favicon-tigs.png", type: "image/png" }] },
  appleWebApp: { capable: true, title: "Tigs", statusBarStyle: "default", startupImage: SPLASH },
  // iOS lama hanya mengenali meta berawalan apple- untuk layar pembuka
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}
        <Notifikasi />
        <DaftarSw />
      </body>
    </html>
  );
}
