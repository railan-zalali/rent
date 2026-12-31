"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import type { RentalDurationMode } from "@prisma/client";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useCart, type CartItem } from "@/components/providers/cart-provider";
import { formatRupiah } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { DateRangePicker, evaluateDateRange } from "@/components/ui/date-range-picker";
import { EmptyState } from "@/components/ui/empty-state";
import { PriceSummary } from "@/components/ui/price-summary";
import { useToast } from "@/components/ui/toast";

export interface CartClientProps {
  rentalDurationMode: RentalDurationMode;
  gracePeriodMinutes?: number | null;
  depositEnabled: boolean;
  holdDurationMinutes: number;
}

export function CartClient({
  rentalDurationMode,
  gracePeriodMinutes = null,
  depositEnabled,
  holdDurationMinutes,
}: CartClientProps) {
  const {
    items,
    rentalStart,
    rentalEnd,
    itemCount,
    updateQuantity,
    removeItem,
    setDateRange,
    clearCart,
  } = useCart();
  const { info } = useToast();

  const [itemPendingDelete, setItemPendingDelete] = React.useState<CartItem | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = React.useState(false);

  const dateEval = evaluateDateRange(
    rentalStart,
    rentalEnd,
    rentalDurationMode,
    gracePeriodMinutes,
  );
  const effectivePeriods = dateEval.isValid ? dateEval.periods : 1;

  const itemsSubtotal = items.reduce(
    (sum, item) => sum + item.unitPricePreview * BigInt(item.quantity) * BigInt(effectivePeriods),
    0n,
  );

  const depositTotal = items.reduce(
    (sum, item) => sum + (item.depositPreview ?? 0n) * BigInt(item.quantity),
    0n,
  );

  const unitLabel = rentalDurationMode === "CALENDAR_DAY" ? "/ hari" : "/ 24 jam";
  const holdHours = Math.max(1, Math.round(holdDurationMinutes / 60));

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Keranjang sewa Anda masih kosong"
        description="Jelajahi katalog perlengkapan camping Cahaya Outdoor, pilih tanggal perjalanan, dan tambahkan item yang Anda butuhkan."
        actionLabel="Jelajahi Katalog"
        actionHref="/katalog"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left column: Date range + item list */}
      <div className="space-y-6 lg:col-span-8">
        <DateRangePicker
          label="Periode Sewa untuk Seluruh Item di Keranjang"
          startDate={rentalStart}
          endDate={rentalEnd}
          mode={rentalDurationMode}
          gracePeriodMinutes={gracePeriodMinutes}
          onChange={({ startDate, endDate }) => setDateRange(startDate, endDate)}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-charcoal">
            Menampilkan <strong className="text-forest-green">{items.length} jenis item</strong>{" "}
            ({itemCount} total unit)
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setConfirmClearOpen(true)}
            leftIcon={<Trash2 className="size-3.5" />}
            className="text-danger hover:bg-danger-bg hover:text-danger"
          >
            Kosongkan Keranjang
          </Button>
        </div>

        <ul className="space-y-4">
          {items.map((item) => {
            const lineSubtotal =
              item.unitPricePreview * BigInt(item.quantity) * BigInt(effectivePeriods);
            const imgUrl = item.imageUrl ?? "/placeholder-gear.svg";
            const isSvgOrPlaceholder =
              Boolean(item.isPlaceholderImage) || imgUrl.endsWith(".svg");
            const reachedMax =
              item.maxStockPreview !== undefined && item.quantity >= item.maxStockPreview;

            return (
              <li key={item.productId}>
                <Card className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <Link
                      href={`/produk/${item.slug}`}
                      className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl border border-stone-border bg-cream-subtle sm:w-32"
                    >
                      <Image
                        src={imgUrl}
                        alt={item.name}
                        fill
                        unoptimized={isSvgOrPlaceholder}
                        sizes="(max-width: 640px) 100vw, 128px"
                        className="object-cover"
                      />
                      {item.isPlaceholderImage && (
                        <Badge
                          variant="sand"
                          size="sm"
                          className="absolute top-2 left-2 bg-sand-light/95"
                        >
                          Placeholder
                        </Badge>
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col gap-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          {item.categoryName && (
                            <p className="text-[11px] font-semibold tracking-[0.12em] text-moss-dark uppercase">
                              {item.categoryName}
                            </p>
                          )}
                          <h2 className="mt-0.5 font-heading text-base font-semibold text-forest-green">
                            <Link href={`/produk/${item.slug}`} className="hover:underline">
                              {item.name}
                            </Link>
                          </h2>
                          <p className="mt-0.5 text-xs text-charcoal-muted">
                            SKU: {item.sku} •{" "}
                            <span className="tabular-nums">
                              {formatRupiah(item.unitPricePreview)} {unitLabel}
                            </span>
                          </p>
                        </div>

                        <div className="text-left sm:text-right">
                          <p className="text-[11px] text-charcoal-muted">
                            Estimasi ({effectivePeriods}{" "}
                            {rentalDurationMode === "CALENDAR_DAY" ? "hari" : "periode"})
                          </p>
                          <p className="font-heading text-base font-bold tabular-nums text-forest-green">
                            {formatRupiah(lineSubtotal)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-border/60 pt-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (item.quantity <= 1) {
                                setItemPendingDelete(item);
                              } else {
                                updateQuantity(item.productId, item.quantity - 1);
                              }
                            }}
                            aria-label={`Kurangi jumlah ${item.name}`}
                            className="inline-flex size-9 items-center justify-center rounded-lg border border-stone-border bg-cream-subtle text-forest-green transition-colors hover:bg-sand-light"
                          >
                            <Minus className="size-3.5" aria-hidden="true" />
                          </button>
                          <span className="min-w-8 text-center text-sm font-semibold tabular-nums text-forest-green">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={reachedMax}
                            onClick={() =>
                              updateQuantity(item.productId, item.quantity + 1)
                            }
                            aria-label={`Tambah jumlah ${item.name}`}
                            className="inline-flex size-9 items-center justify-center rounded-lg border border-stone-border bg-cream-subtle text-forest-green transition-colors hover:bg-sand-light disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <Plus className="size-3.5" aria-hidden="true" />
                          </button>

                          {item.maxStockPreview !== undefined && (
                            <span className="ml-1 text-xs text-charcoal-muted">
                              Maks. {item.maxStockPreview} unit
                            </span>
                          )}
                        </div>

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setItemPendingDelete(item)}
                          leftIcon={<Trash2 className="size-3.5" />}
                          className="text-danger hover:bg-danger-bg hover:text-danger"
                        >
                          Hapus
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Right column: Price Summary + CTA */}
      <div className="lg:col-span-4">
        <div className="sticky top-24 space-y-4">
          <PriceSummary
            title="Estimasi Keranjang"
            itemsSubtotal={itemsSubtotal}
            depositEnabled={depositEnabled}
            depositTotal={depositTotal}
            rentalDurationMode={rentalDurationMode}
            periods={effectivePeriods}
            itemCount={itemCount}
            note={`Estimasi UI ini belum termasuk ongkir antar/jemput bila memilih pengiriman. Harga akhir, ketersediaan stok, dan deposit dihitung ulang 100% di server saat checkout. Masa hold PENDING: ${holdHours} jam.`}
          />

          <div className="space-y-2.5">
            <Link
              href="/checkout"
              className={buttonVariants({
                variant: "primary",
                size: "lg",
                fullWidth: true,
              })}
            >
              <span>Lanjut ke Checkout</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>

            <Link
              href="/katalog"
              className={buttonVariants({
                variant: "outline",
                size: "md",
                fullWidth: true,
              })}
            >
              Tambah Perlengkapan Lain
            </Link>
          </div>
        </div>
      </div>

      {/* Confirm delete single item */}
      <ConfirmModal
        open={itemPendingDelete !== null}
        onClose={() => setItemPendingDelete(null)}
        onConfirm={() => {
          if (itemPendingDelete) {
            removeItem(itemPendingDelete.productId);
            info("Item dihapus", `${itemPendingDelete.name} dihapus dari keranjang.`);
          }
          setItemPendingDelete(null);
        }}
        title="Hapus item dari keranjang?"
        description={
          itemPendingDelete
            ? `Item "${itemPendingDelete.name}" akan dihapus dari daftar sewa Anda.`
            : undefined
        }
        confirmLabel="Ya, Hapus Item"
        cancelLabel="Batal"
        variant="danger"
      />

      {/* Confirm clear cart */}
      <ConfirmModal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          clearCart();
          setConfirmClearOpen(false);
          info("Keranjang dikosongkan", "Semua item telah dihapus dari keranjang.");
        }}
        title="Kosongkan seluruh keranjang?"
        description="Seluruh perlengkapan yang sudah Anda pilih akan dihapus dari keranjang lokal."
        confirmLabel="Ya, Kosongkan"
        cancelLabel="Batal"
        variant="danger"
      />
    </div>
  );
}
