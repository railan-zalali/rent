import { describe, expect, it } from "vitest";
import {
  calculateRentalPeriods,
  formatDateJakarta,
  formatDateTimeJakarta,
  formatRupiah,
} from "@/lib/format";

describe("formatRupiah", () => {
  it("formats zero and positive BigInt amounts cleanly", () => {
    expect(formatRupiah(0n)).toBe("Rp 0");
    expect(formatRupiah(45000n)).toBe("Rp 45.000");
    expect(formatRupiah(1250000n)).toBe("Rp 1.250.000");
    expect(formatRupiah(98765432100n)).toBe("Rp 98.765.432.100");
  });

  it("formats negative values and optional prefix flag", () => {
    expect(formatRupiah(-25000n)).toBe("-Rp 25.000");
    expect(formatRupiah(150000n, { withPrefix: false })).toBe("150.000");
    expect(formatRupiah(-150000n, { withPrefix: false })).toBe("-150.000");
  });

  it("truncates integer number inputs safely", () => {
    expect(formatRupiah(75000)).toBe("Rp 75.000");
  });
});

describe("Asia/Jakarta date formatting", () => {
  it("formats UTC timestamps into Asia/Jakarta date and datetime strings", () => {
    // 2027-01-10T18:30:00Z = 2027-01-11 01:30 WIB (next calendar day in Asia/Jakarta)
    const utcDate = new Date("2027-01-10T18:30:00.000Z");
    expect(formatDateJakarta(utcDate)).toContain("11");
    expect(formatDateJakarta(utcDate)).toContain("2027");

    const dateTime = formatDateTimeJakarta(utcDate);
    expect(dateTime).toContain("11");
    expect(dateTime).toContain("01");
    expect(dateTime).toContain("30");
    expect(dateTime.endsWith("WIB")).toBe(true);
  });

  it("throws on invalid date string", () => {
    expect(() => formatDateJakarta("not-a-date")).toThrow();
  });
});

describe("calculateRentalPeriods", () => {
  it("defaults to CALENDAR_DAY (Option A) using Asia/Jakarta boundaries", () => {
    const start = new Date("2027-01-10T09:00:00+07:00");
    const end = new Date("2027-01-12T17:00:00+07:00");
    expect(calculateRentalPeriods(start, end)).toBe(2);
  });

  it("returns minimum 1 day when start and end fall on the same Jakarta calendar day", () => {
    const start = new Date("2027-01-10T08:00:00+07:00");
    const end = new Date("2027-01-10T20:00:00+07:00");
    expect(calculateRentalPeriods(start, end, "CALENDAR_DAY")).toBe(1);
  });

  it("calculates PERIOD_24H accurately with and without grace period", () => {
    const start = new Date("2027-01-10T09:00:00+07:00");
    const exactOneDay = new Date("2027-01-11T09:00:00+07:00");
    const oneDayPlus30Min = new Date("2027-01-11T09:30:00+07:00");
    const oneDayPlus2Hours = new Date("2027-01-11T11:00:00+07:00");

    expect(calculateRentalPeriods(start, exactOneDay, "PERIOD_24H")).toBe(1);
    expect(calculateRentalPeriods(start, oneDayPlus30Min, "PERIOD_24H")).toBe(2);
    expect(calculateRentalPeriods(start, oneDayPlus30Min, "PERIOD_24H", 60)).toBe(1);
    expect(calculateRentalPeriods(start, oneDayPlus2Hours, "PERIOD_24H", 60)).toBe(2);
  });

  it("rejects invalid intervals where rentalEnd <= rentalStart", () => {
    const t = new Date("2027-01-10T09:00:00+07:00");
    expect(() => calculateRentalPeriods(t, t)).toThrow();
    expect(() => calculateRentalPeriods(t, new Date(t.getTime() - 1000))).toThrow();
  });

  it("rejects Invalid Date inputs on both CALENDAR_DAY and PERIOD_24H", () => {
    const valid = new Date("2027-01-10T09:00:00+07:00");
    const invalid = new Date("invalid-date");
    expect(() => calculateRentalPeriods(invalid, valid, "CALENDAR_DAY")).toThrow();
    expect(() => calculateRentalPeriods(valid, invalid, "CALENDAR_DAY")).toThrow();
    expect(() => calculateRentalPeriods(invalid, valid, "PERIOD_24H")).toThrow();
    expect(() => calculateRentalPeriods(valid, invalid, "PERIOD_24H")).toThrow();
  });
});
