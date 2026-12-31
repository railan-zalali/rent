import type { Metadata } from "next";
import Link from "next/link";
import type { BookingStatus, PaymentStatus } from "@prisma/client";
import { ArrowUpRight, Landmark, ShieldCheck, Wallet } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { hasPermission } from "@/lib/rbac";
import {
  Badge,
  BookingStatusBadge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PaymentStatusBadge,
  PlaceholderBanner,
  buttonVariants,
} from "@/components/ui";
import { AccessDenied, AdminPageHeader, RevenueChart } from "@/components/admin";
import { getAdminReportData, getProtectedAdminActor } from "@/app/admin/_lib/admin-data";

export const metadata: Metadata = {
  title: "Laporan",
};

const BOOKING_STATUS_ORDER: readonly BookingStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "RENTED",
  "RETURNED",
  "COMPLETED",
  "CANCELLED",
  "EXPIRED",
];

const PAYMENT_STATUS_ORDER: readonly PaymentStatus[] = [
  "UNPAID",
  "SUBMITTED",
  "UNDER_REVIEW",
  "PARTIALLY_PAID",
  "PAID",
  "REJECTED",
  "REFUNDED",
];

export default async function AdminLaporanPage() {
  const actor = await getProtectedAdminActor();
  if (!hasPermission(actor.role, "reports:financial")) {
    return (
      <AccessDenied
        moduleName="Laporan Keuangan & Operasional"
        requiredPermission="reports:financial"
        currentRole={actor.role}
        explanation="Laporan pendapatan sewa, saldo dana deposit, dan ringkasan pembayaran hanya dapat diakses oleh ADMIN sesuai kebijakan RBAC konservatif Opsi A."
      />
    );
  }

  const report = await getAdminReportData();
  const isOffline = report.dataSource === "PLACEHOLDER_OFFLINE";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Manajemen & Finansial"
        title="Laporan Operasional & Keuangan"
        description="Rekapitulasi transaksi dalam integer Rupiah (BigInt) dengan pemisahan ketat antara Pendapatan Sewa (omzet) dan Dana Deposit (jaminan titipan)."
        badges={[
          { label: "ADMIN Only", variant: "forest" },
          { label: "Ekspor Periodik di Fase 7", variant: "sand" },
        ]}
        actions={
          <Link href="/admin/pembayaran" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <span>Cek Antrean Pembayaran</span>
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        }
      />

      {isOffline && <PlaceholderBanner mode="offline" />}

      {/* Strict Separation: Rental Revenue vs Deposit Liability */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="border-forest-green/30">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <Badge variant="forest" size="sm">
                  Omzet Operasional
                </Badge>
                <CardTitle className="mt-2">Pendapatan Sewa (Non-Deposit)</CardTitle>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-forest-green text-sand-beige">
                <Wallet className="size-5" aria-hidden="true" />
              </span>
            </div>
            <CardDescription>
              Dihitung dari booking berstatus CONFIRMED s/d COMPLETED; tidak pernah mencampurkan
              dana deposit.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-xl bg-warm-cream px-4 py-3.5">
              <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
                Total Pendapatan Sewa Bersih
              </p>
              <p className="mt-1 font-heading text-3xl font-bold text-forest-green">
                {formatRupiah(report.financial.netRentalRevenue)}
              </p>
            </div>

            <dl className="divide-y divide-stone-border/70 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-charcoal-muted">Subtotal Item Sewa</dt>
                <dd className="font-semibold text-charcoal">
                  {formatRupiah(report.financial.itemsSubtotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-charcoal-muted">Biaya Antar & Jemput (Zona)</dt>
                <dd className="font-semibold text-charcoal">
                  {formatRupiah(report.financial.deliveryAndPickupRevenue)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-charcoal-muted">Biaya Tambahan Disetujui</dt>
                <dd className="font-semibold text-charcoal">
                  {formatRupiah(report.financial.otherApprovedFees)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-charcoal-muted">Total Diskon</dt>
                <dd className="font-semibold text-danger">
                  -{formatRupiah(report.financial.discountTotal)}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className="border-sand-beige bg-cream-subtle">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <Badge variant="sand" size="sm">
                  Liabilitas / Dana Titipan Terpisah
                </Badge>
                <CardTitle className="mt-2">Dana Deposit (Jaminan Opsional)</CardTitle>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-sand-light text-forest-green">
                <Landmark className="size-5" aria-hidden="true" />
              </span>
            </div>
            <CardDescription>
              Default Opsi A menonaktifkan deposit wajib (depositEnabled: false), namun seluruh
              nominal deposit non-zero selalu dicatat terpisah di sini.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-xl border border-sand-beige bg-white px-4 py-3.5">
              <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
                Saldo Deposit Aktif Ditahan
              </p>
              <p className="mt-1 font-heading text-3xl font-bold text-charcoal">
                {formatRupiah(report.financial.activeDepositBalance)}
              </p>
            </div>

            <dl className="divide-y divide-stone-border/70 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-charcoal-muted">Total Deposit Tercatat</dt>
                <dd className="font-semibold text-charcoal">
                  {formatRupiah(report.financial.totalDepositCollected)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-charcoal-muted">Deposit Dikembalikan ke Penyewa</dt>
                <dd className="font-semibold text-success">
                  {formatRupiah(report.financial.totalDepositRefunded)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-charcoal-muted">Deposit Dipotong (Denda/Kerusakan)</dt>
                <dd className="font-semibold text-warning">
                  {formatRupiah(report.financial.totalDepositDeducted)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-charcoal-muted">Total Dana Masuk Terverifikasi</dt>
                <dd className="font-semibold text-forest-green">
                  {formatRupiah(report.financial.totalPaidRecorded)}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </section>

      {/* Chart */}
      <RevenueChart
        data={report.revenueSeries}
        isOfflinePlaceholder={isOffline}
        title="Perbandingan 7 Hari: Pendapatan Sewa vs Dana Deposit"
        description="Visualisasi harian untuk memastikan dana jaminan tidak pernah tercampur dengan omzet sewa."
      />

      {/* Status Breakdown & Stock Health */}
      <section className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Distribusi Status Booking</CardTitle>
            <CardDescription>Rekap seluruh siklus hidup booking.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {BOOKING_STATUS_ORDER.map((status) => (
              <div key={status} className="flex items-center justify-between gap-2 text-sm">
                <BookingStatusBadge status={status} />
                <span className="font-heading font-semibold text-charcoal">
                  {report.bookingCountsByStatus[status]}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Distribusi Status Pembayaran</CardTitle>
            <CardDescription>Status pembayaran terpisah dari status booking.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {PAYMENT_STATUS_ORDER.map((status) => (
              <div key={status} className="flex items-center justify-between gap-2 text-sm">
                <PaymentStatusBadge status={status} />
                <span className="font-heading font-semibold text-charcoal">
                  {report.paymentCountsByStatus[status]}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kesehatan Aset & Stok</CardTitle>
            <CardDescription>Ringkasan kapasitas katalog aktif saat ini.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl bg-cream-subtle px-3.5 py-2.5">
              <span className="text-charcoal-muted">Produk Aktif / Total</span>
              <span className="font-semibold text-forest-green">
                {report.stockHealth.activeProducts} / {report.stockHealth.totalProducts}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-cream-subtle px-3.5 py-2.5">
              <span className="text-charcoal-muted">Total Stok Layak Sewa</span>
              <span className="font-semibold text-charcoal">
                {report.stockHealth.rentableStockTotal} unit
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-cream-subtle px-3.5 py-2.5">
              <span className="text-charcoal-muted">Siap Disewakan</span>
              <span className="font-semibold text-success">
                {report.stockHealth.availableStockTotal} unit
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-cream-subtle px-3.5 py-2.5">
              <span className="text-charcoal-muted">Maintenance / Karantina</span>
              <span className="font-semibold text-warning">
                {report.stockHealth.maintenanceStockTotal} /{" "}
                {report.stockHealth.quarantinedStockTotal} unit
              </span>
            </div>
            <p className="flex items-start gap-2 pt-1 text-xs leading-relaxed text-charcoal-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-forest-green" aria-hidden="true" />
              <span>
                Seluruh angka dihitung dari integer Rupiah <code className="font-mono">BigInt</code>{" "}
                di server tanpa floating point.
              </span>
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
