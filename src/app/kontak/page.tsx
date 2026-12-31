import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Camera,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Truck,
} from "lucide-react";
import { getDeliveryZones } from "@/lib/catalog-data";
import { formatRupiah } from "@/lib/format";
import { getPublicStoreConfig } from "@/lib/store-config";
import { PublicShell } from "@/components/layout/public-shell";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlaceholderBanner } from "@/components/ui/placeholder-banner";
import { CopyTextButton } from "@/components/storefront";

export const metadata: Metadata = {
  title: "Kontak & Lokasi Toko",
  description:
    "Informasi lokasi operasional Cahaya Outdoor di Ciwidey, Kabupaten Bandung, kontak WhatsApp resmi, jam operasional, dan zona layanan pengantaran.",
  alternates: {
    canonical: "/kontak",
  },
  robots: {
    index: true,
    follow: true,
  },
};

function isVerifiedText(value: string | null | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && !trimmed.includes("[PLACEHOLDER");
}

function isVerifiedUrl(value: string | null | undefined): value is string {
  return Boolean(value && /^https?:\/\//i.test(value.trim()));
}

export default async function KontakPage() {
  const [config, zonesResult] = await Promise.all([
    getPublicStoreConfig(),
    getDeliveryZones(),
  ]);

  const hasAddress = isVerifiedText(config.storeAddress);
  const hasWhatsapp = isVerifiedText(config.whatsappNumber);
  const hasMaps = isVerifiedUrl(config.mapsUrl);
  const hasInstagram = isVerifiedUrl(config.instagramUrl);

  const formattedWaDigits =
    hasWhatsapp && config.whatsappNumber
      ? config.whatsappNumber.replace(/[^\d]/g, "").replace(/^0/, "62")
      : null;

  return (
    <PublicShell config={config}>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <header className="max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
            Lokasi &amp; Komunikasi Resmi
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold text-forest-green sm:text-4xl">
            Kontak &amp; Lokasi {config.brandName}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">
            Beroperasi di kawasan Ciwidey, Kabupaten Bandung, Jawa Barat. Seluruh data kontak dan
            alamat ditampilkan hanya setelah diverifikasi resmi oleh pemilik usaha.
          </p>
        </header>

        {(!hasAddress || !hasWhatsapp) && (
          <div className="mt-6">
            <PlaceholderBanner
              mode="inline"
              title="Sebagian Data Kontak & Lokasi Menunggu Konfirmasi Pemilik"
              description="Untuk mencegah salah alamat atau salah kontak, alamat jalan rinci, pin Google Maps, jam operasional, dan nomor WhatsApp resmi tidak dikarang dan akan aktif otomatis setelah diisi di Pengaturan Admin."
            />
          </div>
        )}

        {/* Contact Info Cards */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Address Card */}
          <Card className="flex flex-col">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="size-4.5 text-forest-green" aria-hidden="true" />
                  <CardTitle className="text-base">Alamat Toko</CardTitle>
                </div>
                {!hasAddress && (
                  <Badge variant="sand" size="sm">
                    Menunggu Konfirmasi
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-4">
              <p className="text-sm leading-relaxed text-charcoal-muted">
                {hasAddress
                  ? config.storeAddress
                  : "Ciwidey, Kabupaten Bandung, Jawa Barat. Alamat jalan lengkap & patokan lokasi resmi menunggu verifikasi pemilik."}
              </p>

              <div className="flex flex-wrap gap-2">
                {hasAddress && config.storeAddress && (
                  <CopyTextButton
                    text={config.storeAddress}
                    label="Salin Alamat"
                    toastTitle="Alamat toko disalin"
                  />
                )}
                {hasMaps && config.mapsUrl && (
                  <a
                    href={config.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({ variant: "primary", size: "sm" })}
                  >
                    <span>Buka Google Maps</span>
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </CardContent>
          </Card>

          {/* WhatsApp Card */}
          <Card className="flex flex-col">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MessageCircle className="size-4.5 text-forest-green" aria-hidden="true" />
                  <CardTitle className="text-base">WhatsApp Admin</CardTitle>
                </div>
                {!hasWhatsapp && (
                  <Badge variant="sand" size="sm">
                    Menunggu Konfirmasi
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-4">
              {hasWhatsapp && formattedWaDigits ? (
                <>
                  <div className="space-y-1 text-sm">
                    <p className="font-heading text-lg font-bold text-forest-green">
                      +{formattedWaDigits}
                    </p>
                    <p className="text-xs text-charcoal-muted">
                      Untuk koordinasi jadwal ambil/antar dan konfirmasi bukti transfer manual.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`https://wa.me/${formattedWaDigits}?text=${encodeURIComponent(`Halo ${config.brandName}, saya ingin bertanya mengenai penyewaan perlengkapan camping.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({ variant: "primary", size: "sm" })}
                    >
                      <span>Chat WhatsApp</span>
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                    <CopyTextButton
                      text={`+${formattedWaDigits}`}
                      label="Salin Nomor"
                      toastTitle="Nomor WhatsApp disalin"
                    />
                  </div>
                </>
              ) : (
                <p className="text-sm leading-relaxed text-charcoal-muted">
                  Nomor WhatsApp resmi {config.brandName} sedang menunggu pengesahan pemilik.
                  Tautan chat langsung akan aktif setelah nomor resmi dikonfigurasi.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Operating Hours & Social Card */}
          <Card className="flex flex-col md:col-span-2 lg:col-span-1">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="size-4.5 text-forest-green" aria-hidden="true" />
                  <CardTitle className="text-base">Jam Operasional &amp; Kanal</CardTitle>
                </div>
                <Badge variant="default" size="sm">
                  {config.businessTimezone}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-charcoal-muted">
              <p className="leading-relaxed">
                Jam buka-tutup harian dan batas waktu pengambilan/pengembalian menunggu konfirmasi
                resmi pemilik. Seluruh jadwal operasional mengikuti zona waktu{" "}
                <strong className="text-charcoal">{config.businessTimezone} (WIB)</strong>.
              </p>

              {hasInstagram && config.instagramUrl && (
                <a
                  href={config.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <Camera className="size-3.5" aria-hidden="true" />
                  <span>Instagram Resmi</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Delivery Zones Section */}
        <section className="mt-12">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Truck className="size-5 text-forest-green" aria-hidden="true" />
                  <CardTitle>Zona Layanan Pengantaran &amp; Penjemputan</CardTitle>
                </div>
                {zonesResult.dataSource === "PLACEHOLDER_OFFLINE" && (
                  <Badge variant="warning" size="sm">
                    Mode Contoh Offline
                  </Badge>
                )}
              </div>
              <CardDescription>
                Selain ambil sendiri di toko, tersedia layanan antar-jemput sesuai zona berikut.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {zonesResult.zones.length === 0 ? (
                <p className="text-sm text-charcoal-muted">
                  Belum ada zona pengantaran aktif. Saat ini pengambilan dilakukan langsung di toko.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {zonesResult.zones.map((zone) => (
                    <div
                      key={zone.id}
                      className="rounded-xl border border-stone-border bg-cream-subtle p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-heading text-sm font-semibold text-forest-green">
                          {zone.name}
                        </h3>
                        {zone.isPlaceholder && (
                          <Badge variant="sand" size="sm">
                            Tarif Placeholder
                          </Badge>
                        )}
                      </div>
                      {zone.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted">
                          {zone.description}
                        </p>
                      )}
                      <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-stone-border/70 pt-3 text-xs">
                        <div>
                          <dt className="text-charcoal-muted">Ongkir Antar</dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-charcoal">
                            {formatRupiah(zone.deliveryFee)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-charcoal-muted">Jemput Kembali</dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-charcoal">
                            {formatRupiah(zone.pickupFee)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-charcoal-muted">Min. Order</dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-charcoal">
                            {formatRupiah(zone.minOrderAmount)}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/katalog"
                  className={buttonVariants({ variant: "primary", size: "md" })}
                >
                  Pilih Perlengkapan di Katalog
                </Link>
                <Link
                  href="/faq"
                  className={buttonVariants({ variant: "outline", size: "md" })}
                >
                  Lihat Pertanyaan Umum (FAQ)
                </Link>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </PublicShell>
  );
}
