import type { Metadata, Viewport } from "next";
import { Manrope, Playfair_Display } from "next/font/google";
import "./globals.css";
import { brand } from "@/lib/brand";

// Фонт: гарчиг Playfair Display, бичвэр Manrope (кирилл үсэгтэй)
const serif = Playfair_Display({ subsets: ["latin", "cyrillic"], weight: ["700", "900"], style: ["normal", "italic"], variable: "--kh-serif" });
const sans = Manrope({ subsets: ["latin", "cyrillic"], weight: ["400", "600", "800"], variable: "--kh-sans" });

export const metadata: Metadata = {
  title: brand.name,
  description: `${brand.tagline} Найзуудтайгаа нэг ширээнд, утсаараа тоглох дүрийн тоглоом.`,
};

// Утсанд зөв харагдуулах тохиргоо (томруулахгүй, дэлгэцийн өргөнд тааруулна)
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#070707",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="mn" className={`${serif.variable} ${sans.variable}`}>
      <body className="antialiased">
        <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 py-6">
          {children}
        </main>
      </body>
    </html>
  );
}
