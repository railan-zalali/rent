import type { Metadata } from "next";
import { AlertTriangle, RotateCcw, ShieldAlert } from "lucide-react";
import { formatDateJakarta, formatDateTimeJakarta, formatRupiah } from "@/lib/format";
import { hasPermission } from "@/lib/rbac";
import { getPublicStoreConfig } from "@/lib/store-config";
import {
  Badge,
  BookingStatusBadge,
  Card,
  CardContent,
  EmptyState,
  PlaceholderBanner,
  RETURN_STATUS_META,
  ReturnStatusBadge,
} from "@/components/ui";
import { AccessDenied, AdminPageHeader, ModuleFilterBar } from "@/components/admin";
import {
  getAdminReturns,
  getProtectedAdminActor,
  parseReturnStatusParam,
  pickSearchParam,
} from "@/app/admin/_lib/admin-data";

export const metadata: Metadata = {
  title: "Pengembalian",
};

const RETURN_STATUS_OPTIONS = (
  Object.entries(RETURN_STATUS_META) as Array<[string, { label: string }]>
).map(([value, meta]) => ({ value, label: meta.label }));

export default async function AdminPengembalianPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getProtectedAdminActor();
  if (!hasPermission(actor.role, "return:record")) {
    return (
      <AccessDenied
        moduleName="Pengembalian & Inspeksi"
        requiredPermission="return:record"
        currentRole={actor.role}
      />
    );
  }

  const params = await searchParams;
  const search = pickSearchParam(params.q);
  const returnStatus = parseReturnStatusParam(pickSearchParam(params.returnStatus));

  const [{ bookings, dataSource }, storeConfig] = await Promise.all([
    getAdminReturns({ search, returnStatus }),
    getPublicStoreConfig(),
  ]);

  const isOffline = dataSource === "PLACEHOLDER_OFFLINE";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Operasional Lapangan"
        title="Pengembalian & Inspeksi Barang"
        description="Penerimaan perlengkapan kembali, penahanan ke stok karantina untuk pemeriksaan kondisi, serta pencatatan keterlambatan, kerusakan, atau kehilangan."
        badges={[
          { label: "ADMIN & STAFF", variant: "moss" },
          { label: "Form Inspeksi Aktif di Fase 7", variant: "sand" },
        ]}
      />

      {isOffline && <PlaceholderBanner mode="offline" />}

      {/* Guardrail Banners: Quarantine Rule & Manual Optional Penalties */}
      <section className="grid gap-4 md:grid-cols-2">
        <Card variant="cream">
          <CardContent className="flex items-start gap-3.5 p-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger-bg text-danger">
              <ShieldAlert className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
              <p className="font-semibold text-forest-green">
                Aturan Karantina Wajib (Tanpa Auto-Restock — PRD §9)
              </p>
              <p>
                Setiap unit yang dikembalikan masuk ke{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-charcoal">
                  quarantinedStock
                </code>{" "}
                (status <code className="font-mono">INSPECTION</code>). Unit rusak, basah, atau
                hilang <strong>tidak pernah</strong> otomatis kembali ke stok layak sewa sebelum
                dinyatakan lolos inspeksi.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card variant="cream">
          <CardContent className="flex items-start gap-3.5 p-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning-bg text-warning">
              <AlertTriangle className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-forest-green">
                  Denda Keterlambatan / Rusak / Hilang (Manual & Opsional — BQ-06)
                </p>
                <Badge variant="neutral" size="sm">
                  Tarif Otomatis:{" "}
                  {storeConfig.lateFeePerPeriod !== null
                    ? formatRupiah(storeConfig.lateFeePerPeriod)
                    : "null (Manual)"}
                </Badge>
              </div>
              <p>
                Sesuai Opsi A, grace period (
                <code className="font-mono">
                  {storeConfig.gracePeriodMinutes ?? "null"}
                </code>
                ) dan tarif denda tidak dikarang. Penetapan denda keterlambatan, kerusakan, atau
                kehilangan bersifat manual/opsional oleh <strong>ADMIN</strong> dengan alasan wajib
                dan jejak <code className="font-mono">AuditLog</code>.
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <ModuleFilterBar
        searchPlaceholder="Cari kode booking atau nama penyewa..."
        filters={[
          {
            param: "returnStatus",
            label: "Status Pengembalian",
            options: RETURN_STATUS_OPTIONS,
          },
        ]}
        resultSummary={`Menampilkan ${bookings.length} transaksi aktif/kembali sesuai filter.`}
      />

      <Card>
        <CardContent className="p-0">
          {bookings.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={RotateCcw}
                title={
                  isOffline
                    ? "Daftar Pengembalian Menunggu Database"
                    : "Belum Ada Antrean Pengembalian"
                }
                description={
                  isOffline
                    ? "Hubungkan PostgreSQL untuk memantau jadwal jatuh tempo pengembalian dan status inspeksi perlengkapan."
                    : "Booking yang berstatus RENTED, RETURNED, atau COMPLETED akan tampil di sini untuk proses penerimaan dan inspeksi."
                }
                actionLabel={search || returnStatus ? "Reset Filter Pengembalian" : undefined}
                actionHref={search || returnStatus ? "/admin/pengembalian" : undefined}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="border-b border-stone-border bg-cream-subtle text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Booking & Penyewa</th>
                    <th className="px-4 py-3.5">Jatuh Tempo (WIB)</th>
                    <th className="px-4 py-3.5">Booking</th>
                    <th className="px-4 py-3.5">Status Pengembalian</th>
                    <th className="px-4 py-3.5">Inspeksi & Keterlambatan</th>
                    <th className="px-6 py-3.5 text-right">Denda Manual / Deposit</th>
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
                      <td className="px-4 py-4 text-xs whitespace-nowrap text-charcoal">
                        <p className="font-medium">{formatDateJakarta(booking.rentalEnd)}</p>
                        {booking.latestReturn && (
                          <p className="text-charcoal-muted">
                            Kembali: {formatDateTimeJakarta(booking.latestReturn.returnedAt)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <BookingStatusBadge status={booking.status} />
                      </td>
                      <td className="px-4 py-4">
                        <ReturnStatusBadge status={booking.returnStatus} />
                      </td>
                      <td className="px-4 py-4 text-xs text-charcoal-muted">
                        {booking.latestReturn ? (
                          <div className="space-y-0.5">
                            <p className="font-medium text-charcoal">
                              Inspeksi: {booking.latestReturn.inspectionStatus}
                            </p>
                            <p>
                              Telat: {booking.latestReturn.lateMinutes} mnt • PIC:{" "}
                              {booking.latestReturn.inspectedByName ??
                                booking.latestReturn.processedByName}
                            </p>
                          </div>
                        ) : (
                          <span>Belum tercatat kembali.</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right text-xs whitespace-nowrap">
                        {booking.latestReturn ? (
                          <>
                            <p className="font-semibold text-charcoal">
                              Denda: {formatRupiah(booking.latestReturn.totalPenaltyAmount)}
                            </p>
                            <p className="text-charcoal-muted">
                              Potong Deposit:{" "}
                              {formatRupiah(booking.latestReturn.depositDeductionAmount)} • Kembali:{" "}
                              {formatRupiah(booking.latestReturn.depositRefundAmount)}
                            </p>
                          </>
                        ) : (
                          <p className="text-charcoal-muted">
                            Deposit: {formatRupiah(booking.depositTotalAmount)}
                          </p>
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
