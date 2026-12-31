import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, FolderTree } from "lucide-react";
import { getCategories } from "@/lib/catalog-data";
import { hasPermission } from "@/lib/rbac";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  PlaceholderBanner,
} from "@/components/ui";
import { AccessDenied, AdminPageHeader, ModuleFilterBar } from "@/components/admin";
import { getProtectedAdminActor, pickSearchParam } from "@/app/admin/_lib/admin-data";

export const metadata: Metadata = {
  title: "Kategori",
};

export default async function AdminKategoriPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getProtectedAdminActor();
  if (!hasPermission(actor.role, "catalog:write")) {
    return (
      <AccessDenied
        moduleName="Kategori Produk"
        requiredPermission="catalog:write"
        currentRole={actor.role}
      />
    );
  }

  const params = await searchParams;
  const search = pickSearchParam(params.q)?.toLowerCase();
  const statusFilter = pickSearchParam(params.status);

  const { categories, dataSource } = await getCategories({ includeInactive: true });
  const isOffline = dataSource === "PLACEHOLDER_OFFLINE";

  const filtered = categories.filter((category) => {
    if (statusFilter === "active" && !category.isActive) return false;
    if (statusFilter === "inactive" && category.isActive) return false;
    if (
      search &&
      !category.name.toLowerCase().includes(search) &&
      !category.slug.toLowerCase().includes(search) &&
      !(category.description?.toLowerCase().includes(search) ?? false)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Katalog & Stok"
        title="Kategori Produk"
        description="Struktur pengelompokan perlengkapan camping yang tampil pada navigasi dan filter storefront publik Cahaya Outdoor."
        badges={[
          { label: "ADMIN Only", variant: "forest" },
          { label: "CRUD Aktif di Fase 7", variant: "sand" },
        ]}
      />

      {isOffline && <PlaceholderBanner mode="offline" />}

      <ModuleFilterBar
        searchPlaceholder="Cari nama kategori atau slug..."
        filters={[
          {
            param: "status",
            label: "Status",
            options: [
              { value: "active", label: "Aktif" },
              { value: "inactive", label: "Nonaktif" },
            ],
          },
        ]}
        resultSummary={`Menampilkan ${filtered.length} dari ${categories.length} kategori.`}
      />

      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={FolderTree}
                title="Kategori Tidak Ditemukan"
                description="Tidak ada kategori yang sesuai dengan pencarian atau filter status saat ini."
                actionLabel="Reset Filter Kategori"
                actionHref="/admin/kategori"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead className="border-b border-stone-border bg-cream-subtle text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Urutan</th>
                    <th className="px-4 py-3.5">Nama Kategori & Slug</th>
                    <th className="px-4 py-3.5">Deskripsi</th>
                    <th className="px-4 py-3.5 text-center">Jumlah Produk</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Tautan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/70">
                  {filtered.map((category) => (
                    <tr key={category.id} className="hover:bg-cream-subtle/60">
                      <td className="px-6 py-4 font-mono text-xs text-charcoal-muted">
                        #{category.sortOrder}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-charcoal">{category.name}</span>
                          {category.isPlaceholder && (
                            <Badge variant="sand" size="sm">
                              PLACEHOLDER
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-charcoal-muted">
                          /kategori/{category.slug}
                        </p>
                      </td>
                      <td className="max-w-xs px-4 py-4 text-xs leading-relaxed text-charcoal-muted">
                        {category.description ?? "Belum ada deskripsi kategori."}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <Badge variant="default" size="sm">
                          {category.productCount} produk
                        </Badge>
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={category.isActive ? "moss" : "neutral"} size="sm" dot>
                          {category.isActive ? "Aktif" : "Nonaktif"}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          href={`/admin/produk?kategori=${encodeURIComponent(category.slug)}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-forest-green hover:underline"
                        >
                          <span>Lihat Produk</span>
                          <ArrowUpRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
