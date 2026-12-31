"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import type { UserRole } from "@prisma/client";
import {
  BarChart3,
  Boxes,
  CalendarRange,
  ClipboardCheck,
  CreditCard,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RotateCcw,
  Settings,
  Shield,
  Tent,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface AdminShellUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  section: "Ringkasan" | "Operasional" | "Katalog & Stok" | "Manajemen";
  allowedRoles: readonly UserRole[];
}

/**
 * Seluruh 12 modul admin PRD §5.2 sesuai matriks RBAC konservatif Opsi A:
 * - STAFF: Dashboard, Booking, Serah-Terima, Pengembalian, Inventaris, Pelanggan.
 * - ADMIN: Seluruh 12 modul termasuk Pembayaran, Produk, Kategori, Laporan, Pengaturan, Pengguna.
 */
export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  {
    href: "/admin/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    section: "Ringkasan",
    allowedRoles: ["ADMIN", "STAFF"],
  },
  {
    href: "/admin/booking",
    label: "Booking",
    icon: CalendarRange,
    section: "Operasional",
    allowedRoles: ["ADMIN", "STAFF"],
  },
  {
    href: "/admin/pembayaran",
    label: "Pembayaran",
    icon: CreditCard,
    section: "Operasional",
    allowedRoles: ["ADMIN"],
  },
  {
    href: "/admin/serah-terima",
    label: "Serah-Terima",
    icon: ClipboardCheck,
    section: "Operasional",
    allowedRoles: ["ADMIN", "STAFF"],
  },
  {
    href: "/admin/pengembalian",
    label: "Pengembalian",
    icon: RotateCcw,
    section: "Operasional",
    allowedRoles: ["ADMIN", "STAFF"],
  },
  {
    href: "/admin/produk",
    label: "Produk",
    icon: Package,
    section: "Katalog & Stok",
    allowedRoles: ["ADMIN"],
  },
  {
    href: "/admin/kategori",
    label: "Kategori",
    icon: FolderTree,
    section: "Katalog & Stok",
    allowedRoles: ["ADMIN"],
  },
  {
    href: "/admin/inventaris",
    label: "Inventaris",
    icon: Boxes,
    section: "Katalog & Stok",
    allowedRoles: ["ADMIN", "STAFF"],
  },
  {
    href: "/admin/pelanggan",
    label: "Pelanggan",
    icon: Users,
    section: "Manajemen",
    allowedRoles: ["ADMIN", "STAFF"],
  },
  {
    href: "/admin/laporan",
    label: "Laporan",
    icon: BarChart3,
    section: "Manajemen",
    allowedRoles: ["ADMIN"],
  },
  {
    href: "/admin/pengaturan",
    label: "Pengaturan",
    icon: Settings,
    section: "Manajemen",
    allowedRoles: ["ADMIN"],
  },
  {
    href: "/admin/pengguna",
    label: "Pengguna",
    icon: Shield,
    section: "Manajemen",
    allowedRoles: ["ADMIN"],
  },
] as const;

const SECTION_ORDER: readonly AdminNavItem["section"][] = [
  "Ringkasan",
  "Operasional",
  "Katalog & Stok",
  "Manajemen",
];

export interface AdminShellProps {
  user: AdminShellUser;
  children: React.ReactNode;
  brandName?: string;
  pageTitle?: string;
  pageSubtitle?: string;
  actions?: React.ReactNode;
}

export function AdminShell({
  user,
  children,
  brandName = "Cahaya Outdoor",
  pageTitle,
  pageSubtitle,
  actions,
}: AdminShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  const visibleItems = React.useMemo(
    () => ADMIN_NAV_ITEMS.filter((item) => item.allowedRoles.includes(user.role)),
    [user.role],
  );

  const activeNavItem = React.useMemo(
    () =>
      visibleItems.find(
        (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
      ),
    [visibleItems, pathname],
  );

  React.useEffect(() => {
    if (!sidebarOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [sidebarOpen]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut({ redirectTo: "/admin/login" });
    } catch {
      setSigningOut(false);
    }
  };

  const renderNavSections = (onNavigate?: () => void) => (
    <nav aria-label="Navigasi dashboard admin" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
      {SECTION_ORDER.map((section) => {
        const items = visibleItems.filter((item) => item.section === section);
        if (items.length === 0) return null;

        return (
          <div key={section}>
            <p className="px-3 text-[11px] font-semibold tracking-[0.14em] text-sand-beige/75 uppercase">
              {section}
            </p>
            <ul className="mt-2 space-y-1">
              {items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-forest-green text-white shadow-xs ring-1 ring-sand-beige/30"
                          : "text-warm-cream/80 hover:bg-forest-green/60 hover:text-white",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          active ? "text-sand-beige" : "text-warm-cream/65",
                        )}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  const sidebarFooter = (
    <div className="border-t border-forest-green p-3">
      <Link
        href="/"
        className="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium text-sand-beige transition-colors hover:bg-forest-green/60 hover:text-white"
      >
        <span>Lihat Storefront Publik</span>
        <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
      </Link>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-warm-cream text-charcoal">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-forest-green bg-deep-green text-warm-cream lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-forest-green px-5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-forest-green text-sand-beige">
            <Tent className="size-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate font-heading text-sm font-bold text-white">{brandName}</p>
            <p className="text-[11px] text-sand-beige/80">Operational Console</p>
          </div>
        </div>
        {renderNavSections()}
        {sidebarFooter}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="presentation">
          <div
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-deep-green/60 backdrop-blur-[2px]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu sidebar admin"
            className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-deep-green text-warm-cream shadow-[var(--shadow-editorial-lg)]"
          >
            <div className="flex h-16 items-center justify-between border-b border-forest-green px-5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-forest-green text-sand-beige">
                  <Tent className="size-4" aria-hidden="true" />
                </span>
                <span className="font-heading text-sm font-bold text-white">{brandName}</span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Tutup sidebar"
                className="rounded-lg p-1.5 text-warm-cream/80 hover:bg-forest-green hover:text-white"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            {renderNavSections(() => setSidebarOpen(false))}
            {sidebarFooter}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-stone-border bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi admin"
              className="inline-flex size-10 items-center justify-center rounded-xl border border-stone-border bg-cream-subtle text-forest-green hover:bg-sand-light lg:hidden"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="truncate font-heading text-base font-semibold text-forest-green">
                {pageTitle ?? activeNavItem?.label ?? "Dashboard Admin"}
              </p>
              {pageSubtitle && (
                <p className="hidden truncate text-xs text-charcoal-muted sm:block">
                  {pageSubtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-lg border border-stone-border bg-cream-subtle px-3 py-1.5 text-xs font-medium text-forest-green transition-colors hover:border-forest-green/40 hover:bg-sand-light/60 sm:inline-flex"
            >
              <span>Storefront</span>
              <ExternalLink className="size-3" aria-hidden="true" />
            </Link>

            <div className="hidden items-center gap-2 border-l border-stone-border pl-3 md:flex">
              <div className="text-right leading-tight">
                <p className="max-w-36 truncate text-xs font-semibold text-charcoal">
                  {user.name}
                </p>
                <p className="max-w-36 truncate text-[11px] text-charcoal-muted">{user.email}</p>
              </div>
              <Badge variant={user.role === "ADMIN" ? "forest" : "moss"} size="sm">
                {user.role}
              </Badge>
            </div>

            <Badge
              variant={user.role === "ADMIN" ? "forest" : "moss"}
              size="sm"
              className="md:hidden"
            >
              {user.role}
            </Badge>

            <Button
              variant="outline"
              size="sm"
              loading={signingOut}
              onClick={handleSignOut}
              leftIcon={<LogOut className="size-3.5" />}
              aria-label="Keluar dari dashboard"
            >
              <span className="hidden sm:inline">Keluar</span>
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {actions && <div className="mb-6 flex flex-wrap items-center justify-end gap-2">{actions}</div>}
          {children}
        </main>
      </div>
    </div>
  );
}
