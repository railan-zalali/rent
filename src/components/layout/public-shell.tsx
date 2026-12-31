import * as React from "react";
import { getPublicStoreConfig, type PublicStoreConfig } from "@/lib/store-config";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { PlaceholderBanner } from "@/components/ui/placeholder-banner";
import { cn } from "@/lib/cn";

export interface PublicShellProps {
  children: React.ReactNode;
  config?: PublicStoreConfig;
  announcementText?: string | null;
  hideStagingBanner?: boolean;
  mainClassName?: string;
}

export async function PublicShell({
  children,
  config: providedConfig,
  announcementText,
  hideStagingBanner = false,
  mainClassName,
}: PublicShellProps) {
  const config = providedConfig ?? (await getPublicStoreConfig());
  const showStagingBanner = !hideStagingBanner && !config.isStorefrontPublished;

  return (
    <div className="flex min-h-screen flex-col bg-warm-cream text-charcoal">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-forest-green focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Lewati ke konten utama
      </a>

      <PublicNavbar brandName={config.brandName} announcementText={announcementText} />

      {showStagingBanner && (
        <div className="border-b border-stone-border bg-cream-subtle">
          <div className="mx-auto max-w-6xl px-4 py-2.5 sm:px-6 lg:px-8">
            <PlaceholderBanner
              mode={config.source === "fallback" ? "offline" : "staging"}
              className="border-0 bg-transparent px-0 py-0"
            />
          </div>
        </div>
      )}

      <main id="main-content" className={cn("flex-1", mainClassName)}>
        {children}
      </main>

      <PublicFooter config={config} />
    </div>
  );
}
