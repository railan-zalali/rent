"use client";

import * as React from "react";
import Link from "next/link";
import type { RentalDurationMode } from "@prisma/client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Info,
  MapPin,
  MessageCircle,
  ShoppingBag,
  Store,
  Truck,
} from "lucide-react";
import type { DataSource } from "@/lib/catalog-data";
import { BUSINESS_TIMEZONE, formatRupiah } from "@/lib/format";
import { useCart } from "@/components/providers/cart-provider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DateRangePicker, evaluateDateRange } from "@/components/ui/date-range-picker";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PlaceholderBanner } from "@/components/ui/placeholder-banner";
import { PriceSummary } from "@/components/ui/price-summary";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { CopyTextButton } from "@/components/storefront/copy-text-button";

export interface SerializedDeliveryZone {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  deliveryFee: string;
  pickupFee: string;
  minOrderAmount: string;
  isPlaceholder: boolean;
}

export interface CheckoutStoreConfig {
  brandName: string;
  rentalDurationMode: RentalDurationMode;
  gracePeriodMinutes: number | null;
  holdDurationMinutes: number;
  depositEnabled: boolean;
  allowPartialPaymentConfirmation: boolean;
  requireFullPaymentForHandover: boolean;
  whatsappNumber: string | null;
  storeAddress: string | null;
  isStorefrontPublished: boolean;
}

export interface CheckoutClientProps {
  zones: readonly SerializedDeliveryZone[];
  zonesDataSource: DataSource;
  storeConfig: CheckoutStoreConfig;
}

function normalizeWhatsappInput(raw: string): string {
  return raw.replace(/[\s\-().]/g, "");
}

function isVerifiedValue(value: string | null | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && !trimmed.includes("[PLACEHOLDER");
}

function buildWhatsappUrl(rawNumber: string, message: string): string {
  const digits = rawNumber.replace(/[^\d]/g, "");
  const e164 = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${e164}?text=${encodeURIComponent(message)}`;
}

const checkoutSchema = z
  .object({
    customerName: z
      .string()
      .trim()
      .min(2, "Nama lengkap minimal 2 karakter.")
      .max(100, "Nama lengkap maksimal 100 karakter."),
    customerWhatsapp: z
      .string()
      .trim()
      .refine((val) => {
        const cleaned = normalizeWhatsappInput(val);
        return /^(?:\+?62|0)8[1-9][0-9]{6,12}$/.test(cleaned);
      }, "Masukkan nomor WhatsApp Indonesia yang valid (contoh: 081234567890 atau +6281234567890)."),
    customerEmail: z
      .string()
      .trim()
      .refine(
        (val) => val.length === 0 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
        "Format email tidak valid.",
      ),
    fulfillmentType: z.enum(["PICKUP", "DELIVERY"]),
    deliveryZoneId: z.string(),
    deliveryAddress: z.string().trim().max(300, "Alamat maksimal 300 karakter."),
    includeReturnPickup: z.boolean(),
    notes: z.string().trim().max(500, "Catatan maksimal 500 karakter."),
    agreePolicy: z.boolean().refine((val) => val === true, {
      message: "Anda wajib menyetujui aturan durasi, masa hold, dan verifikasi transfer manual.",
    }),
  })
  .superRefine((data, ctx) => {
    if (data.fulfillmentType === "DELIVERY") {
      if (!data.deliveryZoneId) {
        ctx.addIssue({
          code: "custom",
          path: ["deliveryZoneId"],
          message: "Pilih zona pengantaran terlebih dahulu.",
        });
      }
      if (data.deliveryAddress.length < 10) {
        ctx.addIssue({
          code: "custom",
          path: ["deliveryAddress"],
          message: "Masukkan alamat detail pengantaran minimal 10 karakter (termasuk patokan).",
        });
      }
    }
  });

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

interface VerifiedPreBookingSummary {
  createdAtLabel: string;
  customerName: string;
  customerWhatsapp: string;
  customerEmail: string;
  fulfillmentType: "PICKUP" | "DELIVERY";
  zoneName: string | null;
  deliveryAddress: string;
  includeReturnPickup: boolean;
  notes: string;
  rentalStart: string;
  rentalEnd: string;
  periods: number;
  items: Array<{
    name: string;
    sku: string;
    quantity: number;
    unitPrice: bigint;
    lineSubtotal: bigint;
  }>;
  itemsSubtotal: bigint;
  deliveryFee: bigint;
  pickupFee: bigint;
  rentalTotal: bigint;
  depositTotal: bigint;
  formattedSummaryText: string;
}

export function CheckoutClient({
  zones,
  zonesDataSource,
  storeConfig,
}: CheckoutClientProps) {
  const { items, rentalStart, rentalEnd, itemCount, setDateRange } = useCart();
  const { success, error: toastError } = useToast();

  const [dateError, setDateError] = React.useState<string | null>(null);
  const [preBookingSummary, setPreBookingSummary] =
    React.useState<VerifiedPreBookingSummary | null>(null);

  const agreeId = React.useId();
  const pickupReturnId = React.useId();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customerName: "",
      customerWhatsapp: "",
      customerEmail: "",
      fulfillmentType: "PICKUP",
      deliveryZoneId: "",
      deliveryAddress: "",
      includeReturnPickup: false,
      notes: "",
      agreePolicy: false,
    },
  });

  const fulfillmentType = useWatch({ control, name: "fulfillmentType" });
  const selectedZoneId = useWatch({ control, name: "deliveryZoneId" });
  const includeReturnPickup = useWatch({ control, name: "includeReturnPickup" });

  const selectedZone = React.useMemo(
    () => zones.find((z) => z.id === selectedZoneId) ?? null,
    [zones, selectedZoneId],
  );

  const dateEvaluation = evaluateDateRange(
    rentalStart,
    rentalEnd,
    storeConfig.rentalDurationMode,
    storeConfig.gracePeriodMinutes,
  );
  const effectivePeriods = dateEvaluation.isValid ? dateEvaluation.periods : 1;

  const itemsSubtotal = items.reduce(
    (sum, item) => sum + item.unitPricePreview * BigInt(item.quantity) * BigInt(effectivePeriods),
    0n,
  );
  const depositTotal = items.reduce(
    (sum, item) => sum + (item.depositPreview ?? 0n) * BigInt(item.quantity),
    0n,
  );

  const deliveryFee =
    fulfillmentType === "DELIVERY" && selectedZone ? BigInt(selectedZone.deliveryFee) : 0n;
  const pickupFee =
    fulfillmentType === "DELIVERY" && selectedZone && includeReturnPickup
      ? BigInt(selectedZone.pickupFee)
      : 0n;
  const rentalTotal = itemsSubtotal + deliveryFee + pickupFee;
  const minOrderAmount =
    fulfillmentType === "DELIVERY" && selectedZone ? BigInt(selectedZone.minOrderAmount) : 0n;
  const belowMinOrder =
    fulfillmentType === "DELIVERY" && selectedZone !== null && itemsSubtotal < minOrderAmount;

  const holdHours = Math.max(1, Math.round(storeConfig.holdDurationMinutes / 60));
  const durationLabel =
    storeConfig.rentalDurationMode === "CALENDAR_DAY"
      ? "Hari Kalender (WIB)"
      : "Periode 24 Jam (WIB)";
  const unitLabel =
    storeConfig.rentalDurationMode === "CALENDAR_DAY" ? "hari" : "periode (24 jam)";

  const hasVerifiedWhatsapp = isVerifiedValue(storeConfig.whatsappNumber);
  const hasVerifiedAddress = isVerifiedValue(storeConfig.storeAddress);

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Belum ada perlengkapan untuk di-checkout"
        description="Tambahkan perlengkapan yang ingin disewa ke keranjang terlebih dahulu sebelum mengisi formulir guest checkout."
        actionLabel="Buka Katalog Perlengkapan"
        actionHref="/katalog"
      />
    );
  }

  const onValidSubmit = (values: CheckoutFormValues) => {
    setDateError(null);

    if (!dateEvaluation.isValid || !rentalStart || !rentalEnd) {
      const msg =
        dateEvaluation.validationError ??
        "Pilih tanggal mulai dan tanggal selesai sewa yang valid terlebih dahulu.";
      setDateError(msg);
      toastError("Tanggal sewa belum lengkap", msg);
      return;
    }

    if (belowMinOrder && selectedZone) {
      toastError(
        "Belum memenuhi minimum order zona",
        `Zona ${selectedZone.name} mensyaratkan subtotal sewa minimal ${formatRupiah(minOrderAmount)}.`,
      );
      return;
    }

    const summaryItems = items.map((item) => ({
      name: item.name,
      sku: item.sku,
      quantity: item.quantity,
      unitPrice: item.unitPricePreview,
      lineSubtotal: item.unitPricePreview * BigInt(item.quantity) * BigInt(dateEvaluation.periods),
    }));

    const itemLines = summaryItems
      .map(
        (line, idx) =>
          `${idx + 1}. ${line.name} (${line.quantity} unit × ${dateEvaluation.periods} ${unitLabel}) = ${formatRupiah(line.lineSubtotal)}`,
      )
      .join("\n");

    const fulfillmentLine =
      values.fulfillmentType === "PICKUP"
        ? "Metode: Ambil sendiri di toko (Pickup)"
        : `Metode: Pengantaran — ${selectedZone?.name ?? "-"}${values.includeReturnPickup ? " (+ Penjemputan kembali)" : ""}\nAlamat: ${values.deliveryAddress}`;

    const depositLine =
      storeConfig.depositEnabled || depositTotal > 0n
        ? `\nDeposit Terpisah: ${formatRupiah(depositTotal)}`
        : "";

    const formattedSummaryText = [
      `Halo ${storeConfig.brandName}, berikut ringkasan pra-booking sewa saya:`,
      `Nama: ${values.customerName}`,
      `WhatsApp: ${values.customerWhatsapp}`,
      values.customerEmail ? `Email: ${values.customerEmail}` : null,
      `Periode Sewa: ${rentalStart} s/d ${rentalEnd} (${dateEvaluation.periods} ${unitLabel} • ${durationLabel})`,
      fulfillmentLine,
      "",
      "Daftar Perlengkapan:",
      itemLines,
      "",
      `Subtotal Sewa: ${formatRupiah(itemsSubtotal)}`,
      deliveryFee > 0n ? `Biaya Pengantaran: ${formatRupiah(deliveryFee)}` : null,
      pickupFee > 0n ? `Biaya Penjemputan: ${formatRupiah(pickupFee)}` : null,
      `Estimasi Total Sewa: ${formatRupiah(rentalTotal)}${depositLine}`,
      values.notes ? `Catatan: ${values.notes}` : null,
    ]
      .filter((line): line is string => line !== null)
      .join("\n");

    const createdAtLabel = new Intl.DateTimeFormat("id-ID", {
      timeZone: BUSINESS_TIMEZONE,
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());

    setPreBookingSummary({
      createdAtLabel: `${createdAtLabel} WIB`,
      customerName: values.customerName,
      customerWhatsapp: values.customerWhatsapp,
      customerEmail: values.customerEmail,
      fulfillmentType: values.fulfillmentType,
      zoneName: selectedZone?.name ?? null,
      deliveryAddress: values.deliveryAddress,
      includeReturnPickup: values.includeReturnPickup,
      notes: values.notes,
      rentalStart,
      rentalEnd,
      periods: dateEvaluation.periods,
      items: summaryItems,
      itemsSubtotal,
      deliveryFee,
      pickupFee,
      rentalTotal,
      depositTotal,
      formattedSummaryText,
    });

    success(
      "Ringkasan pra-booking tervalidasi",
      "Periksa rincian biaya dan lanjutkan konfirmasi sesuai instruksi di bawah.",
    );
  };

  return (
    <div className="space-y-8">
      {zonesDataSource === "PLACEHOLDER_OFFLINE" && (
        <PlaceholderBanner
          mode="offline"
          title="[DEMO / PLACEHOLDER] Zona Pengantaran Offline"
          description="Daftar zona & tarif pengantaran saat ini menggunakan contoh fallback offline. Tarif resmi menunggu konfirmasi pemilik."
        />
      )}

      {/* Verified Pre-Booking Summary Card (shown immediately after valid submit) */}
      {preBookingSummary && (
        <Card variant="cream" className="border-2 border-forest-green">
          <CardHeader className="bg-forest-green text-warm-cream rounded-t-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="size-5 text-sand-beige" aria-hidden="true" />
                <CardTitle className="text-warm-cream">
                  Ringkasan Pra-Booking Tervalidasi
                </CardTitle>
              </div>
              <Badge variant="sand" size="sm">
                Dibuat: {preBookingSummary.createdAtLabel}
              </Badge>
            </div>
            <CardDescription className="text-warm-cream/80">
              Seluruh field formulir, rentang tanggal, dan kalkulasi estimasi telah lolos validasi
              format.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="rounded-xl border border-info-border bg-info-bg p-4 text-sm text-info">
              <div className="flex items-start gap-2.5">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Status Integrasi Transaksi (Fase 3B Storefront UI)
                  </p>
                  <p className="text-xs leading-relaxed">
                    Persistensi booking atomik ke PostgreSQL, penguncian stok berbasis tanggal,
                    serta penerbitan kode &amp; token akses booking akan diaktifkan pada{" "}
                    <strong>Fase 6 (Rental Core)</strong>. Saat fase tersebut aktif, tombol submit
                    akan menyimpan pesanan dan menghitung ulang total biaya 100% di server.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-stone-border bg-white p-4 text-sm">
                <p className="text-xs font-semibold tracking-wider text-moss-dark uppercase">
                  Data Penyewa &amp; Jadwal
                </p>
                <dl className="mt-2.5 space-y-1.5">
                  <div>
                    <dt className="text-xs text-charcoal-muted">Nama Penyewa</dt>
                    <dd className="font-medium text-charcoal">{preBookingSummary.customerName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-muted">Nomor WhatsApp</dt>
                    <dd className="font-medium text-charcoal">
                      {preBookingSummary.customerWhatsapp}
                    </dd>
                  </div>
                  {preBookingSummary.customerEmail && (
                    <div>
                      <dt className="text-xs text-charcoal-muted">Email</dt>
                      <dd className="font-medium text-charcoal">
                        {preBookingSummary.customerEmail}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-xs text-charcoal-muted">Periode Sewa</dt>
                    <dd className="font-medium text-forest-green">
                      {preBookingSummary.rentalStart} s/d {preBookingSummary.rentalEnd} (
                      {preBookingSummary.periods} {unitLabel})
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-stone-border bg-white p-4 text-sm">
                <p className="text-xs font-semibold tracking-wider text-moss-dark uppercase">
                  Pengambilan / Pengantaran
                </p>
                <dl className="mt-2.5 space-y-1.5">
                  <div>
                    <dt className="text-xs text-charcoal-muted">Metode</dt>
                    <dd className="font-medium text-charcoal">
                      {preBookingSummary.fulfillmentType === "PICKUP"
                        ? "Ambil sendiri di toko (Pickup)"
                        : `Pengantaran — ${preBookingSummary.zoneName ?? "-"}`}
                    </dd>
                  </div>
                  {preBookingSummary.fulfillmentType === "DELIVERY" && (
                    <>
                      <div>
                        <dt className="text-xs text-charcoal-muted">Alamat Pengantaran</dt>
                        <dd className="font-medium text-charcoal">
                          {preBookingSummary.deliveryAddress}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-charcoal-muted">Penjemputan Kembali</dt>
                        <dd className="font-medium text-charcoal">
                          {preBookingSummary.includeReturnPickup ? "Ya (termasuk)" : "Tidak"}
                        </dd>
                      </div>
                    </>
                  )}
                  {preBookingSummary.notes && (
                    <div>
                      <dt className="text-xs text-charcoal-muted">Catatan</dt>
                      <dd className="font-medium text-charcoal">{preBookingSummary.notes}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            <div className="rounded-xl border border-stone-border bg-white p-4">
              <p className="text-xs font-semibold tracking-wider text-moss-dark uppercase">
                Rincian Item &amp; Estimasi
              </p>
              <ul className="mt-2.5 divide-y divide-stone-border/60 text-sm">
                {preBookingSummary.items.map((item) => (
                  <li
                    key={item.sku}
                    className="flex flex-wrap items-center justify-between gap-2 py-2"
                  >
                    <span>
                      <strong className="text-forest-green">{item.name}</strong>{" "}
                      <span className="text-xs text-charcoal-muted">
                        ({item.quantity} unit × {preBookingSummary.periods} {unitLabel})
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums text-charcoal">
                      {formatRupiah(item.lineSubtotal)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-border pt-3 text-sm font-bold text-forest-green">
                <span>Estimasi Total Tagihan Sewa</span>
                <span className="text-lg tabular-nums">
                  {formatRupiah(preBookingSummary.rentalTotal)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {hasVerifiedWhatsapp && storeConfig.whatsappNumber ? (
                <a
                  href={buildWhatsappUrl(
                    storeConfig.whatsappNumber,
                    preBookingSummary.formattedSummaryText,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "primary", size: "md" })}
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  <span>Kirim Ringkasan via WhatsApp</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              ) : (
                <p className="w-full rounded-xl border border-sand-beige bg-sand-light/60 px-3.5 py-2.5 text-xs text-charcoal">
                  <strong>Catatan WhatsApp:</strong> Nomor WhatsApp resmi Cahaya Outdoor belum
                  terkonfigurasi oleh pemilik, sehingga tautan deep link <code>wa.me</code> belum
                  ditampilkan. Anda dapat menyalin ringkasan pesanan di bawah ini.
                </p>
              )}

              <CopyTextButton
                text={preBookingSummary.formattedSummaryText}
                label="Salin Ringkasan Pesanan"
                toastTitle="Ringkasan pra-booking disalin"
                variant="secondary"
                size="md"
              />

              {!storeConfig.isStorefrontPublished && (
                <Link
                  href="/booking/DEMO-PREVIEW-001?token=preview-demo-token"
                  className={buttonVariants({ variant: "outline", size: "md" })}
                >
                  <span>Pratinjau Halaman Status Booking</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Checkout Form + Summary */}
      <form
        onSubmit={handleSubmit(onValidSubmit)}
        noValidate
        className="grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-7">
          {/* Step 1: Dates */}
          <DateRangePicker
            label="1. Konfirmasi Periode Sewa"
            startDate={rentalStart}
            endDate={rentalEnd}
            mode={storeConfig.rentalDurationMode}
            gracePeriodMinutes={storeConfig.gracePeriodMinutes}
            error={dateError ?? undefined}
            onChange={({ startDate, endDate }) => {
              setDateError(null);
              setDateRange(startDate, endDate);
            }}
          />

          {/* Step 2: Guest Identity */}
          <Card>
            <CardHeader>
              <CardTitle>2. Data Penyewa (Guest Checkout)</CardTitle>
              <CardDescription>
                Tanpa perlu membuat akun. Kami hanya meminta data minimal yang diperlukan untuk
                koordinasi pesanan.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Nama Lengkap Penyewa"
                placeholder="Nama sesuai kartu identitas (KTP/SIM)"
                required
                error={errors.customerName?.message}
                {...register("customerName")}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  type="tel"
                  label="Nomor WhatsApp Aktif"
                  placeholder="0812xxxxxxxx"
                  helperText="Digunakan untuk konfirmasi jadwal dan status pesanan."
                  required
                  error={errors.customerWhatsapp?.message}
                  {...register("customerWhatsapp")}
                />

                <Input
                  type="email"
                  label="Email (Opsional)"
                  placeholder="nama@contoh.com"
                  helperText="Opsional untuk salinan informasi pesanan."
                  error={errors.customerEmail?.message}
                  {...register("customerEmail")}
                />
              </div>
            </CardContent>
          </Card>

          {/* Step 3: Fulfillment */}
          <Card>
            <CardHeader>
              <CardTitle>3. Metode Pengambilan &amp; Pengantaran</CardTitle>
              <CardDescription>
                Pilih ambil langsung di toko atau layanan antar ke lokasi camping/titik temu.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div
                role="radiogroup"
                aria-label="Pilih metode pengambilan atau pengantaran"
                className="grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={fulfillmentType === "PICKUP"}
                  onClick={() => {
                    setValue("fulfillmentType", "PICKUP", { shouldValidate: true });
                    setValue("includeReturnPickup", false);
                  }}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                    fulfillmentType === "PICKUP"
                      ? "border-forest-green bg-success-bg/50 ring-2 ring-forest-green/20"
                      : "border-stone-border bg-white hover:border-sand-beige"
                  }`}
                >
                  <Store
                    className="mt-0.5 size-5 shrink-0 text-forest-green"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-heading text-sm font-semibold text-forest-green">
                      Ambil di Toko (Pickup)
                    </p>
                    <p className="mt-1 text-xs text-charcoal-muted">
                      Tanpa ongkos kirim. Cek langsung kelengkapan bersama petugas.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={fulfillmentType === "DELIVERY"}
                  onClick={() => {
                    setValue("fulfillmentType", "DELIVERY", { shouldValidate: true });
                    if (!selectedZoneId && zones[0]) {
                      setValue("deliveryZoneId", zones[0].id, { shouldValidate: true });
                    }
                  }}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                    fulfillmentType === "DELIVERY"
                      ? "border-forest-green bg-success-bg/50 ring-2 ring-forest-green/20"
                      : "border-stone-border bg-white hover:border-sand-beige"
                  }`}
                >
                  <Truck
                    className="mt-0.5 size-5 shrink-0 text-forest-green"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-heading text-sm font-semibold text-forest-green">
                      Antar ke Lokasi (Delivery)
                    </p>
                    <p className="mt-1 text-xs text-charcoal-muted">
                      Tarif mengikuti zona layanan yang aktif di area Ciwidey &amp; sekitarnya.
                    </p>
                  </div>
                </button>
              </div>

              {fulfillmentType === "PICKUP" ? (
                <div className="flex items-start gap-3 rounded-xl border border-stone-border bg-cream-subtle p-4 text-xs text-charcoal-muted">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-forest-green" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-forest-green">Lokasi Pengambilan Toko</p>
                    <p className="mt-0.5 leading-relaxed">
                      {hasVerifiedAddress
                        ? storeConfig.storeAddress
                        : "Ciwidey, Kabupaten Bandung, Jawa Barat — alamat rinci & pin lokasi resmi menunggu konfirmasi pemilik."}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 rounded-xl border border-stone-border bg-cream-subtle p-4">
                  <Select
                    label="Pilih Zona Pengantaran"
                    required
                    placeholder="-- Pilih zona layanan --"
                    error={errors.deliveryZoneId?.message}
                    options={zones.map((zone) => ({
                      value: zone.id,
                      label: `${zone.name} — Antar ${formatRupiah(BigInt(zone.deliveryFee))}`,
                    }))}
                    {...register("deliveryZoneId")}
                  />

                  {selectedZone && (
                    <div className="rounded-xl border border-sand-beige bg-white p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-forest-green">
                          {selectedZone.name}
                        </span>
                        {selectedZone.isPlaceholder && (
                          <Badge variant="sand" size="sm">
                            Tarif Placeholder
                          </Badge>
                        )}
                      </div>
                      {selectedZone.description && (
                        <p className="mt-1 text-charcoal-muted">{selectedZone.description}</p>
                      )}
                      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-charcoal">
                        <span>
                          Ongkir antar:{" "}
                          <strong className="tabular-nums">
                            {formatRupiah(BigInt(selectedZone.deliveryFee))}
                          </strong>
                        </span>
                        <span>
                          Jemput kembali:{" "}
                          <strong className="tabular-nums">
                            {formatRupiah(BigInt(selectedZone.pickupFee))}
                          </strong>
                        </span>
                        <span>
                          Min. order sewa:{" "}
                          <strong className="tabular-nums">
                            {formatRupiah(BigInt(selectedZone.minOrderAmount))}
                          </strong>
                        </span>
                      </div>
                    </div>
                  )}

                  {belowMinOrder && selectedZone && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-danger-border bg-danger-bg p-3 text-xs text-danger"
                    >
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span>
                        Subtotal sewa Anda ({formatRupiah(itemsSubtotal)}) belum mencapai minimum
                        order zona ini ({formatRupiah(minOrderAmount)}). Tambahkan perlengkapan
                        atau pilih metode Ambil di Toko.
                      </span>
                    </div>
                  )}

                  <label
                    htmlFor={pickupReturnId}
                    className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-stone-border bg-white p-3 text-xs text-charcoal"
                  >
                    <input
                      id={pickupReturnId}
                      type="checkbox"
                      className="mt-0.5 size-4 rounded accent-forest-green"
                      {...register("includeReturnPickup")}
                    />
                    <span>
                      <strong className="font-semibold text-forest-green">
                        Tambahkan layanan jemput kembali di akhir masa sewa
                      </strong>
                      {selectedZone && (
                        <span className="mt-0.5 block text-charcoal-muted">
                          Tambahan biaya penjemputan:{" "}
                          {formatRupiah(BigInt(selectedZone.pickupFee))}
                        </span>
                      )}
                    </span>
                  </label>

                  <Textarea
                    label="Alamat Detail / Titik Pengantaran"
                    placeholder="Contoh: Area camping / vila / titik temu di Ciwidey beserta patokan jalan yang mudah ditemukan..."
                    required
                    rows={3}
                    error={errors.deliveryAddress?.message}
                    {...register("deliveryAddress")}
                  />
                </div>
              )}

              <Textarea
                label="Catatan Tambahan (Opsional)"
                placeholder="Perkiraan jam ambil/antar, permintaan khusus, atau catatan lainnya..."
                rows={3}
                error={errors.notes?.message}
                {...register("notes")}
              />
            </CardContent>
          </Card>

          {/* Step 4: Policy Agreement */}
          <Card variant="cream">
            <CardContent className="space-y-3">
              <p className="font-heading text-sm font-semibold text-forest-green">
                4. Persetujuan Aturan Sewa Aktif
              </p>
              <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-charcoal-muted">
                <li>
                  Aturan durasi aktif: <strong className="text-charcoal">{durationLabel}</strong>.
                </li>
                <li>
                  Masa hold status <code>PENDING</code>:{" "}
                  <strong className="text-charcoal">{holdHours} jam</strong> sejak booking dibuat.
                </li>
                <li>
                  Pembayaran via transfer bank manual mendukung{" "}
                  <strong className="text-charcoal">
                    {storeConfig.allowPartialPaymentConfirmation
                      ? "DP (PARTIALLY_PAID) maupun Lunas (PAID)"
                      : "Pembayaran Lunas (PAID)"}
                  </strong>{" "}
                  dan wajib diverifikasi manual oleh Admin.
                </li>
                <li>
                  Saat serah-terima, petugas memverifikasi KTP/SIM fisik tanpa menyimpan foto atau
                  NIK KTP di database.
                </li>
              </ul>

              <label
                htmlFor={agreeId}
                className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-stone-border bg-white p-3.5 text-xs text-charcoal"
              >
                <input
                  id={agreeId}
                  type="checkbox"
                  className="mt-0.5 size-4 rounded accent-forest-green"
                  {...register("agreePolicy")}
                />
                <span>
                  Saya telah membaca{" "}
                  <Link
                    href="/kebijakan-sewa"
                    className="font-semibold text-forest-green underline underline-offset-2"
                  >
                    Kebijakan Sewa
                  </Link>{" "}
                  &amp;{" "}
                  <Link
                    href="/kebijakan-privasi"
                    className="font-semibold text-forest-green underline underline-offset-2"
                  >
                    Kebijakan Privasi
                  </Link>{" "}
                  dan memahami bahwa harga serta stok akhir diverifikasi ulang di server.
                </span>
              </label>
              {errors.agreePolicy && (
                <p role="alert" className="text-xs font-medium text-danger">
                  {errors.agreePolicy.message}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Sticky Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 space-y-4">
            <Card>
              <CardHeader className="py-4">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">Daftar Perlengkapan ({itemCount} unit)</CardTitle>
                  <Link
                    href="/keranjang"
                    className="text-xs font-medium text-forest-green underline-offset-2 hover:underline"
                  >
                    Ubah Keranjang
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="py-3">
                <ul className="divide-y divide-stone-border/60 text-sm">
                  {items.map((item) => {
                    const lineTotal =
                      item.unitPricePreview * BigInt(item.quantity) * BigInt(effectivePeriods);
                    return (
                      <li
                        key={item.productId}
                        className="flex items-start justify-between gap-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-charcoal">{item.name}</p>
                          <p className="text-xs text-charcoal-muted">
                            {item.quantity} unit × {effectivePeriods} {unitLabel}
                          </p>
                        </div>
                        <span className="shrink-0 font-semibold tabular-nums text-forest-green">
                          {formatRupiah(lineTotal)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>

            <PriceSummary
              title="Ringkasan Biaya Checkout"
              itemsSubtotal={itemsSubtotal}
              deliveryFee={deliveryFee}
              pickupFee={pickupFee}
              rentalTotal={rentalTotal}
              depositEnabled={storeConfig.depositEnabled}
              depositTotal={depositTotal}
              rentalDurationMode={storeConfig.rentalDurationMode}
              periods={effectivePeriods}
              itemCount={itemCount}
              note="Nominal ini adalah estimasi transparan sebelum server mengunci stok & memvalidasi ulang seluruh komponen biaya pada Fase 6 Rental Core."
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={isSubmitting}
              disabled={belowMinOrder}
            >
              Validasi &amp; Buat Ringkasan Pra-Booking
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
