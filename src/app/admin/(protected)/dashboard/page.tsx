import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Boxes,
  CalendarRange,
  ClipboardCheck,
  CreditCard,
  Lock,
  Package,
  RotateCcw,
  Settings,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { formatDateJakarta, formatRupiah } from "@/lib/format";
import { hasPermission } from "@/lib/rbac";
import {
  Badge,
  BookingStatusBadge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PaymentStatusBadge,
  PlaceholderBanner,
  ReturnStatusBadge,
  StockStatusBadge,
  buttonVariants,
} from "@/components/ui";
import { AdminPageHeader, RevenueChart } from "@/components/admin";
import {
  getAdminDashboardViewData,
  getProtectedAdminActor,
} from "@/app/admin/_lib/admin-data";

export const metadata: Metadata = {
  title: "Dashboard",
};

interface QuickLinkItem {
  href: string;
  label: string;
  description: string;
  icon: typeof CalendarRange;
  adminOnly?: boolean;
}

const QUICK_LINKS: readonly QuickLinkItem[] = [
  {
    href: "/admin/booking",
    label: "Daftar Booking",
    description: "Pantau 3 status terpisah & interval sewa WIB.",
    icon: CalendarRange,
  },
  {
    href: "/admin/pembayaran",
    label: "Verifikasi Pembayaran",
    description: "Tinjau antrean bukti transfer manual.",
    icon: CreditCard,
    adminOnly: true,
  },
  {
    href: "/admin/serah-terima",
    label: "Serah-Terima Keluar",
    description: "Checklist unit keluar & cek identitas fisik.",
    icon: ClipboardCheck,
  },
  {
    href: "/admin/pengembalian",
    label: "Pengembalian & Inspeksi",
    description: "Karantina barang kembali & cek kondisi.",
    icon: RotateCcw,
  },
  {
    href: "/admin/inventaris",
    label: "Stok & Inventaris",
    description: "Monitor stok layak sewa, maintenance & karantina.",
    icon: Boxes,
  },
  {
    href: "/admin/laporan",
    label: "Laporan Keuangan",
    description: "Pendapatan sewa terpisah dari dana deposit.",
    icon: BarChart3,
    adminOnly: true,
  },
  {
    href: "/admin/produk",
    label: "Katalog Produk",
    description: "Kelola tarif sewa, stok, dan status aktif.",
    icon: Package,
    adminOnly: true,
  },
  {
    href: "/admin/pengaturan",
    label: "Pengaturan Toko",
    description: "Aturan Opsi A, zona antar & status publikasi.",
    icon: Settings,
    adminOnly: true,
  },
];

export default async function AdminDashboardPage() {
  const [actor, data] = await Promise.all([
    getProtectedAdminActor(),
    getAdminDashboardViewData(),
  ]);

  const { summary } = data;
  const canViewFinancial = hasPermission(actor.role, "reports:financial");
  const isOffline = summary.dataSource === "PLACEHOLDER_OFFLINE";
  const visibleQuickLinks = QUICK_LINKS.filter(
    (item) => !item.adminOnly || actor.role === "ADMIN",
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Ringkasan Operasional"
        title="Dashboard Cahaya Outdoor"
        description={`Selamat datang, ${actor.name}. Pantau kesehatan stok, antrean operasional, dan status penyewaan secara real-time dalam zona waktu Asia/Jakarta (WIB).`}
        badges={[
          { label: `Peran: ${actor.role}`, variant: actor.role === "ADMIN" ? "forest" : "moss" },
          {
            label: isOffline ? "Fallback Offline" : "PostgreSQL Live",
            variant: isOffline ? "warning" : "moss",
          },
        ]}
        actions={
          <Link href="/admin/booking" className={buttonVariants({ variant: "primary", size: "sm" })}>
            <CalendarRange className="size-4" aria-hidden="true" />
            <span>Buka Daftar Booking</span>
          </Link>
        }
      />

      {isOffline && <PlaceholderBanner mode="offline" />}

      {/* KPI Grid */}
      <section aria-label="Indikator kinerja utama" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
                  Total Booking
                </p>
                <p className="mt-2 font-heading text-3xl font-bold text-forest-green">
                  {summary.kpis.totalBookings}
                </p>
                <p className="mt-1 text-xs text-charcoal-muted">
                  {summary.kpis.pendingBookings} berstatus <span className="font-medium">PENDING</span>
                </p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-warm-cream text-forest-green">
                <CalendarRange className="size-5" aria-hidden="true" />
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
                  Menunggu Verifikasi
                </p>
                <p className="mt-2 font-heading text-3xl font-bold text-warning">
                  {summary.kpis.pendingPaymentReviews}
                </p>
                <p className="mt-1 text-xs text-charcoal-muted">
                  Bukti transfer <span className="font-medium">SUBMITTED / UNDER_REVIEW</span>
                </p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-warning-bg text-warning">
                <CreditCard className="size-5" aria-hidden="true" />
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
                  Aktif / Sedang Disewa
                </p>
                <p className="mt-2 font-heading text-3xl font-bold text-forest-green">
                  {summary.kpis.activeRentals}
                </p>
                <p className="mt-1 text-xs text-charcoal-muted">
                  Terkonfirmasi, disiapkan, atau sedang dibawa penyewa
                </p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-success-bg text-success">
                <ClipboardCheck className="size-5" aria-hidden="true" />
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Financial KPI: Separated Rental Revenue vs Deposit */}
        <Card className={canViewFinancial ? "border-forest-green/25 bg-white" : "bg-cream-subtle"}>
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
                  Pendapatan Sewa (Non-Deposit)
                </p>
                {canViewFinancial ? (
                  <>
                    <p className="mt-2 truncate font-heading text-2xl font-bold text-forest-green sm:text-3xl">
                      {formatRupiah(summary.kpis.totalRentalRevenue)}
                    </p>
                    <p className="mt-1 text-xs text-charcoal-muted">
                      Dana Deposit terpisah:{" "}
                      <span className="font-semibold text-charcoal">
                        {formatRupiah(data.totalDepositHeld)}
                      </span>
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-2 font-heading text-lg font-semibold text-charcoal">
                      Khusus Peran ADMIN
                    </p>
                    <p className="mt-1 text-xs text-charcoal-muted">
                      Ringkasan finansial dibatasi sesuai RBAC Opsi A.
                    </p>
                  </>
                )}
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-forest-green text-sand-beige">
                {canViewFinancial ? (
                  <Wallet className="size-5" aria-hidden="true" />
                ) : (
                  <Lock className="size-5" aria-hidden="true" />
                )}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
                  Produk Aktif
                </p>
                <p className="mt-2 font-heading text-3xl font-bold text-forest-green">
                  {summary.kpis.activeProducts}
                  <span className="ml-1.5 text-base font-normal text-charcoal-muted">
                    / {summary.kpis.totalProducts}
                  </span>
                </p>
                <p className="mt-1 text-xs text-charcoal-muted">
                  Total stok layak sewa: {data.rentableStockTotal} unit ({data.availableStockTotal} siap)
                </p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-sand-light text-forest-green">
                <Package className="size-5" aria-hidden="true" />
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
                  Stok Karantina & Maintenance
                </p>
                <p className="mt-2 font-heading text-3xl font-bold text-charcoal">
                  {data.quarantinedStockTotal + data.maintenanceStockTotal}
                  <span className="ml-1.5 text-sm font-normal text-charcoal-muted">unit</span>
                </p>
                <p className="mt-1 text-xs text-charcoal-muted">
                  Karantina inspeksi: {data.quarantinedStockTotal} • Maintenance:{" "}
                  {data.maintenanceStockTotal}
                </p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-danger-bg text-danger">
                <ShieldAlert className="size-5" aria-hidden="true" />
              </span>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Main Analytics & Stock Watch Grid */}
      <section className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          {canViewFinancial ? (
            <RevenueChart
              data={data.revenueSeries}
              isOfflinePlaceholder={isOffline}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Grafik Pendapatan & Deposit</CardTitle>
                <CardDescription>
                  Ringkasan finansial hanya ditampilkan untuk peran ADMIN (RBAC Opsi A / BQ-08).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EmptyState
                  icon={Lock}
                  title="Akses Grafik Finansial Khusus ADMIN"
                  description="Sebagai STAFF, Anda memiliki akses penuh pada operasional booking, checklist serah-terima keluar, pengembalian & inspeksi barang, serta pemantauan inventaris."
                  actionLabel="Buka Serah-Terima"
                  actionHref="/admin/serah-terima"
                  className="py-10"
                />
              </CardContent>
            </Card>
          )}
        </div>

        <Card className="xl:col-span-4">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Pantauan Stok Menipis</CardTitle>
              <Link
                href="/admin/inventaris"
                className="inline-flex items-center gap-1 text-xs font-semibold text-forest-green hover:underline"
              >
                <span>Inventaris</span>
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            <CardDescription>
              SKU dengan stok bersih rendah atau sedang tertahan di maintenance/karantina.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {summary.lowStockProducts.length === 0 ? (
              <EmptyState
                icon={Boxes}
                title="Semua Stok dalam Kondisi Aman"
                description="Belum ada produk dengan stok tersedia di bawah ambang batas pantauan."
                className="py-8"
              />
            ) : (
              summary.lowStockProducts.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-stone-border bg-cream-subtle px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-charcoal">{item.name}</p>
                      {item.isPlaceholder && (
                        <Badge variant="sand" size="sm">
                          DEMO
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-charcoal-muted">
                      SKU: <span className="font-mono">{item.sku}</span> • Layak sewa:{" "}
                      {item.rentableStock}
                    </p>
                  </div>
                  <StockStatusBadge available={item.availableStock} showCount />
                </div>
              ))
            )}

            <div className="rounded-xl border border-sand-beige bg-sand-light/55 p-3 text-xs leading-relaxed text-charcoal-muted">
              <p className="flex items-center gap-1.5 font-semibold text-forest-green">
                <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Pengingat Stok Karantina</span>
              </p>
              <p className="mt-1">
                Barang kembali dari penyewa wajib melalui inspeksi sebelum dilepas kembali ke stok
                tersedia.
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Recent Bookings Table with 3 Separate Status Badges */}
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Ringkasan Booking Terbaru</CardTitle>
            <CardDescription>
              Status Booking, Pembayaran, dan Pengembalian selalu ditampilkan terpisah sesuai PRD §8.
            </CardDescription>
          </div>
          <Link href="/admin/booking" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <span>Lihat Semua Booking</span>
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {summary.recentBookings.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={CalendarRange}
                title="Belum Ada Booking Tercatat"
                description="Transaksi booking pelanggan dari storefront akan muncul di sini lengkap dengan 3 status terpisah (Booking, Pembayaran, Pengembalian)."
                actionLabel="Buka Modul Booking"
                actionHref="/admin/booking"
                className="py-10"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-y border-stone-border bg-cream-subtle text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <tr>
                    <th className="px-6 py-3">Kode & Penyewa</th>
                    <th className="px-4 py-3">Jadwal Sewa (WIB)</th>
                    <th className="px-4 py-3">Status Booking</th>
                    <th className="px-4 py-3">Status Pembayaran</th>
                    <th className="px-4 py-3">Status Pengembalian</th>
                    {canViewFinancial && <th className="px-6 py-3 text-right">Total Sewa</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/70">
                  {summary.recentBookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-cream-subtle/60">
                      <td className="px-6 py-3.5">
                        <p className="font-mono text-xs font-semibold text-forest-green">
                          {booking.bookingCode}
                        </p>
                        <p className="font-medium text-charcoal">{booking.customerName}</p>
                        <p className="text-xs text-charcoal-muted">{booking.itemCount} item</p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-charcoal">
                        <p>{formatDateJakarta(booking.rentalStart)}</p>
                        <p className="text-charcoal-muted">
                          s/d {formatDateJakarta(booking.rentalEnd)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <BookingStatusBadge status={booking.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <PaymentStatusBadge status={booking.paymentStatus} />
                      </td>
                      <td className="px-4 py-3.5">
                        <ReturnStatusBadge status={booking.returnStatus} />
                      </td>
                      {canViewFinancial && (
                        <td className="px-6 py-3.5 text-right font-semibold whitespace-nowrap text-forest-green">
                          {formatRupiah(booking.rentalTotalAmount)}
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

      {/* Quick Operational Links */}
      <section aria-label="Akses cepat modul operasional" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold text-forest-green">
            Navigasi Cepat Modul Operasional
          </h2>
          <Badge variant="neutral" size="sm">
            {visibleQuickLinks.length} Modul Tersedia
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {visibleQuickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="group block">
                <Card interactive className="h-full">
                  <CardContent className="flex h-full flex-col justify-between gap-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex size-9 items-center justify-center rounded-xl bg-warm-cream text-forest-green transition-colors group-hover:bg-forest-green group-hover:text-sand-beige">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <ArrowUpRight
                        className="size-4 text-charcoal-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-forest-green"
                        aria-hidden="true"
                      />
                    </div>
                    <div>
                      <p className="font-heading text-sm font-semibold text-forest-green">
                        {item.label}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                        {item.description}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
