"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingBag, Tent, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useCart } from "@/components/providers/cart-provider";

const PRIMARY_NAV_ITEMS = [
  { href: "/katalog", label: "Katalog" },
  { href: "/cara-sewa", label: "Cara Sewa" },
  { href: "/tentang-kami", label: "Tentang Kami" },
  { href: "/kontak", label: "Kontak" },
] as const;

const MOBILE_SECONDARY_LINKS = [
  { href: "/faq", label: "FAQ" },
  { href: "/kebijakan-sewa", label: "Kebijakan Sewa" },
  { href: "/kebijakan-privasi", label: "Kebijakan Privasi" },
] as const;

export interface PublicNavbarProps {
  brandName?: string;
  announcementText?: string | null;
}

export function PublicNavbar({
  brandName = "Cahaya Outdoor",
  announcementText,
}: PublicNavbarProps) {
  const pathname = usePathname();
  const { itemCount } = useCart();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const hasAnnouncement = Boolean(announcementText && announcementText.trim().length > 0);

  React.useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  const isActivePath = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-border bg-warm-cream/95 backdrop-blur-md">
      {hasAnnouncement && (
        <div className="bg-deep-green px-4 py-2 text-center text-xs font-medium text-warm-cream">
          <p className="mx-auto max-w-6xl">{announcementText}</p>
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:h-18 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 rounded-lg py-1 text-forest-green"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-forest-green text-warm-cream transition-colors group-hover:bg-deep-green">
            <Tent className="size-4.5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-heading text-base font-bold tracking-tight text-forest-green sm:text-lg">
              {brandName}
            </span>
            <span className="mt-0.5 text-[10px] font-medium tracking-[0.14em] text-moss-dark uppercase">
              Ciwidey • Camp Rental
            </span>
          </span>
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const active = isActivePath(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-sand-light/80 text-forest-green"
                    : "text-charcoal hover:bg-sand-light/50 hover:text-forest-green",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/keranjang"
            aria-label={
              itemCount > 0
                ? `Keranjang sewa (${itemCount} item)`
                : "Keranjang sewa (kosong)"
            }
            className={cn(
              "relative inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors",
              isActivePath("/keranjang")
                ? "border-forest-green bg-forest-green text-white"
                : "border-stone-border bg-white text-forest-green hover:border-forest-green/40 hover:bg-cream-subtle",
            )}
          >
            <ShoppingBag className="size-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Keranjang</span>
            {itemCount > 0 && (
              <span
                className={cn(
                  "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums",
                  isActivePath("/keranjang")
                    ? "bg-sand-beige text-deep-green"
                    : "bg-forest-green text-warm-cream",
                )}
              >
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="public-mobile-drawer"
            aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className="inline-flex size-10 items-center justify-center rounded-xl border border-stone-border bg-white text-forest-green transition-colors hover:bg-cream-subtle md:hidden"
          >
            {mobileOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="presentation">
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-deep-green/55 backdrop-blur-[2px]"
          />

          <div
            id="public-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi mobile"
            className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col border-l border-stone-border bg-warm-cream shadow-[var(--shadow-editorial-lg)]"
          >
            <div className="flex items-center justify-between border-b border-stone-border px-5 py-4">
              <span className="font-heading text-base font-bold text-forest-green">
                {brandName}
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup menu"
                className="inline-flex size-9 items-center justify-center rounded-lg text-charcoal-muted hover:bg-sand-light hover:text-charcoal"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Menu utama mobile" className="flex-1 overflow-y-auto px-4 py-5">
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/"
                    onClick={() => setMobileOpen(false)}
                    aria-current={isActivePath("/") ? "page" : undefined}
                    className={cn(
                      "block rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                      isActivePath("/")
                        ? "bg-forest-green text-warm-cream"
                        : "text-charcoal hover:bg-sand-light/70",
                    )}
                  >
                    Beranda
                  </Link>
                </li>
                {PRIMARY_NAV_ITEMS.map((item) => {
                  const active = isActivePath(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "block rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                          active
                            ? "bg-forest-green text-warm-cream"
                            : "text-charcoal hover:bg-sand-light/70",
                        )}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-6 border-t border-stone-border pt-5">
                <p className="px-3.5 text-xs font-semibold tracking-wider text-charcoal-muted uppercase">
                  Informasi
                </p>
                <ul className="mt-2 space-y-1">
                  {MOBILE_SECONDARY_LINKS.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-xl px-3.5 py-2 text-sm text-charcoal-muted transition-colors hover:bg-sand-light/60 hover:text-forest-green"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>

            <div className="border-t border-stone-border p-4">
              <Link
                href="/keranjang"
                onClick={() => setMobileOpen(false)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-forest-green px-4 text-sm font-medium text-white transition-colors hover:bg-forest-hover"
              >
                <ShoppingBag className="size-4" aria-hidden="true" />
                <span>Lihat Keranjang ({itemCount})</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
