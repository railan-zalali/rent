import type { Metadata } from "next";
import { CheckCircle2, ClipboardCheck, ShieldCheck, Wallet } from "lucide-react";
import { formatDateJakarta, formatDateTimeJakarta } from "@/lib/format";
import { hasPermission } from "@/lib/rbac";
import { getPublicStoreConfig } from "@/lib/store-config";
import {
  Badge,
  BookingStatusBadge,
  Card,
  CardContent,
  EmptyState,
  PaymentStatusBadge,
  PlaceholderBanner,
} from "@/components/ui";
import { AccessDenied, AdminPageHeader, ModuleFilterBar } from "@/components/admin";
import {
  formatFulfillmentLabel,
  getAdminHandovers,
  getProtectedAdminActor,
  parseBookingStatusParam,
  pickSearchParam,
} from "@/app/admin/_lib/admin-data";

export const metadata: Metadata = {
  title: "Serah-Terima",
};

export default async function AdminSerahTerimaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getProtectedAdminActor();
  if (!hasPermission(actor.role, "handover:record")) {
    return (
      <AccessDenied
        moduleName="Serah-Terima"
        requiredPermission="handover:record"
        currentRole={actor.role}
      />
    );
  }

  const params = await searchParams;
  const search = pickSearchParam(params.q);
  const rawStatus = parseBookingStatusParam(pickSearchParam(params.status));
  const status =
    rawStatus === "CONFIRMED" || rawStatus === "PREPARING" || rawStatus === "RENTED"
      ? rawStatus
      : undefined;

  const [{ bookings, dataSource }, storeConfig] = await Promise.all([
    getAdminHandovers({ search, status }),
    getPublicStoreConfig(),
  ]);

  const isOffline = dataSource === "PLACEHOLDER_OFFLINE";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Operasional Lapangan"
        title="Serah-Terima Barang Keluar"
        description="Checklist persiapan dan penyerahan perlengkapan dari status CONFIRMED / PREPARING menuju RENTED lengkap dengan pencatatan PIC dan kondisi awal."
        badges={[
          { label: "ADMIN & STAFF", variant: "moss" },
          { label: "Checklist Submit Aktif di Fase 7", variant: "sand" },
        ]}
      />

      {isOffline && <PlaceholderBanner mode="offline" />}

      {/* Policy Guardrail Cards (Opsi A BQ-03 & BQ-09) */}
      <section className="grid gap-4 md:grid-cols-2">
        <Card variant="cream">
          <CardContent className="flex items-start gap-3.5 p-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-forest-green text-sand-beige">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
              <p className="font-semibold text-forest-green">
                Verifikasi Identitas Fisik (Minimasi Data — BQ-09)
              </p>
              <p>
                Petugas memeriksa KTP/SIM fisik penyewa saat serah-terima dan mencatatnya hanya
                sebagai indikator boolean{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-charcoal">
                  Handover.identityVerified
                </code>
                . Sistem <strong>tidak</strong> mengunggah atau menyimpan foto KTP maupun NIK.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card variant="cream">
          <CardContent className="flex items-start gap-3.5 p-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sand-light text-forest-green">
              <Wallet className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-forest-green">
                  Kebijakan Pelunasan Sebelum Serah-Terima
                </p>
                <Badge
                  variant={storeConfig.requireFullPaymentForHandover ? "warning" : "moss"}
                  size="sm"
                >
                  requireFullPaymentForHandover:{" "}
                  {storeConfig.requireFullPaymentForHandover ? "WAJIB LUNAS" : "DP DIIZINKAN"}
                </Badge>
              </div>
              <p>
                {storeConfig.requireFullPaymentForHandover
                  ? "Konfigurasi aktif mewajibkan status pembayaran PAID sebelum barang diserahkan."
                  : "Sesuai default Opsi A, booking dengan status PARTIALLY_PAID (DP) maupun PAID dapat diproses serah-terima sesuai kesepakatan di toko."}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <ModuleFilterBar
        searchPlaceholder="Cari kode booking atau nama penyewa..."
        filters={[
          {
            param: "status",
            label: "Tahap Operasional",
            options: [
              { value: "CONFIRMED", label: "Terkonfirmasi (Siap Disiapkan)" },
              { value: "PREPARING", label: "Sedang Disiapkan" },
              { value: "RENTED", label: "Sudah Diserahkan (RENTED)" },
            ],
          },
        ]}
        resultSummary={`Menampilkan ${bookings.length} jadwal serah-terima (CONFIRMED / PREPARING / RENTED).`}
      />

      <Card>
        <CardContent className="p-0">
          {bookings.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={ClipboardCheck}
                title={
                  isOffline
                    ? "Daftar Serah-Terima Menunggu Database"
                    : "Belum Ada Jadwal Serah-Terima"
                }
                description={
                  isOffline
                    ? "Hubungkan PostgreSQL untuk memantau antrean serah-terima barang keluar secara real-time."
                    : "Booking yang sudah dikonfirmasi Admin (CONFIRMED) akan tampil di sini untuk dipersiapkan dan diserahkan ke penyewa."
                }
                actionLabel={search || status ? "Reset Filter Serah-Terima" : undefined}
                actionHref={search || status ? "/admin/serah-terima" : undefined}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="border-b border-stone-border bg-cream-subtle text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Booking & Penyewa</th>
                    <th className="px-4 py-3.5">Jadwal & Metode</th>
                    <th className="px-4 py-3.5">Status Booking</th>
                    <th className="px-4 py-3.5">Status Bayar</th>
                    <th className="px-4 py-3.5">Cek Identitas Fisik</th>
                    <th className="px-6 py-3.5">Catatan Serah-Terima</th>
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
                        <p className="text-xs text-charcoal-muted">{booking.itemCount} item</p>
                      </td>
                      <td className="px-4 py-4 text-xs whitespace-nowrap">
                        <p className="font-medium text-charcoal">
                          {formatDateJakarta(booking.rentalStart)} →{" "}
                          {formatDateJakarta(booking.rentalEnd)}
                        </p>
                        <p className="text-charcoal-muted">
                          {formatFulfillmentLabel(booking.fulfillmentType)}
                          {booking.deliveryZoneName ? ` • ${booking.deliveryZoneName}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <BookingStatusBadge status={booking.status} />
                      </td>
                      <td className="px-4 py-4">
                        <PaymentStatusBadge status={booking.paymentStatus} />
                      </td>
                      <td className="px-4 py-4">
                        {booking.latestHandover ? (
                          <Badge
                            variant={booking.latestHandover.identityVerified ? "moss" : "warning"}
                            size="sm"
                            dot
                          >
                            {booking.latestHandover.identityVerified
                              ? "Fisik Terverifikasi"
                              : "Belum Diverifikasi"}
                          </Badge>
                        ) : (
                          <Badge variant="neutral" size="sm">
                            Menunggu Serah-Terima
                          </Badge>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs text-charcoal-muted">
                        {booking.latestHandover ? (
                          <div className="space-y-0.5">
                            <p className="flex items-center gap-1 font-medium text-charcoal">
                              <CheckCircle2
                                className="size-3.5 text-success"
                                aria-hidden="true"
                              />
                              <span>Penerima: {booking.latestHandover.recipientName}</span>
                            </p>
                            <p>
                              PIC: {booking.latestHandover.handedOverByName} •{" "}
                              {formatDateTimeJakarta(booking.latestHandover.handedOverAt)}
                            </p>
                          </div>
                        ) : (
                          <span>Belum ada catatan penyerahan keluar.</span>
                        )}
                      </td>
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
