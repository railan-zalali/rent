"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import type { RentalDurationMode } from "@prisma/client";
import {
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import type { CatalogProductImage } from "@/lib/catalog-data";
import { formatRupiah } from "@/lib/format";
import { useCart } from "@/components/providers/cart-provider";
import { Badge, StockStatusBadge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { DateRangePicker, evaluateDateRange } from "@/components/ui/date-range-picker";
import { PriceSummary } from "@/components/ui/price-summary";
import { useToast } from "@/components/ui/toast";

export interface SerializedProductDetail {
  id: string;
  sku: string;
  slug: string;
  name: string;
  categoryName: string;
  categorySlug: string;
  shortDescription: string | null;
  pricePerPeriod: string;
  depositAmount: string;
  rentableStock: number;
  maintenanceStock: number;
  quarantinedStock: number;
  availableStock: number;
  isFeatured: boolean;
  isPlaceholder: boolean;
  images: CatalogProductImage[];
}

export interface ProductDetailClientProps {
  product: SerializedProductDetail;
  rentalDurationMode: RentalDurationMode;
  gracePeriodMinutes?: number | null;
  depositEnabled: boolean;
  holdDurationMinutes: number;
  initialStart?: string;
  initialEnd?: string;
}

export function ProductDetailClient({
  product,
  rentalDurationMode,
  gracePeriodMinutes = null,
  depositEnabled,
  holdDurationMinutes,
  initialStart = "",
  initialEnd = "",
}: ProductDetailClientProps) {
  const { items, rentalStart, rentalEnd, addItem, setDateRange } = useCart();
  const { success, warning } = useToast();

  const [activeImageIndex, setActiveImageIndex] = React.useState(0);
  const [quantity, setQuantity] = React.useState(1);
  const [dateOverride, setDateOverride] = React.useState<{
    start: string;
    end: string;
  } | null>(() =>
    initialStart || initialEnd ? { start: initialStart, end: initialEnd } : null,
  );
  const [justAdded, setJustAdded] = React.useState(false);

  const startDate = dateOverride ? dateOverride.start : rentalStart;
  const endDate = dateOverride ? dateOverride.end : rentalEnd;

  const activeImage = product.images[activeImageIndex] ?? product.images[0];
  const existingInCart = items.find((item) => item.productId === product.id);

  const unitPrice = BigInt(product.pricePerPeriod);
  const depositPerUnit = BigInt(product.depositAmount);
  const maxSelectable = Math.max(1, product.availableStock);

  const dateEvaluation = evaluateDateRange(
    startDate,
    endDate,
    rentalDurationMode,
    gracePeriodMinutes,
  );
  const effectivePeriods = dateEvaluation.isValid ? dateEvaluation.periods : 1;
  const itemsSubtotal = unitPrice * BigInt(quantity) * BigInt(effectivePeriods);
  const depositTotal = depositPerUnit * BigInt(quantity);
  const showDeposit = depositEnabled || depositPerUnit > 0n;

  const unitLabel = rentalDurationMode === "CALENDAR_DAY" ? "/ hari" : "/ 24 jam";
  const holdHours = Math.max(1, Math.round(holdDurationMinutes / 60));

  const handleDecrease = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleIncrease = () => {
    setQuantity((prev) => Math.min(maxSelectable, prev + 1));
  };

  const handleAddToCart = () => {
    if (product.availableStock <= 0) {
      warning("Stok tidak tersedia", "Produk ini belum memiliki unit layak sewa saat ini.");
      return;
    }

    const currentQty = existingInCart?.quantity ?? 0;
    if (currentQty >= product.availableStock) {
      warning(
        "Maksimal stok di keranjang tercapai",
        `Keranjang Anda sudah berisi ${currentQty} unit dari total ${product.availableStock} unit layak sewa.`,
      );
      return;
    }

    if (dateEvaluation.isValid && startDate && endDate) {
      setDateRange(startDate, endDate);
    }

    addItem({
      productId: product.id,
      sku: product.sku,
      slug: product.slug,
      name: product.name,
      quantity,
      unitPricePreview: product.pricePerPeriod,
      depositPreview: product.depositAmount,
      imageUrl: activeImage?.url,
      isPlaceholderImage: activeImage?.isPlaceholder ?? product.isPlaceholder,
      categoryName: product.categoryName,
      maxStockPreview: product.availableStock,
    });

    setJustAdded(true);
    success(
      "Berhasil ditambahkan ke keranjang",
      `${quantity}× ${product.name} tersimpan di keranjang sewa.`,
    );
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
      {/* Gallery Column */}
      <div className="lg:col-span-6">
        <div className="overflow-hidden rounded-2xl border border-stone-border bg-white shadow-[var(--shadow-editorial)]">
          <div className="relative aspect-[4/3] w-full bg-cream-subtle">
            {activeImage && (
              <Image
                src={activeImage.url}
                alt={activeImage.altText}
                fill
                priority
                unoptimized={activeImage.isPlaceholder || activeImage.url.endsWith(".svg")}
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            )}

            <div className="absolute inset-x-4 top-4 flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(product.isPlaceholder || activeImage?.isPlaceholder) && (
                  <Badge variant="sand" size="md" className="bg-sand-light/95">
                    Placeholder Visual
                  </Badge>
                )}
                {product.isFeatured && (
                  <Badge variant="forest" size="md">
                    Produk Unggulan
                  </Badge>
                )}
              </div>
              <StockStatusBadge available={product.availableStock} showCount size="md" />
            </div>
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto border-t border-stone-border/70 bg-cream-subtle p-3">
              {product.images.map((image, idx) => {
                const selected = idx === activeImageIndex;
                return (
                  <button
                    key={image.id}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`Tampilkan foto ${idx + 1}: ${image.altText}`}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                      selected
                        ? "border-forest-green ring-2 ring-forest-green/20"
                        : "border-stone-border opacity-75 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={image.url}
                      alt={image.altText}
                      fill
                      unoptimized={image.isPlaceholder || image.url.endsWith(".svg")}
                      sizes="80px"
                      className="object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Stock & Inspection Transparency Card */}
        <div className="mt-4 rounded-2xl border border-stone-border bg-cream-subtle p-4 text-xs text-charcoal-muted">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-forest-green">
              Ringkasan Kondisi Stok (SKU: {product.sku})
            </span>
            <span className="tabular-nums">
              Layak sewa: <strong className="text-charcoal">{product.availableStock}</strong> dari{" "}
              {product.rentableStock} unit
            </span>
          </div>
          {(product.maintenanceStock > 0 || product.quarantinedStock > 0) && (
            <p className="mt-1.5 leading-relaxed">
              {product.maintenanceStock > 0
                ? `${product.maintenanceStock} unit sedang perawatan rutin. `
                : ""}
              {product.quarantinedStock > 0
                ? `${product.quarantinedStock} unit dalam karantina inspeksi pasca-sewa.`
                : ""}
            </p>
          )}
        </div>
      </div>

      {/* Interactive Rental Configurator Column */}
      <div className="space-y-5 lg:col-span-6">
        <div>
          <Link
            href={`/kategori/${product.categorySlug}`}
            className="text-xs font-semibold tracking-[0.14em] text-moss-dark uppercase transition-colors hover:text-forest-green"
          >
            {product.categoryName}
          </Link>
          <h1 className="mt-2 font-heading text-2xl leading-tight font-bold text-forest-green sm:text-3xl">
            {product.name}
          </h1>
          {product.shortDescription && (
            <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">
              {product.shortDescription}
            </p>
          )}
        </div>

        {/* Price Highlight */}
        <div className="rounded-2xl border border-sand-beige bg-sand-light/45 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
                Tarif Sewa {product.isPlaceholder ? "(Contoh Placeholder)" : ""}
              </p>
              <p className="mt-1 font-heading text-3xl font-bold tabular-nums text-forest-green">
                {formatRupiah(unitPrice)}
                <span className="ml-1.5 font-sans text-sm font-normal text-charcoal-muted">
                  {unitLabel}
                </span>
              </p>
            </div>
            <Badge variant="default" size="md">
              Hold {holdHours} jam • DP / Lunas
            </Badge>
          </div>

          {showDeposit && (
            <div className="mt-3 flex items-start gap-2 border-t border-sand-beige/80 pt-3 text-xs text-charcoal">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-moss-dark" aria-hidden="true" />
              <p>
                <strong>Deposit opsional (terpisah dari tarif sewa):</strong>{" "}
                <span className="font-semibold tabular-nums">
                  {formatRupiah(depositPerUnit)}
                </span>{" "}
                / unit. Dikembalikan sesuai hasil inspeksi pengembalian.
              </p>
            </div>
          )}
        </div>

        {/* Date Range Picker */}
        <DateRangePicker
          label="Pilih Tanggal Sewa"
          startDate={startDate}
          endDate={endDate}
          mode={rentalDurationMode}
          gracePeriodMinutes={gracePeriodMinutes}
          onChange={({ startDate: nextStart, endDate: nextEnd, isValid }) => {
            setDateOverride({ start: nextStart, end: nextEnd });
            if (isValid && nextStart && nextEnd) {
              setDateRange(nextStart, nextEnd);
            }
          }}
        />

        {/* Quantity Selector */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-border bg-white p-4">
          <div>
            <p className="text-sm font-semibold text-forest-green">Jumlah Unit</p>
            <p className="text-xs text-charcoal-muted">
              {product.availableStock > 0
                ? `Maksimal ${product.availableStock} unit layak sewa saat ini.`
                : "Saat ini belum ada unit layak sewa."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDecrease}
              disabled={product.availableStock <= 0 || quantity <= 1}
              aria-label="Kurangi jumlah unit"
              className="inline-flex size-10 items-center justify-center rounded-xl border border-stone-border bg-cream-subtle text-forest-green transition-colors hover:bg-sand-light disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <span
              aria-live="polite"
              className="min-w-10 text-center font-heading text-base font-bold tabular-nums text-forest-green"
            >
              {product.availableStock > 0 ? quantity : 0}
            </span>
            <button
              type="button"
              onClick={handleIncrease}
              disabled={product.availableStock <= 0 || quantity >= maxSelectable}
              aria-label="Tambah jumlah unit"
              className="inline-flex size-10 items-center justify-center rounded-xl border border-stone-border bg-cream-subtle text-forest-green transition-colors hover:bg-sand-light disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Live Price Summary Preview */}
        <PriceSummary
          title="Estimasi Biaya Produk Ini"
          itemsSubtotal={itemsSubtotal}
          depositEnabled={depositEnabled}
          depositTotal={depositTotal}
          rentalDurationMode={rentalDurationMode}
          periods={effectivePeriods}
          itemCount={quantity}
          note={
            dateEvaluation.isValid
              ? "Estimasi berdasarkan durasi terpilih. Ketersediaan slot akhir & total tagihan diverifikasi ulang di server saat checkout."
              : "Menampilkan estimasi untuk 1 periode. Pilih tanggal ambil & kembali di atas untuk menghitung total durasi perjalanan Anda."
          }
        />

        {/* Primary CTA */}
        <div className="space-y-3">
          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            disabled={product.availableStock <= 0}
            onClick={handleAddToCart}
            leftIcon={<ShoppingBag className="size-5" />}
          >
            {product.availableStock > 0
              ? "Tambah ke Keranjang"
              : "Stok Belum Tersedia"}
          </Button>

          {(justAdded || existingInCart) && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-success-border bg-success-bg p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-sm text-success">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    {existingInCart
                      ? `${existingInCart.quantity} unit sudah berada di keranjang Anda.`
                      : "Item ditambahkan ke keranjang."}
                  </p>
                  <p className="text-xs opacity-90">
                    Lanjutkan memilih perlengkapan lain atau langsung menuju checkout.
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                <Link
                  href="/keranjang"
                  className={buttonVariants({ variant: "primary", size: "sm" })}
                >
                  <span>Lihat Keranjang</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/checkout"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Checkout
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
