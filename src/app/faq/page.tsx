import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getPublicStoreConfig } from "@/lib/store-config";
import { PublicShell } from "@/components/layout/public-shell";
import { buttonVariants } from "@/components/ui/button";
import { PlaceholderBanner } from "@/components/ui/placeholder-banner";
import { FaqAccordion, type FaqItem } from "@/components/storefront";

export const metadata: Metadata = {
  title: "Pertanyaan Umum (FAQ)",
  description:
    "Jawaban lengkap atas pertanyaan yang sering diajukan seputar aturan durasi sewa, deposit opsional, transfer manual, pengantaran Ciwidey, dan privasi di Cahaya Outdoor.",
  alternates: {
    canonical: "/faq",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function FaqPage() {
  const config = await getPublicStoreConfig();
  const durationLabel =
    config.rentalDurationMode === "CALENDAR_DAY"
      ? "Hari Kalender (CALENDAR_DAY)"
      : "Periode 24 Jam (PERIOD_24H)";
  const holdHours = Math.max(1, Math.round(config.holdDurationMinutes / 60));

  const faqItems: FaqItem[] = [
    {
      id: "durasi-sewa",
      category: "Durasi & Jadwal",
      question: "Bagaimana sistem menghitung durasi sewa?",
      answer: `Saat ini Cahaya Outdoor menggunakan aturan durasi ${durationLabel} dalam zona waktu bisnis ${config.businessTimezone} (WIB). Jumlah periode otomatis dihitung berdasarkan selisih tanggal ambil dan tanggal kembali (minimal 1 periode), dan ditampilkan jelas sebelum Anda menekan tombol checkout.`,
    },
    {
      id: "guest-checkout",
      category: "Pemesanan",
      question: "Apakah saya harus membuat akun pelanggan untuk menyewa?",
      answer:
        "Tidak perlu. Kami menyediakan alur guest checkout tanpa registrasi akun. Anda cukup mengisi nama penyewa, nomor WhatsApp aktif, dan detail pengambilan atau pengantaran. Status booking nantinya diakses lewat tautan khusus bertoken aman.",
    },
    {
      id: "masa-hold",
      category: "Pembayaran",
      question: "Berapa lama batas waktu pembayaran setelah membuat pesanan?",
      answer: `Pesanan berstatus PENDING memiliki masa hold selama ${holdHours} jam (${config.holdDurationMinutes} menit). Apabila Anda sudah mengunggah bukti transfer dalam masa hold, pesanan tidak dibatalkan otomatis sementara Admin meninjau bukti tersebut.`,
    },
    {
      id: "dp-dan-lunas",
      category: "Pembayaran",
      question: "Apakah pembayaran bisa menggunakan DP atau harus lunas langsung?",
      answer: config.allowPartialPaymentConfirmation
        ? "Keduanya didukung — Anda dapat melakukan transfer DP (status PARTIALLY_PAID) maupun langsung Lunas (status PAID). Setiap bukti transfer yang diunggah tetap wajib diverifikasi manual oleh Admin terhadap mutasi rekening aktual."
        : "Saat ini konfirmasi booking mensyaratkan pembayaran penuh melalui transfer bank manual yang diverifikasi oleh Admin.",
    },
    {
      id: "verifikasi-manual",
      category: "Pembayaran",
      question: "Apakah setelah mengunggah bukti transfer status langsung menjadi lunas?",
      answer:
        "Tidak. Mengunggah bukti transfer hanya mengubah status pembayaran menjadi Bukti Diunggah (SUBMITTED). Status pembayaran baru berubah menjadi PARTIALLY_PAID atau PAID setelah Admin memverifikasi dana masuk secara manual.",
    },
    {
      id: "deposit-opsional",
      category: "Deposit",
      question: "Apakah setiap penyewaan dikenakan biaya deposit (dana jaminan)?",
      answer: config.depositEnabled
        ? "Deposit dapat berlaku untuk produk tertentu dan selalu ditampilkan terpisah dari total sewa. Dana deposit dicatat terpisah dari pendapatan sewa dan dikembalikan sesuai hasil inspeksi barang."
        : "Secara default, deposit bersifat opsional dan saat ini nonaktif. Apabila suatu produk mengenakan deposit, nominalnya selalu ditampilkan pada baris terpisah dari tarif sewa sebelum checkout.",
    },
    {
      id: "antar-jemput",
      category: "Pengambilan & Pengantaran",
      question: "Bisakah perlengkapan diantar ke area camping di Ciwidey?",
      answer:
        "Bisa, selama lokasi tujuan tercakup dalam daftar Zona Pengantaran aktif dan subtotal sewa memenuhi minimum order zona tersebut. Anda juga dapat memilih opsi Ambil di Toko tanpa ongkos kirim.",
    },
    {
      id: "verifikasi-ktp",
      category: "Serah-Terima & Privasi",
      question: "Apakah foto KTP saya akan diunggah dan disimpan di database?",
      answer:
        "Tidak. Sesuai kebijakan minimasi data, petugas hanya melakukan verifikasi fisik KTP/SIM saat serah-terima perlengkapan dan mencatat status verifikasi tanpa menyimpan foto maupun nomor NIK KTP di sistem.",
    },
    {
      id: "denda-pembatalan",
      category: "Kebijakan",
      question: "Bagaimana aturan denda keterlambatan, kerusakan, atau pembatalan?",
      answer:
        "Rincian tarif denda keterlambatan/kerusakan serta potongan pembatalan final sedang menunggu pengesahan tertulis dari pemilik Cahaya Outdoor. Setiap penyesuaian denda atau pengembalian dana nantinya wajib dicatat secara transparan bersama alasan di sistem.",
      isDraftNote: !config.isStorefrontPublished,
    },
  ];

  return (
    <PublicShell config={config}>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <header>
          <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
            Pusat Bantuan
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold text-forest-green sm:text-4xl">
            Pertanyaan yang Sering Diajukan (FAQ)
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">
            Temukan jawaban singkat mengenai perhitungan durasi, pembayaran transfer manual,
            deposit, pengantaran zona Ciwidey, dan kebijakan privasi {config.brandName}.
          </p>
        </header>

        {!config.isStorefrontPublished && (
          <div className="mt-6">
            <PlaceholderBanner
              mode="inline"
              title="Draft FAQ Operasional"
              description="Jawaban di bawah mencerminkan konfigurasi sistem yang aktif saat ini. Butir terkait tarif denda dan kebijakan pembatalan final akan diperbarui setelah disahkan pemilik."
            />
          </div>
        )}

        <div className="mt-8">
          <FaqAccordion items={faqItems} defaultOpenIds={["durasi-sewa", "verifikasi-manual"]} />
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-border bg-cream-subtle p-6">
          <div>
            <p className="font-heading text-base font-semibold text-forest-green">
              Masih ada hal yang ingin dipastikan?
            </p>
            <p className="mt-1 text-sm text-charcoal-muted">
              Pelajari kebijakan lengkap kami atau hubungi tim {config.brandName}.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/kebijakan-sewa"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Kebijakan Sewa
            </Link>
            <Link
              href="/kontak"
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              <span>Kontak Kami</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
