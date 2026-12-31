import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, FileText, ShieldCheck } from "lucide-react";
import { getProductBySlug } from "@/lib/catalog-data";
import { getPublicStoreConfig } from "@/lib/store-config";
import { PublicShell } from "@/components/layout/public-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlaceholderBanner } from "@/components/ui/placeholder-banner";
import { ProductCard, ProductDetailClient } from "@/components/storefront";

type SearchParamsRecord = Record<string, string | string[] | undefined>;

function getSingleParam(params: SearchParamsRecord, key: string): string {
  const value = params[key];
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return value?.trim() ?? "";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getProductBySlug(slug);

  if (!product) {
    return {
      title: "Produk Tidak Ditemukan",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: product.name,
    description:
      product.shortDescription ??
      `Sewa ${product.name} di Cahaya Outdoor Ciwidey. Cek ketersediaan tanggal dan estimasi biaya secara transparan.`,
    alternates: {
      canonical: `/produk/${product.slug}`,
    },
    robots: {
      index: !product.isPlaceholder,
      follow: true,
    },
  };
}

export default async function ProdukDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParamsRecord>;
}) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const [config, result] = await Promise.all([
    getPublicStoreConfig(),
    getProductBySlug(slug),
  ]);

  if (!result.product) {
    notFound();
  }

  const { product, relatedProducts, dataSource } = result;
  const initialStart = getSingleParam(resolvedSearchParams, "start");
  const initialEnd = getSingleParam(resolvedSearchParams, "end");
  const specEntries = Object.entries(product.specifications);
  const holdHours = Math.max(1, Math.round(config.holdDurationMinutes / 60));

  return (
    <PublicShell config={config}>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {/* Breadcrumb & Back */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-charcoal-muted">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/" className="hover:text-forest-green hover:underline">
                  Beranda
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/katalog" className="hover:text-forest-green hover:underline">
                  Katalog
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href={`/kategori/${product.categorySlug}`}
                  className="hover:text-forest-green hover:underline"
                >
                  {product.categoryName}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-forest-green">
                {product.name}
              </li>
            </ol>
          </nav>

          <Link
            href="/katalog"
            className="inline-flex items-center gap-1 font-medium text-forest-green hover:underline"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Kembali ke Katalog</span>
          </Link>
        </div>

        {dataSource === "PLACEHOLDER_OFFLINE" && (
          <div className="mt-5">
            <PlaceholderBanner mode="offline" />
          </div>
        )}

        {/* Interactive Gallery + Date Picker + PriceSummary + Add to Cart */}
        <div className="mt-6">
          <ProductDetailClient
            product={{
              id: product.id,
              sku: product.sku,
              slug: product.slug,
              name: product.name,
              categoryName: product.categoryName,
              categorySlug: product.categorySlug,
              shortDescription: product.shortDescription,
              pricePerPeriod: product.pricePerPeriod.toString(),
              depositAmount: product.depositAmount.toString(),
              rentableStock: product.rentableStock,
              maintenanceStock: product.maintenanceStock,
              quarantinedStock: product.quarantinedStock,
              availableStock: product.availableStock,
              isFeatured: product.isFeatured,
              isPlaceholder: product.isPlaceholder,
              images: product.images,
            }}
            rentalDurationMode={config.rentalDurationMode}
            gracePeriodMinutes={config.gracePeriodMinutes}
            depositEnabled={config.depositEnabled}
            holdDurationMinutes={config.holdDurationMinutes}
            initialStart={initialStart}
            initialEnd={initialEnd}
          />
        </div>

        {/* Description, Specifications & Policy Summary */}
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <FileText className="size-4.5 text-forest-green" aria-hidden="true" />
                  <CardTitle>Deskripsi &amp; Spesifikasi Produk</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-sm leading-relaxed text-charcoal-muted">
                  {product.description ??
                    product.shortDescription ??
                    "Deskripsi rinci produk menunggu pembaruan dari pemilik Cahaya Outdoor."}
                </p>

                {specEntries.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-stone-border">
                    <dl className="divide-y divide-stone-border/70 text-sm">
                      {specEntries.map(([key, value]) => (
                        <div
                          key={key}
                          className="grid grid-cols-1 gap-1 bg-white px-4 py-3 sm:grid-cols-3 sm:gap-4"
                        >
                          <dt className="font-medium text-charcoal-muted">{key}</dt>
                          <dd className="text-charcoal sm:col-span-2">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <Card variant="cream">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="size-4.5 text-forest-green" aria-hidden="true" />
                  <CardTitle>Ringkasan Kebijakan Sewa</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-charcoal-muted">
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 size-4 shrink-0 text-forest-green" aria-hidden="true" />
                  <p>
                    <strong className="text-charcoal">Aturan Durasi:</strong>{" "}
                    {config.rentalDurationMode === "CALENDAR_DAY"
                      ? "Hari kalender (WIB)."
                      : "Periode 24 jam (WIB)."}{" "}
                    Masa hold status PENDING adalah {holdHours} jam.
                  </p>
                </div>

                <p className="leading-relaxed">
                  <strong className="text-charcoal">Verifikasi Pembayaran:</strong> Transfer manual
                  mendukung {config.allowPartialPaymentConfirmation ? "DP & Lunas" : "Lunas"} dan
                  diverifikasi manual oleh Admin terhadap mutasi rekening.
                </p>

                <p className="leading-relaxed">
                  <strong className="text-charcoal">Inspeksi Pengembalian:</strong> Unit yang
                  dikembalikan melewati inspeksi kondisi sebelum kembali ke stok layak sewa.
                </p>

                <div className="pt-2">
                  <Link
                    href="/kebijakan-sewa"
                    className="text-xs font-semibold text-forest-green underline underline-offset-4 hover:text-deep-green"
                  >
                    Baca Kebijakan Sewa Selengkapnya
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 border-t border-stone-border pt-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
                  Perlengkapan Terkait
                </p>
                <h2 className="mt-1.5 font-heading text-2xl font-bold text-forest-green">
                  Lengkapi Kebutuhan Perjalanan Anda
                </h2>
              </div>
              <Link
                href="/katalog"
                className="text-sm font-semibold text-forest-green hover:underline"
              >
                Lihat Semua Katalog
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProducts.map((related) => (
                <ProductCard
                  key={related.id}
                  product={related}
                  durationMode={config.rentalDurationMode}
                  depositEnabled={config.depositEnabled}
                  startDate={initialStart || undefined}
                  endDate={initialEnd || undefined}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </PublicShell>
  );
}
