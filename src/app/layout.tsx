import type { Metadata } from "next";
import {
  DM_Sans,
  JetBrains_Mono,
  Kaushan_Script,
  Sour_Gummy,
} from "next/font/google";
import "./globals.css";

const displayFont = Sour_Gummy({
  variable: "--font-sour-gummy",
  subsets: ["latin"],
  weight: "900",
  display: "block",
  preload: true,
});

const bodyFont = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

const monoFont = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const scriptFont = Kaushan_Script({
  variable: "--font-kaushan",
  subsets: ["latin"],
  weight: "400",
  display: "block",
  preload: true,
});

export const metadata: Metadata = {
  title: "PAS — Produksi yang pas",
  description:
    "PAS bantu pemilik usaha makanan menentukan berapa yang sebaiknya dibuat hari ini.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="id"
      className={`${displayFont.variable} ${bodyFont.variable} ${monoFont.variable} ${scriptFont.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
