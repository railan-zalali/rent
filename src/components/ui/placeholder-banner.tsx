import * as React from "react";
import { AlertTriangle, Database, Info } from "lucide-react";
import { cn } from "@/lib/cn";

export type PlaceholderBannerMode = "staging" | "offline" | "inline";

export interface PlaceholderBannerProps {
  mode?: PlaceholderBannerMode;
  title?: string;
  description?: string;
  className?: string;
}

const DEFAULT_COPY: Record<
  PlaceholderBannerMode,
  { title: string; description: string; icon: typeof Info; styles: string }
> = {
  staging: {
    title: "Mode Pratinjau & Placeholder",
    description:
      "Sebagian katalog, ilustrasi, tarif, dan informasi kontak masih berupa contoh staging hingga data & foto resmi dikonfirmasi pemilik Cahaya Outdoor.",
    icon: Info,
    styles: "border-sand-beige bg-sand-light/70 text-charcoal",
  },
  offline: {
    title: "[DEMO / PLACEHOLDER] Mode Fallback Offline",
    description:
      "Database PostgreSQL belum terhubung pada lingkungan ini. Data yang tampil adalah contoh placeholder — bukan stok, harga, atau foto resmi Cahaya Outdoor.",
    icon: Database,
    styles: "border-warning-border bg-warning-bg text-warning",
  },
  inline: {
    title: "Data Placeholder",
    description:
      "Konten pada bagian ini bersifat placeholder sementara dan tidak mewakili klaim aset resmi sebelum persetujuan pemilik.",
    icon: AlertTriangle,
    styles: "border-sand-beige bg-cream-subtle text-charcoal-muted",
  },
};

export function PlaceholderBanner({
  mode = "staging",
  title,
  description,
  className,
}: PlaceholderBannerProps) {
  const preset = DEFAULT_COPY[mode];
  const Icon = preset.icon;

  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-xs leading-relaxed sm:text-sm",
        preset.styles,
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-semibold">{title ?? preset.title}</p>
        <p className="mt-0.5 opacity-90">{description ?? preset.description}</p>
      </div>
    </div>
  );
}
