import type { Metadata } from "next";
import { CheckCircle2, Clock, Globe, MapPin, Settings, ShieldAlert, Truck } from "lucide-react";
import { getDeliveryZones } from "@/lib/catalog-data";
import { formatRupiah } from "@/lib/format";
import { hasPermission } from "@/lib/rbac";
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
import { AccessDenied, AdminPageHeader } from "@/components/admin";
import {
  getAdminSettingsDetail,
  getProtectedAdminActor,
  isConfiguredBusinessText,
} from "@/app/admin/_lib/admin-data";

export const metadata: Metadata = {
  title: "Pengaturan",
};

function ConfigStatusPill({ configured, value }: { configured: boolean; value?: string | null }) {
  if (configured && isConfiguredBusinessText(value)) {
    return <span className="font-medium text-charcoal">{value}</span>;
  }
  return (
    <Badge variant="warning" size="sm">
      [PLACEHOLDER / Belum Diisi]
    </Badge>
  );
}

export default async function AdminPengaturanPage() {
  const actor = await getProtectedAdminActor();
  if (!hasPermission(actor.role, "settings:write")) {
    return (
      <AccessDenied
        moduleName="Pengaturan Toko & Zona Antar"
        requiredPermission="settings:write"
        currentRole={actor.role}
      />
    );
  }

  const [settingsDetail, deliveryZonesResult] = await Promise.all([
    getAdminSettingsDetail(),
    getDeliveryZones({ includeInactive: true }),
  ]);

  const config = settingsDetail.publicConfig;
  const isOffline =
    settingsDetail.dataSource === "PLACEHOLDER_OFFLINE" ||
    deliveryZonesResult.dataSource === "PLACEHOLDER_OFFLINE";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Manajemen & Konfigurasi"
        title="Pengaturan Toko & Zona Pengantaran"
        description="Konfigurasi aktif aturan sewa (Keputusan Opsi A), status publikasi storefront, kelengkapan data bisnis PRD §12, serta daftar DeliveryZone."
        badges={[
          { label: "ADMIN Only", variant: "forest" },
          { label: "Editor Konfigurasi Aktif di Fase 7", variant: "sand" },
        ]}
      />

      {isOffline && <PlaceholderBanner mode="offline" />}

      {!config.isStorefrontPublished && (
        <PlaceholderBanner
          mode="staging"
          title="Storefront Masih dalam Mode Pratinjau (isStorefrontPublished: false)"
          description="Sesuai gerbang Owner Sign-Off PRD §12 (BQ-10), seluruh placeholder WA, rekening bank, alamat rinci, jam operasional, dan katalog resmi wajib diverifikasi pemilik sebelum publikasi production."
        />
      )}

      {/* Opsi A Active Rental Rules */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Aturan Operasional Rental Aktif (Keputusan Opsi A)</CardTitle>
              <CardDescription>
                Parameter aktif dari <code className="font-mono">StoreSetting</code> yang dipakai
                server untuk menghitung durasi, ketersediaan, hold, dan kebijakan pembayaran.
              </CardDescription>
            </div>
            <Badge variant="forest" size="sm">
              Sumber: {config.source === "database" ? "PostgreSQL" : "Fallback Default Opsi A"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-stone-border bg-cream-subtle p-4">
              <dt className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                <Clock className="size-3.5 text-forest-green" aria-hidden="true" />
                <span>Satuan Durasi & Timezone</span>
              </dt>
              <dd className="mt-2 space-y-1">
                <p className="font-heading text-lg font-bold text-forest-green">
                  {config.rentalDurationMode}
                </p>
                <p className="text-xs text-charcoal-muted">
                  Zona waktu bisnis: <strong>{config.businessTimezone}</strong> (dapat diubah ke
                  PERIOD_24H).
                </p>
              </dd>
            </div>

            <div className="rounded-xl border border-stone-border bg-cream-subtle p-4">
              <dt className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                Masa Hold Booking PENDING
              </dt>
              <dd className="mt-2 space-y-1">
                <p className="font-heading text-lg font-bold text-forest-green">
                  {config.holdDurationMinutes} menit ({Math.round(config.holdDurationMinutes / 60)}{" "}
                  jam)
                </p>
                <p className="text-xs text-charcoal-muted">
                  Auto-expiry dijeda bila bukti transfer sudah diunggah (SUBMITTED/UNDER_REVIEW).
                </p>
              </dd>
            </div>

            <div className="rounded-xl border border-stone-border bg-cream-subtle p-4">
              <dt className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                Turnaround Buffer Antar Booking
              </dt>
              <dd className="mt-2 space-y-1">
                <p className="font-heading text-lg font-bold text-forest-green">
                  {config.turnaroundBufferMinutes} menit
                </p>
                <p className="text-xs text-charcoal-muted">
                  Slot bersebelahan [10,12) & [12,14) diizinkan; barang kembali tetap masuk
                  karantina inspeksi.
                </p>
              </dd>
            </div>

            <div className="rounded-xl border border-stone-border bg-cream-subtle p-4">
              <dt className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                Deposit Opsional (BQ-04)
              </dt>
              <dd className="mt-2 space-y-1">
                <Badge variant={config.depositEnabled ? "moss" : "neutral"} size="md">
                  depositEnabled: {String(config.depositEnabled)}
                </Badge>
                <p className="text-xs text-charcoal-muted">
                  Default Opsi A nonaktif; bila aktif/non-zero selalu dipisahkan dari omzet sewa.
                </p>
              </dd>
            </div>

            <div className="rounded-xl border border-stone-border bg-cream-subtle p-4">
              <dt className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                Skema DP & Pelunasan (BQ-03)
              </dt>
              <dd className="mt-2 space-y-1.5">
                <div className="flex flex-wrap gap-1.5">
                  <Badge
                    variant={config.allowPartialPaymentConfirmation ? "moss" : "warning"}
                    size="sm"
                  >
                    DP Konfirmasi: {config.allowPartialPaymentConfirmation ? "Ya" : "Tidak"}
                  </Badge>
                  <Badge
                    variant={config.requireFullPaymentForHandover ? "warning" : "default"}
                    size="sm"
                  >
                    Serah-Terima Wajib Lunas:{" "}
                    {config.requireFullPaymentForHandover ? "Ya" : "Tidak"}
                  </Badge>
                </div>
                <p className="text-xs text-charcoal-muted">
                  DP (PARTIALLY_PAID) dan Lunas (PAID) sama-sama didukung.
                </p>
              </dd>
            </div>

            <div className="rounded-xl border border-stone-border bg-cream-subtle p-4">
              <dt className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                Grace Period & Tarif Denda (BQ-06)
              </dt>
              <dd className="mt-2 space-y-1">
                <p className="font-mono text-sm font-semibold text-charcoal">
                  gracePeriodMinutes: {config.gracePeriodMinutes ?? "null"}
                </p>
                <p className="font-mono text-sm font-semibold text-charcoal">
                  lateFeePerPeriod:{" "}
                  {config.lateFeePerPeriod !== null
                    ? formatRupiah(config.lateFeePerPeriod)
                    : "null"}
                </p>
                <p className="text-xs text-charcoal-muted">
                  Denda keterlambatan/rusak/hilang diinput manual opsional oleh ADMIN berjejak
                  audit.
                </p>
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* Owner Sign-Off Readiness (Placeholder Status) */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Globe className="size-4 text-forest-green" aria-hidden="true" />
              <CardTitle>Status Data Bisnis & Publikasi (PRD §12)</CardTitle>
            </div>
            <CardDescription>
              Field bernilai kosong tetap ditampilkan sebagai placeholder jujur tanpa data karangan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-stone-border/70 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-charcoal-muted">Status Publikasi Storefront</dt>
                <dd>
                  <Badge variant={config.isStorefrontPublished ? "moss" : "warning"} size="sm" dot>
                    {config.isStorefrontPublished ? "Dipublikasikan" : "Staging / Belum Rilis"}
                  </Badge>
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-charcoal-muted">Nomor WhatsApp Resmi</dt>
                <dd>
                  <ConfigStatusPill
                    configured={isConfiguredBusinessText(config.whatsappNumber)}
                    value={config.whatsappNumber}
                  />
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-charcoal-muted">Alamat Operasional Toko</dt>
                <dd className="max-w-xs text-right">
                  <ConfigStatusPill
                    configured={isConfiguredBusinessText(config.storeAddress)}
                    value={config.storeAddress}
                  />
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-charcoal-muted">Pin Google Maps</dt>
                <dd>
                  <ConfigStatusPill
                    configured={isConfiguredBusinessText(config.mapsUrl)}
                    value={config.mapsUrl}
                  />
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-charcoal-muted">Jam Operasional</dt>
                <dd>
                  {settingsDetail.operatingHoursConfigured ? (
                    <Badge variant="moss" size="sm">
                      Terkonfigurasi
                    </Badge>
                  ) : (
                    <Badge variant="warning" size="sm">
                      [PLACEHOLDER / Belum Diisi]
                    </Badge>
                  )}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-charcoal-muted">Tautan Instagram</dt>
                <dd>
                  <ConfigStatusPill
                    configured={isConfiguredBusinessText(config.instagramUrl)}
                    value={config.instagramUrl}
                  />
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-charcoal-muted">Retensi Data Privasi</dt>
                <dd>
                  <ConfigStatusPill
                    configured={settingsDetail.privacyRetentionDays !== null}
                    value={
                      settingsDetail.privacyRetentionDays !== null
                        ? `${settingsDetail.privacyRetentionDays} hari`
                        : null
                    }
                  />
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Settings className="size-4 text-forest-green" aria-hidden="true" />
              <CardTitle>Rekening Transfer Manual & Teks Kebijakan</CardTitle>
            </div>
            <CardDescription>
              Rekening bank penerima transfer dan catatan kebijakan ditampilkan di storefront serta
              halaman booking setelah diisi pemilik.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                Daftar Rekening Bank
              </p>
              {settingsDetail.bankAccountsPreview.length === 0 ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-warning-border bg-warning-bg px-3.5 py-3 text-xs text-warning">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>[PLACEHOLDER_BANK]</strong> Rekening transfer resmi belum diisi pemilik.
                    Jangan mengarang nomor rekening sebelum Owner Sign-Off.
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  {settingsDetail.bankAccountsPreview.map((acct, index) => (
                    <div
                      key={`${acct.bank}-${index}`}
                      className="flex items-center justify-between rounded-xl border border-stone-border bg-cream-subtle px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-forest-green">{acct.bank}</p>
                        <p className="text-charcoal-muted">a.n. {acct.accountHolder}</p>
                      </div>
                      <p className="font-mono font-semibold text-charcoal">{acct.accountNumber}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 border-t border-stone-border pt-4">
              <p className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                Catatan Kebijakan Operasional
              </p>
              <ul className="space-y-2 text-xs">
                <li className="flex items-center justify-between gap-2">
                  <span className="text-charcoal-muted">Kebijakan Keterlambatan</span>
                  <ConfigStatusPill
                    configured={isConfiguredBusinessText(config.lateFeePolicyNote)}
                    value="Terkonfigurasi"
                  />
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span className="text-charcoal-muted">Kebijakan Pembatalan & Refund</span>
                  <ConfigStatusPill
                    configured={isConfiguredBusinessText(config.cancellationPolicyNote)}
                    value="Terkonfigurasi"
                  />
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span className="text-charcoal-muted">Kebijakan Deposit</span>
                  <ConfigStatusPill
                    configured={isConfiguredBusinessText(config.depositPolicyNote)}
                    value="Terkonfigurasi"
                  />
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Delivery Zones Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Truck className="size-4 text-forest-green" aria-hidden="true" />
                <CardTitle>Zona Pengantaran & Penjemputan (DeliveryZone)</CardTitle>
              </div>
              <CardDescription className="mt-1">
                Tarif antar, tarif jemput, dan minimum order berbasis zona Ciwidey & sekitarnya
                (disimpan dalam BigInt Rupiah).
              </CardDescription>
            </div>
            <Badge variant="default" size="sm">
              {deliveryZonesResult.zones.length} Zona Terdaftar
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {deliveryZonesResult.zones.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={MapPin}
                title="Belum Ada Zona Pengantaran"
                description="Tambahkan zona layanan pengantaran & penjemputan setelah daftar area dan tarif resmi disetujui pemilik."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-y border-stone-border bg-cream-subtle text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <tr>
                    <th className="px-6 py-3">Zona Layanan</th>
                    <th className="px-4 py-3 text-right">Biaya Antar</th>
                    <th className="px-4 py-3 text-right">Biaya Jemput</th>
                    <th className="px-4 py-3 text-right">Min. Order</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/70">
                  {deliveryZonesResult.zones.map((zone) => (
                    <tr key={zone.id} className="hover:bg-cream-subtle/60">
                      <td className="px-6 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-charcoal">{zone.name}</span>
                          {zone.isPlaceholder && (
                            <Badge variant="sand" size="sm">
                              PLACEHOLDER
                            </Badge>
                          )}
                        </div>
                        {zone.description && (
                          <p className="mt-0.5 text-xs text-charcoal-muted">{zone.description}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold whitespace-nowrap text-forest-green">
                        {formatRupiah(zone.deliveryFee)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold whitespace-nowrap text-forest-green">
                        {formatRupiah(zone.pickupFee)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap text-charcoal">
                        {formatRupiah(zone.minOrderAmount)}
                      </td>
                      <td className="px-6 py-3.5">
                        <Badge variant={zone.isActive ? "moss" : "neutral"} size="sm" dot>
                          {zone.isActive ? "Aktif" : "Nonaktif"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex items-start gap-2.5 rounded-xl border border-stone-border bg-white px-4 py-3 text-xs text-charcoal-muted">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
        <p>
          Perubahan pengaturan di Fase 7 akan otomatis mencatat <code className="font-mono">AuditLog</code>{" "}
          dan tidak mengubah snapshot harga maupun aturan durasi pada booking yang sudah terbuat.
        </p>
      </div>
    </div>
  );
}
