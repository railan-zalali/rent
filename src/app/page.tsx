import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  Compass,
  ExternalLink,
  MapPin,
  ShieldCheck,
  Sparkles,
  Tent,
  Truck,
} from "lucide-react";
import { getCatalogProducts, getCategories } from "@/lib/catalog-data";
import { getPublicStoreConfig } from "@/lib/store-config";
import { PublicShell } from "@/components/layout/public-shell";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PlaceholderBanner } from "@/components/ui/placeholder-banner";
import {
  FaqAccordion,
  HeroDateSearch,
  ProductCard,
  type FaqItem,
} from "@/components/storefront";

export const metadata: Metadata = {
  title: "Cahaya Outdoor — Rental Perlengkapan Camping Ciwidey",
  description:
    "Sewa perlengkapan camping terawat di Ciwidey, Kabupaten Bandung. Cek ketersediaan berdasarkan tanggal sewa, transparansi biaya & deposit terpisah, dan guest checkout cepat.",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
};

function isVerifiedUrl(value: string | null | undefined): value is string {
  return Boolean(value && /^https?:\/\//i.test(value.trim()));
}

export default async function HomePage() {
  const [config, categoriesResult, featuredResult] = await Promise.all([
    getPublicStoreConfig(),
    getCategories(),
    getCatalogProducts({ featuredOnly: true, pageSize: 6, sort: "featured" }),
  ]);

  const featuredProducts = featuredResult.products;
  const categories = categoriesResult.categories;
  const isOffline =
    categoriesResult.dataSource === "PLACEHOLDER_OFFLINE" ||
    featuredResult.dataSource === "PLACEHOLDER_OFFLINE";

  const durationSummary =
    config.rentalDurationMode === "CALENDAR_DAY"
      ? "Hitungan Hari Kalender"
      : "Periode 24 Jam";
  const holdHours = Math.max(1, Math.round(config.holdDurationMinutes / 60));
  const hasInstagram = isVerifiedUrl(config.instagramUrl);

  const advantages = [
    {
      icon: CalendarCheck2,
      title: "Ketersediaan Berbasis Tanggal",
      description:
        "Alokasi kapasitas dirancang berdasarkan rentang tanggal sewa (WIB) agar rencana perjalanan akhir pekan Anda lebih tenang.",
    },
    {
      icon: ShieldCheck,
      title: "Inspeksi & Karantina Terpisah",
      description:
        "Setiap unit yang kembali melewati pemeriksaan kondisi terlebih dahulu sebelum masuk kembali ke stok layak sewa.",
    },
    {
      icon: Sparkles,
      title: "Transparansi Biaya & Deposit",
      description:
        "Aturan durasi tampil jelas sebelum checkout. Apabila deposit aktif, nilainya selalu dipisahkan dari pendapatan sewa.",
    },
    {
      icon: Truck,
      title: "Ambil di Toko atau Antar Zona",
      description:
        "Guest checkout tanpa wajib bikin akun. Pilih ambil sendiri di toko Ciwidey atau layanan pengantaran sesuai zona aktif.",
    },
  ] as const;

  const steps = [
    {
      number: "01",
      title: "Pilih Tanggal & Perlengkapan",
      description:
        "Tentukan tanggal ambil dan kembali, lalu pilih tenda, alat tidur, atau perlengkapan masak sesuai kebutuhan rombongan.",
    },
    {
      number: "02",
      title: "Guest Checkout Transparan",
      description:
        "Isi data penyewa minimal (nama & WhatsApp), pilih ambil di toko atau antar zona, dan tinjau rincian biaya secara utuh.",
    },
    {
      number: "03",
      title: "Transfer Manual & Verifikasi",
      description:
        "Lakukan transfer DP atau lunas dalam masa hold, unggah bukti transfer, lalu tunggu verifikasi manual dari Admin.",
    },
    {
      number: "04",
      title: "Serah-Terima & Kembali Aman",
      description:
        "Cek kelengkapan unit saat serah-terima (verifikasi KTP/SIM fisik tanpa simpan foto KTP), lalu kembalikan untuk inspeksi.",
    },
  ] as const;

  const quickFaqs: FaqItem[] = [
    {
      id: "home-durasi",
      category: "Durasi Sewa",
      question: "Bagaimana cara perhitungan durasi sewa di Cahaya Outdoor?",
      answer: `Saat ini aturan durasi aktif menggunakan skema ${durationSummary} dengan zona waktu bisnis ${config.businessTimezone} (WIB). Jumlah periode otomatis dihitung saat Anda memilih tanggal mulai dan tanggal selesai sewa.`,
    },
    {
      id: "home-pembayaran",
      category: "Pembayaran",
      question: "Apakah bisa membayar DP dulu, dan apakah bukti transfer langsung melunasi?",
      answer: config.allowPartialPaymentConfirmation
        ? `Ya, pembayaran mendukung DP maupun Lunas melalui transfer bank manual dalam masa hold ${holdHours} jam. Mengunggah bukti transfer mengubah status menjadi Bukti Diunggah (SUBMITTED) dan tetap diverifikasi manual oleh Admin sebelum terkonfirmasi.`
        : `Pembayaran dilakukan melalui transfer bank manual dalam masa hold ${holdHours} jam dan wajib diverifikasi manual oleh Admin terhadap mutasi rekening aktual.`,
    },
    {
      id: "home-deposit",
      category: "Deposit",
      question: "Apakah ada biaya deposit (dana jaminan)?",
      answer: config.depositEnabled
        ? "Deposit dapat berlaku untuk produk tertentu dan selalu ditampilkan serta dicatat terpisah dari tarif sewa, lalu dikembalikan sesuai hasil inspeksi."
        : "Saat ini deposit bersifat opsional dan nonaktif secara default. Jika ada item tertentu yang mengenakan deposit, nominalnya selalu ditampilkan terpisah sebelum checkout.",
    },
    {
      id: "home-identitas",
      category: "Serah-Terima",
      question: "Apakah perlu menitipkan atau mengunggah foto KTP?",
      answer:
        "Tidak. Sesuai prinsip minimasi data, petugas hanya melakukan verifikasi KTP/SIM fisik saat serah-terima barang tanpa mengunggah atau menyimpan foto maupun NIK KTP di sistem.",
    },
  ];

  return (
    <PublicShell config={config}>
      {/* Hero Section — Modern Outdoor Premium */}
      <section className="relative overflow-hidden bg-deep-green text-warm-cream">
        {/* Decorative subtle topographic contour SVG (non-photographic vector texture) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 520"
          fill="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.11]"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M-80 410C140 310 300 460 540 360C780 260 940 390 1190 280C1320 220 1420 160 1520 200"
            stroke="#D9C9A8"
            strokeWidth="1.5"
          />
          <path
            d="M-60 320C170 210 360 370 610 260C860 150 1010 290 1260 175C1370 125 1440 95 1520 110"
            stroke="#D9C9A8"
            strokeWidth="1.2"
          />
          <path
            d="M-100 480C180 390 360 510 640 420C900 340 1060 440 1320 350C1410 320 1470 290 1540 310"
            stroke="#6C8766"
            strokeWidth="1.4"
          />
          <path
            d="M80 90C310 150 480 40 740 120C980 190 1160 65 1490 95"
            stroke="#6C8766"
            strokeWidth="1.1"
          />
        </svg>

        <div className="relative mx-auto max-w-6xl px-4 pt-14 pb-20 sm:px-6 sm:pt-20 sm:pb-24 lg:px-8">
          <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-moss-green/45 bg-forest-green/70 px-3.5 py-1.5 text-xs font-medium text-sand-beige">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Ciwidey, Kabupaten Bandung, Jawa Barat</span>
              </div>

              <h1 className="mt-6 font-heading text-3xl leading-[1.12] font-bold tracking-tight text-white sm:text-5xl lg:text-[3.35rem]">
                Perlengkapan Camping Siap Pakai untuk Perjalanan Tenang di Alam Ciwidey.
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-warm-cream/85 sm:text-lg">
                Jelajahi katalog terkurasi {config.brandName}, pilih tanggal perjalanan Anda, dan
                lihat rincian biaya sewa secara transparan sebelum checkout — tanpa perlu ribet
                membuat akun.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/katalog"
                  className={buttonVariants({
                    variant: "secondary",
                    size: "lg",
                    className: "border-sand-beige bg-sand-beige text-deep-green hover:bg-sand-light",
                  })}
                >
                  <span>Jelajahi Katalog</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/cara-sewa"
                  className={buttonVariants({
                    variant: "outline",
                    size: "lg",
                    className:
                      "border-warm-cream/35 text-warm-cream hover:border-warm-cream hover:bg-white/10",
                  })}
                >
                  Pelajari Cara Sewa
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-2xl border border-moss-green/35 bg-forest-green/65 p-5 backdrop-blur-xs">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-sand-beige uppercase">
                  Aturan Transparan Aktif
                </p>
                <dl className="mt-3.5 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3 border-b border-moss-green/25 pb-2.5">
                    <dt className="text-warm-cream/75">Perhitungan Durasi</dt>
                    <dd className="font-semibold text-white">{durationSummary}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-b border-moss-green/25 pb-2.5">
                    <dt className="text-warm-cream/75">Masa Hold PENDING</dt>
                    <dd className="font-semibold text-white">{holdHours} Jam</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-b border-moss-green/25 pb-2.5">
                    <dt className="text-warm-cream/75">Opsi Transfer Manual</dt>
                    <dd className="font-semibold text-white">
                      {config.allowPartialPaymentConfirmation ? "DP & Lunas" : "Lunas"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-warm-cream/75">Deposit Jaminan</dt>
                    <dd className="font-semibold text-white">
                      {config.depositEnabled ? "Aktif (Terpisah)" : "Opsional (Nonaktif)"}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          {/* Embedded Hero Date Search Bar */}
          <div className="mt-10">
            <HeroDateSearch
              rentalDurationMode={config.rentalDurationMode}
              gracePeriodMinutes={config.gracePeriodMinutes}
            />
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
              Kategori Perlengkapan
            </p>
            <h2 className="mt-2 font-heading text-2xl font-bold text-forest-green sm:text-3xl">
              Susun Kebutuhan Camp Sesuai Rencana Anda
            </h2>
          </div>
          <Link
            href="/katalog"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-green transition-colors hover:text-deep-green"
          >
            <span>Lihat Semua Produk</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link key={category.id} href={`/kategori/${category.slug}`} className="group block">
              <Card interactive className="flex h-full flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex size-10 items-center justify-center rounded-xl border border-sand-beige bg-warm-cream text-forest-green transition-colors group-hover:bg-forest-green group-hover:text-warm-cream">
                      <Tent className="size-5" aria-hidden="true" />
                    </span>
                    <div className="flex items-center gap-1.5">
                      {category.isPlaceholder && (
                        <Badge variant="sand" size="sm">
                          Placeholder
                        </Badge>
                      )}
                      <Badge variant="default" size="sm">
                        {category.productCount} item
                      </Badge>
                    </div>
                  </div>

                  <h3 className="mt-5 font-heading text-lg font-semibold text-forest-green group-hover:text-deep-green">
                    {category.name}
                  </h3>

                  {category.description && (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-charcoal-muted">
                      {category.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-forest-green">
                  <span>Buka Kategori</span>
                  <ArrowRight
                    className="size-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="border-y border-stone-border bg-cream-subtle py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
                Pilihan Unggulan
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-forest-green sm:text-3xl">
                Perlengkapan yang Paling Sering Dipilih
              </h2>
            </div>

            <Link
              href="/katalog"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              <span>Eksplorasi Katalog Lengkap</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          {isOffline && (
            <div className="mt-6">
              <PlaceholderBanner mode="offline" />
            </div>
          )}

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                durationMode={config.rentalDurationMode}
                depositEnabled={config.depositEnabled}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Service Advantages Section */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
            Standar Layanan Cahaya Outdoor
          </p>
          <h2 className="mt-2 font-heading text-2xl font-bold text-forest-green sm:text-3xl">
            Dirancang Rapi dari Katalog Hingga Pengembalian
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">
            Bukan sekadar daftar harga — setiap tahap mulai dari cek tanggal, rincian biaya,
            verifikasi transfer, hingga inspeksi pengembalian dikelola transparan.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {advantages.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-6">
                <span className="flex size-11 items-center justify-center rounded-xl border border-sand-beige bg-warm-cream text-forest-green">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-heading text-base font-semibold text-forest-green">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                  {item.description}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 4 Steps How to Rent */}
      <section className="border-y border-stone-border bg-sand-light/45 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
                Alur Penyewaan
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-forest-green sm:text-3xl">
                4 Langkah Mudah Menyewa Perlengkapan
              </h2>
            </div>
            <Link
              href="/cara-sewa"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-green hover:text-deep-green"
            >
              <span>Baca Panduan Lengkap</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <ol className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <li key={step.number}>
                <Card className="flex h-full flex-col p-6">
                  <span className="font-heading text-2xl font-bold text-moss-dark/70 tabular-nums">
                    {step.number}
                  </span>
                  <h3 className="mt-3 font-heading text-base font-semibold text-forest-green">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                    {step.description}
                  </p>
                </Card>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Conditional Destinations & Testimonials Staging Notice (Strict Zero-Fabrication Policy) */}
      {!config.isStorefrontPublished && (
        <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card variant="cream" className="p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-moss-dark uppercase">
                  <Compass className="size-4" aria-hidden="true" />
                  Destinasi Camping Sekitar Ciwidey
                </span>
                <Badge variant="sand" size="sm">
                  Placeholder Staging
                </Badge>
              </div>
              <h3 className="mt-3 font-heading text-lg font-semibold text-forest-green">
                Panduan Destinasi Menunggu Kurasi Pemilik
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                Sesuai kebijakan keakuratan informasi, rekomendasi area camping sekitar Ciwidey dan
                estimasi jarak dari toko hanya ditampilkan setelah alamat resmi dan panduan lokasi
                diverifikasi pemilik Cahaya Outdoor.
              </p>
            </Card>

            <Card variant="cream" className="p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-moss-dark uppercase">
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Ulasan Penyewa Asli
                </span>
                <Badge variant="sand" size="sm">
                  Placeholder Staging
                </Badge>
              </div>
              <h3 className="mt-3 font-heading text-lg font-semibold text-forest-green">
                Testimoni Hanya dari Pelanggan Terverifikasi
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                Kami tidak menampilkan ulasan karangan maupun rating fiktif. Bagian testimoni akan
                aktif secara otomatis setelah ulasan asli dari pelanggan Cahaya Outdoor disahkan
                untuk publikasi.
              </p>
            </Card>
          </div>
        </section>
      )}

      {/* Conditional Official Instagram Band (rendered ONLY if verified URL exists) */}
      {hasInstagram && config.instagramUrl && (
        <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 lg:px-8">
          <Card variant="sand" className="p-6 sm:p-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3.5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-forest-green text-warm-cream">
                  <Camera className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-[0.14em] text-moss-dark uppercase">
                    Kanal Resmi
                  </p>
                  <h2 className="mt-1 font-heading text-xl font-bold text-forest-green">
                    Ikuti Dokumentasi Peralatan di Instagram
                  </h2>
                  <p className="mt-1 text-sm text-charcoal-muted">
                    Lihat pembaruan stok dan kondisi perlengkapan resmi {config.brandName}.
                  </p>
                </div>
              </div>

              <a
                href={config.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                <span>Buka Instagram Resmi</span>
                <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            </div>
          </Card>
        </section>
      )}

      {/* Quick FAQ Section */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
              Pertanyaan Umum
            </p>
            <h2 className="mt-2 font-heading text-2xl font-bold text-forest-green sm:text-3xl">
              Hal yang Sering Ditanyakan Sebelum Sewa
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
              Masih punya pertanyaan soal durasi, transfer manual, atau kebijakan pengembalian?
              Lihat daftar FAQ lengkap atau hubungi kami.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/faq" className={buttonVariants({ variant: "outline", size: "md" })}>
                Lihat Semua FAQ
              </Link>
              <Link
                href="/kebijakan-sewa"
                className={buttonVariants({ variant: "ghost", size: "md" })}
              >
                Kebijakan Sewa
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8">
            <FaqAccordion items={quickFaqs} defaultOpenIds={["home-durasi"]} />
          </div>
        </div>
      </section>

      {/* Bottom Editorial CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
        <Card variant="dark" className="overflow-hidden p-8 sm:p-12">
          <CardContent className="flex flex-col items-start justify-between gap-6 p-0 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.16em] text-sand-beige uppercase">
                Siap Berangkat ke Ciwidey?
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-white sm:text-3xl">
                Pilih Perlengkapan Anda Sekarang dan Hitung Estimasi Biaya Secara Transparan.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-warm-cream/80">
                Susun keranjang sewa Anda langsung dari ponsel tanpa kewajiban membuat akun
                terlebih dahulu.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/katalog"
                className={buttonVariants({
                  variant: "secondary",
                  size: "lg",
                  className: "border-sand-beige bg-sand-beige text-deep-green hover:bg-sand-light",
                })}
              >
                <span>Mulai Pilih Alat</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/kontak"
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className:
                    "border-warm-cream/35 text-warm-cream hover:border-warm-cream hover:bg-white/10",
                })}
              >
                Info Lokasi &amp; Kontak
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    </PublicShell>
  );
}
