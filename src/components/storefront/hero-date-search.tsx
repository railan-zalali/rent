"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { RentalDurationMode } from "@prisma/client";
import { AlertCircle, Calendar, Clock, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  addDaysJakarta,
  evaluateDateRange,
  getTodayJakartaDateString,
} from "@/components/ui/date-range-picker";
import { useCart } from "@/components/providers/cart-provider";
import { BUSINESS_TIMEZONE } from "@/lib/format";

export interface HeroDateSearchProps {
  rentalDurationMode: RentalDurationMode;
  gracePeriodMinutes?: number | null;
}

export function HeroDateSearch({
  rentalDurationMode,
  gracePeriodMinutes = null,
}: HeroDateSearchProps) {
  const router = useRouter();
  const { rentalStart, rentalEnd, setDateRange } = useCart();

  const [startDate, setStartDate] = React.useState(rentalStart);
  const [endDate, setEndDate] = React.useState(rentalEnd);
  const [keyword, setKeyword] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const startId = React.useId();
  const endId = React.useId();
  const keywordId = React.useId();

  const minDate = React.useMemo(() => getTodayJakartaDateString(), []);
  const evaluation = evaluateDateRange(
    startDate,
    endDate,
    rentalDurationMode,
    gracePeriodMinutes,
  );

  const unitLabel = rentalDurationMode === "CALENDAR_DAY" ? "hari" : "periode (24 jam)";
  const modeLabel =
    rentalDurationMode === "CALENDAR_DAY" ? "Hari Kalender (WIB)" : "Periode 24 Jam (WIB)";

  const handleStartChange = (nextStart: string) => {
    setErrorMessage(null);
    setStartDate(nextStart);
    if (nextStart && (!endDate || endDate <= nextStart)) {
      setEndDate(addDaysJakarta(nextStart, 1));
    }
  };

  const handleEndChange = (nextEnd: string) => {
    setErrorMessage(null);
    setEndDate(nextEnd);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const hasAnyDate = Boolean(startDate || endDate);
    if (hasAnyDate && !evaluation.isValid) {
      setErrorMessage(
        evaluation.validationError ??
          "Pastikan tanggal mulai dan tanggal selesai sewa valid.",
      );
      return;
    }

    const params = new URLSearchParams();
    if (keyword.trim()) {
      params.set("q", keyword.trim());
    }
    if (startDate && endDate && evaluation.isValid) {
      params.set("start", startDate);
      params.set("end", endDate);
      setDateRange(startDate, endDate);
    }

    const queryString = params.toString();
    router.push(queryString ? `/katalog?${queryString}` : "/katalog");
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Cek ketersediaan perlengkapan berdasarkan tanggal sewa"
      className="rounded-2xl border border-stone-border bg-white p-4 shadow-[var(--shadow-editorial-lg)] sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-border/70 pb-3">
        <div className="flex items-center gap-2">
          <Calendar className="size-4 text-forest-green" aria-hidden="true" />
          <p className="font-heading text-sm font-semibold text-forest-green">
            Cek Ketersediaan Berdasarkan Tanggal Sewa
          </p>
        </div>
        <Badge variant="default" size="sm">
          <Clock className="size-3" aria-hidden="true" />
          {modeLabel}
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <label
            htmlFor={startId}
            className="mb-1 block text-xs font-medium text-charcoal-muted"
          >
            Tanggal Mulai (Ambil)
          </label>
          <input
            id={startId}
            type="date"
            value={startDate}
            min={minDate}
            onChange={(event) => handleStartChange(event.target.value)}
            className="h-11 w-full rounded-xl border border-stone-border bg-cream-subtle px-3 text-sm text-charcoal transition-colors hover:border-sand-beige focus-visible:border-forest-green focus-visible:ring-2 focus-visible:ring-forest-green focus-visible:outline-none"
          />
        </div>

        <div className="lg:col-span-3">
          <label
            htmlFor={endId}
            className="mb-1 block text-xs font-medium text-charcoal-muted"
          >
            Tanggal Selesai (Kembali)
          </label>
          <input
            id={endId}
            type="date"
            value={endDate}
            min={startDate ? addDaysJakarta(startDate, 1) : minDate}
            onChange={(event) => handleEndChange(event.target.value)}
            className="h-11 w-full rounded-xl border border-stone-border bg-cream-subtle px-3 text-sm text-charcoal transition-colors hover:border-sand-beige focus-visible:border-forest-green focus-visible:ring-2 focus-visible:ring-forest-green focus-visible:outline-none"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <label
            htmlFor={keywordId}
            className="mb-1 block text-xs font-medium text-charcoal-muted"
          >
            Cari Perlengkapan (Opsional)
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-charcoal-muted"
              aria-hidden="true"
            />
            <input
              id={keywordId}
              type="search"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Tenda, sleeping bag, kompor..."
              className="h-11 w-full rounded-xl border border-stone-border bg-cream-subtle pr-3 pl-9 text-sm text-charcoal placeholder:text-charcoal-muted/70 transition-colors hover:border-sand-beige focus-visible:border-forest-green focus-visible:ring-2 focus-visible:ring-forest-green focus-visible:outline-none"
            />
          </div>
        </div>

        <div className="flex items-end sm:col-span-2 lg:col-span-3">
          <Button
            type="submit"
            variant="primary"
            size="md"
            fullWidth
            leftIcon={<Search className="size-4" />}
          >
            Cari di Katalog
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        {errorMessage ? (
          <p role="alert" className="flex items-center gap-1.5 font-medium text-danger">
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </p>
        ) : evaluation.isValid ? (
          <p className="font-medium text-forest-green">
            Durasi terpilih:{" "}
            <span className="font-semibold">
              {evaluation.periods} {unitLabel}
            </span>{" "}
            — tanggal akan tersimpan otomatis ke keranjang.
          </p>
        ) : (
          <p className="text-charcoal-muted">
            Pilih rentang tanggal untuk simulasi durasi sewa, atau langsung telusuri katalog.
          </p>
        )}
        <span className="text-charcoal-muted">Zona waktu: {BUSINESS_TIMEZONE}</span>
      </div>
    </form>
  );
}
