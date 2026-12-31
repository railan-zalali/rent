import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
} from "lucide-react";
import { getPublicStoreConfig } from "@/lib/store-config";
import { PublicShell } from "@/components/layout/public-shell";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Cara Sewa Perlengkapan Camping",
  description:
    "Panduan lengkap langkah demi langkah menyewa perlengkapan camping di Cahaya Outdoor Ciwidey, mulai dari cek tanggal, transfer manual, hingga pengembalian.",
  alternates: {
    canonical: "/cara-sewa",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function CaraSewaPage() {
  const config = await getPublicStoreConfig();
  const durationLabel =
    config.rentalDurationMode === "CALENDAR_DAY"
      ? "Hari Kalender (WIB)"
      : "Periode 24 Jam (WIB)";
  const holdHours = Math.max(1, Math.round(config.holdDurationMinutes / 60));

  const steps = [
    {
      number: "01",
      icon: Calendar,
      title: "Tentukan Tanggal & Pilih Perlengkapan",
      description:
        "Buka katalog dan masukkan tanggal ambil serta tanggal kembali (WIB). Periksa jumlah stok layak sewa dan tambahkan perlengkapan yang dibutuhkan ke keranjang.",
      detail: `Aturan durasi aktif saat ini: ${durationLabel}.`,
    },
    {
      number: "02",
      icon: ShoppingBag,
      title: "Isi Guest Checkout Tanpa Wajib Akun",
      description:
        "Masukkan nama penyewa, nomor WhatsApp aktif, dan pilih metode ambil sendiri di toko (Pickup) atau pengantaran sesuai zona layanan Ciwidey yang tersedia.",
      detail: "Seluruh perhitungan biaya, ongkir, dan deposit (jika aktif) diverifikasi ulang di server.",
    },
    {
      number: "03",
      icon: CreditCard,
      title: "Transfer Bank Manual & Unggah Bukti",
      description: `Lakukan transfer bank manual dalam masa hold ${holdHours} jam ke rekening resmi Cahaya Outdoor, lalu unggah bukti transfer melalui tautan status booking Anda.`,
      detail: config.allowPartialPaymentConfirmation
        ? "Mendukung pembayaran DP (PARTIALLY_PAID) maupun Lunas (PAID)."
        : "Pembayaran dilakukan penuh sebelum konfirmasi.",
    },
    {
      number: "04",
      icon: ClipboardCheck,
      title: "Verifikasi Manual oleh Admin",
      description:
        "Admin mencocokkan bukti transfer Anda dengan mutasi rekening aktual. Unggah bukti tidak otomatis melunasi status (PAID) hingga disetujui Admin.",
      detail: "Setelah disetujui, status booking berubah menjadi CONFIRMED dan perlengkapan disiapkan.",
    },
    {
      number: "05",
      icon: PackageCheck,
      title: "Serah-Terima & Cek Kondisi Awal",
      description:
        "Saat pengambilan atau pengantaran, petugas memeriksa daftar unit bersama Anda dan melakukan verifikasi KTP/SIM fisik tanpa menyimpan foto atau NIK KTP di sistem.",
      detail: "Status booking menjadi RENTED saat perlengkapan resmi diserahkan.",
    },
    {
      number: "06",
      icon: RotateCcw,
      title: "Pengembalian & Inspeksi Kelayakan",
      description:
        "Kembalikan perlengkapan sesuai jadwal. Setiap unit masuk proses inspeksi kondisi (karantina) terlebih dahulu sebelum kembali ke stok layak sewa.",
      detail: "Jika terdapat deposit terpisah, pengembalian atau penyesuaiannya mengikuti hasil inspeksi.",
    },
  ] as const;

  return (
    <PublicShell config={config}>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <header className="max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
            Panduan Penyewaan
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold text-forest-green sm:text-4xl">
            Cara Sewa Perlengkapan di {config.brandName}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">
            Alur penyewaan kami dirancang transparan dan ramah perangkat seluler — dari pemilihan
            tanggal hingga inspeksi pengembalian tanpa proses yang berbelit.
          </p>
        </header>

        {/* Active Business Rules Summary */}
        <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card variant="cream" className="p-5">
            <p className="text-xs font-medium text-charcoal-muted">Satuan Durasi Aktif</p>
            <p className="mt-1.5 font-heading text-base font-semibold text-forest-green">
              {durationLabel}
            </p>
          </Card>
          <Card variant="cream" className="p-5">
            <p className="text-xs font-medium text-charcoal-muted">Masa Hold PENDING</p>
            <p className="mt-1.5 font-heading text-base font-semibold text-forest-green">
              {holdHours} Jam ({config.holdDurationMinutes} menit)
            </p>
          </Card>
          <Card variant="cream" className="p-5">
            <p className="text-xs font-medium text-charcoal-muted">Skema Transfer Manual</p>
            <p className="mt-1.5 font-heading text-base font-semibold text-forest-green">
              {config.allowPartialPaymentConfirmation
                ? "DP & Lunas Didukung"
                : "Pembayaran Lunas"}
            </p>
          </Card>
          <Card variant="cream" className="p-5">
            <p className="text-xs font-medium text-charcoal-muted">Deposit (Dana Jaminan)</p>
            <p className="mt-1.5 font-heading text-base font-semibold text-forest-green">
              {config.depositEnabled ? "Aktif & Terpisah" : "Opsional (Nonaktif)"}
            </p>
          </Card>
        </section>

        {/* 6 Steps Editorial Grid */}
        <ol className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <li key={step.number}>
                <Card className="flex h-full flex-col p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex size-11 items-center justify-center rounded-xl border border-sand-beige bg-warm-cream text-forest-green">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <Badge variant="default" size="md" className="font-heading font-bold tabular-nums">
                      Langkah {step.number}
                    </Badge>
                  </div>

                  <h2 className="mt-5 font-heading text-lg font-semibold text-forest-green">
                    {step.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                    {step.description}
                  </p>
                  <p className="mt-auto border-t border-stone-border/70 pt-4 text-xs font-medium text-forest-green">
                    {step.detail}
                  </p>
                </Card>
              </li>
            );
          })}
        </ol>

        {/* Important Reminders & CTA */}
        <Card variant="dark" className="mt-12 p-7 sm:p-10">
          <CardContent className="flex flex-col items-start justify-between gap-6 p-0 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-sand-beige uppercase">
                <CheckCircle2 className="size-4" aria-hidden="true" />
                <span>Siap Memulai?</span>
              </div>
              <h2 className="font-heading text-2xl font-bold text-white">
                Telusuri Katalog dan Rencanakan Perjalanan Ciwidey Anda
              </h2>
              <p className="text-sm leading-relaxed text-warm-cream/80">
                Baca juga syarat &amp; ketentuan pada halaman Kebijakan Sewa untuk memahami aturan
                pengembalian dan pembatalan.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/katalog"
                className={buttonVariants({
                  variant: "secondary",
                  size: "lg",
                  className: "border-sand-beige bg-sand-beige text-deep-green hover:bg-sand-light",
                })}
              >
                <span>Buka Katalog</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/kebijakan-sewa"
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className:
                    "border-warm-cream/35 text-warm-cream hover:border-warm-cream hover:bg-white/10",
                })}
              >
                Baca Kebijakan Sewa
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicShell>
  );
}
