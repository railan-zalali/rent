import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, PackageOpen } from "lucide-react";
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

function buildCategoryPageHref(
  slug: string,
  params: SearchParamsRecord,
  targetPage: number,
): string {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (key === "page" || key === "kategori") continue;
    const single = Array.isArray(value) ? value[0] : value;
    if (single && single.trim().length > 0) {
      next.set(key, single.trim());
    }
  }
  if (targetPage > 1) {
    next.set("page", String(targetPage));
  }
  const qs = next.toString();
  return qs ? `/kategori/${slug}?${qs}` : `/kategori/${slug}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { categories } = await getCategories();
  const category = categories.find((c) => c.slug === slug);

  if (!category) {
    return {
      title: "Kategori Tidak Ditemukan",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${category.name} — Katalog Sewa`,
    description:
      category.description ??
      `Daftar perlengkapan camping kategori ${category.name} di Cahaya Outdoor Ciwidey.`,
    alternates: {
      canonical: `/kategori/${category.slug}`,
    },
    robots: {
      index: !category.isPlaceholder,
      follow: true,
    },
  };
}

export default async function KategoriDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParamsRecord>;
}) {
  const [{ slug }, resolvedParams] = await Promise.all([params, searchParams]);

  const [config, categoriesResult] = await Promise.all([
    getPublicStoreConfig(),
    getCategories(),
  ]);

  const category = categoriesResult.categories.find((c) => c.slug === slug);
  if (!category) {
    notFound();
  }

  const q = getSingleParam(resolvedParams, "q");
  const start = getSingleParam(resolvedParams, "start");
  const end = getSingleParam(resolvedParams, "end");
  const minPriceStr = getSingleParam(resolvedParams, "minPrice");
  const maxPriceStr = getSingleParam(resolvedParams, "maxPrice");
  const availableRaw = getSingleParam(resolvedParams, "available");
  const available = availableRaw === "true" || availableRaw === "1";
  const sort = parseSort(getSingleParam(resolvedParams, "sort"));
  const page = parsePage(getSingleParam(resolvedParams, "page"));

  const catalogResult = await getCatalogProducts({
    categorySlug: category.slug,
    search: q || undefined,
    minPrice: parsePositiveBigInt(minPriceStr),
    maxPrice: parsePositiveBigInt(maxPriceStr),
    availableOnly: available,
    sort,
    page,
    pageSize: 12,
  });

  const dateEvaluation = evaluateDateRange(
    start,
    end,
    config.rentalDurationMode,
    config.gracePeriodMinutes,
  );

  return (
    <PublicShell config={config}>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-charcoal-muted">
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
            <li aria-current="page" className="font-medium text-forest-green">
              {category.name}
            </li>
          </ol>
        </nav>

        <header className="mt-5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
              Kategori Perlengkapan
            </p>
            {category.isPlaceholder && (
              <Badge variant="sand" size="sm">
                Placeholder
              </Badge>
            )}
          </div>
          <h1 className="mt-2 font-heading text-3xl font-bold text-forest-green sm:text-4xl">
            {category.name}
          </h1>
          {category.description && (
            <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">
              {category.description}
            </p>
          )}
        </header>

        {/* Other Categories Quick Switch */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Link
            href="/katalog"
            className="rounded-full border border-stone-border bg-white px-3.5 py-1.5 text-xs font-medium text-charcoal-muted transition-colors hover:border-forest-green hover:text-forest-green"
          >
            Semua Kategori
          </Link>
          {categoriesResult.categories.map((cat) => {
            const active = cat.slug === category.slug;
            return (
              <Link
                key={cat.id}
                href={`/kategori/${cat.slug}`}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "rounded-full border border-forest-green bg-forest-green px-3.5 py-1.5 text-xs font-medium text-warm-cream"
                    : "rounded-full border border-stone-border bg-white px-3.5 py-1.5 text-xs font-medium text-charcoal transition-colors hover:border-forest-green hover:text-forest-green"
                }
              >
                {cat.name} ({cat.productCount})
              </Link>
            );
          })}
        </div>

        {catalogResult.dataSource === "PLACEHOLDER_OFFLINE" && (
          <div className="mt-6">
            <PlaceholderBanner mode="offline" />
          </div>
        )}

        <div className="mt-6">
          <CatalogFilters
            basePath={`/kategori/${category.slug}`}
            hideCategorySelect
            categories={categoriesResult.categories.map((c) => ({
              slug: c.slug,
              name: c.name,
              productCount: c.productCount,
            }))}
            rentalDurationMode={config.rentalDurationMode}
            gracePeriodMinutes={config.gracePeriodMinutes}
            initialValues={{
              q,
              kategori: category.slug,
              start,
              end,
              minPrice: minPriceStr,
              maxPrice: maxPriceStr,
              available,
              sort,
            }}
          />
        </div>

        {catalogResult.products.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={PackageOpen}
              title="Belum ada produk yang cocok di kategori ini"
              description="Coba reset filter kategori ini atau jelajahi seluruh katalog Cahaya Outdoor."
              actionLabel="Lihat Semua Katalog"
              actionHref="/katalog"
            />
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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

        {catalogResult.totalPages > 1 && (
          <nav
            aria-label="Navigasi halaman kategori"
            className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-stone-border pt-6"
          >
            <p className="text-xs text-charcoal-muted">
              Halaman{" "}
              <strong className="text-forest-green tabular-nums">{catalogResult.page}</strong> dari{" "}
              <strong className="text-forest-green tabular-nums">{catalogResult.totalPages}</strong>
            </p>

            <div className="flex items-center gap-2">
              {catalogResult.page > 1 && (
                <Link
                  href={buildCategoryPageHref(category.slug, resolvedParams, catalogResult.page - 1)}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  <span>Sebelumnya</span>
                </Link>
              )}
              {catalogResult.page < catalogResult.totalPages && (
                <Link
                  href={buildCategoryPageHref(category.slug, resolvedParams, catalogResult.page + 1)}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </nav>
        )}
      </div>
    </PublicShell>
  );
}
