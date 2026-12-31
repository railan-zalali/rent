import type { Metadata } from "next";
import { Boxes, History, Info, ShieldAlert, Wrench } from "lucide-react";
import { getCatalogProducts } from "@/lib/catalog-data";
import { formatDateTimeJakarta } from "@/lib/format";
import { hasPermission } from "@/lib/rbac";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PlaceholderBanner,
  StockStatusBadge,
} from "@/components/ui";
import { AccessDenied, AdminPageHeader, ModuleFilterBar } from "@/components/admin";
import {
  formatMovementTypeLabel,
  getAdminInventoryMovements,
  getProtectedAdminActor,
  pickSearchParam,
} from "@/app/admin/_lib/admin-data";

export const metadata: Metadata = {
  title: "Inventaris",
};

function formatDelta(value: number): string {
  if (value > 0) return `+${value}`;
  return String(value);
}

export default async function AdminInventarisPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getProtectedAdminActor();
  if (!hasPermission(actor.role, "inventory:read")) {
    return (
      <AccessDenied
        moduleName="Inventaris"
        requiredPermission="inventory:read"
        currentRole={actor.role}
      />
    );
  }

  const params = await searchParams;
  const search = pickSearchParam(params.q);
  const poolFilter = pickSearchParam(params.pool);

  const [catalogResult, movementsResult] = await Promise.all([
    getCatalogProducts({ includeInactive: true, search, pageSize: 48 }),
    getAdminInventoryMovements(search),
  ]);

  const isOffline =
    catalogResult.dataSource === "PLACEHOLDER_OFFLINE" ||
    movementsResult.dataSource === "PLACEHOLDER_OFFLINE";

  let rentableTotal = 0;
  let availableTotal = 0;
  let maintenanceTotal = 0;
  let quarantineTotal = 0;

  for (const product of catalogResult.products) {
    rentableTotal += product.rentableStock;
    availableTotal += product.availableStock;
    maintenanceTotal += product.maintenanceStock;
    quarantineTotal += product.quarantinedStock;
  }

  const visibleProducts = catalogResult.products.filter((product) => {
    if (poolFilter === "quarantine") return product.quarantinedStock > 0;
    if (poolFilter === "maintenance") return product.maintenanceStock > 0;
    if (poolFilter === "low") return product.availableStock <= 2;
    return true;
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Katalog & Stok"
        title="Inventaris & Ledger Stok"
        description="Pemantauan pool stok layak sewa, perawatan (maintenance), karantina pasca-pengembalian, serta jejak pergerakan inventaris append-only."
        badges={[
          { label: "ADMIN & STAFF", variant: "moss" },
          {
            label:
              actor.role === "ADMIN"
                ? "Penyesuaian Stok Aktif di Fase 7"
                : "Akses Baca & Pantauan Lapangan",
            variant: "sand",
          },
        ]}
      />

      {isOffline && <PlaceholderBanner mode="offline" />}

      {/* Stock Pool Summary Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
              Stok Layak Sewa
            </p>
            <p className="mt-2 font-heading text-3xl font-bold text-forest-green">
              {rentableTotal}
            </p>
            <p className="mt-1 text-xs text-charcoal-muted">Total kapasitas terdaftar per SKU</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
              Siap Disewakan
            </p>
            <p className="mt-2 font-heading text-3xl font-bold text-success">{availableTotal}</p>
            <p className="mt-1 text-xs text-charcoal-muted">Di luar maintenance & karantina</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-start justify-between p-5">
            <div>
              <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
                Maintenance
              </p>
              <p className="mt-2 font-heading text-3xl font-bold text-warning">
                {maintenanceTotal}
              </p>
              <p className="mt-1 text-xs text-charcoal-muted">Sedang dicuci / diperbaiki</p>
            </div>
            <Wrench className="size-5 text-warning" aria-hidden="true" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-start justify-between p-5">
            <div>
              <p className="text-xs font-medium tracking-wide text-charcoal-muted uppercase">
                Karantina Inspeksi
              </p>
              <p className="mt-2 font-heading text-3xl font-bold text-danger">{quarantineTotal}</p>
              <p className="mt-1 text-xs text-charcoal-muted">Menunggu lolos inspeksi kembali</p>
            </div>
            <ShieldAlert className="size-5 text-danger" aria-hidden="true" />
          </CardContent>
        </Card>
      </section>

      <div className="flex items-start gap-3 rounded-2xl border border-stone-border bg-cream-subtle px-4 py-3.5 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-forest-green" aria-hidden="true" />
        <p>
          <strong className="text-forest-green">Rumus Ketersediaan Server:</strong>{" "}
          <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-charcoal">
            MAX(0, rentableStock - boundUnits(start, end) - maintenanceStock - quarantinedStock)
          </code>
          . Barang yang kembali dari penyewa masuk ke karantina terlebih dahulu agar unit rusak atau
          basah tidak otomatis terpesan penyewa berikutnya.
        </p>
      </div>

      <ModuleFilterBar
        searchPlaceholder="Cari nama produk, SKU, atau alasan pergerakan stok..."
        filters={[
          {
            param: "pool",
            label: "Filter Pool",
            options: [
              { value: "quarantine", label: "Ada di Karantina" },
              { value: "maintenance", label: "Ada di Maintenance" },
              { value: "low", label: "Stok Tersedia ≤ 2" },
            ],
          },
        ]}
        resultSummary={`Menampilkan ${visibleProducts.length} SKU dan ${movementsResult.movements.length} entri ledger pergerakan terbaru.`}
      />

      {/* Stock Breakdown Table */}
      <Card>
        <CardHeader>
          <CardTitle>Kondisi Stok per SKU</CardTitle>
          <CardDescription>
            Pemisahan stok layak sewa, stok sedang dalam perawatan, dan stok tertahan di karantina.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {visibleProducts.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Boxes}
                title="Tidak Ada SKU yang Sesuai Filter"
                description="Reset filter pool atau ubah kata kunci pencarian untuk melihat seluruh stok inventaris."
                actionLabel="Reset Filter Inventaris"
                actionHref="/admin/inventaris"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-y border-stone-border bg-cream-subtle text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <tr>
                    <th className="px-6 py-3">SKU & Produk</th>
                    <th className="px-4 py-3 text-center">Layak Sewa</th>
                    <th className="px-4 py-3 text-center">Maintenance</th>
                    <th className="px-4 py-3 text-center">Karantina</th>
                    <th className="px-4 py-3 text-center">Siap Sewa</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/70">
                  {visibleProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-cream-subtle/60">
                      <td className="px-6 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-charcoal">{product.name}</span>
                          {product.isPlaceholder && (
                            <Badge variant="sand" size="sm">
                              PLACEHOLDER
                            </Badge>
                          )}
                        </div>
                        <p className="font-mono text-xs text-charcoal-muted">{product.sku}</p>
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-charcoal">
                        {product.rentableStock}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <Badge
                          variant={product.maintenanceStock > 0 ? "warning" : "neutral"}
                          size="sm"
                        >
                          {product.maintenanceStock}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <Badge
                          variant={product.quarantinedStock > 0 ? "danger" : "neutral"}
                          size="sm"
                        >
                          {product.quarantinedStock}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-center font-bold text-forest-green">
                        {product.availableStock}
                      </td>
                      <td className="px-6 py-3.5">
                        <StockStatusBadge available={product.availableStock} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* InventoryMovement Ledger */}
      <Card>
        <CardHeader>
          <CardTitle>Ledger Pergerakan Inventaris (InventoryMovement)</CardTitle>
          <CardDescription>
            Catatan append-only setiap mutasi stok fisik, serah-terima keluar, karantina kembali, dan
            pelepasan inspeksi.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {movementsResult.movements.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={History}
                title={
                  isOffline
                    ? "Ledger Menunggu Koneksi PostgreSQL"
                    : "Belum Ada Pergerakan Inventaris"
                }
                description={
                  isOffline
                    ? "Data pergerakan inventaris tidak disimulasikan saat offline. Hubungkan PostgreSQL untuk membaca catatan mutasi stok aktual."
                    : "Setiap penyesuaian stok, serah-terima keluar, pengembalian ke karantina, dan pelepasan inspeksi akan tercatat otomatis di sini."
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead className="border-y border-stone-border bg-cream-subtle text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <tr>
                    <th className="px-6 py-3">Waktu (WIB)</th>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3">Jenis Mutasi</th>
                    <th className="px-4 py-3">Delta (Layak / Mnt / Karantina)</th>
                    <th className="px-4 py-3">Stok Akhir</th>
                    <th className="px-6 py-3">Alasan & PIC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/70">
                  {movementsResult.movements.map((mov) => (
                    <tr key={mov.id} className="hover:bg-cream-subtle/60">
                      <td className="px-6 py-3.5 text-xs whitespace-nowrap text-charcoal-muted">
                        {formatDateTimeJakarta(mov.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-charcoal">{mov.productName}</p>
                        <p className="font-mono text-xs text-charcoal-muted">
                          {mov.productSku}
                          {mov.bookingCode ? ` • ${mov.bookingCode}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="default" size="sm">
                          {formatMovementTypeLabel(mov.type)} ({mov.quantity})
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs whitespace-nowrap text-charcoal">
                        {formatDelta(mov.rentableDelta)} / {formatDelta(mov.maintenanceDelta)} /{" "}
                        {formatDelta(mov.quarantineDelta)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs whitespace-nowrap text-forest-green">
                        {mov.rentableAfter} / {mov.maintenanceAfter} / {mov.quarantineAfter}
                      </td>
                      <td className="max-w-xs px-6 py-3.5 text-xs text-charcoal-muted">
                        <p className="text-charcoal">{mov.reason}</p>
                        <p className="mt-0.5">PIC: {mov.actorName ?? "Sistem"}</p>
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
