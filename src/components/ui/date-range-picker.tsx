"use client";

import * as React from "react";
import type { RentalDurationMode } from "@prisma/client";
import { Calendar, Clock, AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { BUSINESS_TIMEZONE, calculateRentalPeriods } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Mengembalikan tanggal hari ini (YYYY-MM-DD) dalam zona bisnis Asia/Jakarta.
 */
export function getTodayJakartaDateString(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((part) => part.type === "year")?.value ?? "2026";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/**
 * Menambahkan sejumlah hari kalender ke string YYYY-MM-DD secara aman tanpa drift zona waktu.
 */
export function addDaysJakarta(dateStr: string, days: number): string {
  if (!DATE_PATTERN.test(dateStr)) {
    return dateStr;
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  const year = utc.getUTCFullYear();
  const month = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const day = String(utc.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Mengonversi tanggal YYYY-MM-DD (zona Asia/Jakarta) ke objek Date stabil untuk kalkulasi [start, end).
 */
export function jakartaDateStringToDate(dateStr: string, timeHHmm = "09:00"): Date | null {
  if (!DATE_PATTERN.test(dateStr)) {
    return null;
  }
  const parsed = new Date(`${dateStr}T${timeHHmm}:00+07:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export interface DateRangeChangePayload {
  startDate: string;
  endDate: string;
  periods: number;
  isValid: boolean;
}

export interface DateRangePickerProps {
  startDate: string;
  endDate: string;
  onChange: (value: DateRangeChangePayload) => void;
  mode?: RentalDurationMode;
  gracePeriodMinutes?: number | null;
  minDate?: string;
  disabled?: boolean;
  label?: string;
  error?: string;
  compact?: boolean;
  className?: string;
}

export function evaluateDateRange(
  startDate: string,
  endDate: string,
  mode: RentalDurationMode = "CALENDAR_DAY",
  gracePeriodMinutes?: number | null,
): { periods: number; isValid: boolean; validationError: string | null } {
  if (!startDate && !endDate) {
    return { periods: 0, isValid: false, validationError: null };
  }
  if (!startDate || !endDate) {
    return {
      periods: 0,
      isValid: false,
      validationError: "Pilih tanggal mulai dan tanggal selesai sewa.",
    };
  }

  const start = jakartaDateStringToDate(startDate);
  const end = jakartaDateStringToDate(endDate);
  if (!start || !end) {
    return {
      periods: 0,
      isValid: false,
      validationError: "Format tanggal tidak valid.",
    };
  }

  if (end.getTime() <= start.getTime()) {
    return {
      periods: 0,
      isValid: false,
      validationError: "Tanggal selesai sewa harus setelah tanggal mulai sewa.",
    };
  }

  try {
    const periods = calculateRentalPeriods(start, end, mode, gracePeriodMinutes);
    return { periods, isValid: true, validationError: null };
  } catch (err) {
    return {
      periods: 0,
      isValid: false,
      validationError:
        err instanceof Error ? err.message : "Rentang tanggal sewa tidak valid.",
    };
  }
}

export function DateRangePicker({
  startDate,
  endDate,
  onChange,
  mode = "CALENDAR_DAY",
  gracePeriodMinutes = null,
  minDate,
  disabled = false,
  label = "Periode Sewa",
  error,
  compact = false,
  className,
}: DateRangePickerProps) {
  const startId = React.useId();
  const endId = React.useId();
  const errorId = React.useId();

  const effectiveMinDate = minDate ?? getTodayJakartaDateString();
  const evaluation = evaluateDateRange(startDate, endDate, mode, gracePeriodMinutes);
  const activeError = error ?? evaluation.validationError;

  const modeLabel =
    mode === "CALENDAR_DAY" ? "Hitungan Hari Kalender (WIB)" : "Periode 24 Jam (WIB)";
  const unitLabel = mode === "CALENDAR_DAY" ? "hari" : "periode (24 jam)";

  const handleStartChange = (nextStart: string) => {
    let nextEnd = endDate;
    if (nextStart && (!nextEnd || nextEnd <= nextStart)) {
      nextEnd = addDaysJakarta(nextStart, 1);
    }
    const nextEval = evaluateDateRange(nextStart, nextEnd, mode, gracePeriodMinutes);
    onChange({
      startDate: nextStart,
      endDate: nextEnd,
      periods: nextEval.periods,
      isValid: nextEval.isValid,
    });
  };

  const handleEndChange = (nextEnd: string) => {
    const nextEval = evaluateDateRange(startDate, nextEnd, mode, gracePeriodMinutes);
    onChange({
      startDate,
      endDate: nextEnd,
      periods: nextEval.periods,
      isValid: nextEval.isValid,
    });
  };

  return (
    <div
      className={cn(
        "rounded-2xl border border-stone-border bg-white",
        compact ? "p-3.5" : "p-4 sm:p-5",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="size-4 text-forest-green" aria-hidden="true" />
          <span className="text-sm font-semibold text-forest-green">{label}</span>
        </div>
        <Badge variant="default" size="sm">
          <Clock className="size-3" aria-hidden="true" />
          {modeLabel}
        </Badge>
      </div>

      <div className={cn("mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2", compact && "mt-2.5")}>
        <div className="flex flex-col gap-1">
          <label htmlFor={startId} className="text-xs font-medium text-charcoal-muted">
            Tanggal Mulai (Ambil)
          </label>
          <input
            id={startId}
            type="date"
            value={startDate}
            min={effectiveMinDate}
            disabled={disabled}
            aria-invalid={activeError ? true : undefined}
            aria-describedby={activeError ? errorId : undefined}
            onChange={(event) => handleStartChange(event.target.value)}
            className={cn(
              "h-11 w-full rounded-xl border bg-cream-subtle px-3 text-sm text-charcoal transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-green focus-visible:border-forest-green",
              "disabled:cursor-not-allowed disabled:opacity-60",
              activeError ? "border-danger" : "border-stone-border hover:border-sand-beige",
            )}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={endId} className="text-xs font-medium text-charcoal-muted">
            Tanggal Selesai (Kembali)
          </label>
          <input
            id={endId}
            type="date"
            value={endDate}
            min={startDate ? addDaysJakarta(startDate, 1) : effectiveMinDate}
            disabled={disabled}
            aria-invalid={activeError ? true : undefined}
            aria-describedby={activeError ? errorId : undefined}
            onChange={(event) => handleEndChange(event.target.value)}
            className={cn(
              "h-11 w-full rounded-xl border bg-cream-subtle px-3 text-sm text-charcoal transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-green focus-visible:border-forest-green",
              "disabled:cursor-not-allowed disabled:opacity-60",
              activeError ? "border-danger" : "border-stone-border hover:border-sand-beige",
            )}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        {activeError ? (
          <p id={errorId} role="alert" className="flex items-center gap-1.5 font-medium text-danger">
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{activeError}</span>
          </p>
        ) : evaluation.isValid ? (
          <p className="font-medium text-forest-green">
            Durasi terhitung:{" "}
            <span className="font-semibold">
              {evaluation.periods} {unitLabel}
            </span>
          </p>
        ) : (
          <p className="text-charcoal-muted">
            Pilih tanggal ambil dan tanggal kembali untuk menghitung durasi &amp; ketersediaan.
          </p>
        )}
        <span className="text-charcoal-muted">Zona waktu: {BUSINESS_TIMEZONE}</span>
      </div>
    </div>
  );
}
