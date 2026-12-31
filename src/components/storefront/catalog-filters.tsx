"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { RentalDurationMode } from "@prisma/client";
import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import type { CatalogSortOption } from "@/lib/catalog-data";
import { useCart } from "@/components/providers/cart-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DateRangePicker, evaluateDateRange } from "@/components/ui/date-range-picker";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export interface CatalogFilterCategoryOption {
  slug: string;
  name: string;
  productCount: number;
}

export interface CatalogFilterInitialValues {
  q: string;
  kategori: string;
  start: string;
  end: string;
  minPrice: string;
  maxPrice: string;
  available: boolean;
  sort: CatalogSortOption;
}

export interface CatalogFiltersProps {
  categories: readonly CatalogFilterCategoryOption[];
  rentalDurationMode: RentalDurationMode;
  gracePeriodMinutes?: number | null;
  initialValues: CatalogFilterInitialValues;
  basePath?: string;
  hideCategorySelect?: boolean;
}

const SORT_OPTIONS = [
  { value: "featured", label: "Unggulan" },
  { value: "price_asc", label: "Harga Terendah" },
  { value: "price_desc", label: "Harga Tertinggi" },
  { value: "name_asc", label: "Nama A–Z" },
  { value: "newest", label: "Terbaru" },
] as const;

export function CatalogFilters(props: CatalogFiltersProps) {
  const { initialValues } = props;
  const resetKey = [
    initialValues.q,
    initialValues.kategori,
    initialValues.start,
    initialValues.end,
    initialValues.minPrice,
    initialValues.maxPrice,
    String(initialValues.available),
    initialValues.sort,
  ].join("|");

  return <CatalogFiltersInner key={resetKey} {...props} />;
}

function CatalogFiltersInner({
  categories,
  rentalDurationMode,
  gracePeriodMinutes = null,
  initialValues,
  basePath = "/katalog",
  hideCategorySelect = false,
}: CatalogFiltersProps) {
  const router = useRouter();
  const { setDateRange } = useCart();

  const [q, setQ] = React.useState(initialValues.q);
  const [kategori, setKategori] = React.useState(initialValues.kategori);
  const [start, setStart] = React.useState(initialValues.start);
  const [end, setEnd] = React.useState(initialValues.end);
  const [minPrice, setMinPrice] = React.useState(initialValues.minPrice);
  const [maxPrice, setMaxPrice] = React.useState(initialValues.maxPrice);
  const [available, setAvailable] = React.useState(initialValues.available);
  const [sort, setSort] = React.useState<CatalogSortOption>(initialValues.sort);
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
  const [priceError, setPriceError] = React.useState<string | null>(null);
  const [dateError, setDateError] = React.useState<string | null>(null);

  const availableId = React.useId();

  const activeFilterCount = [
    q.trim().length > 0,
    !hideCategorySelect && kategori.length > 0,
    start.length > 0 && end.length > 0,
    minPrice.trim().length > 0,
    maxPrice.trim().length > 0,
    available,
    sort !== "featured",
  ].filter(Boolean).length;

  const pushFilters = (next: {
    q: string;
    kategori: string;
    start: string;
    end: string;
    minPrice: string;
    maxPrice: string;
    available: boolean;
    sort: CatalogSortOption;
  }) => {
    setPriceError(null);
    setDateError(null);

    const parsedMin = next.minPrice.trim() ? Number(next.minPrice.trim()) : null;
    const parsedMax = next.maxPrice.trim() ? Number(next.maxPrice.trim()) : null;

    if (
      (parsedMin !== null && (!Number.isFinite(parsedMin) || parsedMin < 0)) ||
      (parsedMax !== null && (!Number.isFinite(parsedMax) || parsedMax < 0))
    ) {
      setPriceError("Masukkan nominal harga Rupiah yang valid (angka >= 0).");
      return;
    }

    if (parsedMin !== null && parsedMax !== null && parsedMin > parsedMax) {
      setPriceError("Harga minimum tidak boleh lebih besar dari harga maksimum.");
      return;
    }

    const hasAnyDate = Boolean(next.start || next.end);
    if (hasAnyDate) {
      const evalResult = evaluateDateRange(
        next.start,
        next.end,
        rentalDurationMode,
        gracePeriodMinutes,
      );
      if (!evalResult.isValid) {
        setDateError(
          evalResult.validationError ?? "Pilih rentang tanggal sewa yang valid.",
        );
        return;
      }
      setDateRange(next.start, next.end);
    }

    const params = new URLSearchParams();
    if (next.q.trim()) params.set("q", next.q.trim());
    if (!hideCategorySelect && next.kategori) params.set("kategori", next.kategori);
    if (next.start && next.end) {
      params.set("start", next.start);
      params.set("end", next.end);
    }
    if (parsedMin !== null) params.set("minPrice", String(Math.trunc(parsedMin)));
    if (parsedMax !== null) params.set("maxPrice", String(Math.trunc(parsedMax)));
    if (next.available) params.set("available", "true");
    if (next.sort !== "featured") params.set("sort", next.sort);

    const query = params.toString();
    router.push(query ? `${basePath}?${query}` : basePath);
    setMobileFiltersOpen(false);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    pushFilters({ q, kategori, start, end, minPrice, maxPrice, available, sort });
  };

  const handleSortChange = (nextSort: CatalogSortOption) => {
    setSort(nextSort);
    pushFilters({
      q,
      kategori,
      start,
      end,
      minPrice,
      maxPrice,
      available,
      sort: nextSort,
    });
  };

  const handleReset = () => {
    setQ("");
    setKategori("");
    setStart("");
    setEnd("");
    setMinPrice("");
    setMaxPrice("");
    setAvailable(false);
    setSort("featured");
    setPriceError(null);
    setDateError(null);
    router.push(basePath);
    setMobileFiltersOpen(false);
  };

  return (
    <section
      aria-label="Filter dan pencarian katalog"
      className="rounded-2xl border border-stone-border bg-white p-4 shadow-[var(--shadow-editorial)] sm:p-6"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Top bar: Search + Sort + Mobile Toggle */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-6 lg:col-span-5">
            <Input
              type="search"
              label="Cari Perlengkapan"
              placeholder="Cari nama produk, SKU, atau kategori..."
              value={q}
              onChange={(event) => setQ(event.target.value)}
              leftAdornment={<Search className="size-4" />}
            />
          </div>

          {!hideCategorySelect && (
            <div className="md:col-span-3">
              <Select
                label="Kategori"
                value={kategori}
                onChange={(event) => setKategori(event.target.value)}
                options={[
                  { value: "", label: "Semua Kategori" },
                  ...categories.map((cat) => ({
                    value: cat.slug,
                    label: `${cat.name} (${cat.productCount})`,
                  })),
                ]}
              />
            </div>
          )}

          <div className={hideCategorySelect ? "md:col-span-4 lg:col-span-4" : "md:col-span-3 lg:col-span-4"}>
            <Select
              label="Urutkan"
              value={sort}
              onChange={(event) =>
                handleSortChange(event.target.value as CatalogSortOption)
              }
              options={SORT_OPTIONS}
            />
          </div>
        </div>

        {/* Mobile filter toggle */}
        <div className="flex items-center justify-between gap-2 md:hidden">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            leftIcon={
              mobileFiltersOpen ? (
                <X className="size-3.5" />
              ) : (
                <SlidersHorizontal className="size-3.5" />
              )
            }
          >
            {mobileFiltersOpen ? "Sembunyikan Filter Lanjutan" : "Tanggal & Filter Harga"}
          </Button>
          {activeFilterCount > 0 && (
            <Badge variant="sand" size="sm">
              {activeFilterCount} filter aktif
            </Badge>
          )}
        </div>

        {/* Advanced filter controls: Date range, price range, available only */}
        <div
          className={
            mobileFiltersOpen
              ? "space-y-4 border-t border-stone-border/70 pt-4"
              : "hidden space-y-4 border-t border-stone-border/70 pt-4 md:block"
          }
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <DateRangePicker
                compact
                label="Filter Tanggal Sewa (Opsional)"
                startDate={start}
                endDate={end}
                mode={rentalDurationMode}
                gracePeriodMinutes={gracePeriodMinutes}
                error={dateError ?? undefined}
                onChange={({ startDate, endDate }) => {
                  setDateError(null);
                  setStart(startDate);
                  setEnd(endDate);
                }}
              />
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-stone-border bg-cream-subtle p-4 lg:col-span-5">
              <div>
                <p className="text-sm font-semibold text-forest-green">
                  Rentang Tarif Sewa (Rp)
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-3">
                  <Input
                    type="number"
                    min={0}
                    step={5000}
                    inputMode="numeric"
                    label="Minimum"
                    placeholder="0"
                    value={minPrice}
                    onChange={(event) => {
                      setPriceError(null);
                      setMinPrice(event.target.value);
                    }}
                  />
                  <Input
                    type="number"
                    min={0}
                    step={5000}
                    inputMode="numeric"
                    label="Maksimum"
                    placeholder="250000"
                    value={maxPrice}
                    onChange={(event) => {
                      setPriceError(null);
                      setMaxPrice(event.target.value);
                    }}
                  />
                </div>
                {priceError && (
                  <p role="alert" className="mt-2 text-xs font-medium text-danger">
                    {priceError}
                  </p>
                )}
              </div>

              <label
                htmlFor={availableId}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-stone-border bg-white px-3.5 py-2.5 text-sm text-charcoal transition-colors hover:border-sand-beige"
              >
                <input
                  id={availableId}
                  type="checkbox"
                  checked={available}
                  onChange={(event) => setAvailable(event.target.checked)}
                  className="size-4 rounded border-stone-border accent-forest-green"
                />
                <span className="font-medium">Tampilkan yang tersedia saja</span>
              </label>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-border/70 pt-4">
          <p className="text-xs text-charcoal-muted">
            {activeFilterCount > 0
              ? `${activeFilterCount} kriteria filter aktif tersinkronisasi di URL.`
              : "Gunakan kata kunci, tanggal sewa, atau rentang harga untuk mempersempit hasil."}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {activeFilterCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleReset}
                leftIcon={<RotateCcw className="size-3.5" />}
              >
                Reset Filter
              </Button>
            )}
            <Button
              type="submit"
              variant="primary"
              size="md"
              leftIcon={<Search className="size-4" />}
            >
              Terapkan Filter
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
