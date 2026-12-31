import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getDeliveryZones } from "@/lib/catalog-data";
import { getPublicStoreConfig } from "@/lib/store-config";
import { PublicShell } from "@/components/layout/public-shell";
import { CheckoutClient } from "@/components/storefront";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Guest Checkout Sewa",
  description:
    "Lengkapi data penyewa, pilih metode ambil di toko atau pengantaran zona Ciwidey, dan tinjau rincian biaya sebelum mengirim pesanan.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function CheckoutPage() {
  const [config, zonesResult] = await Promise.all([
    getPublicStoreConfig(),
    getDeliveryZones(),
  ]);

  const serializedZones = zonesResult.zones.map((zone) => ({
    id: zone.id,
    name: zone.name,
    slug: zone.slug,
    description: zone.description,
    deliveryFee: zone.deliveryFee.toString(),
    pickupFee: zone.pickupFee.toString(),
    minOrderAmount: zone.minOrderAmount.toString(),
    isPlaceholder: zone.isPlaceholder,
  }));

  return (
    <PublicShell config={config}>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
              Guest Checkout • Tanpa Wajib Akun
            </p>
            <h1 className="mt-2 font-heading text-3xl font-bold text-forest-green sm:text-4xl">
              Checkout Penyewaan
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-charcoal-muted">
              Periksa periode sewa, isi data penyewa, dan pilih pengambilan di toko atau
              pengantaran sesuai zona layanan aktif.
            </p>
          </div>

          <Link
            href="/keranjang"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-green hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Kembali ke Keranjang</span>
          </Link>
        </div>

        <div className="mt-8">
          <CheckoutClient
            zones={serializedZones}
            zonesDataSource={zonesResult.dataSource}
            storeConfig={{
              brandName: config.brandName,
              rentalDurationMode: config.rentalDurationMode,
              gracePeriodMinutes: config.gracePeriodMinutes,
              holdDurationMinutes: config.holdDurationMinutes,
              depositEnabled: config.depositEnabled,
              allowPartialPaymentConfirmation: config.allowPartialPaymentConfirmation,
              requireFullPaymentForHandover: config.requireFullPaymentForHandover,
              whatsappNumber: config.whatsappNumber,
              storeAddress: config.storeAddress,
              isStorefrontPublished: config.isStorefrontPublished,
            }}
          />
        </div>
      </div>
    </PublicShell>
  );
}
