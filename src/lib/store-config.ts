import type { RentalDurationMode } from "@prisma/client";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { BUSINESS_TIMEZONE } from "@/lib/format";

export interface PublicStoreConfig {
  brandName: string;
  businessTimezone: string;
  rentalDurationMode: RentalDurationMode;
  holdDurationMinutes: number;
  turnaroundBufferMinutes: number;
  depositEnabled: boolean;
  allowPartialPaymentConfirmation: boolean;
  requireFullPaymentForHandover: boolean;
  gracePeriodMinutes: number | null;
  lateFeePerPeriod: bigint | null;
  whatsappNumber: string | null;
  storeAddress: string | null;
  mapsUrl: string | null;
  instagramUrl: string | null;
  lateFeePolicyNote: string | null;
  cancellationPolicyNote: string | null;
  depositPolicyNote: string | null;
  isStorefrontPublished: boolean;
  source: "database" | "fallback";
}

/**
 * Fallback konfigurasi aman sesuai keputusan Opsi A pemilik:
 * - Durasi default: CALENDAR_DAY
 * - Turnaround buffer: 0 menit
 * - DP & Lunas boleh konfirmasi: true
 * - Deposit opsional: false (nonaktif default)
 * - Masa hold PENDING: 24 jam (1440 menit)
 * - Tarif denda & data bisnis belum terverifikasi: null (tanpa data karangan)
 */
export const DEFAULT_PUBLIC_STORE_CONFIG: PublicStoreConfig = {
  brandName: "Cahaya Outdoor",
  businessTimezone: BUSINESS_TIMEZONE,
  rentalDurationMode: "CALENDAR_DAY",
  holdDurationMinutes: 1440,
  turnaroundBufferMinutes: 0,
  depositEnabled: false,
  allowPartialPaymentConfirmation: true,
  requireFullPaymentForHandover: false,
  gracePeriodMinutes: null,
  lateFeePerPeriod: null,
  whatsappNumber: null,
  storeAddress: null,
  mapsUrl: null,
  instagramUrl: null,
  lateFeePolicyNote: null,
  cancellationPolicyNote: null,
  depositPolicyNote: null,
  isStorefrontPublished: false,
  source: "fallback",
};

export async function getPublicStoreConfig(): Promise<PublicStoreConfig> {
  if (!isDatabaseConfigured()) {
    return DEFAULT_PUBLIC_STORE_CONFIG;
  }

  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { id: "default" },
      select: {
        brandName: true,
        businessTimezone: true,
        rentalDurationMode: true,
        holdDurationMinutes: true,
        turnaroundBufferMinutes: true,
        depositEnabled: true,
        allowPartialPaymentConfirmation: true,
        requireFullPaymentForHandover: true,
        gracePeriodMinutes: true,
        lateFeePerPeriod: true,
        whatsappNumber: true,
        storeAddress: true,
        mapsUrl: true,
        instagramUrl: true,
        lateFeePolicyNote: true,
        cancellationPolicyNote: true,
        depositPolicyNote: true,
        isStorefrontPublished: true,
      },
    });

    if (!setting) {
      return DEFAULT_PUBLIC_STORE_CONFIG;
    }

    return {
      ...setting,
      source: "database",
    };
  } catch {
    return DEFAULT_PUBLIC_STORE_CONFIG;
  }
}
