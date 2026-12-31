import * as React from "react";
import Link from "next/link";
import { Clock, ExternalLink, MapPin, MessageCircle, Tent } from "lucide-react";
import type { PublicStoreConfig } from "@/lib/store-config";

export interface PublicFooterProps {
  config: PublicStoreConfig;
}

const EXPLORE_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/katalog", label: "Katalog Perlengkapan" },
  { href: "/cara-sewa", label: "Cara Sewa" },
  { href: "/tentang-kami", label: "Tentang Kami" },
  { href: "/kontak", label: "Kontak" },
] as const;

const LEGAL_LINKS = [
  { href: "/faq", label: "Pertanyaan Umum (FAQ)" },
  { href: "/kebijakan-sewa", label: "Kebijakan Sewa" },
  { href: "/kebijakan-privasi", label: "Kebijakan Privasi" },
  { href: "/keranjang", label: "Keranjang Sewa" },
] as const;

function isPlaceholderValue(value: string | null | undefined): boolean {
  if (!value) return true;
  const normalized = value.trim();
  return normalized.length === 0 || normalized.includes("[PLACEHOLDER");
}

export function PublicFooter({ config }: PublicFooterProps) {
  const hasVerifiedAddress = !isPlaceholderValue(config.storeAddress);
  const hasVerifiedWhatsapp = !isPlaceholderValue(config.whatsappNumber);
  const hasMapsUrl = Boolean(config.mapsUrl && config.mapsUrl.startsWith("http"));
  const hasInstagramUrl = Boolean(config.instagramUrl && config.instagramUrl.startsWith("http"));

  const durationSummary =
    config.rentalDurationMode === "CALENDAR_DAY"
      ? "Hitungan hari kalender"
      : "Periode 24 jam";

  return (
    <footer className="border-t border-forest-green bg-deep-green text-warm-cream">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2.5 text-warm-cream">
              <span className="flex size-9 items-center justify-center rounded-xl border border-moss-green/40 bg-forest-green text-sand-beige">
                <Tent className="size-4.5" aria-hidden="true" />
              </span>
              <span className="font-heading text-lg font-bold tracking-tight">
                {config.brandName}
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-warm-cream/80">
              Layanan rental perlengkapan camping di kawasan Ciwidey, Kabupaten Bandung, Jawa Barat
              dengan transparansi ketersediaan periode dan rincian biaya.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-forest-green bg-forest-green/60 px-3 py-1.5 text-xs text-sand-beige">
              <Clock className="size-3.5 shrink-0" aria-hidden="true" />
              <span>
                Durasi: {durationSummary} • {config.businessTimezone}
              </span>
            </div>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-2">
            <h2 className="font-heading text-xs font-semibold tracking-[0.14em] text-sand-beige uppercase">
              Navigasi
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {EXPLORE_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-warm-cream/80 transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal & Info Column */}
          <div className="md:col-span-3">
            <h2 className="font-heading text-xs font-semibold tracking-[0.14em] text-sand-beige uppercase">
              Informasi &amp; Kebijakan
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {LEGAL_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-warm-cream/80 transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Location & Contact Column (safe placeholder if unverified) */}
          <div className="md:col-span-3">
            <h2 className="font-heading text-xs font-semibold tracking-[0.14em] text-sand-beige uppercase">
              Lokasi &amp; Kontak
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-warm-cream/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-sand-beige" aria-hidden="true" />
                <span>
                  {hasVerifiedAddress
                    ? config.storeAddress
                    : "Ciwidey, Kabupaten Bandung, Jawa Barat (Alamat rinci menunggu konfirmasi pemilik)"}
                </span>
              </li>

              <li className="flex items-start gap-2.5">
                <MessageCircle
                  className="mt-0.5 size-4 shrink-0 text-sand-beige"
                  aria-hidden="true"
                />
                {hasVerifiedWhatsapp && config.whatsappNumber ? (
                  <span>WhatsApp: +{config.whatsappNumber.replace(/^\+/, "")}</span>
                ) : (
                  <span>Nomor WhatsApp resmi menunggu konfirmasi pemilik.</span>
                )}
              </li>

              {(hasMapsUrl || hasInstagramUrl) && (
                <li className="flex flex-wrap gap-3 pt-1">
                  {hasMapsUrl && config.mapsUrl && (
                    <a
                      href={config.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-sand-beige underline-offset-4 hover:underline"
                    >
                      <span>Buka Peta</span>
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  )}
                  {hasInstagramUrl && config.instagramUrl && (
                    <a
                      href={config.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-sand-beige underline-offset-4 hover:underline"
                    >
                      <span>Instagram</span>
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  )}
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-forest-green pt-6 text-xs text-warm-cream/70 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; 2026 {config.brandName}. Ciwidey, Kabupaten Bandung, Jawa Barat.</p>
          <p>
            Pembayaran transfer diverifikasi manual oleh admin • Semua waktu mengikuti WIB (
            {config.businessTimezone}).
          </p>
        </div>
      </div>
    </footer>
  );
}
