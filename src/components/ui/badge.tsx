import * as React from "react";
import type { BookingStatus, PaymentStatus, ReturnStatus } from "@prisma/client";
import { cn } from "@/lib/cn";

export type BadgeVariant =
  | "default"
  | "forest"
  | "moss"
  | "sand"
  | "warning"
  | "danger"
  | "neutral";

export type BadgeSize = "sm" | "md";

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  default: "bg-warm-cream text-forest-green border-sand-beige",
  forest: "bg-forest-green text-warm-cream border-forest-green",
  moss: "bg-success-bg text-success border-success-border",
  sand: "bg-sand-light text-charcoal border-sand-beige",
  warning: "bg-warning-bg text-warning border-warning-border",
  danger: "bg-danger-bg text-danger border-danger-border",
  neutral: "bg-muted-bg text-charcoal-muted border-stone-border",
};

const BADGE_SIZES: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-[11px] leading-4",
  md: "px-2.5 py-1 text-xs leading-4",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
}

export function Badge({
  variant = "default",
  size = "md",
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap",
        BADGE_VARIANTS[variant],
        BADGE_SIZES[size],
        className,
      )}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn(
            "size-1.5 rounded-full",
            variant === "forest" ? "bg-sand-beige" : "bg-current",
          )}
        />
      )}
      {children}
    </span>
  );
}

export const BOOKING_STATUS_META: Record<
  BookingStatus,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: "Menunggu Konfirmasi", variant: "warning" },
  CONFIRMED: { label: "Terkonfirmasi", variant: "moss" },
  PREPARING: { label: "Disiapkan", variant: "sand" },
  RENTED: { label: "Sedang Disewa", variant: "forest" },
  RETURNED: { label: "Sudah Kembali", variant: "default" },
  COMPLETED: { label: "Selesai", variant: "moss" },
  CANCELLED: { label: "Dibatalkan", variant: "neutral" },
  EXPIRED: { label: "Kedaluwarsa", variant: "danger" },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; variant: BadgeVariant }
> = {
  UNPAID: { label: "Belum Dibayar", variant: "neutral" },
  SUBMITTED: { label: "Bukti Diunggah", variant: "warning" },
  UNDER_REVIEW: { label: "Dalam Verifikasi", variant: "warning" },
  PARTIALLY_PAID: { label: "DP Terverifikasi", variant: "sand" },
  PAID: { label: "Lunas Terverifikasi", variant: "moss" },
  REJECTED: { label: "Bukti Ditolak", variant: "danger" },
  REFUNDED: { label: "Dikembalikan", variant: "neutral" },
};

export const RETURN_STATUS_META: Record<
  ReturnStatus,
  { label: string; variant: BadgeVariant }
> = {
  NOT_STARTED: { label: "Belum Kembali", variant: "neutral" },
  PARTIAL: { label: "Kembali Sebagian", variant: "warning" },
  INSPECTION: { label: "Menunggu Inspeksi", variant: "sand" },
  COMPLETED: { label: "Inspeksi Selesai", variant: "moss" },
  ISSUE_RECORDED: { label: "Ada Catatan Kondisi", variant: "danger" },
};

export function BookingStatusBadge({
  status,
  size = "sm",
  className,
}: {
  status: BookingStatus;
  size?: BadgeSize;
  className?: string;
}) {
  const meta = BOOKING_STATUS_META[status];
  return (
    <Badge variant={meta.variant} size={size} dot className={className}>
      {meta.label}
    </Badge>
  );
}

export function PaymentStatusBadge({
  status,
  size = "sm",
  className,
}: {
  status: PaymentStatus;
  size?: BadgeSize;
  className?: string;
}) {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <Badge variant={meta.variant} size={size} dot className={className}>
      {meta.label}
    </Badge>
  );
}

export function ReturnStatusBadge({
  status,
  size = "sm",
  className,
}: {
  status: ReturnStatus;
  size?: BadgeSize;
  className?: string;
}) {
  const meta = RETURN_STATUS_META[status];
  return (
    <Badge variant={meta.variant} size={size} dot className={className}>
      {meta.label}
    </Badge>
  );
}

export function StockStatusBadge({
  available,
  lowThreshold = 2,
  showCount = false,
  size = "sm",
  className,
}: {
  available: number;
  lowThreshold?: number;
  showCount?: boolean;
  size?: BadgeSize;
  className?: string;
}) {
  if (available <= 0) {
    return (
      <Badge variant="danger" size={size} dot className={className}>
        Stok Habis
      </Badge>
    );
  }

  if (available <= lowThreshold) {
    return (
      <Badge variant="warning" size={size} dot className={className}>
        {showCount ? `Terbatas (${available} unit)` : "Stok Terbatas"}
      </Badge>
    );
  }

  return (
    <Badge variant="moss" size={size} dot className={className}>
      {showCount ? `Tersedia (${available} unit)` : "Tersedia"}
    </Badge>
  );
}
