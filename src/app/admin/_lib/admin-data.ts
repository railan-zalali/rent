import { redirect } from "next/navigation";
import type {
  BookingStatus,
  FulfillmentType,
  InventoryMovementType,
  PaymentMethod,
  PaymentPurpose,
  PaymentStatus,
  ReturnInspectionStatus,
  ReturnStatus,
  UserRole,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { BUSINESS_TIMEZONE } from "@/lib/format";
import { requireSession, type AuthenticatedActor } from "@/lib/rbac";
import {
  getAdminDashboardSummary,
  getCatalogProducts,
  type DataSource,
  type DashboardSummaryData,
} from "@/lib/catalog-data";
import { getPublicStoreConfig, type PublicStoreConfig } from "@/lib/store-config";

export interface RevenueChartPoint {
  dateKey: string;
  dateLabel: string;
  rentalRevenue: number;
  depositAmount: number;
  bookingCount: number;
}

export interface AdminDashboardViewData {
  summary: DashboardSummaryData;
  totalDepositHeld: bigint;
  rentableStockTotal: number;
  maintenanceStockTotal: number;
  quarantinedStockTotal: number;
  availableStockTotal: number;
  revenueSeries: RevenueChartPoint[];
}

export interface AdminBookingRow {
  id: string;
  bookingCode: string;
  customerName: string;
  customerWhatsapp: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  returnStatus: ReturnStatus;
  fulfillmentType: FulfillmentType;
  rentalStart: Date;
  rentalEnd: Date;
  rentalPeriods: number;
  rentalTotalAmount: bigint;
  depositTotalAmount: bigint;
  paidAmount: bigint;
  itemCount: number;
  holdExpiresAt: Date | null;
  createdAt: Date;
}

export interface AdminPaymentRow {
  id: string;
  paymentCode: string;
  bookingCode: string;
  customerName: string;
  purpose: PaymentPurpose;
  method: PaymentMethod;
  status: PaymentStatus;
  expectedAmount: bigint;
  claimedAmount: bigint | null;
  verifiedAmount: bigint | null;
  senderBankName: string | null;
  senderAccountName: string | null;
  proofCount: number;
  verifiedByName: string | null;
  verifiedAt: Date | null;
  rejectionReason: string | null;
  createdAt: Date;
}

export interface AdminHandoverBookingRow {
  id: string;
  bookingCode: string;
  customerName: string;
  customerWhatsapp: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  fulfillmentType: FulfillmentType;
  deliveryZoneName: string | null;
  rentalStart: Date;
  rentalEnd: Date;
  itemCount: number;
  latestHandover: {
    id: string;
    recipientName: string;
    identityVerified: boolean;
    handedOverAt: Date;
    handedOverByName: string;
    notes: string | null;
  } | null;
}

export interface AdminReturnBookingRow {
  id: string;
  bookingCode: string;
  customerName: string;
  status: BookingStatus;
  returnStatus: ReturnStatus;
  rentalEnd: Date;
  depositTotalAmount: bigint;
  itemCount: number;
  latestReturn: {
    id: string;
    returnedAt: Date;
    inspectionStatus: ReturnInspectionStatus;
    lateMinutes: number;
    lateFeeAmount: bigint;
    damageFeeAmount: bigint;
    lossFeeAmount: bigint;
    totalPenaltyAmount: bigint;
    depositDeductionAmount: bigint;
    depositRefundAmount: bigint;
    processedByName: string;
    inspectedByName: string | null;
  } | null;
}

export interface AdminInventoryMovementRow {
  id: string;
  productSku: string;
  productName: string;
  type: InventoryMovementType;
  quantity: number;
  rentableDelta: number;
  maintenanceDelta: number;
  quarantineDelta: number;
  rentableAfter: number;
  maintenanceAfter: number;
  quarantineAfter: number;
  bookingCode: string | null;
  actorName: string | null;
  reason: string;
  createdAt: Date;
}

export interface AdminCustomerRow {
  id: string;
  fullName: string;
  whatsappNumber: string;
  email: string | null;
  bookingCount: number;
  createdAt: Date;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export interface AdminReportData {
  dataSource: DataSource;
  bookingCountsByStatus: Record<BookingStatus, number>;
  paymentCountsByStatus: Record<PaymentStatus, number>;
  financial: {
    itemsSubtotal: bigint;
    deliveryAndPickupRevenue: bigint;
    otherApprovedFees: bigint;
    discountTotal: bigint;
    netRentalRevenue: bigint;
    totalDepositCollected: bigint;
    totalDepositRefunded: bigint;
    totalDepositDeducted: bigint;
    activeDepositBalance: bigint;
    totalPaidRecorded: bigint;
  };
  stockHealth: {
    totalProducts: number;
    activeProducts: number;
    rentableStockTotal: number;
    availableStockTotal: number;
    maintenanceStockTotal: number;
    quarantinedStockTotal: number;
  };
  revenueSeries: RevenueChartPoint[];
}

export interface AdminSettingsDetail {
  publicConfig: PublicStoreConfig;
  privacyRetentionDays: number | null;
  operatingHoursConfigured: boolean;
  bankAccountsCount: number;
  bankAccountsPreview: Array<{
    bank: string;
    accountNumber: string;
    accountHolder: string;
  }>;
  dataSource: DataSource;
}

const VALID_BOOKING_STATUSES = new Set<BookingStatus>([
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "RENTED",
  "RETURNED",
  "COMPLETED",
  "CANCELLED",
  "EXPIRED",
]);

const VALID_PAYMENT_STATUSES = new Set<PaymentStatus>([
  "UNPAID",
  "SUBMITTED",
  "UNDER_REVIEW",
  "PARTIALLY_PAID",
  "PAID",
  "REJECTED",
  "REFUNDED",
]);

const VALID_RETURN_STATUSES = new Set<ReturnStatus>([
  "NOT_STARTED",
  "PARTIAL",
  "INSPECTION",
  "COMPLETED",
  "ISSUE_RECORDED",
]);

const VALID_USER_ROLES = new Set<UserRole>(["ADMIN", "STAFF"]);

export function parseBookingStatusParam(value?: string): BookingStatus | undefined {
  if (!value) return undefined;
  return VALID_BOOKING_STATUSES.has(value as BookingStatus)
    ? (value as BookingStatus)
    : undefined;
}

export function parsePaymentStatusParam(value?: string): PaymentStatus | undefined {
  if (!value) return undefined;
  return VALID_PAYMENT_STATUSES.has(value as PaymentStatus)
    ? (value as PaymentStatus)
    : undefined;
}

export function parseReturnStatusParam(value?: string): ReturnStatus | undefined {
  if (!value) return undefined;
  return VALID_RETURN_STATUSES.has(value as ReturnStatus)
    ? (value as ReturnStatus)
    : undefined;
}

export function parseUserRoleParam(value?: string): UserRole | undefined {
  if (!value) return undefined;
  return VALID_USER_ROLES.has(value as UserRole) ? (value as UserRole) : undefined;
}

export function pickSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (Array.isArray(value) && value[0]) {
    const trimmed = value[0].trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

/**
 * Memeriksa sesi server-side + validasi status aktif & role terkini di DB.
 * Mengembalikan null bila belum login, akun tidak aktif, atau DB belum terhubung.
 */
export async function getAuthenticatedAdminOrNull(): Promise<AuthenticatedActor | null> {
  try {
    return await requireSession();
  } catch {
    return null;
  }
}

/**
 * Guard utama rute admin terproteksi: redirect ke /admin/login jika tidak valid.
 * Pemanggilan redirect() dilakukan di luar try/catch agar tidak tertangkap sebagai error biasa.
 */
export async function getProtectedAdminActor(): Promise<AuthenticatedActor> {
  const actor = await getAuthenticatedAdminOrNull();
  if (!actor) {
    redirect("/admin/login");
  }
  return actor;
}

function getJakartaDateKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatShortDayJakarta(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: BUSINESS_TIMEZONE,
    day: "2-digit",
    month: "short",
  }).format(date);
}

async function buildLast7DaysRevenueSeries(): Promise<RevenueChartPoint[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  try {
    const now = new Date();
    const startWindow = new Date(now.getTime() - 6 * 86_400_000);
    startWindow.setUTCHours(0, 0, 0, 0);

    const bookings = await prisma.booking.findMany({
      where: {
        createdAt: { gte: startWindow },
        status: { notIn: ["CANCELLED", "EXPIRED"] },
      },
      select: {
        createdAt: true,
        rentalTotalAmount: true,
        depositTotalAmount: true,
      },
    });

    if (bookings.length === 0) {
      return [];
    }

    const buckets = new Map<string, RevenueChartPoint>();
    for (let offset = 6; offset >= 0; offset -= 1) {
      const dayDate = new Date(now.getTime() - offset * 86_400_000);
      const key = getJakartaDateKey(dayDate);
      buckets.set(key, {
        dateKey: key,
        dateLabel: formatShortDayJakarta(dayDate),
        rentalRevenue: 0,
        depositAmount: 0,
        bookingCount: 0,
      });
    }

    for (const b of bookings) {
      const key = getJakartaDateKey(b.createdAt);
      const entry = buckets.get(key);
      if (entry) {
        entry.rentalRevenue += Number(b.rentalTotalAmount);
        entry.depositAmount += Number(b.depositTotalAmount);
        entry.bookingCount += 1;
      }
    }

    return Array.from(buckets.values());
  } catch {
    return [];
  }
}

export async function getAdminDashboardViewData(): Promise<AdminDashboardViewData> {
  const [summary, catalogResult, revenueSeries] = await Promise.all([
    getAdminDashboardSummary(),
    getCatalogProducts({ includeInactive: true, pageSize: 48 }),
    buildLast7DaysRevenueSeries(),
  ]);

  let rentableStockTotal = 0;
  let maintenanceStockTotal = 0;
  let quarantinedStockTotal = 0;
  let availableStockTotal = 0;

  for (const product of catalogResult.products) {
    rentableStockTotal += product.rentableStock;
    maintenanceStockTotal += product.maintenanceStock;
    quarantinedStockTotal += product.quarantinedStock;
    availableStockTotal += product.availableStock;
  }

  let totalDepositHeld = 0n;
  if (isDatabaseConfigured()) {
    try {
      const depositAgg = await prisma.booking.aggregate({
        where: {
          status: { in: ["CONFIRMED", "PREPARING", "RENTED", "RETURNED"] },
        },
        _sum: {
          depositTotalAmount: true,
          depositRefundedAmount: true,
          depositDeductedAmount: true,
        },
      });
      const collected = depositAgg._sum.depositTotalAmount ?? 0n;
      const refunded = depositAgg._sum.depositRefundedAmount ?? 0n;
      const deducted = depositAgg._sum.depositDeductedAmount ?? 0n;
      const net = collected - refunded - deducted;
      totalDepositHeld = net > 0n ? net : 0n;
    } catch {
      totalDepositHeld = 0n;
    }
  }

  return {
    summary,
    totalDepositHeld,
    rentableStockTotal,
    maintenanceStockTotal,
    quarantinedStockTotal,
    availableStockTotal,
    revenueSeries,
  };
}

export async function getAdminBookings(filters: {
  search?: string;
  status?: BookingStatus;
  paymentStatus?: PaymentStatus;
  returnStatus?: ReturnStatus;
}): Promise<{ bookings: AdminBookingRow[]; dataSource: DataSource }> {
  if (!isDatabaseConfigured()) {
    return { bookings: [], dataSource: "PLACEHOLDER_OFFLINE" };
  }

  try {
    const search = filters.search?.trim();
    const rows = await prisma.booking.findMany({
      where: {
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.paymentStatus ? { paymentStatus: filters.paymentStatus } : {}),
        ...(filters.returnStatus ? { returnStatus: filters.returnStatus } : {}),
        ...(search
          ? {
              OR: [
                { bookingCode: { contains: search, mode: "insensitive" } },
                { customerNameSnapshot: { contains: search, mode: "insensitive" } },
                { customerWhatsappSnapshot: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 40,
      select: {
        id: true,
        bookingCode: true,
        customerNameSnapshot: true,
        customerWhatsappSnapshot: true,
        status: true,
        paymentStatus: true,
        returnStatus: true,
        fulfillmentType: true,
        rentalStart: true,
        rentalEnd: true,
        rentalPeriods: true,
        rentalTotalAmount: true,
        depositTotalAmount: true,
        paidAmount: true,
        holdExpiresAt: true,
        createdAt: true,
        _count: { select: { items: true } },
      },
    });

    return {
      bookings: rows.map((row) => ({
        id: row.id,
        bookingCode: row.bookingCode,
        customerName: row.customerNameSnapshot,
        customerWhatsapp: row.customerWhatsappSnapshot,
        status: row.status,
        paymentStatus: row.paymentStatus,
        returnStatus: row.returnStatus,
        fulfillmentType: row.fulfillmentType,
        rentalStart: row.rentalStart,
        rentalEnd: row.rentalEnd,
        rentalPeriods: row.rentalPeriods,
        rentalTotalAmount: row.rentalTotalAmount,
        depositTotalAmount: row.depositTotalAmount,
        paidAmount: row.paidAmount,
        itemCount: row._count.items,
        holdExpiresAt: row.holdExpiresAt,
        createdAt: row.createdAt,
      })),
      dataSource: "DATABASE",
    };
  } catch {
    return { bookings: [], dataSource: "PLACEHOLDER_OFFLINE" };
  }
}

export async function getAdminPaymentQueue(filters: {
  search?: string;
  status?: PaymentStatus;
}): Promise<{
  payments: AdminPaymentRow[];
  counts: {
    waitingReview: number;
    partiallyPaid: number;
    paid: number;
    rejected: number;
  };
  dataSource: DataSource;
}> {
  const emptyCounts = { waitingReview: 0, partiallyPaid: 0, paid: 0, rejected: 0 };

  if (!isDatabaseConfigured()) {
    return { payments: [], counts: emptyCounts, dataSource: "PLACEHOLDER_OFFLINE" };
  }

  try {
    const search = filters.search?.trim();
    const [rows, waitingReview, partiallyPaid, paid, rejected] = await Promise.all([
      prisma.payment.findMany({
        where: {
          ...(filters.status ? { status: filters.status } : {}),
          ...(search
            ? {
                OR: [
                  { paymentCode: { contains: search, mode: "insensitive" } },
                  { senderAccountName: { contains: search, mode: "insensitive" } },
                  { booking: { bookingCode: { contains: search, mode: "insensitive" } } },
                  { booking: { customerNameSnapshot: { contains: search, mode: "insensitive" } } },
                ],
              }
            : {}),
        },
        orderBy: { createdAt: "desc" },
        take: 40,
        select: {
          id: true,
          paymentCode: true,
          purpose: true,
          method: true,
          status: true,
          expectedAmount: true,
          claimedAmount: true,
          verifiedAmount: true,
          senderBankName: true,
          senderAccountName: true,
          verifiedAt: true,
          rejectionReason: true,
          createdAt: true,
          booking: { select: { bookingCode: true, customerNameSnapshot: true } },
          verifiedByUser: { select: { name: true } },
          _count: { select: { proofs: true } },
        },
      }),
      prisma.payment.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
      prisma.payment.count({ where: { status: "PARTIALLY_PAID" } }),
      prisma.payment.count({ where: { status: "PAID" } }),
      prisma.payment.count({ where: { status: "REJECTED" } }),
    ]);

    return {
      payments: rows.map((row) => ({
        id: row.id,
        paymentCode: row.paymentCode,
        bookingCode: row.booking.bookingCode,
        customerName: row.booking.customerNameSnapshot,
        purpose: row.purpose,
        method: row.method,
        status: row.status,
        expectedAmount: row.expectedAmount,
        claimedAmount: row.claimedAmount,
        verifiedAmount: row.verifiedAmount,
        senderBankName: row.senderBankName,
        senderAccountName: row.senderAccountName,
        proofCount: row._count.proofs,
        verifiedByName: row.verifiedByUser?.name ?? null,
        verifiedAt: row.verifiedAt,
        rejectionReason: row.rejectionReason,
        createdAt: row.createdAt,
      })),
      counts: { waitingReview, partiallyPaid, paid, rejected },
      dataSource: "DATABASE",
    };
  } catch {
    return { payments: [], counts: emptyCounts, dataSource: "PLACEHOLDER_OFFLINE" };
  }
}

export async function getAdminHandovers(filters: {
  search?: string;
  status?: BookingStatus;
}): Promise<{ bookings: AdminHandoverBookingRow[]; dataSource: DataSource }> {
  if (!isDatabaseConfigured()) {
    return { bookings: [], dataSource: "PLACEHOLDER_OFFLINE" };
  }

  try {
    const search = filters.search?.trim();
    const allowedStatuses: BookingStatus[] = filters.status
      ? [filters.status]
      : ["CONFIRMED", "PREPARING", "RENTED"];

    const rows = await prisma.booking.findMany({
      where: {
        status: { in: allowedStatuses },
        ...(search
          ? {
              OR: [
                { bookingCode: { contains: search, mode: "insensitive" } },
                { customerNameSnapshot: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { rentalStart: "asc" },
      take: 30,
      select: {
        id: true,
        bookingCode: true,
        customerNameSnapshot: true,
        customerWhatsappSnapshot: true,
        status: true,
        paymentStatus: true,
        fulfillmentType: true,
        deliveryZoneNameSnapshot: true,
        rentalStart: true,
        rentalEnd: true,
        _count: { select: { items: true } },
        handovers: {
          orderBy: { handedOverAt: "desc" },
          take: 1,
          select: {
            id: true,
            recipientName: true,
            identityVerified: true,
            handedOverAt: true,
            notes: true,
            handedOverByUser: { select: { name: true } },
          },
        },
      },
    });

    return {
      bookings: rows.map((row) => {
        const latest = row.handovers[0];
        return {
          id: row.id,
          bookingCode: row.bookingCode,
          customerName: row.customerNameSnapshot,
          customerWhatsapp: row.customerWhatsappSnapshot,
          status: row.status,
          paymentStatus: row.paymentStatus,
          fulfillmentType: row.fulfillmentType,
          deliveryZoneName: row.deliveryZoneNameSnapshot,
          rentalStart: row.rentalStart,
          rentalEnd: row.rentalEnd,
          itemCount: row._count.items,
          latestHandover: latest
            ? {
                id: latest.id,
                recipientName: latest.recipientName,
                identityVerified: latest.identityVerified,
                handedOverAt: latest.handedOverAt,
                handedOverByName: latest.handedOverByUser.name,
                notes: latest.notes,
              }
            : null,
        };
      }),
      dataSource: "DATABASE",
    };
  } catch {
    return { bookings: [], dataSource: "PLACEHOLDER_OFFLINE" };
  }
}

export async function getAdminReturns(filters: {
  search?: string;
  returnStatus?: ReturnStatus;
}): Promise<{ bookings: AdminReturnBookingRow[]; dataSource: DataSource }> {
  if (!isDatabaseConfigured()) {
    return { bookings: [], dataSource: "PLACEHOLDER_OFFLINE" };
  }

  try {
    const search = filters.search?.trim();
    const rows = await prisma.booking.findMany({
      where: {
        status: { in: ["RENTED", "RETURNED", "COMPLETED"] },
        ...(filters.returnStatus ? { returnStatus: filters.returnStatus } : {}),
        ...(search
          ? {
              OR: [
                { bookingCode: { contains: search, mode: "insensitive" } },
                { customerNameSnapshot: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { rentalEnd: "asc" },
      take: 30,
      select: {
        id: true,
        bookingCode: true,
        customerNameSnapshot: true,
        status: true,
        returnStatus: true,
        rentalEnd: true,
        depositTotalAmount: true,
        _count: { select: { items: true } },
        returnRecords: {
          orderBy: { returnedAt: "desc" },
          take: 1,
          select: {
            id: true,
            returnedAt: true,
            inspectionStatus: true,
            lateMinutes: true,
            lateFeeAmount: true,
            damageFeeAmount: true,
            lossFeeAmount: true,
            totalPenaltyAmount: true,
            depositDeductionAmount: true,
            depositRefundAmount: true,
            processedByUser: { select: { name: true } },
            inspectedByUser: { select: { name: true } },
          },
        },
      },
    });

    return {
      bookings: rows.map((row) => {
        const latest = row.returnRecords[0];
        return {
          id: row.id,
          bookingCode: row.bookingCode,
          customerName: row.customerNameSnapshot,
          status: row.status,
          returnStatus: row.returnStatus,
          rentalEnd: row.rentalEnd,
          depositTotalAmount: row.depositTotalAmount,
          itemCount: row._count.items,
          latestReturn: latest
            ? {
                id: latest.id,
                returnedAt: latest.returnedAt,
                inspectionStatus: latest.inspectionStatus,
                lateMinutes: latest.lateMinutes,
                lateFeeAmount: latest.lateFeeAmount,
                damageFeeAmount: latest.damageFeeAmount,
                lossFeeAmount: latest.lossFeeAmount,
                totalPenaltyAmount: latest.totalPenaltyAmount,
                depositDeductionAmount: latest.depositDeductionAmount,
                depositRefundAmount: latest.depositRefundAmount,
                processedByName: latest.processedByUser.name,
                inspectedByName: latest.inspectedByUser?.name ?? null,
              }
            : null,
        };
      }),
      dataSource: "DATABASE",
    };
  } catch {
    return { bookings: [], dataSource: "PLACEHOLDER_OFFLINE" };
  }
}

export async function getAdminInventoryMovements(
  search?: string,
): Promise<{ movements: AdminInventoryMovementRow[]; dataSource: DataSource }> {
  if (!isDatabaseConfigured()) {
    return { movements: [], dataSource: "PLACEHOLDER_OFFLINE" };
  }

  try {
    const query = search?.trim();
    const rows = await prisma.inventoryMovement.findMany({
      where: query
        ? {
            OR: [
              { reason: { contains: query, mode: "insensitive" } },
              { product: { name: { contains: query, mode: "insensitive" } } },
              { product: { sku: { contains: query, mode: "insensitive" } } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        type: true,
        quantity: true,
        rentableDelta: true,
        maintenanceDelta: true,
        quarantineDelta: true,
        rentableAfter: true,
        maintenanceAfter: true,
        quarantineAfter: true,
        reason: true,
        createdAt: true,
        product: { select: { sku: true, name: true } },
        booking: { select: { bookingCode: true } },
        actorUser: { select: { name: true } },
      },
    });

    return {
      movements: rows.map((row) => ({
        id: row.id,
        productSku: row.product.sku,
        productName: row.product.name,
        type: row.type,
        quantity: row.quantity,
        rentableDelta: row.rentableDelta,
        maintenanceDelta: row.maintenanceDelta,
        quarantineDelta: row.quarantineDelta,
        rentableAfter: row.rentableAfter,
        maintenanceAfter: row.maintenanceAfter,
        quarantineAfter: row.quarantineAfter,
        bookingCode: row.booking?.bookingCode ?? null,
        actorName: row.actorUser?.name ?? null,
        reason: row.reason,
        createdAt: row.createdAt,
      })),
      dataSource: "DATABASE",
    };
  } catch {
    return { movements: [], dataSource: "PLACEHOLDER_OFFLINE" };
  }
}

export async function getAdminCustomers(
  search?: string,
): Promise<{ customers: AdminCustomerRow[]; dataSource: DataSource }> {
  if (!isDatabaseConfigured()) {
    return { customers: [], dataSource: "PLACEHOLDER_OFFLINE" };
  }

  try {
    const query = search?.trim();
    const rows = await prisma.customer.findMany({
      where: query
        ? {
            OR: [
              { fullName: { contains: query, mode: "insensitive" } },
              { whatsappNumber: { contains: query, mode: "insensitive" } },
              { email: { contains: query, mode: "insensitive" } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 40,
      select: {
        id: true,
        fullName: true,
        whatsappNumber: true,
        email: true,
        createdAt: true,
        _count: { select: { bookings: true } },
      },
    });

    return {
      customers: rows.map((row) => ({
        id: row.id,
        fullName: row.fullName,
        whatsappNumber: row.whatsappNumber,
        email: row.email,
        bookingCount: row._count.bookings,
        createdAt: row.createdAt,
      })),
      dataSource: "DATABASE",
    };
  } catch {
    return { customers: [], dataSource: "PLACEHOLDER_OFFLINE" };
  }
}

export async function getAdminUsers(filters: {
  search?: string;
  role?: UserRole;
}): Promise<{ users: AdminUserRow[]; dataSource: DataSource }> {
  if (!isDatabaseConfigured()) {
    return { users: [], dataSource: "PLACEHOLDER_OFFLINE" };
  }

  try {
    const query = filters.search?.trim();
    const rows = await prisma.user.findMany({
      where: {
        ...(filters.role ? { role: filters.role } : {}),
        ...(query
          ? {
              OR: [
                { name: { contains: query, mode: "insensitive" } },
                { email: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    return { users: rows, dataSource: "DATABASE" };
  } catch {
    return { users: [], dataSource: "PLACEHOLDER_OFFLINE" };
  }
}

export async function getAdminReportData(): Promise<AdminReportData> {
  const [catalogResult, revenueSeries] = await Promise.all([
    getCatalogProducts({ includeInactive: true, pageSize: 48 }),
    buildLast7DaysRevenueSeries(),
  ]);

  let rentableStockTotal = 0;
  let availableStockTotal = 0;
  let maintenanceStockTotal = 0;
  let quarantinedStockTotal = 0;
  let activeProducts = 0;

  for (const product of catalogResult.products) {
    rentableStockTotal += product.rentableStock;
    availableStockTotal += product.availableStock;
    maintenanceStockTotal += product.maintenanceStock;
    quarantinedStockTotal += product.quarantinedStock;
    if (product.isActive) activeProducts += 1;
  }

  const bookingCountsByStatus: Record<BookingStatus, number> = {
    PENDING: 0,
    CONFIRMED: 0,
    PREPARING: 0,
    RENTED: 0,
    RETURNED: 0,
    COMPLETED: 0,
    CANCELLED: 0,
    EXPIRED: 0,
  };

  const paymentCountsByStatus: Record<PaymentStatus, number> = {
    UNPAID: 0,
    SUBMITTED: 0,
    UNDER_REVIEW: 0,
    PARTIALLY_PAID: 0,
    PAID: 0,
    REJECTED: 0,
    REFUNDED: 0,
  };

  const emptyFinancial = {
    itemsSubtotal: 0n,
    deliveryAndPickupRevenue: 0n,
    otherApprovedFees: 0n,
    discountTotal: 0n,
    netRentalRevenue: 0n,
    totalDepositCollected: 0n,
    totalDepositRefunded: 0n,
    totalDepositDeducted: 0n,
    activeDepositBalance: 0n,
    totalPaidRecorded: 0n,
  };

  const stockHealth = {
    totalProducts: catalogResult.total,
    activeProducts,
    rentableStockTotal,
    availableStockTotal,
    maintenanceStockTotal,
    quarantinedStockTotal,
  };

  if (!isDatabaseConfigured()) {
    return {
      dataSource: "PLACEHOLDER_OFFLINE",
      bookingCountsByStatus,
      paymentCountsByStatus,
      financial: emptyFinancial,
      stockHealth,
      revenueSeries: [],
    };
  }

  try {
    const [bookingGroups, paymentGroups, financialAgg] = await Promise.all([
      prisma.booking.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.booking.groupBy({
        by: ["paymentStatus"],
        _count: { _all: true },
      }),
      prisma.booking.aggregate({
        where: { status: { in: ["CONFIRMED", "PREPARING", "RENTED", "RETURNED", "COMPLETED"] } },
        _sum: {
          itemsSubtotal: true,
          deliveryFee: true,
          pickupFee: true,
          otherApprovedFees: true,
          discountAmount: true,
          rentalTotalAmount: true,
          depositTotalAmount: true,
          depositRefundedAmount: true,
          depositDeductedAmount: true,
          paidAmount: true,
        },
      }),
    ]);

    for (const group of bookingGroups) {
      bookingCountsByStatus[group.status] = group._count._all;
    }
    for (const group of paymentGroups) {
      paymentCountsByStatus[group.paymentStatus] = group._count._all;
    }

    const totalDepositCollected = financialAgg._sum.depositTotalAmount ?? 0n;
    const totalDepositRefunded = financialAgg._sum.depositRefundedAmount ?? 0n;
    const totalDepositDeducted = financialAgg._sum.depositDeductedAmount ?? 0n;
    const activeDepositRaw = totalDepositCollected - totalDepositRefunded - totalDepositDeducted;

    return {
      dataSource: "DATABASE",
      bookingCountsByStatus,
      paymentCountsByStatus,
      financial: {
        itemsSubtotal: financialAgg._sum.itemsSubtotal ?? 0n,
        deliveryAndPickupRevenue:
          (financialAgg._sum.deliveryFee ?? 0n) + (financialAgg._sum.pickupFee ?? 0n),
        otherApprovedFees: financialAgg._sum.otherApprovedFees ?? 0n,
        discountTotal: financialAgg._sum.discountAmount ?? 0n,
        netRentalRevenue: financialAgg._sum.rentalTotalAmount ?? 0n,
        totalDepositCollected,
        totalDepositRefunded,
        totalDepositDeducted,
        activeDepositBalance: activeDepositRaw > 0n ? activeDepositRaw : 0n,
        totalPaidRecorded: financialAgg._sum.paidAmount ?? 0n,
      },
      stockHealth,
      revenueSeries,
    };
  } catch {
    return {
      dataSource: "PLACEHOLDER_OFFLINE",
      bookingCountsByStatus,
      paymentCountsByStatus,
      financial: emptyFinancial,
      stockHealth,
      revenueSeries: [],
    };
  }
}

export function isConfiguredBusinessText(value: string | null | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && !trimmed.includes("[PLACEHOLDER");
}

function isOperatingHoursConfigured(json: unknown): boolean {
  if (!json || typeof json !== "object") return false;
  if (Array.isArray(json)) return json.length > 0;
  const rec = json as Record<string, unknown>;
  if (rec.placeholder === true) return false;
  if (typeof rec.note === "string" && rec.note.includes("[PLACEHOLDER")) return false;
  return Object.keys(rec).length > 0;
}

export async function getAdminSettingsDetail(): Promise<AdminSettingsDetail> {
  const publicConfig = await getPublicStoreConfig();

  if (!isDatabaseConfigured()) {
    return {
      publicConfig,
      privacyRetentionDays: null,
      operatingHoursConfigured: false,
      bankAccountsCount: 0,
      bankAccountsPreview: [],
      dataSource: "PLACEHOLDER_OFFLINE",
    };
  }

  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { id: "default" },
      select: {
        privacyRetentionDays: true,
        operatingHoursJson: true,
        bankAccountsJson: true,
      },
    });

    const bankAccountsPreview: Array<{
      bank: string;
      accountNumber: string;
      accountHolder: string;
    }> = [];

    if (setting?.bankAccountsJson && Array.isArray(setting.bankAccountsJson)) {
      for (const item of setting.bankAccountsJson) {
        if (item && typeof item === "object" && !Array.isArray(item)) {
          const rec = item as Record<string, unknown>;
          const bank =
            typeof rec.bankName === "string"
              ? rec.bankName
              : typeof rec.bank === "string"
                ? rec.bank
                : "";
          const accountNumber =
            typeof rec.accountNumber === "string" ? rec.accountNumber : "";
          const accountHolder =
            typeof rec.accountHolder === "string" ? rec.accountHolder : "";

          const isEntryPlaceholder =
            rec.placeholder === true ||
            !isConfiguredBusinessText(bank) ||
            !isConfiguredBusinessText(accountNumber) ||
            !isConfiguredBusinessText(accountHolder);

          if (!isEntryPlaceholder) {
            bankAccountsPreview.push({
              bank: bank.trim(),
              accountNumber: accountNumber.trim(),
              accountHolder: accountHolder.trim(),
            });
          }
        }
      }
    }

    return {
      publicConfig,
      privacyRetentionDays: setting?.privacyRetentionDays ?? null,
      operatingHoursConfigured: isOperatingHoursConfigured(setting?.operatingHoursJson),
      bankAccountsCount: bankAccountsPreview.length,
      bankAccountsPreview,
      dataSource: publicConfig.source === "database" ? "DATABASE" : "PLACEHOLDER_OFFLINE",
    };
  } catch {
    return {
      publicConfig,
      privacyRetentionDays: null,
      operatingHoursConfigured: false,
      bankAccountsCount: 0,
      bankAccountsPreview: [],
      dataSource: "PLACEHOLDER_OFFLINE",
    };
  }
}

export function formatFulfillmentLabel(type: FulfillmentType): string {
  switch (type) {
    case "STORE_PICKUP":
      return "Ambil di Toko";
    case "DELIVERY_ONLY":
      return "Antar Saja";
    case "DELIVERY_AND_PICKUP":
      return "Antar & Jemput";
  }
}

export function formatPaymentPurposeLabel(purpose: PaymentPurpose): string {
  switch (purpose) {
    case "RENTAL_AND_DEPOSIT":
      return "Sewa + Deposit";
    case "RENTAL_ONLY":
      return "Biaya Sewa";
    case "DEPOSIT_ONLY":
      return "Dana Deposit";
    case "PENALTY_SETTLEMENT":
      return "Penyelesaian Denda";
    case "DEPOSIT_REFUND":
      return "Pengembalian Deposit";
    case "RENTAL_REFUND":
      return "Pengembalian Sewa";
  }
}

export function formatMovementTypeLabel(type: InventoryMovementType): string {
  switch (type) {
    case "STOCK_IN":
      return "Stok Masuk";
    case "STOCK_OUT":
      return "Stok Keluar";
    case "HANDOVER_OUT":
      return "Serah-Terima Keluar";
    case "RETURN_TO_QUARANTINE":
      return "Kembali ke Karantina";
    case "INSPECTION_RELEASE":
      return "Lolos Inspeksi";
    case "MOVE_TO_MAINTENANCE":
      return "Masuk Maintenance";
    case "RELEASE_FROM_MAINTENANCE":
      return "Selesai Maintenance";
    case "DAMAGE_WRITE_OFF":
      return "Hapus Buku Rusak";
    case "LOST_WRITE_OFF":
      return "Hapus Buku Hilang";
    case "STOCK_ADJUSTMENT":
      return "Penyesuaian Manual";
  }
}

export function maskWhatsappMinimal(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length <= 7) return raw;
  return `${digits.slice(0, 4)}••••${digits.slice(-4)}`;
}
