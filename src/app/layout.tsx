import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Мөрдөгч",
  description: "Найзуудтайгаа утсаараа тоглох мөрдөгч тоглоом",
};

// Утсанд зөв харагдуулах тохиргоо (томруулахгүй, дэлгэцийн өргөнд тааруулна)
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0f1115",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="mn">
      <body className="antialiased">
        <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 py-6">
          {children}
        </main>
      </body>
    </html>
  );
}
