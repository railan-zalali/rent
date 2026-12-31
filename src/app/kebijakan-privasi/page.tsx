import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { getPublicStoreConfig } from "@/lib/store-config";
import { PublicShell } from "@/components/layout/public-shell";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlaceholderBanner } from "@/components/ui/placeholder-banner";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Prinsip minimasi data, penggunaan informasi penyewa, perlindungan bukti transfer privat, dan kebijakan retensi data di Cahaya Outdoor.",
  alternates: {
    canonical: "/kebijakan-privasi",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function KebijakanPrivasiPage() {
  const config = await getPublicStoreConfig();

  return (
    <PublicShell config={config}>
      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <header>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
              Perlindungan Data Pelanggan
            </p>
            {!config.isStorefrontPublished && (
              <Badge variant="warning" size="sm">
                Draft Menunggu Pengesahan Pemilik
              </Badge>
            )}
          </div>
          <h1 className="mt-2 font-heading text-3xl font-bold text-forest-green sm:text-4xl">
            Kebijakan Privasi {config.brandName}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">
            Kami menerapkan prinsip minimasi data dan hanya mengumpulkan informasi yang benar-benar
            diperlukan untuk memproses penyewaan perlengkapan camping Anda dengan aman.
          </p>
        </header>

        {!config.isStorefrontPublished && (
          <div className="mt-6">
            <PlaceholderBanner
              mode="staging"
              title="Draft Kebijakan Privasi — Menunggu Pengesahan Pemilik"
              description="Prinsip keamanan teknis dan minimasi data di bawah ini telah diterapkan di arsitektur sistem. Durasi retensi arsip final serta kontak resmi permintaan hapus data akan dilengkapi setelah disahkan pemilik sebelum go-live."
            />
          </div>
        )}

        <div className="mt-8 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>1. Data Minimal yang Dikumpulkan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-charcoal-muted">
              <p>
                Karena {config.brandName} menggunakan alur <strong>guest checkout</strong> (tanpa
                registrasi akun wajib), kami hanya mengumpulkan data operasional berikut saat Anda
                membuat pesanan:
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>Nama lengkap penyewa dan nomor WhatsApp aktif untuk koordinasi booking.</li>
                <li>Alamat email (opsional, hanya bila Anda memilih mengisinya).</li>
                <li>
                  Alamat/titik pengantaran (hanya apabila Anda memilih layanan pengantaran ke
                  lokasi).
                </li>
                <li>
                  File bukti transfer bank yang Anda unggah secara sadar untuk keperluan verifikasi
                  pembayaran manual.
                </li>
              </ul>
              <div className="flex items-start gap-2.5 rounded-xl border border-success-border bg-success-bg p-4 text-xs text-success">
                <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p>
                  <strong>Tanpa Penyimpanan Foto/NIK KTP:</strong> Pemeriksaan KTP/SIM dilakukan
                  secara fisik saat serah-terima perlengkapan dan hanya dicatat sebagai status
                  verifikasi (<code>identityVerified</code>) — sistem tidak mengunggah atau
                  menyimpan foto maupun nomor NIK KTP Anda.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2. Tujuan Pemrosesan Data</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm leading-relaxed text-charcoal-muted">
              <p>Data yang dikumpulkan hanya digunakan untuk:</p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>Mencatat reservasi stok, jadwal pengambilan, pengantaran, dan pengembalian.</li>
                <li>Memverifikasi pembayaran transfer manual dan mencegah penyalahgunaan transaksi.</li>
                <li>Menghubungi penyewa terkait status booking atau kendala operasional di lapangan.</li>
                <li>Menyusun rekap operasional internal tanpa menjual atau membagikan data ke pihak ketiga komersial.</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>3. Keamanan Akses &amp; Penyimpanan Bukti Transfer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm leading-relaxed text-charcoal-muted">
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Halaman status booking (<code>/booking/[kode]</code>) diproteksi token akses
                  kriptografis (anti-IDOR), tidak diindeks mesin pencari (
                  <code>noindex, nofollow</code>), dan menggunakan header{" "}
                  <code>Cache-Control: private, no-store</code>.
                </li>
                <li>
                  File bukti transfer disimpan pada object storage privat (bukan direktori publik)
                  dan hanya dapat diakses oleh Admin yang terautentikasi untuk tujuan verifikasi.
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>4. Retensi Data &amp; Permintaan Penghapusan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-charcoal-muted">
              <p>
                <strong>[PLACEHOLDER RETENSI]:</strong> Durasi penyimpanan arsip riwayat booking dan
                file bukti transfer menunggu penetapan resmi pemilik usaha pada pengaturan privasi.
              </p>
              <p>
                Anda berhak meminta koreksi atau penghapusan data pribadi untuk transaksi yang sudah
                selesai dengan menghubungi pengelola melalui halaman{" "}
                <Link
                  href="/kontak"
                  className="font-semibold text-forest-green underline underline-offset-2"
                >
                  Kontak Resmi
                </Link>
                .
              </p>
            </CardContent>
          </Card>
        </div>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-stone-border pt-6">
          <p className="text-xs text-charcoal-muted">
            Membutuhkan aturan transaksi lengkap? Tinjau halaman Kebijakan Sewa.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/kebijakan-sewa"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Kebijakan Sewa
            </Link>
            <Link
              href="/kontak"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              Kontak Resmi
            </Link>
          </div>
        </footer>
      </article>
    </PublicShell>
  );
}
