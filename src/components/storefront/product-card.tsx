import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import type { RentalDurationMode } from "@prisma/client";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import type { CatalogProductItem } from "@/lib/catalog-data";
import { formatRupiah } from "@/lib/format";
import { Badge, StockStatusBadge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { QuickAddButton } from "@/components/storefront/quick-add-button";

export interface ProductCardProps {
  product: CatalogProductItem;
  durationMode?: RentalDurationMode;
  depositEnabled?: boolean;
  startDate?: string;
  endDate?: string;
  showQuickAdd?: boolean;
}

export function ProductCard({
  product,
  durationMode = "CALENDAR_DAY",
  depositEnabled = false,
  startDate,
  endDate,
  showQuickAdd = true,
}: ProductCardProps) {
  const unitLabel = durationMode === "CALENDAR_DAY" ? "/ hari" : "/ 24 jam";
  const showDeposit = depositEnabled || product.depositAmount > 0n;
  const isSvgOrPlaceholder =
    product.primaryImage.isPlaceholder || product.primaryImage.url.endsWith(".svg");

  const detailParams = new URLSearchParams();
  if (startDate) detailParams.set("start", startDate);
  if (endDate) detailParams.set("end", endDate);
  const detailHref = detailParams.toString()
    ? `/produk/${product.slug}?${detailParams.toString()}`
    : `/produk/${product.slug}`;

  return (
    <Card interactive className="group flex h-full flex-col overflow-hidden">
      <Link
        href={detailHref}
        className="relative block aspect-[4/3] w-full overflow-hidden border-b border-stone-border/70 bg-cream-subtle"
      >
        <Image
          src={product.primaryImage.url}
          alt={product.primaryImage.altText}
          fill
          unoptimized={isSvgOrPlaceholder}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />

        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {product.isPlaceholder && (
              <Badge variant="sand" size="sm" className="bg-sand-light/95 backdrop-blur-xs">
                Placeholder
              </Badge>
            )}
            {product.isFeatured && (
              <Badge variant="forest" size="sm">
                Unggulan
              </Badge>
            )}
          </div>

          <StockStatusBadge
            available={product.availableStock}
            showCount={false}
            className="shadow-xs"
          />
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={`/kategori/${product.categorySlug}`}
            className="text-[11px] font-semibold tracking-[0.12em] text-moss-dark uppercase transition-colors hover:text-forest-green"
          >
            {product.categoryName}
          </Link>
          <span className="text-[11px] font-medium text-charcoal-muted tabular-nums">
            {product.availableStock > 0
              ? `${product.availableStock} unit layak sewa`
              : "Stok kosong"}
          </span>
        </div>

        <h3 className="mt-2 font-heading text-lg leading-snug font-semibold text-forest-green">
          <Link
            href={detailHref}
            className="transition-colors hover:text-deep-green focus-visible:underline"
          >
            {product.name}
          </Link>
        </h3>

        {product.shortDescription && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-charcoal-muted">
            {product.shortDescription}
          </p>
        )}

        <div className="mt-auto pt-5">
          <div className="flex items-baseline justify-between gap-2 border-t border-stone-border/70 pt-4">
            <div>
              <p className="text-[11px] font-medium tracking-wide text-charcoal-muted uppercase">
                Tarif Sewa {product.isPlaceholder ? "(Contoh)" : ""}
              </p>
              <p className="mt-0.5 font-heading text-xl font-bold tabular-nums text-forest-green">
                {formatRupiah(product.pricePerPeriod)}
                <span className="ml-1 font-sans text-xs font-normal text-charcoal-muted">
                  {unitLabel}
                </span>
              </p>
            </div>
          </div>

          {showDeposit && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-charcoal-muted">
              <ShieldCheck className="size-3.5 shrink-0 text-moss-dark" aria-hidden="true" />
              <span>
                Deposit terpisah:{" "}
                <strong className="font-semibold text-charcoal tabular-nums">
                  {formatRupiah(product.depositAmount)}
                </strong>
                /unit
              </span>
            </p>
          )}

          <div className="mt-4 flex items-center gap-2">
            <Link
              href={detailHref}
              className={buttonVariants({
                variant: "primary",
                size: "sm",
                className: "flex-1 justify-center",
              })}
            >
              <span>Lihat Detail</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>

            {showQuickAdd && (
              <QuickAddButton
                productId={product.id}
                sku={product.sku}
                slug={product.slug}
                name={product.name}
                unitPricePreview={product.pricePerPeriod.toString()}
                depositPreview={product.depositAmount.toString()}
                imageUrl={product.primaryImage.url}
                isPlaceholderImage={product.primaryImage.isPlaceholder}
                categoryName={product.categoryName}
                availableStock={product.availableStock}
              />
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
