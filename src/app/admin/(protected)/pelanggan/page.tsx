import type { Metadata } from "next";
import { Lock, Users } from "lucide-react";
import { formatDateJakarta } from "@/lib/format";
import { hasPermission } from "@/lib/rbac";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  PlaceholderBanner,
} from "@/components/ui";
import { AccessDenied, AdminPageHeader, ModuleFilterBar } from "@/components/admin";
import {
  getAdminCustomers,
  getProtectedAdminActor,
  maskWhatsappMinimal,
  pickSearchParam,
} from "@/app/admin/_lib/admin-data";

export const metadata: Metadata = {
  title: "Pelanggan",
};

export default async function AdminPelangganPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getProtectedAdminActor();
  if (!hasPermission(actor.role, "customer:read")) {
    return (
      <AccessDenied
        moduleName="Direktori Pelanggan"
        requiredPermission="customer:read"
        currentRole={actor.role}
      />
    );
  }

  const params = await searchParams;
  const search = pickSearchParam(params.q);

  const { customers, dataSource } = await getAdminCustomers(search);
  const isOffline = dataSource === "PLACEHOLDER_OFFLINE";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Manajemen"
        title="Direktori Pelanggan"
        description="Daftar penyewa dari alur guest checkout dengan penerapan prinsip minimasi data pribadi (PII) sesuai PRD §10."
        badges={[
          { label: "ADMIN & STAFF", variant: "moss" },
          { label: "PII Minimal", variant: "default" },
        ]}
      />

      {isOffline && <PlaceholderBanner mode="offline" />}

      <div className="flex items-start gap-3 rounded-2xl border border-stone-border bg-cream-subtle px-4 py-3.5 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
        <Lock className="mt-0.5 size-4 shrink-0 text-forest-green" aria-hidden="true" />
        <p>
          <strong className="text-forest-green">Prinsip Minimasi Data PII:</strong> MVP Cahaya
          Outdoor hanya menyimpan nama, nomor WhatsApp ter-normalisasi, dan email opsional untuk
          keperluan konfirmasi penyewaan. Sistem <strong>tidak</strong> menyimpan foto KTP, NIK,
          maupun data sensitif yang tidak diperlukan operasional.
        </p>
      </div>

      <ModuleFilterBar
        searchPlaceholder="Cari nama pelanggan, nomor WhatsApp, atau email..."
        resultSummary={`Menampilkan ${customers.length} profil pelanggan.`}
      />

      <Card>
        <CardContent className="p-0">
          {customers.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Users}
                title={
                  isOffline
                    ? "Direktori Pelanggan Menunggu Database"
                    : "Belum Ada Data Pelanggan"
                }
                description={
                  isOffline
                    ? "Tidak ada data pelanggan fiktif pada mode offline. Hubungkan PostgreSQL untuk membaca direktori pelanggan aktual."
                    : "Profil pelanggan akan tercatat otomatis ketika pesanan pertama dibuat melalui guest checkout."
                }
                actionLabel={search ? "Reset Pencarian Pelanggan" : undefined}
                actionHref={search ? "/admin/pelanggan" : undefined}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead className="border-b border-stone-border bg-cream-subtle text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Nama Penyewa</th>
                    <th className="px-4 py-3.5">WhatsApp (Minimal)</th>
                    <th className="px-4 py-3.5">Email Opsional</th>
                    <th className="px-4 py-3.5 text-center">Riwayat Booking</th>
                    <th className="px-6 py-3.5 text-right">Terdaftar (WIB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/70">
                  {customers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-cream-subtle/60">
                      <td className="px-6 py-4 font-semibold text-charcoal">
                        {customer.fullName}
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-charcoal">
                        {actor.role === "ADMIN"
                          ? customer.whatsappNumber
                          : maskWhatsappMinimal(customer.whatsappNumber)}
                      </td>
                      <td className="px-4 py-4 text-xs text-charcoal-muted">
                        {customer.email ?? "Tidak diisi"}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <Badge variant="default" size="sm">
                          {customer.bookingCount} transaksi
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right text-xs whitespace-nowrap text-charcoal-muted">
                        {formatDateJakarta(customer.createdAt)}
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
