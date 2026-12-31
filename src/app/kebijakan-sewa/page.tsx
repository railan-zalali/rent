import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import { getPublicStoreConfig } from "@/lib/store-config";
import { PublicShell } from "@/components/layout/public-shell";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlaceholderBanner } from "@/components/ui/placeholder-banner";

export const metadata: Metadata = {
  title: "Kebijakan Sewa",
  description:
    "Aturan durasi sewa, masa hold pembayaran, verifikasi transfer manual, deposit opsional, pengembalian, serta draft kebijakan denda dan pembatalan Cahaya Outdoor.",
  alternates: {
    canonical: "/kebijakan-sewa",
  },
  robots: {
    index: true,
    follow: true,
  },
};

function isVerifiedNote(value: string | null | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && !trimmed.includes("[PLACEHOLDER");
}

export default async function KebijakanSewaPage() {
  const config = await getPublicStoreConfig();
  const holdHours = Math.max(1, Math.round(config.holdDurationMinutes / 60));
  const durationLabel =
    config.rentalDurationMode === "CALENDAR_DAY"
      ? "Hari Kalender (CALENDAR_DAY)"
      : "Periode 24 Jam (PERIOD_24H)";

  const hasLateFeeNote = isVerifiedNote(config.lateFeePolicyNote);
  const hasCancellationNote = isVerifiedNote(config.cancellationPolicyNote);
  const hasDepositNote = isVerifiedNote(config.depositPolicyNote);
  const needsOwnerSignOff =
    !config.isStorefrontPublished || !hasLateFeeNote || !hasCancellationNote;

  return (
    <PublicShell config={config}>
      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <header>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
              Syarat &amp; Ketentuan Operasional
            </p>
            {needsOwnerSignOff && (
              <Badge variant="warning" size="sm">
                Draft Menunggu Pengesahan Pemilik
              </Badge>
            )}
          </div>
          <h1 className="mt-2 font-heading text-3xl font-bold text-forest-green sm:text-4xl">
            Kebijakan Sewa {config.brandName}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">
            Dokumen ini merangkum aturan operasional sewa perlengkapan camping di Ciwidey,
            Kabupaten Bandung agar hak dan kewajiban penyewa maupun pengelola tercatat transparan.
          </p>
        </header>

        {needsOwnerSignOff && (
          <div className="mt-6">
            <PlaceholderBanner
              mode="staging"
              title="Draft Kebijakan — Menunggu Pengesahan Pemilik"
              description="Parameter operasional dasar mengikuti keputusan konfigurasi sistem aktif, sementara teks legal final untuk tarif denda keterlambatan/kerusakan dan aturan potongan pembatalan menunggu pengesahan tertulis pemilik sebelum go-live."
            />
          </div>
        )}

        <div className="mt-8 space-y-6">
          {/* 1. Durasi & Waktu */}
          <Card>
            <CardHeader>
              <CardTitle>1. Aturan Durasi Sewa &amp; Zona Waktu</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-charcoal-muted">
              <p>
                Seluruh jadwal pengambilan, pengembalian, dan perhitungan durasi mengacu pada zona
                waktu tunggal <strong className="text-charcoal">{config.businessTimezone} (WIB)</strong>.
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Mode perhitungan durasi aktif:{" "}
                  <strong className="text-charcoal">{durationLabel}</strong> (minimal 1 periode
                  pada interval setengah-terbuka <code>[rental_start, rental_end)</code>).
                </li>
                <li>
                  Jeda operasional antar slot (turnaround buffer):{" "}
                  <strong className="text-charcoal">
                    {config.turnaroundBufferMinutes} menit
                  </strong>{" "}
                  (unit yang kembali tetap melewati inspeksi kondisi sebelum masuk stok layak sewa).
                </li>
              </ul>
            </CardContent>
          </Card>

          {/* 2. Pembayaran & Hold */}
          <Card>
            <CardHeader>
              <CardTitle>2. Masa Hold, Pembayaran Transfer Manual &amp; Verifikasi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-charcoal-muted">
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Booking baru berstatus <code>PENDING</code> memiliki masa hold pembayaran selama{" "}
                  <strong className="text-charcoal">
                    {holdHours} jam ({config.holdDurationMinutes} menit)
                  </strong>
                  . Jika melewati masa hold tanpa unggahan bukti transfer, sistem dapat melepaskan
                  stok secara otomatis (<code>EXPIRED</code>).
                </li>
                <li>
                  Skema pembayaran:{" "}
                  <strong className="text-charcoal">
                    {config.allowPartialPaymentConfirmation
                      ? "Mendukung DP (PARTIALLY_PAID) maupun Lunas (PAID) untuk konfirmasi booking."
                      : "Mensyaratkan pembayaran penuh (PAID) untuk konfirmasi booking."}
                  </strong>
                </li>
                <li>
                  Unggah bukti transfer <strong className="text-charcoal">tidak otomatis</strong>{" "}
                  mengubah status menjadi lunas (<code>PAID</code>). Seluruh bukti wajib diverifikasi
                  secara manual oleh Admin terhadap mutasi rekening resmi {config.brandName}.
                </li>
                <li>
                  Syarat pelunasan saat serah-terima:{" "}
                  <strong className="text-charcoal">
                    {config.requireFullPaymentForHandover
                      ? "Wajib lunas sebelum barang diserahkan."
                      : "Mengikuti ketentuan pembayaran yang terkonfirmasi pada booking."}
                  </strong>
                </li>
              </ul>
            </CardContent>
          </Card>

          {/* 3. Deposit */}
          <Card>
            <CardHeader>
              <CardTitle>3. Deposit (Dana Jaminan Opsional &amp; Terpisah)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-charcoal-muted">
              <p>
                Status konfigurasi deposit global saat ini:{" "}
                <strong className="text-charcoal">
                  {config.depositEnabled ? "Aktif" : "Opsional / Nonaktif secara default"}
                </strong>
                .
              </p>
              <p>
                {hasDepositNote
                  ? config.depositPolicyNote
                  : "Apabila deposit diaktifkan atau diterapkan pada produk tertentu, nilainya selalu ditampilkan dan dicatat terpisah dari pendapatan sewa serta dikembalikan sesuai hasil inspeksi kondisi pengembalian. [Catatan teks final menunggu pengesahan pemilik]."}
              </p>
            </CardContent>
          </Card>

          {/* 4. Serah-Terima, Pengembalian & Denda */}
          <Card>
            <CardHeader>
              <CardTitle>4. Serah-Terima, Inspeksi Pengembalian &amp; Keterlambatan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-charcoal-muted">
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Saat serah-terima keluar, petugas dan penyewa memeriksa kelengkapan barang
                  bersama-sama serta melakukan verifikasi KTP/SIM fisik tanpa menyimpan foto atau
                  NIK KTP di sistem.
                </li>
                <li>
                  Perlengkapan yang kembali masuk status inspeksi/karantina terlebih dahulu. Barang
                  yang rusak, basah berat, atau hilang dicatat pada laporan pengembalian (
                  <code>ISSUE_RECORDED</code>).
                </li>
                <li>
                  Tarif denda keterlambatan per periode:{" "}
                  <strong className="text-charcoal">
                    {config.lateFeePerPeriod !== null
                      ? formatRupiah(config.lateFeePerPeriod)
                      : "Belum ditetapkan (menunggu pengesahan pemilik; bila ada penyesuaian manual di lapangan, Admin wajib mencatat nominal & alasan pada audit log)."}
                  </strong>
                </li>
              </ul>

              {hasLateFeeNote ? (
                <p className="rounded-xl border border-stone-border bg-cream-subtle p-4 text-charcoal">
                  {config.lateFeePolicyNote}
                </p>
              ) : (
                <p className="rounded-xl border border-sand-beige bg-cream-subtle p-4 text-xs text-charcoal-muted">
                  <strong>[PLACEHOLDER KEBIJAKAN DENDA]:</strong> Rincian grace period keterlambatan
                  dan skala biaya perbaikan/ganti rugi kerusakan atau kehilangan sedang menunggu
                  pengesahan tertulis pemilik {config.brandName}.
                </p>
              )}
            </CardContent>
          </Card>

          {/* 5. Pembatalan & Refund */}
          <Card>
            <CardHeader>
              <CardTitle>5. Pembatalan Pesanan &amp; Pengembalian Dana (Refund)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-charcoal-muted">
              {hasCancellationNote ? (
                <p>{config.cancellationPolicyNote}</p>
              ) : (
                <p>
                  Pembatalan pesanan yang sudah terkonfirmasi (<code>CONFIRMED</code>) maupun
                  pencatatan pengembalian dana (<code>REFUNDED</code>) diproses secara manual oleh
                  Admin dengan jejak audit.{" "}
                  <strong className="text-charcoal">
                    [PLACEHOLDER KEBIJAKAN PEMBATALAN]:
                  </strong>{" "}
                  Ketentuan batas jam pembatalan, reschedule, dan persentase potongan refund sedang
                  menunggu pengesahan tertulis pemilik sebelum go-live.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-stone-border pt-6">
          <p className="text-xs text-charcoal-muted">
            Lihat juga bagaimana kami melindungi data Anda pada halaman Kebijakan Privasi.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/kebijakan-privasi"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Kebijakan Privasi
            </Link>
            <Link
              href="/katalog"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              Jelajahi Katalog
            </Link>
          </div>
        </footer>
      </article>
    </PublicShell>
  );
}
