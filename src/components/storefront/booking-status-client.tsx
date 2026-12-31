"use client";

import * as React from "react";
import type {
  BookingStatus,
  PaymentStatus,
  RentalDurationMode,
  ReturnStatus,
} from "@prisma/client";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  MessageCircle,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";
import {
  Badge,
  BookingStatusBadge,
  PaymentStatusBadge,
  ReturnStatusBadge,
} from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PriceSummary } from "@/components/ui/price-summary";
import { useToast } from "@/components/ui/toast";
import { CopyTextButton } from "@/components/storefront/copy-text-button";

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"] as const;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export interface BookingStatusItemSummary {
  sku: string;
  name: string;
  quantity: number;
  unitPrice: string;
  lineSubtotal: string;
}

export interface BookingBankAccount {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  isPlaceholder: boolean;
}

export interface BookingStatusClientProps {
  bookingCode: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  returnStatus: ReturnStatus;
  rentalStartLabel: string;
  rentalEndLabel: string;
  periods: number;
  rentalDurationMode: RentalDurationMode;
  holdExpiresLabel: string;
  fulfillmentLabel: string;
  items: readonly BookingStatusItemSummary[];
  itemsSubtotal: string;
  deliveryFee: string;
  pickupFee: string;
  discountAmount: string;
  rentalTotal: string;
  depositEnabled: boolean;
  depositTotal: string;
  allowPartialPaymentConfirmation: boolean;
  whatsappNumber: string | null;
  bankAccounts: readonly BookingBankAccount[];
  isPreviewMode: boolean;
}

function isVerifiedValue(value: string | null | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && !trimmed.includes("[PLACEHOLDER");
}

function validateProofFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime = ALLOWED_MIME_TYPES.has(file.type);

  if (!hasAllowedExt || !hasAllowedMime) {
    return "Format file tidak diizinkan. Unggah gambar berformat JPG, JPEG, PNG, atau WEBP.";
  }

  if (file.size <= 0) {
    return "File yang dipilih kosong atau rusak.";
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return "Ukuran file melebihi batas maksimal 5 MB. Kompres gambar terlebih dahulu.";
  }

  return null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BookingStatusClient({
  bookingCode,
  status,
  paymentStatus: initialPaymentStatus,
  returnStatus,
  rentalStartLabel,
  rentalEndLabel,
  periods,
  rentalDurationMode,
  holdExpiresLabel,
  fulfillmentLabel,
  items,
  itemsSubtotal,
  deliveryFee,
  pickupFee,
  discountAmount,
  rentalTotal,
  depositEnabled,
  depositTotal,
  allowPartialPaymentConfirmation,
  whatsappNumber,
  bankAccounts,
  isPreviewMode,
}: BookingStatusClientProps) {
  const { success, error: toastError } = useToast();

  const [paymentStatus, setPaymentStatus] = React.useState<PaymentStatus>(initialPaymentStatus);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [senderName, setSenderName] = React.useState("");
  const [transferAmount, setTransferAmount] = React.useState("");
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [submittedProofMeta, setSubmittedProofMeta] = React.useState<{
    fileName: string;
    fileSize: string;
    senderName: string;
    amountLabel: string | null;
  } | null>(null);

  const fileInputId = React.useId();

  const itemsSubtotalBig = BigInt(itemsSubtotal);
  const deliveryFeeBig = BigInt(deliveryFee);
  const pickupFeeBig = BigInt(pickupFee);
  const discountAmountBig = BigInt(discountAmount);
  const rentalTotalBig = BigInt(rentalTotal);
  const depositTotalBig = BigInt(depositTotal);

  const hasVerifiedWhatsapp = isVerifiedValue(whatsappNumber);
  const whatsappMessage = `Halo Cahaya Outdoor, saya ingin mengonfirmasi pesanan dengan kode booking ${bookingCode} (${rentalStartLabel} s/d ${rentalEndLabel}).`;
  const whatsappUrl =
    hasVerifiedWhatsapp && whatsappNumber
      ? `https://wa.me/${whatsappNumber.replace(/[^\d]/g, "").replace(/^0/, "62")}?text=${encodeURIComponent(whatsappMessage)}`
      : null;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const validationError = validateProofFile(file);
    if (validationError) {
      setSelectedFile(null);
      setFileError(validationError);
      toastError("File bukti transfer ditolak", validationError);
      return;
    }

    setSelectedFile(file);
  };

  const handleUploadSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFileError(null);

    if (!selectedFile) {
      const msg = "Pilih file gambar bukti transfer (JPG, PNG, atau WEBP, maks. 5 MB) terlebih dahulu.";
      setFileError(msg);
      toastError("Belum ada file dipilih", msg);
      return;
    }

    const validationError = validateProofFile(selectedFile);
    if (validationError) {
      setFileError(validationError);
      toastError("Validasi file gagal", validationError);
      return;
    }

    const parsedAmount = transferAmount.trim();
    let amountLabel: string | null = null;
    if (parsedAmount) {
      if (!/^\d+$/.test(parsedAmount)) {
        setFileError("Nominal transfer harus berupa angka bulat Rupiah tanpa tanda baca.");
        return;
      }
      amountLabel = formatRupiah(BigInt(parsedAmount));
    }

    // Penting: upload bukti TIDAK PERNAH mengubah status menjadi PAID secara otomatis.
    setPaymentStatus("SUBMITTED");
    setSubmittedProofMeta({
      fileName: selectedFile.name,
      fileSize: formatFileSize(selectedFile.size),
      senderName: senderName.trim() || "Tidak diisi",
      amountLabel,
    });

    success(
      "Bukti transfer tervalidasi (Menunggu Verifikasi Manual)",
      "Status pembayaran menjadi Bukti Diunggah (SUBMITTED) — belum otomatis lunas sampai dicek Admin.",
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Status Overview Card */}
      <Card>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-border/70 pb-5">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-moss-dark uppercase">
                Kode Booking {isPreviewMode ? "(Mode Pratinjau)" : ""}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <h1 className="font-heading text-2xl font-bold tracking-tight text-forest-green sm:text-3xl">
                  {bookingCode}
                </h1>
                <CopyTextButton
                  text={bookingCode}
                  label="Salin Kode"
                  toastTitle={`Kode ${bookingCode} disalin`}
                />
              </div>
              <p className="mt-2 text-xs text-charcoal-muted">
                Periode: <strong className="text-charcoal">{rentalStartLabel}</strong> s/d{" "}
                <strong className="text-charcoal">{rentalEndLabel}</strong> ({periods}{" "}
                {rentalDurationMode === "CALENDAR_DAY" ? "hari" : "periode 24 jam"}) •{" "}
                {fulfillmentLabel}
              </p>
            </div>

            <div className="rounded-xl border border-warning-border bg-warning-bg px-4 py-3 text-xs text-warning">
              <div className="flex items-center gap-1.5 font-semibold">
                <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Batas Masa Hold PENDING</span>
              </div>
              <p className="mt-1">{holdExpiresLabel}</p>
            </div>
          </div>

          {/* 3 Separate Domain Statuses (PRD §8) */}
          <div>
            <p className="text-xs font-semibold tracking-[0.12em] text-charcoal-muted uppercase">
              Status Transaksi Terpisah (Booking • Pembayaran • Pengembalian)
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-stone-border bg-cream-subtle p-3.5">
                <p className="text-[11px] font-medium text-charcoal-muted">Status Booking</p>
                <div className="mt-2">
                  <BookingStatusBadge status={status} size="md" />
                </div>
              </div>

              <div className="rounded-xl border border-stone-border bg-cream-subtle p-3.5">
                <p className="text-[11px] font-medium text-charcoal-muted">Status Pembayaran</p>
                <div className="mt-2">
                  <PaymentStatusBadge status={paymentStatus} size="md" />
                </div>
              </div>

              <div className="rounded-xl border border-stone-border bg-cream-subtle p-3.5">
                <p className="text-[11px] font-medium text-charcoal-muted">Status Pengembalian</p>
                <div className="mt-2">
                  <ReturnStatusBadge status={returnStatus} size="md" />
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Bank Instructions + Proof Upload + Items */}
        <div className="space-y-6 lg:col-span-7">
          {/* Manual Transfer Instructions */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Building2 className="size-4.5 text-forest-green" aria-hidden="true" />
                <CardTitle>Instruksi Transfer Bank Manual</CardTitle>
              </div>
              <CardDescription>
                {allowPartialPaymentConfirmation
                  ? "Pembayaran mendukung DP (PARTIALLY_PAID) maupun Lunas (PAID). Verifikasi dilakukan manual oleh Admin."
                  : "Pembayaran dilakukan melalui transfer bank manual dan diverifikasi oleh Admin."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {bankAccounts.map((acc, idx) => (
                <div
                  key={`${acc.bankName}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-border bg-cream-subtle p-4"
                >
                  <div className="space-y-0.5 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading font-semibold text-forest-green">
                        {acc.bankName}
                      </span>
                      {acc.isPlaceholder && (
                        <Badge variant="sand" size="sm">
                          Placeholder Rekening
                        </Badge>
                      )}
                    </div>
                    <p className="font-mono text-base font-bold text-charcoal">
                      {acc.accountNumber}
                    </p>
                    <p className="text-xs text-charcoal-muted">a.n. {acc.accountHolder}</p>
                  </div>

                  <CopyTextButton
                    text={`${acc.bankName} ${acc.accountNumber} a.n. ${acc.accountHolder}`}
                    label="Salin Rekening"
                    toastTitle="Informasi rekening disalin"
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Upload Proof of Transfer */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Upload className="size-4.5 text-forest-green" aria-hidden="true" />
                <CardTitle>Unggah Bukti Transfer</CardTitle>
              </div>
              <CardDescription>
                Format diizinkan: JPG, JPEG, PNG, WEBP (maksimal 5 MB). Bukti disimpan di storage
                privat dan hanya dapat diakses Admin terotorisasi.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-warning-border bg-warning-bg p-3.5 text-xs text-warning">
                <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p className="leading-relaxed">
                  <strong>Penting:</strong> Mengunggah bukti transfer{" "}
                  <strong>tidak otomatis melunasi tagihan (PAID)</strong>. Status pembayaran akan
                  berubah menjadi <code>SUBMITTED</code> dan tetap menunggu pengecekan mutasi
                  rekening secara manual oleh Admin Cahaya Outdoor.
                </p>
              </div>

              {submittedProofMeta && (
                <div className="rounded-xl border border-success-border bg-success-bg p-4 text-xs text-success">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="font-semibold">
                        Bukti transfer lolos validasi client-side (Status: SUBMITTED — Menunggu
                        Verifikasi Admin)
                      </p>
                      <p>
                        File: <strong>{submittedProofMeta.fileName}</strong> (
                        {submittedProofMeta.fileSize}) • Pengirim: {submittedProofMeta.senderName}
                        {submittedProofMeta.amountLabel
                          ? ` • Nominal: ${submittedProofMeta.amountLabel}`
                          : ""}
                      </p>
                      <p className="opacity-90">
                        Pada Fase 6–7, file diunggah langsung ke object storage privat dengan
                        validasi magic bytes di server dan masuk antrean{" "}
                        <code>/admin/pembayaran</code>.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleUploadSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Nama Pemilik Rekening Pengirim (Opsional)"
                    placeholder="Sesuai bukti transfer"
                    value={senderName}
                    onChange={(event) => setSenderName(event.target.value)}
                  />
                  <Input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    label="Nominal Ditransfer — Rp (Opsional)"
                    placeholder="Contoh: 50000"
                    helperText="Isi angka saja (mendukung DP atau Lunas)."
                    value={transferAmount}
                    onChange={(event) => setTransferAmount(event.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor={fileInputId}
                    className="mb-1.5 block text-sm font-medium text-charcoal"
                  >
                    File Bukti Transfer <span className="text-danger">*</span>
                  </label>
                  <input
                    id={fileInputId}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    aria-invalid={fileError ? true : undefined}
                    className="block w-full cursor-pointer rounded-xl border border-stone-border bg-cream-subtle px-3 py-2.5 text-sm text-charcoal file:mr-3 file:rounded-lg file:border-0 file:bg-forest-green file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-forest-hover"
                  />
                  {selectedFile && !fileError && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-forest-green">
                      <FileCheck2 className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        File siap: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                      </span>
                    </p>
                  )}
                  {fileError && (
                    <p
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger"
                    >
                      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{fileError}</span>
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  leftIcon={<Upload className="size-4" />}
                >
                  Kirim Bukti Transfer untuk Verifikasi Manual
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Booked Items List */}
          <Card>
            <CardHeader>
              <CardTitle>Rincian Perlengkapan Dipesan</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-stone-border/60 text-sm">
                {items.map((item) => (
                  <li
                    key={item.sku}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="font-medium text-forest-green">{item.name}</p>
                      <p className="text-xs text-charcoal-muted">
                        SKU: {item.sku} • {item.quantity} unit ×{" "}
                        {formatRupiah(BigInt(item.unitPrice))} × {periods}{" "}
                        {rentalDurationMode === "CALENDAR_DAY" ? "hari" : "periode"}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-charcoal">
                      {formatRupiah(BigInt(item.lineSubtotal))}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Right: Price Summary + WhatsApp CTA */}
        <div className="space-y-4 lg:col-span-5">
          <PriceSummary
            title="Rincian Tagihan Booking"
            itemsSubtotal={itemsSubtotalBig}
            deliveryFee={deliveryFeeBig}
            pickupFee={pickupFeeBig}
            discountAmount={discountAmountBig}
            rentalTotal={rentalTotalBig}
            depositEnabled={depositEnabled}
            depositTotal={depositTotalBig}
            rentalDurationMode={rentalDurationMode}
            periods={periods}
            note="Snapshot biaya pada halaman booking terkunci saat transaksi dibuat. Deposit (jika ada) selalu dipisahkan dari pendapatan sewa."
          />

          <Card variant="cream">
            <CardContent className="space-y-3">
              <p className="font-heading text-sm font-semibold text-forest-green">
                Koordinasi via WhatsApp
              </p>
              <p className="text-xs leading-relaxed text-charcoal-muted">
                Butuh konfirmasi jadwal ambil/antar atau pertanyaan mengenai verifikasi transfer?
                Kirim pesan langsung dengan kode booking terisi otomatis.
              </p>

              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({
                    variant: "primary",
                    size: "md",
                    fullWidth: true,
                  })}
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  <span>Konfirmasi via WhatsApp</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              ) : (
                <div className="space-y-2.5">
                  <p className="rounded-xl border border-sand-beige bg-white p-3 text-xs text-charcoal-muted">
                    Nomor WhatsApp resmi Cahaya Outdoor menunggu konfirmasi pemilik. Anda dapat
                    menyalin teks konfirmasi di bawah untuk dikirim manual.
                  </p>
                  <CopyTextButton
                    text={whatsappMessage}
                    label="Salin Pesan Konfirmasi"
                    toastTitle="Pesan konfirmasi disalin"
                    variant="secondary"
                    size="md"
                    className="w-full"
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
