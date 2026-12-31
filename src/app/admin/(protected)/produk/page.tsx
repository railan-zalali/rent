import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Package } from "lucide-react";
import {
  getCatalogProducts,
  getCategories,
  type CatalogSortOption,
} from "@/lib/catalog-data";
import { formatRupiah } from "@/lib/format";
import { hasPermission } from "@/lib/rbac";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  PlaceholderBanner,
  StockStatusBadge,
} from "@/components/ui";
import { AccessDenied, AdminPageHeader, ModuleFilterBar } from "@/components/admin";
import { getProtectedAdminActor, pickSearchParam } from "@/app/admin/_lib/admin-data";

export const metadata: Metadata = {
  title: "Produk",
};

const VALID_SORTS = new Set<CatalogSortOption>([
  "featured",
  "price_asc",
  "price_desc",
  "name_asc",
  "newest",
]);

export default async function AdminProdukPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getProtectedAdminActor();
  if (!hasPermission(actor.role, "catalog:write")) {
    return (
      <AccessDenied
        moduleName="Katalog Produk"
        requiredPermission="catalog:write"
        currentRole={actor.role}
      />
    );
  }

  const params = await searchParams;
  const search = pickSearchParam(params.q);
  const categorySlug = pickSearchParam(params.kategori);
  const stockFilter = pickSearchParam(params.stok);
  const rawSort = pickSearchParam(params.sort);
  const sort: CatalogSortOption =
    rawSort && VALID_SORTS.has(rawSort as CatalogSortOption)
      ? (rawSort as CatalogSortOption)
      : "featured";

  const [catalogResult, categoryResult] = await Promise.all([
    getCatalogProducts({
      includeInactive: true,
      search,
      categorySlug,
      availableOnly: stockFilter === "available",
      sort,
      pageSize: 48,
    }),
    getCategories({ includeInactive: true }),
  ]);

  const isOffline = catalogResult.dataSource === "PLACEHOLDER_OFFLINE";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Katalog & Stok"
        title="Manajemen Produk"
        description="Daftar perlengkapan camping Cahaya Outdoor lengkap dengan tarif sewa per periode (BigInt), deposit opsional terpisah, dan rincian pool stok."
        badges={[
          { label: "ADMIN Only", variant: "forest" },
          { label: "CRUD Aktif di Fase 7", variant: "sand" },
        ]}
      />

      {isOffline && <PlaceholderBanner mode="offline" />}

      <ModuleFilterBar
        searchPlaceholder="Cari nama produk, SKU, atau kategori..."
        filters={[
          {
            param: "kategori",
            label: "Kategori",
            options: categoryResult.categories.map((cat) => ({
              value: cat.slug,
              label: cat.name,
            })),
          },
          {
            param: "stok",
            label: "Ketersediaan",
            options: [{ value: "available", label: "Hanya Stok Tersedia" }],
          },
          {
            param: "sort",
            label: "Urutkan",
            allLabel: "Unggulan (Default)",
            options: [
              { value: "name_asc", label: "Nama A–Z" },
              { value: "price_asc", label: "Harga Terendah" },
              { value: "price_desc", label: "Harga Tertinggi" },
              { value: "newest", label: "Terbaru" },
            ],
          },
        ]}
        resultSummary={`Menampilkan ${catalogResult.products.length} dari ${catalogResult.total} produk (${isOffline ? "Data Contoh Offline" : "PostgreSQL"}).`}
      />

      <Card>
        <CardContent className="p-0">
          {catalogResult.products.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Package}
                title="Tidak Ada Produk yang Cocok"
                description="Ubah kata kunci pencarian atau reset filter untuk melihat seluruh daftar produk di katalog."
                actionLabel="Reset Filter Produk"
                actionHref="/admin/produk"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="border-b border-stone-border bg-cream-subtle text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Produk & SKU</th>
                    <th className="px-4 py-3.5">Kategori</th>
                    <th className="px-4 py-3.5 text-right">Harga / Periode</th>
                    <th className="px-4 py-3.5 text-right">Deposit Opsional</th>
                    <th className="px-4 py-3.5">Pool Stok (Layak / Mnt / Karantina)</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Pratinjau</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/70">
                  {catalogResult.products.map((product) => (
                    <tr key={product.id} className="hover:bg-cream-subtle/60">
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-charcoal">{product.name}</span>
                          {product.isPlaceholder && (
                            <Badge variant="sand" size="sm">
                              PLACEHOLDER
                            </Badge>
                          )}
                          {product.isFeatured && (
                            <Badge variant="forest" size="sm">
                              Unggulan
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-charcoal-muted">
                          {product.sku}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs text-charcoal-muted">
                        {product.categoryName}
                      </td>
                      <td className="px-4 py-4 text-right font-semibold whitespace-nowrap text-forest-green">
                        {formatRupiah(product.pricePerPeriod)}
                      </td>
                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        {product.depositAmount > 0n ? (
                          <span className="font-medium text-charcoal">
                            {formatRupiah(product.depositAmount)}
                          </span>
                        ) : (
                          <span className="text-xs text-charcoal-muted">Rp 0 (Opsional)</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <StockStatusBadge available={product.availableStock} showCount />
                          <span className="text-xs text-charcoal-muted">
                            {product.rentableStock} / {product.maintenanceStock} /{" "}
                            {product.quarantinedStock}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={product.isActive ? "moss" : "neutral"} size="sm" dot>
                          {product.isActive ? "Aktif" : "Arsip"}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {product.isActive ? (
                          <Link
                            href={`/produk/${product.slug}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-forest-green hover:underline"
                          >
                            <span>Storefront</span>
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </Link>
                        ) : (
                          <span className="text-xs text-charcoal-muted">Nonaktif</span>
                        )}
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
