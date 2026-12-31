import * as React from "react";
import type { RentalDurationMode } from "@prisma/client";
import { ShieldCheck, Clock } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

export interface PriceSummaryProps {
  itemsSubtotal: bigint;
  deliveryFee?: bigint;
  pickupFee?: bigint;
  otherFees?: bigint;
  discountAmount?: bigint;
  rentalTotal?: bigint;
  depositEnabled?: boolean;
  depositTotal?: bigint;
  rentalDurationMode?: RentalDurationMode;
  periods?: number;
  itemCount?: number;
  title?: string;
  note?: string;
  className?: string;
}

export function PriceSummary({
  itemsSubtotal,
  deliveryFee = 0n,
  pickupFee = 0n,
  otherFees = 0n,
  discountAmount = 0n,
  rentalTotal,
  depositEnabled = false,
  depositTotal = 0n,
  rentalDurationMode = "CALENDAR_DAY",
  periods,
  itemCount,
  title = "Ringkasan Biaya Sewa",
  note = "Total akhir diverifikasi ulang di server saat booking dibuat.",
  className,
}: PriceSummaryProps) {
  const computedRentalTotal =
    rentalTotal ??
    (() => {
      const raw = itemsSubtotal + deliveryFee + pickupFee + otherFees - discountAmount;
      return raw > 0n ? raw : 0n;
    })();

  const showDepositRow = depositEnabled || depositTotal > 0n;
  const durationBadgeText =
    rentalDurationMode === "CALENDAR_DAY"
      ? "Aturan Durasi: Hari Kalender (WIB)"
      : "Aturan Durasi: Periode 24 Jam (WIB)";

  return (
    <section
      aria-label={title}
      className={cn(
        "rounded-2xl border border-stone-border bg-white p-5 shadow-[var(--shadow-editorial)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-border/70 pb-4">
        <div>
          <h3 className="font-heading text-base font-semibold text-forest-green">{title}</h3>
          {(periods !== undefined || itemCount !== undefined) && (
            <p className="mt-0.5 text-xs text-charcoal-muted">
              {itemCount !== undefined ? `${itemCount} unit` : null}
              {itemCount !== undefined && periods !== undefined ? " • " : null}
              {periods !== undefined
                ? `${periods} ${rentalDurationMode === "CALENDAR_DAY" ? "hari" : "periode (24 jam)"}`
                : null}
            </p>
          )}
        </div>
        <Badge variant="default" size="sm">
          <Clock className="size-3" aria-hidden="true" />
          {durationBadgeText}
        </Badge>
      </div>

      <dl className="mt-4 space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-charcoal-muted">Subtotal Sewa</dt>
          <dd className="font-medium tabular-nums text-charcoal">
            {formatRupiah(itemsSubtotal)}
          </dd>
        </div>

        {deliveryFee > 0n && (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-charcoal-muted">Biaya Pengantaran</dt>
            <dd className="font-medium tabular-nums text-charcoal">
              {formatRupiah(deliveryFee)}
            </dd>
          </div>
        )}

        {pickupFee > 0n && (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-charcoal-muted">Biaya Penjemputan</dt>
            <dd className="font-medium tabular-nums text-charcoal">
              {formatRupiah(pickupFee)}
            </dd>
          </div>
        )}

        {otherFees > 0n && (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-charcoal-muted">Biaya Tambahan Disetujui</dt>
            <dd className="font-medium tabular-nums text-charcoal">
              {formatRupiah(otherFees)}
            </dd>
          </div>
        )}

        {discountAmount > 0n && (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-success">Diskon</dt>
            <dd className="font-medium tabular-nums text-success">
              -{formatRupiah(discountAmount)}
            </dd>
          </div>
        )}

        <div className="flex items-baseline justify-between gap-4 border-t border-stone-border/70 pt-3">
          <dt className="font-heading text-sm font-semibold text-forest-green">
            Total Tagihan Sewa
          </dt>
          <dd className="font-heading text-lg font-bold tabular-nums text-forest-green">
            {formatRupiah(computedRentalTotal)}
          </dd>
        </div>

        {showDepositRow && (
          <div className="mt-3 rounded-xl border border-sand-beige bg-cream-subtle p-3">
            <div className="flex items-start justify-between gap-3">
              <dt className="flex items-start gap-2 text-xs font-medium text-charcoal">
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0 text-moss-dark"
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-semibold text-forest-green">
                    Deposit (Dana Jaminan — Opsional &amp; Terpisah)
                  </strong>
                  <span className="mt-0.5 block text-[11px] font-normal text-charcoal-muted">
                    Dicatat terpisah dari pendapatan sewa dan dikembalikan sesuai hasil inspeksi.
                  </span>
                </span>
              </dt>
              <dd className="shrink-0 text-sm font-semibold tabular-nums text-forest-green">
                {formatRupiah(depositTotal)}
              </dd>
            </div>
            {depositTotal > 0n && (
              <div className="mt-2.5 flex items-center justify-between border-t border-sand-beige/70 pt-2 text-xs">
                <span className="text-charcoal-muted">Total Pembayaran Awal (Sewa + Deposit)</span>
                <span className="font-semibold tabular-nums text-charcoal">
                  {formatRupiah(computedRentalTotal + depositTotal)}
                </span>
              </div>
            )}
          </div>
        )}
      </dl>

      {note && <p className="mt-4 text-xs leading-relaxed text-charcoal-muted">{note}</p>}
    </section>
  );
}
