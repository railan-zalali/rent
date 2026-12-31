import type { Metadata } from "next";
import { CreditCard, ShieldAlert } from "lucide-react";
import { formatDateTimeJakarta, formatRupiah } from "@/lib/format";
import { hasPermission } from "@/lib/rbac";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  PAYMENT_STATUS_META,
  PaymentStatusBadge,
  PlaceholderBanner,
} from "@/components/ui";
import { AccessDenied, AdminPageHeader, ModuleFilterBar } from "@/components/admin";
import {
  formatPaymentPurposeLabel,
  getAdminPaymentQueue,
  getProtectedAdminActor,
  parsePaymentStatusParam,
  pickSearchParam,
} from "@/app/admin/_lib/admin-data";

export const metadata: Metadata = {
  title: "Pembayaran",
};

const PAYMENT_STATUS_OPTIONS = (
  Object.entries(PAYMENT_STATUS_META) as Array<[string, { label: string }]>
).map(([value, meta]) => ({ value, label: meta.label }));

export default async function AdminPembayaranPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getProtectedAdminActor();
  if (!hasPermission(actor.role, "payment:verify")) {
    return (
      <AccessDenied
        moduleName="Verifikasi Pembayaran"
        requiredPermission="payment:verify"
        currentRole={actor.role}
        explanation="Hanya ADMIN yang berwenang mengakses bukti transfer privat, melakukan verifikasi mutasi rekening, menyetujui DP/Pelunasan (PARTIALLY_PAID / PAID), menolak bukti (REJECTED), dan mencatat REFUNDED."
      />
    );
  }

  const params = await searchParams;
  const search = pickSearchParam(params.q);
  const status = parsePaymentStatusParam(pickSearchParam(params.status));

  const { payments, counts, dataSource } = await getAdminPaymentQueue({ search, status });
  const isOffline = dataSource === "PLACEHOLDER_OFFLINE";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Operasional Finansial"
        title="Antrean Verifikasi Pembayaran"
        description="Pemeriksaan manual transfer bank (DP maupun pelunasan) terhadap mutasi rekening resmi Cahaya Outdoor sebelum mengonfirmasi booking."
        badges={[
          { label: "ADMIN Only", variant: "forest" },
          { label: "Approve / Reject Aktif di Fase 7", variant: "sand" },
        ]}
      />

      {isOffline && <PlaceholderBanner mode="offline" />}

      {/* Strict Human-in-the-Loop Payment Rule */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-warning-border bg-warning-bg px-4 py-4 text-xs leading-relaxed text-warning sm:text-sm"
      >
        <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold">
            Aturan Mutlak Pembayaran Manual (Human-in-the-Loop — PRD §8 & §9)
          </p>
          <p className="opacity-95">
            Unggahan bukti transfer oleh pelanggan <strong>HANYA</strong> memindahkan status
            pembayaran ke <code className="font-mono font-semibold">SUBMITTED</code> /{" "}
            <code className="font-mono font-semibold">UNDER_REVIEW</code> dan{" "}
            <strong>TIDAK PERNAH otomatis mengubah status menjadi PAID</strong>. Admin wajib
            mencocokkan nominal dengan mutasi bank aktual sebelum menyetujui{" "}
            <code className="font-mono font-semibold">PARTIALLY_PAID</code> (DP) atau{" "}
            <code className="font-mono font-semibold">PAID</code> (Lunas), lengkap dengan catatan
            reviewer dan <code className="font-mono">AuditLog</code>.
          </p>
        </div>
      </div>

      {/* Queue KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
              Menunggu Review
            </p>
            <p className="mt-2 font-heading text-3xl font-bold text-warning">
              {counts.waitingReview}
            </p>
            <p className="mt-1 text-xs text-charcoal-muted">SUBMITTED & UNDER_REVIEW</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
              DP Terverifikasi
            </p>
            <p className="mt-2 font-heading text-3xl font-bold text-forest-green">
              {counts.partiallyPaid}
            </p>
            <p className="mt-1 text-xs text-charcoal-muted">PARTIALLY_PAID (Opsi A aktif)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
              Lunas Terverifikasi
            </p>
            <p className="mt-2 font-heading text-3xl font-bold text-success">{counts.paid}</p>
            <p className="mt-1 text-xs text-charcoal-muted">PAID diverifikasi Admin</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
              Bukti Ditolak
            </p>
            <p className="mt-2 font-heading text-3xl font-bold text-danger">{counts.rejected}</p>
            <p className="mt-1 text-xs text-charcoal-muted">REJECTED dengan alasan wajib</p>
          </CardContent>
        </Card>
      </section>

      <ModuleFilterBar
        searchPlaceholder="Cari kode bayar, kode booking, nama penyewa, atau nama pengirim..."
        filters={[
          {
            param: "status",
            label: "Status Pembayaran",
            options: PAYMENT_STATUS_OPTIONS,
          },
        ]}
        resultSummary={`Menampilkan ${payments.length} catatan pembayaran sesuai filter.`}
      />

      <Card>
        <CardContent className="p-0">
          {payments.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={CreditCard}
                title={
                  isOffline
                    ? "Antrean Pembayaran Menunggu Koneksi Database"
                    : "Antrean Pembayaran Kosong"
                }
                description={
                  isOffline
                    ? "Tidak ada bukti transfer fiktif pada mode offline. Hubungkan PostgreSQL untuk meninjau antrean pembayaran manual."
                    : "Belum ada catatan pembayaran atau bukti transfer yang sesuai dengan filter saat ini."
                }
                actionLabel={search || status ? "Reset Filter Pembayaran" : undefined}
                actionHref={search || status ? "/admin/pembayaran" : undefined}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="border-b border-stone-border bg-cream-subtle text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Kode Bayar & Booking</th>
                    <th className="px-4 py-3.5">Tujuan & Pengirim</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Tagihan / Klaim / Terverifikasi</th>
                    <th className="px-4 py-3.5 text-center">Bukti</th>
                    <th className="px-6 py-3.5">Reviewer & Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/70">
                  {payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-cream-subtle/60">
                      <td className="px-6 py-4">
                        <p className="font-mono text-xs font-semibold text-forest-green">
                          {payment.paymentCode}
                        </p>
                        <p className="font-mono text-xs text-charcoal-muted">
                          Booking: {payment.bookingCode}
                        </p>
                        <p className="text-xs font-medium text-charcoal">{payment.customerName}</p>
                      </td>
                      <td className="px-4 py-4 text-xs">
                        <Badge variant="default" size="sm">
                          {formatPaymentPurposeLabel(payment.purpose)}
                        </Badge>
                        {(payment.senderBankName || payment.senderAccountName) && (
                          <p className="mt-1 text-charcoal-muted">
                            {payment.senderBankName ?? "-"} • {payment.senderAccountName ?? "-"}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <PaymentStatusBadge status={payment.status} />
                        {payment.rejectionReason && (
                          <p className="mt-1 max-w-44 text-[11px] text-danger">
                            Alasan: {payment.rejectionReason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4 text-right text-xs whitespace-nowrap">
                        <p className="font-semibold text-forest-green">
                          Tagihan: {formatRupiah(payment.expectedAmount)}
                        </p>
                        <p className="text-charcoal-muted">
                          Klaim:{" "}
                          {payment.claimedAmount !== null
                            ? formatRupiah(payment.claimedAmount)
                            : "-"}
                        </p>
                        <p className="font-medium text-charcoal">
                          Terverifikasi:{" "}
                          {payment.verifiedAmount !== null
                            ? formatRupiah(payment.verifiedAmount)
                            : "-"}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <Badge variant={payment.proofCount > 0 ? "sand" : "neutral"} size="sm">
                          {payment.proofCount} berkas
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-xs text-charcoal-muted">
                        <p className="font-medium text-charcoal">
                          {payment.verifiedByName ?? "Belum diverifikasi"}
                        </p>
                        <p>
                          {payment.verifiedAt
                            ? formatDateTimeJakarta(payment.verifiedAt)
                            : formatDateTimeJakarta(payment.createdAt)}
                        </p>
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
