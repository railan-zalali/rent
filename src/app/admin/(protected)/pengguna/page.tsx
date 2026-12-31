import type { Metadata } from "next";
import { Check, Minus, Shield, Users } from "lucide-react";
import { formatDateTimeJakarta } from "@/lib/format";
import { hasPermission, type Permission } from "@/lib/rbac";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PlaceholderBanner,
} from "@/components/ui";
import { AccessDenied, AdminPageHeader, ModuleFilterBar } from "@/components/admin";
import {
  getAdminUsers,
  getProtectedAdminActor,
  parseUserRoleParam,
  pickSearchParam,
} from "@/app/admin/_lib/admin-data";

export const metadata: Metadata = {
  title: "Pengguna & RBAC",
};

const RBAC_MATRIX_ROWS: ReadonlyArray<{
  permission: Permission;
  domain: string;
  description: string;
}> = [
  {
    permission: "booking:read",
    domain: "Booking",
    description: "Melihat daftar & detail booking beserta 3 status terpisah",
  },
  {
    permission: "booking:operate",
    domain: "Booking",
    description: "Operasional harian booking & persiapan perlengkapan (PREPARING)",
  },
  {
    permission: "booking:override",
    domain: "Booking",
    description: "Pembatalan CONFIRMED, koreksi harga manual & override status",
  },
  {
    permission: "handover:record",
    domain: "Serah-Terima",
    description: "Mencatat checklist barang keluar & flag verifikasi identitas fisik",
  },
  {
    permission: "return:record",
    domain: "Pengembalian",
    description: "Mencatat pengembalian barang, karantina & inspeksi kondisi",
  },
  {
    permission: "inventory:read",
    domain: "Inventaris",
    description: "Melihat pool stok layak sewa, maintenance, karantina & ledger",
  },
  {
    permission: "inventory:write",
    domain: "Inventaris",
    description: "Penyesuaian stok manual & hapus buku rusak/hilang",
  },
  {
    permission: "catalog:write",
    domain: "Katalog",
    description: "CRUD produk, kategori, harga sewa, deposit & foto",
  },
  {
    permission: "payment:proof:read",
    domain: "Pembayaran",
    description: "Mengakses berkas bukti transfer privat dari object storage",
  },
  {
    permission: "payment:verify",
    domain: "Pembayaran",
    description: "Menyetujui (PARTIALLY_PAID/PAID), menolak (REJECTED) & REFUNDED",
  },
  {
    permission: "delivery:write",
    domain: "Pengantaran",
    description: "Mengelola zona pengantaran, ongkir & minimum order",
  },
  {
    permission: "customer:read",
    domain: "Pelanggan",
    description: "Melihat direktori pelanggan dengan minimasi data PII",
  },
  {
    permission: "reports:financial",
    domain: "Laporan",
    description: "Mengakses omzet sewa, saldo deposit & laporan keuangan",
  },
  {
    permission: "settings:write",
    domain: "Pengaturan",
    description: "Mengubah konfigurasi StoreSetting, kebijakan & publikasi",
  },
  {
    permission: "users:manage",
    domain: "Pengguna",
    description: "Menambah akun, mengubah peran ADMIN/STAFF & menonaktifkan akun",
  },
  {
    permission: "audit:read",
    domain: "Audit",
    description: "Membaca riwayat lengkap AuditLog operasional & finansial",
  },
];

export default async function AdminPenggunaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getProtectedAdminActor();
  if (!hasPermission(actor.role, "users:manage")) {
    return (
      <AccessDenied
        moduleName="Manajemen Pengguna & RBAC"
        requiredPermission="users:manage"
        currentRole={actor.role}
      />
    );
  }

  const params = await searchParams;
  const search = pickSearchParam(params.q);
  const role = parseUserRoleParam(pickSearchParam(params.role));

  const { users, dataSource } = await getAdminUsers({ search, role });
  const isOffline = dataSource === "PLACEHOLDER_OFFLINE";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Manajemen & Keamanan"
        title="Pengguna Dashboard & Matriks RBAC"
        description="Daftar akun internal Admin/Staff yang terverifikasi di PostgreSQL beserta matriks izin konservatif (Opsi A / BQ-08)."
        badges={[
          { label: "ADMIN Only", variant: "forest" },
          { label: "Manajemen Akun Aktif di Fase 7", variant: "sand" },
        ]}
      />

      {isOffline && <PlaceholderBanner mode="offline" />}

      <ModuleFilterBar
        searchPlaceholder="Cari nama atau email pengguna..."
        filters={[
          {
            param: "role",
            label: "Peran",
            options: [
              { value: "ADMIN", label: "ADMIN" },
              { value: "STAFF", label: "STAFF" },
            ],
          },
        ]}
        resultSummary={`Menampilkan ${users.length} akun internal dashboard.`}
      />

      {/* User Directory Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="size-4 text-forest-green" aria-hidden="true" />
            <CardTitle>Daftar Akun Internal</CardTitle>
          </div>
          <CardDescription>
            Status aktif dan peran dicek ulang langsung dari PostgreSQL pada setiap sesi terproteksi
            (defense-in-depth).
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {users.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Users}
                title={
                  isOffline
                    ? "Daftar Pengguna Menunggu Koneksi Database"
                    : "Tidak Ada Pengguna yang Cocok"
                }
                description={
                  isOffline
                    ? "Hubungkan PostgreSQL untuk melihat daftar akun ADMIN dan STAFF aktual."
                    : "Ubah pencarian atau filter peran untuk melihat seluruh akun internal."
                }
                actionLabel={search || role ? "Reset Filter Pengguna" : undefined}
                actionHref={search || role ? "/admin/pengguna" : undefined}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead className="border-y border-stone-border bg-cream-subtle text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <tr>
                    <th className="px-6 py-3">Nama & Email</th>
                    <th className="px-4 py-3">Peran</th>
                    <th className="px-4 py-3">Status Akun</th>
                    <th className="px-6 py-3 text-right">Login Terakhir (WIB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/70">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-cream-subtle/60">
                      <td className="px-6 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-charcoal">{user.name}</span>
                          {user.id === actor.id && (
                            <Badge variant="default" size="sm">
                              Akun Anda
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-charcoal-muted">{user.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={user.role === "ADMIN" ? "forest" : "moss"} size="sm">
                          {user.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={user.isActive ? "moss" : "danger"} size="sm" dot>
                          {user.isActive ? "Aktif" : "Dinonaktifkan"}
                        </Badge>
                      </td>
                      <td className="px-6 py-3.5 text-right text-xs whitespace-nowrap text-charcoal-muted">
                        {user.lastLoginAt
                          ? formatDateTimeJakarta(user.lastLoginAt)
                          : "Belum pernah masuk"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Live Conservative RBAC Matrix derived directly from src/lib/rbac.ts */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="size-4 text-forest-green" aria-hidden="true" />
            <CardTitle>Matriks Izin RBAC Konservatif (ADMIN vs STAFF)</CardTitle>
          </div>
          <CardDescription>
            Dirender langsung dari definisi <code className="font-mono">hasPermission()</code> di
            server (<code className="font-mono">src/lib/rbac.ts</code>) sesuai Principle of Least
            Privilege (Opsi A / BQ-08).
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-y border-stone-border bg-cream-subtle text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                <tr>
                  <th className="px-6 py-3">Kode Izin</th>
                  <th className="px-4 py-3">Domain</th>
                  <th className="px-4 py-3">Kewenangan</th>
                  <th className="px-4 py-3 text-center">ADMIN</th>
                  <th className="px-6 py-3 text-center">STAFF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/70">
                {RBAC_MATRIX_ROWS.map((row) => {
                  const adminAllowed = hasPermission("ADMIN", row.permission);
                  const staffAllowed = hasPermission("STAFF", row.permission);
                  return (
                    <tr key={row.permission} className="hover:bg-cream-subtle/60">
                      <td className="px-6 py-3 font-mono text-xs font-semibold text-forest-green">
                        {row.permission}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="default" size="sm">
                          {row.domain}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-charcoal-muted">{row.description}</td>
                      <td className="px-4 py-3 text-center">
                        {adminAllowed ? (
                          <span
                            aria-label="Diizinkan untuk ADMIN"
                            className="inline-flex size-6 items-center justify-center rounded-full bg-success-bg text-success"
                          >
                            <Check className="size-3.5" aria-hidden="true" />
                          </span>
                        ) : (
                          <span
                            aria-label="Tidak diizinkan untuk ADMIN"
                            className="inline-flex size-6 items-center justify-center rounded-full bg-muted-bg text-charcoal-muted"
                          >
                            <Minus className="size-3.5" aria-hidden="true" />
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3 text-center">
                        {staffAllowed ? (
                          <span
                            aria-label="Diizinkan untuk STAFF"
                            className="inline-flex size-6 items-center justify-center rounded-full bg-success-bg text-success"
                          >
                            <Check className="size-3.5" aria-hidden="true" />
                          </span>
                        ) : (
                          <span
                            aria-label="Tidak diizinkan untuk STAFF"
                            className="inline-flex size-6 items-center justify-center rounded-full bg-muted-bg text-charcoal-muted"
                          >
                            <Minus className="size-3.5" aria-hidden="true" />
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
