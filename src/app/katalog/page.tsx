import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Calendar, ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import {
  getCatalogProducts,
  getCategories,
  type CatalogSortOption,
} from "@/lib/catalog-data";
import { getPublicStoreConfig } from "@/lib/store-config";
import { PublicShell } from "@/components/layout/public-shell";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { evaluateDateRange } from "@/components/ui/date-range-picker";
import { EmptyState } from "@/components/ui/empty-state";
import { PlaceholderBanner } from "@/components/ui/placeholder-banner";
import { CatalogFilters, ProductCard } from "@/components/storefront";

export const metadata: Metadata = {
  title: "Katalog Perlengkapan Camping",
  description:
    "Telusuri katalog lengkap perlengkapan camping Cahaya Outdoor di Ciwidey. Filter berdasarkan kategori, rentang harga, ketersediaan, dan tanggal sewa.",
  alternates: {
    canonical: "/katalog",
  },
  robots: {
    index: true,
    follow: true,
  },
};

type SearchParamsRecord = Record<string, string | string[] | undefined>;

const VALID_SORTS = new Set<CatalogSortOption>([
  "featured",
  "price_asc",
  "price_desc",
  "name_asc",
  "newest",
]);

function getSingleParam(params: SearchParamsRecord, key: string): string {
  const value = params[key];
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return value?.trim() ?? "";
}

function parsePositiveBigInt(raw: string): bigint | undefined {
  if (!raw || !/^\d+$/.test(raw)) return undefined;
  return BigInt(raw);
}

function parsePage(raw: string): number {
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function parseSort(raw: string): CatalogSortOption {
  return VALID_SORTS.has(raw as CatalogSortOption)
    ? (raw as CatalogSortOption)
    : "featured";
}

function buildPageHref(basePath: string, params: SearchParamsRecord, targetPage: number): string {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (key === "page") continue;
    const single = Array.isArray(value) ? value[0] : value;
    if (single && single.trim().length > 0) {
      next.set(key, single.trim());
    }
  }
  if (targetPage > 1) {
    next.set("page", String(targetPage));
  }
  const qs = next.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export default async function KatalogPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const resolvedParams = await searchParams;

  const q = getSingleParam(resolvedParams, "q");
  const kategori = getSingleParam(resolvedParams, "kategori");
  const start = getSingleParam(resolvedParams, "start");
  const end = getSingleParam(resolvedParams, "end");
  const minPriceStr = getSingleParam(resolvedParams, "minPrice");
  const maxPriceStr = getSingleParam(resolvedParams, "maxPrice");
  const availableRaw = getSingleParam(resolvedParams, "available");
  const available = availableRaw === "true" || availableRaw === "1";
  const sort = parseSort(getSingleParam(resolvedParams, "sort"));
  const page = parsePage(getSingleParam(resolvedParams, "page"));

  const [config, categoriesResult, catalogResult] = await Promise.all([
    getPublicStoreConfig(),
    getCategories(),
    getCatalogProducts({
      search: q || undefined,
      categorySlug: kategori || undefined,
      minPrice: parsePositiveBigInt(minPriceStr),
      maxPrice: parsePositiveBigInt(maxPriceStr),
      availableOnly: available,
      sort,
      page,
      pageSize: 12,
    }),
  ]);

  const dateEvaluation = evaluateDateRange(
    start,
    end,
    config.rentalDurationMode,
    config.gracePeriodMinutes,
  );
  const unitLabel = config.rentalDurationMode === "CALENDAR_DAY" ? "hari" : "periode (24 jam)";

  return (
    <PublicShell config={config}>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {/* Editorial Page Header */}
        <header className="max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
            Katalog Sewa • Ciwidey
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold text-forest-green sm:text-4xl">
            Katalog Perlengkapan Camping
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">
            Temukan tenda, perlengkapan tidur, dan alat masak outdoor yang terawat. Gunakan filter
            tanggal, kategori, dan rentang harga untuk menyesuaikan dengan rencana perjalanan Anda.
          </p>
        </header>

        {catalogResult.dataSource === "PLACEHOLDER_OFFLINE" && (
          <div className="mt-6">
            <PlaceholderBanner mode="offline" />
          </div>
        )}

        {/* Filters */}
        <div className="mt-8">
          <CatalogFilters
            categories={categoriesResult.categories.map((c) => ({
              slug: c.slug,
              name: c.name,
              productCount: c.productCount,
            }))}
            rentalDurationMode={config.rentalDurationMode}
            gracePeriodMinutes={config.gracePeriodMinutes}
            initialValues={{
              q,
              kategori,
              start,
              end,
              minPrice: minPriceStr,
              maxPrice: maxPriceStr,
              available,
              sort,
            }}
          />
        </div>

        {/* Active Result Metadata & Date Range Banner */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-charcoal-muted">
            Menampilkan{" "}
            <strong className="font-semibold text-forest-green tabular-nums">
              {catalogResult.products.length}
            </strong>{" "}
            dari{" "}
            <strong className="font-semibold text-forest-green tabular-nums">
              {catalogResult.total}
            </strong>{" "}
            produk
            {q ? (
              <>
                {" "}
                untuk kata kunci <strong className="text-charcoal">&ldquo;{q}&rdquo;</strong>
              </>
            ) : null}
          </p>

          {dateEvaluation.isValid && start && end && (
            <Badge variant="moss" size="md">
              <Calendar className="size-3.5" aria-hidden="true" />
              <span>
                Periode: {start} s/d {end} ({dateEvaluation.periods} {unitLabel})
              </span>
            </Badge>
          )}
        </div>

        {/* Product Grid or Empty State */}
        {catalogResult.products.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={SearchX}
              title="Tidak ada perlengkapan yang cocok"
              description="Coba ubah kata kunci pencarian, perluas rentang harga, atau hapus sebagian filter yang aktif."
              actionLabel="Reset Semua Filter"
              actionHref="/katalog"
            />
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {catalogResult.products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                durationMode={config.rentalDurationMode}
                depositEnabled={config.depositEnabled}
                startDate={dateEvaluation.isValid ? start : undefined}
                endDate={dateEvaluation.isValid ? end : undefined}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {catalogResult.totalPages > 1 && (
          <nav
            aria-label="Navigasi halaman katalog"
            className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-stone-border pt-6"
          >
            <p className="text-xs text-charcoal-muted">
              Halaman{" "}
              <strong className="text-forest-green tabular-nums">{catalogResult.page}</strong> dari{" "}
              <strong className="text-forest-green tabular-nums">{catalogResult.totalPages}</strong>
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {catalogResult.page > 1 ? (
                <Link
                  href={buildPageHref("/katalog", resolvedParams, catalogResult.page - 1)}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  <span>Sebelumnya</span>
                </Link>
              ) : (
                <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-border px-3.5 text-xs font-medium text-charcoal-muted opacity-50">
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  <span>Sebelumnya</span>
                </span>
              )}

              {Array.from({ length: catalogResult.totalPages }, (_, idx) => idx + 1).map(
                (pageNum) => {
                  const isCurrent = pageNum === catalogResult.page;
                  return (
                    <Link
                      key={pageNum}
                      href={buildPageHref("/katalog", resolvedParams, pageNum)}
                      aria-current={isCurrent ? "page" : undefined}
                      className={buttonVariants({
                        variant: isCurrent ? "primary" : "outline",
                        size: "sm",
                        className: "min-w-9 px-3 tabular-nums",
                      })}
                    >
                      {pageNum}
                    </Link>
                  );
                },
              )}

              {catalogResult.page < catalogResult.totalPages ? (
                <Link
                  href={buildPageHref("/katalog", resolvedParams, catalogResult.page + 1)}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
              ) : (
                <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-border px-3.5 text-xs font-medium text-charcoal-muted opacity-50">
                  <span>Berikutnya</span>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </span>
              )}
            </div>
          </nav>
        )}
      </div>
    </PublicShell>
  );
}
