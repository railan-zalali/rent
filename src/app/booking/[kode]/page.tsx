import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Lock, ShieldCheck } from "lucide-react";
import { getPublicStoreConfig } from "@/lib/store-config";
import { PublicShell } from "@/components/layout/public-shell";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PlaceholderBanner } from "@/components/ui/placeholder-banner";
import { BookingStatusClient } from "@/components/storefront";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Status Booking",
  description: "Halaman status pesanan dan instruksi pembayaran terproteksi token.",
  robots: {
    index: false,
    follow: false,
  },
};

const PREVIEW_DEMO_CODE = "DEMO-PREVIEW-001";
const PREVIEW_DEMO_TOKEN = "preview-demo-token";

export default async function BookingStatusPage({
  params,
  searchParams,
}: {
  params: Promise<{ kode: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const [{ kode }, resolvedSearchParams, config] = await Promise.all([
    params,
    searchParams,
    getPublicStoreConfig(),
  ]);

  const rawToken = Array.isArray(resolvedSearchParams.token)
    ? resolvedSearchParams.token[0]
    : resolvedSearchParams.token;
  const token = rawToken?.trim() ?? "";

  const isAuthorizedStagingPreview =
    !config.isStorefrontPublished &&
    kode === PREVIEW_DEMO_CODE &&
    token === PREVIEW_DEMO_TOKEN;

  const holdHours = Math.max(1, Math.round(config.holdDurationMinutes / 60));

  return (
    <PublicShell config={config}>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {!isAuthorizedStagingPreview ? (
          /* Anti-IDOR Protected Access Gate (zero PII leaked, never discloses code existence) */
          <div className="mx-auto max-w-2xl py-6">
            <Card>
              <CardContent className="space-y-6 p-7 sm:p-10">
                <div className="flex size-12 items-center justify-center rounded-2xl border border-sand-beige bg-warm-cream text-forest-green">
                  <Lock className="size-6" aria-hidden="true" />
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold tracking-[0.16em] text-moss-dark uppercase">
                    Proteksi Privasi &amp; Anti-IDOR
                  </p>
                  <h1 className="font-heading text-2xl font-bold text-forest-green sm:text-3xl">
                    Akses Halaman Status Booking Terproteksi
                  </h1>
                  <p className="text-sm leading-relaxed text-charcoal-muted">
                    Untuk melindungi privasi data penyewa, halaman status booking tidak dapat dibuka
                    hanya dengan kode booking. Anda wajib menggunakan tautan lengkap berisi{" "}
                    <strong className="text-charcoal">token akses kriptografis</strong> yang
                    diberikan setelah transaksi booking dibuat.
                  </p>
                </div>

                <div className="rounded-xl border border-stone-border bg-cream-subtle p-4 text-xs leading-relaxed text-charcoal-muted">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="mt-0.5 size-4 shrink-0 text-forest-green"
                      aria-hidden="true"
                    />
                    <p>
                      Jika Anda merasa sudah memiliki tautan yang benar namun halaman tetap
                      terkunci, pastikan seluruh parameter <code>?token=...</code> ikut tersalin
                      utuh, atau hubungi admin {config.brandName} melalui halaman kontak resmi.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/katalog"
                    className={buttonVariants({ variant: "primary", size: "md" })}
                  >
                    Kembali ke Katalog
                  </Link>
                  <Link
                    href="/kontak"
                    className={buttonVariants({ variant: "outline", size: "md" })}
                  >
                    Hubungi Kontak Toko
                  </Link>

                  {!config.isStorefrontPublished && (
                    <Link
                      href={`/booking/${PREVIEW_DEMO_CODE}?token=${PREVIEW_DEMO_TOKEN}`}
                      className={buttonVariants({ variant: "secondary", size: "md" })}
                    >
                      <span>Buka Pratinjau UI Status Booking</span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="space-y-6">
            <PlaceholderBanner
              mode="staging"
              title="[DEMO / PLACEHOLDER] Mode Pratinjau Status Booking (Token Sandbox)"
              description="Tampilan ini adalah simulasi antarmuka halaman status booking yang memisahkan BookingStatus, PaymentStatus, dan ReturnStatus serta validasi unggah bukti transfer. Koneksi ke transaksi PostgreSQL aktif pada Fase 6 Rental Core."
            />

            <BookingStatusClient
              bookingCode={PREVIEW_DEMO_CODE}
              status="PENDING"
              paymentStatus="UNPAID"
              returnStatus="NOT_STARTED"
              rentalStartLabel="[PLACEHOLDER] Tanggal Ambil (WIB)"
              rentalEndLabel="[PLACEHOLDER] Tanggal Kembali (WIB)"
              periods={2}
              rentalDurationMode={config.rentalDurationMode}
              holdExpiresLabel={`Masa hold PENDING ${holdHours} jam sejak booking dibuat (WIB)`}
              fulfillmentLabel="Ambil di Toko (Pickup — Contoh Pratinjau)"
              items={[
                {
                  sku: "DEMO-TENDA-001",
                  name: "[PLACEHOLDER] Tenda Dome Kapasitas 4 Orang (Contoh)",
                  quantity: 1,
                  unitPrice: "45000",
                  lineSubtotal: "90000",
                },
                {
                  sku: "DEMO-SLEEP-001",
                  name: "[PLACEHOLDER] Sleeping Bag Polar Hangat (Contoh)",
                  quantity: 2,
                  unitPrice: "15000",
                  lineSubtotal: "60000",
                },
              ]}
              itemsSubtotal="150000"
              deliveryFee="0"
              pickupFee="0"
              discountAmount="0"
              rentalTotal="150000"
              depositEnabled={config.depositEnabled}
              depositTotal="0"
              allowPartialPaymentConfirmation={config.allowPartialPaymentConfirmation}
              whatsappNumber={config.whatsappNumber}
              bankAccounts={[
                {
                  bankName: "[PLACEHOLDER_BANK]",
                  accountNumber: "[PLACEHOLDER_ACCOUNT_NO]",
                  accountHolder: "[PLACEHOLDER_ACCOUNT_HOLDER — Menunggu Konfirmasi Pemilik]",
                  isPlaceholder: true,
                },
              ]}
              isPreviewMode
            />
          </div>
        )}
      </div>
    </PublicShell>
  );
}
