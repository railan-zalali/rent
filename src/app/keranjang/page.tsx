import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPublicStoreConfig } from "@/lib/store-config";
import { PublicShell } from "@/components/layout/public-shell";
import { CartClient } from "@/components/storefront";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Keranjang Sewa",
  description:
    "Tinjau daftar perlengkapan camping pilihan Anda, sesuaikan jumlah unit dan rentang tanggal sewa sebelum menuju guest checkout.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function KeranjangPage() {
  const config = await getPublicStoreConfig();

  return (
    <PublicShell config={config}>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
              Draft Daftar Sewa
            </p>
            <h1 className="mt-2 font-heading text-3xl font-bold text-forest-green sm:text-4xl">
              Keranjang Sewa
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-charcoal-muted">
              Atur tanggal perjalanan dan jumlah unit sebelum melanjutkan ke guest checkout.
              Perhitungan harga dan ketersediaan akhir akan diverifikasi ulang di server.
            </p>
          </div>

          <Link
            href="/katalog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-green hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Kembali ke Katalog</span>
          </Link>
        </div>

        <div className="mt-8">
          <CartClient
            rentalDurationMode={config.rentalDurationMode}
            gracePeriodMinutes={config.gracePeriodMinutes}
            depositEnabled={config.depositEnabled}
            holdDurationMinutes={config.holdDurationMinutes}
          />
        </div>
      </div>
    </PublicShell>
  );
}
