import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, HeartHandshake, ShieldCheck, Wrench } from "lucide-react";
import { getPublicStoreConfig } from "@/lib/store-config";
import { PublicShell } from "@/components/layout/public-shell";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PlaceholderBanner } from "@/components/ui/placeholder-banner";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description:
    "Mengenal Cahaya Outdoor di Ciwidey, Kabupaten Bandung — standar perawatan perlengkapan, transparansi sewa, dan komitmen layanan outdoor yang terpercaya.",
  alternates: {
    canonical: "/tentang-kami",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function TentangKamiPage() {
  const config = await getPublicStoreConfig();

  const pillars = [
    {
      icon: Wrench,
      title: "Perawatan & Inspeksi Terpisah",
      description:
        "Peralatan yang baru kembali tidak otomatis dipublikasikan ke stok siap sewa. Unit yang perlu dibersihkan, diperbaiki, atau diinspeksi dipisahkan dalam status maintenance/karantina.",
    },
    {
      icon: ShieldCheck,
      title: "Transparansi Harga & Dana Jaminan",
      description:
        "Tarif sewa per periode, biaya antar/jemput berdasarkan zona, serta deposit opsional (bila berlaku) selalu ditampilkan terbuka sebelum penyewa mengonfirmasi pesanan.",
    },
    {
      icon: HeartHandshake,
      title: "Verifikasi Manusia & Minimasi Data",
      description:
        "Pembayaran transfer manual diverifikasi oleh tim kami, dan serah-terima hanya memeriksa KTP/SIM fisik tanpa menyimpan foto atau NIK identitas pelanggan.",
    },
    {
      icon: Compass,
      title: "Berbasis di Kawasan Ciwidey",
      description:
        "Hadir di Ciwidey, Kabupaten Bandung, Jawa Barat untuk memudahkan persiapan perjalanan alam bersama keluarga, teman, maupun komunitas.",
    },
  ] as const;

  return (
    <PublicShell config={config}>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <header className="max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
            Profil Brand • Ciwidey, Kabupaten Bandung
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold text-forest-green sm:text-4xl">
            Tentang {config.brandName}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-charcoal-muted">
            {config.brandName} adalah layanan penyewaan perlengkapan camping di kawasan Ciwidey,
            Kabupaten Bandung, Jawa Barat yang mengedepankan kerapian operasional, kesiapan
            peralatan, dan transparansi informasi bagi setiap penyewa.
          </p>
        </header>

        {!config.isStorefrontPublished && (
          <div className="mt-8">
            <PlaceholderBanner
              mode="inline"
              title="Cerita Brand & Fotografi Toko Menunggu Pengesahan Pemilik"
              description="Teks pada halaman ini memuat komitmen operasional inti sistem Cahaya Outdoor. Profil sejarah usaha lengkap, nama badan usaha resmi, dan dokumentasi foto asli toko akan ditambahkan setelah disetujui pemilik."
            />
          </div>
        )}

        <section className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card key={pillar.title} className="p-6 sm:p-7">
                <span className="flex size-11 items-center justify-center rounded-xl border border-sand-beige bg-warm-cream text-forest-green">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h2 className="mt-5 font-heading text-xl font-semibold text-forest-green">
                  {pillar.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-charcoal-muted">
                  {pillar.description}
                </p>
              </Card>
            );
          })}
        </section>

        <section className="mt-12 rounded-2xl border border-stone-border bg-cream-subtle p-7 sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl font-bold text-forest-green">
                Ingin Melihat Koleksi Peralatan atau Menanyakan Lokasi Toko?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                Jelajahi katalog perlengkapan yang tersedia atau periksa detail kontak dan cakupan
                zona pengantaran kami.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/katalog"
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                <span>Lihat Katalog</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/kontak"
                className={buttonVariants({ variant: "outline", size: "md" })}
              >
                Kontak &amp; Lokasi
              </Link>
            </div>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
