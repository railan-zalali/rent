import type { RentalDurationMode } from "@prisma/client";

export const BUSINESS_TIMEZONE = "Asia/Jakarta";
const MS_PER_DAY = 86_400_000;
const MS_PER_MINUTE = 60_000;

/**
 * Format nominal Rupiah dari BigInt (atau integer) tanpa risiko floating-point precision loss.
 * Contoh: 150000n -> "Rp 150.000", -25000n -> "-Rp 25.000".
 */
export function formatRupiah(amount: bigint | number, options?: { withPrefix?: boolean }): string {
  const withPrefix = options?.withPrefix ?? true;
  const value = typeof amount === "bigint" ? amount : BigInt(Math.trunc(amount));
  const isNegative = value < 0n;
  const absStr = (isNegative ? -value : value).toString();
  const grouped = absStr.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const formatted = withPrefix ? `Rp ${grouped}` : grouped;
  return isNegative ? `-${formatted}` : formatted;
}

function toDate(value: Date | string): Date {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Tanggal tidak valid.");
  }
  return date;
}

export function formatDateJakarta(value: Date | string): string {
  const date = toDate(value);
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: BUSINESS_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTimeJakarta(value: Date | string): string {
  const date = toDate(value);
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: BUSINESS_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${formatted} WIB`;
}

function getJakartaDayStamp(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  return Date.UTC(year, month - 1, day);
}

/**
 * Menghitung jumlah periode sewa pada interval setengah-terbuka [rentalStart, rentalEnd).
 * - Default Opsi A: CALENDAR_DAY (selisih hari kalender pada zona Asia/Jakarta, minimal 1 hari).
 * - Alternatif konfigurasi: PERIOD_24H (kelipatan 24 jam dengan grace period opsional, minimal 1 periode).
 */
export function calculateRentalPeriods(
  rentalStart: Date,
  rentalEnd: Date,
  mode: RentalDurationMode = "CALENDAR_DAY",
  gracePeriodMinutes?: number | null,
): number {
  if (Number.isNaN(rentalStart.getTime()) || Number.isNaN(rentalEnd.getTime())) {
    throw new Error("Tanggal sewa tidak valid.");
  }

  const diffMs = rentalEnd.getTime() - rentalStart.getTime();
  if (!Number.isFinite(diffMs) || diffMs <= 0) {
    throw new Error("Waktu selesai sewa harus lebih akhir dari waktu mulai sewa.");
  }

  if (mode === "CALENDAR_DAY") {
    const startDay = getJakartaDayStamp(rentalStart);
    const endDay = getJakartaDayStamp(rentalEnd);
    const dayDiff = Math.round((endDay - startDay) / MS_PER_DAY);
    return Math.max(1, dayDiff);
  }

  const graceMs =
    typeof gracePeriodMinutes === "number" &&
    Number.isFinite(gracePeriodMinutes) &&
    gracePeriodMinutes > 0
      ? gracePeriodMinutes * MS_PER_MINUTE
      : 0;
  const effectiveMs = Math.max(1, diffMs - graceMs);
  return Math.max(1, Math.ceil(effectiveMs / MS_PER_DAY));
}
