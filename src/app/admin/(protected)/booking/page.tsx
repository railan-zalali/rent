import type { Metadata } from "next";
import { CalendarRange, Clock } from "lucide-react";
import { formatDateJakarta, formatDateTimeJakarta, formatRupiah } from "@/lib/format";
import { hasPermission } from "@/lib/rbac";
import { getPublicStoreConfig } from "@/lib/store-config";
import {
  BOOKING_STATUS_META,
  Badge,
  BookingStatusBadge,
  Card,
  CardContent,
  EmptyState,
  PAYMENT_STATUS_META,
  PaymentStatusBadge,
  PlaceholderBanner,
  RETURN_STATUS_META,
  ReturnStatusBadge,
} from "@/components/ui";
import { AccessDenied, AdminPageHeader, ModuleFilterBar } from "@/components/admin";
import {
  formatFulfillmentLabel,
  getAdminBookings,
  getProtectedAdminActor,
  maskWhatsappMinimal,
  parseBookingStatusParam,
  parsePaymentStatusParam,
  parseReturnStatusParam,
  pickSearchParam,
} from "@/app/admin/_lib/admin-data";

export const metadata: Metadata = {
  title: "Booking",
};

const BOOKING_STATUS_OPTIONS = (
  Object.entries(BOOKING_STATUS_META) as Array<[string, { label: string }]>
).map(([value, meta]) => ({ value, label: meta.label }));

const PAYMENT_STATUS_OPTIONS = (
  Object.entries(PAYMENT_STATUS_META) as Array<[string, { label: string }]>
).map(([value, meta]) => ({ value, label: meta.label }));

const RETURN_STATUS_OPTIONS = (
  Object.entries(RETURN_STATUS_META) as Array<[string, { label: string }]>
).map(([value, meta]) => ({ value, label: meta.label }));

export default async function AdminBookingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getProtectedAdminActor();
  if (!hasPermission(actor.role, "booking:read")) {
    return (
      <AccessDenied
        moduleName="Booking"
        requiredPermission="booking:read"
        currentRole={actor.role}
      />
    );
  }

  const params = await searchParams;
  const search = pickSearchParam(params.q);
  const status = parseBookingStatusParam(pickSearchParam(params.status));
  const paymentStatus = parsePaymentStatusParam(pickSearchParam(params.paymentStatus));
  const returnStatus = parseReturnStatusParam(pickSearchParam(params.returnStatus));

  const [{ bookings, dataSource }, storeConfig] = await Promise.all([
    getAdminBookings({ search, status, paymentStatus, returnStatus }),
    getPublicStoreConfig(),
  ]);

  const isOffline = dataSource === "PLACEHOLDER_OFFLINE";
  const canViewFinancial = hasPermission(actor.role, "reports:financial");

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Operasional"
        title="Manajemen Booking"
        description="Daftar transaksi penyewaan dengan 3 status terpisah (Booking, Pembayaran, Pengembalian) dan interval setengah-terbuka pada zona waktu Asia/Jakarta (WIB)."
        badges={[
          { label: "ADMIN & STAFF", variant: "moss" },
          { label: "Aksi Transisi Aktif di Fase 7", variant: "sand" },
        ]}
      />

      {isOffline && <PlaceholderBanner mode="offline" />}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-border bg-cream-subtle px-4 py-3 text-xs text-charcoal-muted sm:text-sm">
        <div className="flex items-start gap-2.5">
          <Clock className="mt-0.5 size-4 shrink-0 text-forest-green" aria-hidden="true" />
          <p>
            Interval sewa menggunakan semantik setengah-terbuka{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-charcoal">
              [rental_start, rental_end)
            </code>{" "}
            di zona <strong className="text-forest-green">{storeConfig.businessTimezone}</strong> •
            Mode aktif:{" "}
            <strong className="text-forest-green">{storeConfig.rentalDurationMode}</strong> • Hold{" "}
            <code className="font-mono">PENDING</code>:{" "}
            <strong className="text-forest-green">
              {Math.round(storeConfig.holdDurationMinutes / 60)} jam ({storeConfig.holdDurationMinutes} mnt)
            </strong>
            .
          </p>
        </div>
        <Badge variant="default" size="sm">
          Turnaround Buffer: {storeConfig.turnaroundBufferMinutes} mnt
        </Badge>
      </div>

      <ModuleFilterBar
        searchPlaceholder="Cari kode booking, nama penyewa, atau nomor WA..."
        filters={[
          {
            param: "status",
            label: "Status Booking",
            options: BOOKING_STATUS_OPTIONS,
          },
          {
            param: "paymentStatus",
            label: "Status Bayar",
            options: PAYMENT_STATUS_OPTIONS,
          },
          {
            param: "returnStatus",
            label: "Status Kembali",
            options: RETURN_STATUS_OPTIONS,
          },
        ]}
        resultSummary={`Menampilkan ${bookings.length} transaksi booking sesuai filter aktif.`}
      />

      <Card>
        <CardContent className="p-0">
          {bookings.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={CalendarRange}
                title={
                  isOffline
                    ? "Daftar Booking Menunggu Koneksi PostgreSQL"
                    : "Belum Ada Transaksi Booking"
                }
                description={
                  isOffline
                    ? "Mode offline tidak membuat data booking pelanggan fiktif. Hubungkan PostgreSQL untuk memantau antrean booking aktual."
                    : "Belum ada booking yang cocok dengan filter aktif. Reset filter atau tunggu pesanan baru dari storefront."
                }
                actionLabel={
                  search || status || paymentStatus || returnStatus
                    ? "Reset Filter Booking"
                    : undefined
                }
                actionHref={
                  search || status || paymentStatus || returnStatus
                    ? "/admin/booking"
                    : undefined
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] text-left text-sm">
                <thead className="border-b border-stone-border bg-cream-subtle text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Kode & Penyewa</th>
                    <th className="px-4 py-3.5">Interval Sewa (WIB)</th>
                    <th className="px-4 py-3.5">Fulfillment</th>
                    <th className="px-4 py-3.5">Booking</th>
                    <th className="px-4 py-3.5">Pembayaran</th>
                    <th className="px-4 py-3.5">Pengembalian</th>
                    {canViewFinancial && (
                      <th className="px-6 py-3.5 text-right">Sewa / Deposit</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/70">
                  {bookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-cream-subtle/60">
                      <td className="px-6 py-4">
                        <p className="font-mono text-xs font-semibold text-forest-green">
                          {booking.bookingCode}
                        </p>
                        <p className="font-medium text-charcoal">{booking.customerName}</p>
                        <p className="text-xs text-charcoal-muted">
                          {maskWhatsappMinimal(booking.customerWhatsapp)} • {booking.itemCount} item
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs whitespace-nowrap text-charcoal">
                        <p className="font-medium">
                          {formatDateJakarta(booking.rentalStart)} →{" "}
                          {formatDateJakarta(booking.rentalEnd)}
                        </p>
                        <p className="text-charcoal-muted">{booking.rentalPeriods} periode</p>
                        {booking.status === "PENDING" && booking.holdExpiresAt && (
                          <p className="mt-0.5 text-[11px] text-warning">
                            Hold s/d {formatDateTimeJakarta(booking.holdExpiresAt)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs whitespace-nowrap text-charcoal-muted">
                        {formatFulfillmentLabel(booking.fulfillmentType)}
                      </td>
                      <td className="px-4 py-4">
                        <BookingStatusBadge status={booking.status} />
                      </td>
                      <td className="px-4 py-4">
                        <PaymentStatusBadge status={booking.paymentStatus} />
                      </td>
                      <td className="px-4 py-4">
                        <ReturnStatusBadge status={booking.returnStatus} />
                      </td>
                      {canViewFinancial && (
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <p className="font-semibold text-forest-green">
                            {formatRupiah(booking.rentalTotalAmount)}
                          </p>
                          <p className="text-xs text-charcoal-muted">
                            Deposit: {formatRupiah(booking.depositTotalAmount)}
                          </p>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
