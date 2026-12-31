import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast";
import { CartProvider } from "@/components/providers/cart-provider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Cahaya Outdoor — Rental Perlengkapan Camping Ciwidey",
    template: "%s | Cahaya Outdoor",
  },
  description:
    "Platform rental perlengkapan camping Cahaya Outdoor di Ciwidey, Kabupaten Bandung, Jawa Barat. Jelajahi katalog, cek ketersediaan berdasarkan tanggal, dan pesan dengan transparan.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Cahaya Outdoor",
    title: "Cahaya Outdoor — Rental Perlengkapan Camping Ciwidey",
    description:
      "Rental perlengkapan camping di kawasan Ciwidey, Kabupaten Bandung, Jawa Barat.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} ${plusJakartaSans.variable}`}>
      <body className="min-h-screen bg-warm-cream text-charcoal antialiased">
        <ToastProvider>
          <CartProvider>{children}</CartProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
