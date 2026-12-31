"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Search, X } from "lucide-react";
import { Button, Input, Select, type SelectOption } from "@/components/ui";

export interface ModuleFilterConfig {
  param: string;
  label: string;
  allLabel?: string;
  options: readonly SelectOption[];
}

export interface ModuleFilterBarProps {
  searchParam?: string;
  searchLabel?: string;
  searchPlaceholder?: string;
  filters?: readonly ModuleFilterConfig[];
  resultSummary?: string;
}

function ModuleFilterBarInner({
  searchParam = "q",
  searchLabel = "Pencarian",
  searchPlaceholder = "Cari data...",
  filters = [],
  resultSummary,
}: ModuleFilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = React.useTransition();

  const currentSearch = searchParams.get(searchParam) ?? "";
  const [searchDraft, setSearchDraft] = React.useState<string | null>(null);
  const searchValue = searchDraft ?? currentSearch;

  const hasActiveFilters = React.useMemo(() => {
    if (currentSearch.length > 0) return true;
    return filters.some((filter) => (searchParams.get(filter.param) ?? "").length > 0);
  }, [currentSearch, filters, searchParams]);

  const pushParams = React.useCallback(
    (updater: (next: URLSearchParams) => void) => {
      const next = new URLSearchParams(searchParams.toString());
      updater(next);
      next.delete("page");
      const query = next.toString();
      startTransition(() => {
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
      });
    },
    [pathname, router, searchParams],
  );

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchValue.trim();
    setSearchDraft(null);
    pushParams((next) => {
      if (trimmed) {
        next.set(searchParam, trimmed);
      } else {
        next.delete(searchParam);
      }
    });
  };

  const handleClearSearch = () => {
    setSearchDraft(null);
    pushParams((next) => {
      next.delete(searchParam);
    });
  };

  const handleSelectChange = (param: string, value: string) => {
    pushParams((next) => {
      if (value) {
        next.set(param, value);
      } else {
        next.delete(param);
      }
    });
  };

  const handleResetAll = () => {
    setSearchDraft(null);
    pushParams((next) => {
      next.delete(searchParam);
      for (const filter of filters) {
        next.delete(filter.param);
      }
    });
  };

  return (
    <div className="rounded-2xl border border-stone-border bg-white p-4 shadow-[var(--shadow-editorial)]">
      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-col gap-3 lg:flex-row lg:items-end"
      >
        <div className="min-w-0 flex-1">
          <Input
            label={searchLabel}
            value={searchValue}
            onChange={(event) => setSearchDraft(event.target.value)}
            placeholder={searchPlaceholder}
            leftAdornment={<Search className="size-4" />}
            rightAdornment={
              searchValue.length > 0 ? (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Hapus kata kunci pencarian"
                  className="inline-flex size-6 items-center justify-center rounded-md text-charcoal-muted hover:bg-sand-light hover:text-charcoal"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : undefined
            }
          />
        </div>

        {filters.map((filter) => {
          const currentValue = searchParams.get(filter.param) ?? "";
          const selectOptions: SelectOption[] = [
            { value: "", label: filter.allLabel ?? `Semua ${filter.label}` },
            ...filter.options,
          ];

          return (
            <div key={filter.param} className="w-full sm:min-w-44 lg:w-48">
              <Select
                label={filter.label}
                value={currentValue}
                onChange={(event) => handleSelectChange(filter.param, event.target.value)}
                options={selectOptions}
              />
            </div>
          );
        })}

        <div className="flex shrink-0 items-center gap-2">
          <Button type="submit" variant="primary" size="md" loading={isPending}>
            Terapkan
          </Button>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleResetAll}
              leftIcon={<RotateCcw className="size-3.5" />}
            >
              Reset
            </Button>
          )}
        </div>
      </form>

      {resultSummary && (
        <p className="mt-3 border-t border-stone-border/70 pt-2.5 text-xs text-charcoal-muted">
          {resultSummary}
        </p>
      )}
    </div>
  );
}

export function ModuleFilterBar(props: ModuleFilterBarProps) {
  return (
    <React.Suspense
      fallback={
        <div className="h-24 animate-pulse rounded-2xl border border-stone-border bg-white/70" />
      }
    >
      <ModuleFilterBarInner {...props} />
    </React.Suspense>
  );
}
