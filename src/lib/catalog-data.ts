import type { BookingStatus, PaymentStatus, Prisma, ReturnStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";

export type DataSource = "DATABASE" | "PLACEHOLDER_OFFLINE";

export interface CatalogCategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
  isPlaceholder: boolean;
}

export interface CatalogProductImage {
  id: string;
  url: string;
  altText: string;
  isPlaceholder: boolean;
  isPrimary: boolean;
  sortOrder: number;
}

export interface CatalogProductItem {
  id: string;
  sku: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  shortDescription: string | null;
  description: string | null;
  specifications: Record<string, string>;
  pricePerPeriod: bigint;
  depositAmount: bigint;
  replacementValue: bigint | null;
  rentableStock: number;
  maintenanceStock: number;
  quarantinedStock: number;
  availableStock: number;
  isFeatured: boolean;
  isActive: boolean;
  isPlaceholder: boolean;
  primaryImage: CatalogProductImage;
  images: CatalogProductImage[];
}

export interface DeliveryZoneItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  deliveryFee: bigint;
  pickupFee: bigint;
  minOrderAmount: bigint;
  isActive: boolean;
  sortOrder: number;
  isPlaceholder: boolean;
}

export interface DashboardRecentBooking {
  id: string;
  bookingCode: string;
  customerName: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  returnStatus: ReturnStatus;
  rentalStart: Date;
  rentalEnd: Date;
  rentalTotalAmount: bigint;
  itemCount: number;
}

export interface DashboardSummaryData {
  dataSource: DataSource;
  isPlaceholder: boolean;
  kpis: {
    totalBookings: number;
    pendingBookings: number;
    activeRentals: number;
    pendingPaymentReviews: number;
    totalProducts: number;
    activeProducts: number;
    totalCustomers: number;
    totalRentalRevenue: bigint;
  };
  recentBookings: DashboardRecentBooking[];
  lowStockProducts: Array<{
    id: string;
    sku: string;
    name: string;
    availableStock: number;
    rentableStock: number;
    isPlaceholder: boolean;
  }>;
}

export type CatalogSortOption =
  | "featured"
  | "price_asc"
  | "price_desc"
  | "name_asc"
  | "newest";

export interface CatalogProductFilters {
  search?: string;
  categorySlug?: string;
  minPrice?: bigint;
  maxPrice?: bigint;
  availableOnly?: boolean;
  featuredOnly?: boolean;
  includeInactive?: boolean;
  sort?: CatalogSortOption;
  page?: number;
  pageSize?: number;
}

export interface CatalogProductsResult {
  products: CatalogProductItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  dataSource: DataSource;
}

const PLACEHOLDER_IMAGE_URL = "/placeholder-gear.svg";

const FALLBACK_CATEGORIES: readonly CatalogCategoryItem[] = [
  {
    id: "placeholder-cat-tenda",
    slug: "demo-tenda-shelter",
    name: "[PLACEHOLDER] Tenda & Shelter",
    description:
      "[DEMO / PLACEHOLDER] Kategori contoh tenda camping dan flysheet. Menunggu katalog resmi pemilik.",
    sortOrder: 1,
    isActive: true,
    productCount: 2,
    isPlaceholder: true,
  },
  {
    id: "placeholder-cat-tidur",
    slug: "demo-perlengkapan-tidur",
    name: "[PLACEHOLDER] Perlengkapan Tidur",
    description:
      "[DEMO / PLACEHOLDER] Kategori contoh sleeping bag dan matras. Menunggu katalog resmi pemilik.",
    sortOrder: 2,
    isActive: true,
    productCount: 2,
    isPlaceholder: true,
  },
  {
    id: "placeholder-cat-masak",
    slug: "demo-masak-penerangan",
    name: "[PLACEHOLDER] Alat Masak & Penerangan",
    description:
      "[DEMO / PLACEHOLDER] Kategori contoh kompor portable, nesting, dan lampu tenda.",
    sortOrder: 3,
    isActive: true,
    productCount: 2,
    isPlaceholder: true,
  },
];

function makePlaceholderImage(sku: string, productName: string): CatalogProductImage {
  return {
    id: `placeholder-img-${sku.toLowerCase()}`,
    url: PLACEHOLDER_IMAGE_URL,
    altText: `[PLACEHOLDER] Ilustrasi contoh untuk ${productName}`,
    isPlaceholder: true,
    isPrimary: true,
    sortOrder: 0,
  };
}

const FALLBACK_PRODUCTS: readonly CatalogProductItem[] = [
  {
    id: "placeholder-prod-tenda-4p",
    sku: "DEMO-TENDA-001",
    slug: "demo-tenda-dome-4p",
    categoryId: "placeholder-cat-tenda",
    categoryName: "[PLACEHOLDER] Tenda & Shelter",
    categorySlug: "demo-tenda-shelter",
    name: "[PLACEHOLDER] Tenda Dome Kapasitas 4 Orang (Contoh)",
    shortDescription:
      "[DEMO / PLACEHOLDER] Contoh produk untuk pratinjau katalog; harga & stok resmi menunggu konfirmasi pemilik.",
    description:
      "[DEMO / PLACEHOLDER] Item ini adalah data contoh offline untuk pengembangan antarmuka dan simulasi alur rental. Bukan katalog, harga, atau foto resmi Cahaya Outdoor.",
    specifications: {
      Status: "[DEMO / PLACEHOLDER]",
      Kapasitas: "[PLACEHOLDER] 4 Orang",
      Catatan: "Spesifikasi resmi menunggu konfirmasi pemilik",
    },
    pricePerPeriod: 45000n,
    depositAmount: 0n,
    replacementValue: null,
    rentableStock: 5,
    maintenanceStock: 0,
    quarantinedStock: 0,
    availableStock: 5,
    isFeatured: true,
    isActive: true,
    isPlaceholder: true,
    primaryImage: makePlaceholderImage(
      "DEMO-TENDA-001",
      "[PLACEHOLDER] Tenda Dome Kapasitas 4 Orang (Contoh)",
    ),
    images: [
      makePlaceholderImage(
        "DEMO-TENDA-001",
        "[PLACEHOLDER] Tenda Dome Kapasitas 4 Orang (Contoh)",
      ),
    ],
  },
  {
    id: "placeholder-prod-flysheet",
    sku: "DEMO-TENDA-002",
    slug: "demo-flysheet-tarp-3x4",
    categoryId: "placeholder-cat-tenda",
    categoryName: "[PLACEHOLDER] Tenda & Shelter",
    categorySlug: "demo-tenda-shelter",
    name: "[PLACEHOLDER] Flysheet Shelter 3x4m (Contoh)",
    shortDescription:
      "[DEMO / PLACEHOLDER] Contoh shelter tambahan; bukan tarif atau stok aktual.",
    description:
      "[DEMO / PLACEHOLDER] Item ini adalah data contoh offline untuk pratinjau katalog dan keranjang sewa.",
    specifications: {
      Status: "[DEMO / PLACEHOLDER]",
      Ukuran: "[PLACEHOLDER] 3 x 4 meter",
    },
    pricePerPeriod: 20000n,
    depositAmount: 0n,
    replacementValue: null,
    rentableStock: 4,
    maintenanceStock: 1,
    quarantinedStock: 0,
    availableStock: 3,
    isFeatured: false,
    isActive: true,
    isPlaceholder: true,
    primaryImage: makePlaceholderImage(
      "DEMO-TENDA-002",
      "[PLACEHOLDER] Flysheet Shelter 3x4m (Contoh)",
    ),
    images: [
      makePlaceholderImage(
        "DEMO-TENDA-002",
        "[PLACEHOLDER] Flysheet Shelter 3x4m (Contoh)",
      ),
    ],
  },
  {
    id: "placeholder-prod-sleeping-bag",
    sku: "DEMO-SLEEP-001",
    slug: "demo-sleeping-bag-polar",
    categoryId: "placeholder-cat-tidur",
    categoryName: "[PLACEHOLDER] Perlengkapan Tidur",
    categorySlug: "demo-perlengkapan-tidur",
    name: "[PLACEHOLDER] Sleeping Bag Polar Hangat (Contoh)",
    shortDescription:
      "[DEMO / PLACEHOLDER] Contoh perlengkapan tidur untuk cuaca sejuk Ciwidey.",
    description:
      "[DEMO / PLACEHOLDER] Item ini adalah data contoh offline. Spesifikasi bahan, harga sewa, dan stok resmi menunggu data pemilik.",
    specifications: {
      Status: "[DEMO / PLACEHOLDER]",
      Bahan: "[PLACEHOLDER] Polar Fleece",
    },
    pricePerPeriod: 15000n,
    depositAmount: 0n,
    replacementValue: null,
    rentableStock: 10,
    maintenanceStock: 0,
    quarantinedStock: 0,
    availableStock: 10,
    isFeatured: true,
    isActive: true,
    isPlaceholder: true,
    primaryImage: makePlaceholderImage(
      "DEMO-SLEEP-001",
      "[PLACEHOLDER] Sleeping Bag Polar Hangat (Contoh)",
    ),
    images: [
      makePlaceholderImage(
        "DEMO-SLEEP-001",
        "[PLACEHOLDER] Sleeping Bag Polar Hangat (Contoh)",
      ),
    ],
  },
  {
    id: "placeholder-prod-matras",
    sku: "DEMO-SLEEP-002",
    slug: "demo-matras-camping-spons",
    categoryId: "placeholder-cat-tidur",
    categoryName: "[PLACEHOLDER] Perlengkapan Tidur",
    categorySlug: "demo-perlengkapan-tidur",
    name: "[PLACEHOLDER] Matras Camping Gulung (Contoh)",
    shortDescription:
      "[DEMO / PLACEHOLDER] Contoh alas tidur; harga dan jumlah stok bersifat simulasi.",
    description:
      "[DEMO / PLACEHOLDER] Data contoh offline untuk pratinjau katalog Cahaya Outdoor.",
    specifications: {
      Status: "[DEMO / PLACEHOLDER]",
      Tipe: "[PLACEHOLDER] Matras Gulung",
    },
    pricePerPeriod: 10000n,
    depositAmount: 0n,
    replacementValue: null,
    rentableStock: 2,
    maintenanceStock: 0,
    quarantinedStock: 0,
    availableStock: 2,
    isFeatured: false,
    isActive: true,
    isPlaceholder: true,
    primaryImage: makePlaceholderImage(
      "DEMO-SLEEP-002",
      "[PLACEHOLDER] Matras Camping Gulung (Contoh)",
    ),
    images: [
      makePlaceholderImage(
        "DEMO-SLEEP-002",
        "[PLACEHOLDER] Matras Camping Gulung (Contoh)",
      ),
    ],
  },
  {
    id: "placeholder-prod-kompor",
    sku: "DEMO-COOK-001",
    slug: "demo-kompor-nesting-set",
    categoryId: "placeholder-cat-masak",
    categoryName: "[PLACEHOLDER] Alat Masak & Penerangan",
    categorySlug: "demo-masak-penerangan",
    name: "[PLACEHOLDER] Paket Kompor & Nesting (Contoh)",
    shortDescription:
      "[DEMO / PLACEHOLDER] Contoh paket masak outdoor; menunggu konfirmasi harga resmi.",
    description:
      "[DEMO / PLACEHOLDER] Item ini adalah data contoh offline untuk pengujian keranjang & checkout.",
    specifications: {
      Status: "[DEMO / PLACEHOLDER]",
      IsiPaket: "[PLACEHOLDER] Kompor portable + nesting set",
    },
    pricePerPeriod: 20000n,
    depositAmount: 0n,
    replacementValue: null,
    rentableStock: 6,
    maintenanceStock: 0,
    quarantinedStock: 0,
    availableStock: 6,
    isFeatured: true,
    isActive: true,
    isPlaceholder: true,
    primaryImage: makePlaceholderImage(
      "DEMO-COOK-001",
      "[PLACEHOLDER] Paket Kompor & Nesting (Contoh)",
    ),
    images: [
      makePlaceholderImage(
        "DEMO-COOK-001",
        "[PLACEHOLDER] Paket Kompor & Nesting (Contoh)",
      ),
    ],
  },
  {
    id: "placeholder-prod-lampu",
    sku: "DEMO-COOK-002",
    slug: "demo-lampu-tenda-led",
    categoryId: "placeholder-cat-masak",
    categoryName: "[PLACEHOLDER] Alat Masak & Penerangan",
    categorySlug: "demo-masak-penerangan",
    name: "[PLACEHOLDER] Lampu Tenda LED Portable (Contoh)",
    shortDescription:
      "[DEMO / PLACEHOLDER] Contoh lampu penerangan tenda; tarif menunggu persetujuan pemilik.",
    description:
      "[DEMO / PLACEHOLDER] Data contoh offline untuk pengembangan antarmuka Cahaya Outdoor.",
    specifications: {
      Status: "[DEMO / PLACEHOLDER]",
      Tipe: "[PLACEHOLDER] Lampu Tenda LED",
    },
    pricePerPeriod: 12000n,
    depositAmount: 0n,
    replacementValue: null,
    rentableStock: 8,
    maintenanceStock: 0,
    quarantinedStock: 0,
    availableStock: 8,
    isFeatured: false,
    isActive: true,
    isPlaceholder: true,
    primaryImage: makePlaceholderImage(
      "DEMO-COOK-002",
      "[PLACEHOLDER] Lampu Tenda LED Portable (Contoh)",
    ),
    images: [
      makePlaceholderImage(
        "DEMO-COOK-002",
        "[PLACEHOLDER] Lampu Tenda LED Portable (Contoh)",
      ),
    ],
  },
];

const FALLBACK_DELIVERY_ZONES: readonly DeliveryZoneItem[] = [
  {
    id: "placeholder-zone-ciwidey-pusat",
    slug: "demo-zona-ciwidey-pusat",
    name: "[PLACEHOLDER] Zona A — Sekitar Ciwidey Pusat (Contoh)",
    description:
      "[DEMO / PLACEHOLDER] Tarif contoh; wajib diperbarui pemilik sebelum peluncuran.",
    deliveryFee: 25000n,
    pickupFee: 25000n,
    minOrderAmount: 50000n,
    isActive: true,
    sortOrder: 1,
    isPlaceholder: true,
  },
  {
    id: "placeholder-zone-ranca-upas",
    slug: "demo-zona-ranca-upas-patenggang",
    name: "[PLACEHOLDER] Zona B — Area Wisata Ranca Upas / Situ Patenggang (Contoh)",
    description:
      "[DEMO / PLACEHOLDER] Tarif contoh; wajib diperbarui pemilik sebelum peluncuran.",
    deliveryFee: 50000n,
    pickupFee: 50000n,
    minOrderAmount: 100000n,
    isActive: true,
    sortOrder: 2,
    isPlaceholder: true,
  },
];

function parseSpecifications(json: Prisma.JsonValue | null): Record<string, string> {
  if (!json || typeof json !== "object" || Array.isArray(json)) {
    return {};
  }
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(json)) {
    if (key === "placeholder") continue;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      result[key] = String(value);
    }
  }
  return result;
}

function detectPlaceholderText(text: string): boolean {
  return text.includes("[PLACEHOLDER") || text.startsWith("DEMO-");
}

function mapDbProduct(
  row: Prisma.ProductGetPayload<{
    include: {
      category: { select: { id: true; name: true; slug: true } };
      images: { orderBy: { sortOrder: "asc" } };
    };
  }>,
): CatalogProductItem {
  const mappedImages: CatalogProductImage[] =
    row.images.length > 0
      ? row.images.map((img) => ({
          id: img.id,
          url: img.url,
          altText: img.altText,
          isPlaceholder: img.isPlaceholder,
          isPrimary: img.isPrimary,
          sortOrder: img.sortOrder,
        }))
      : [makePlaceholderImage(row.sku, row.name)];

  const primaryImage =
    mappedImages.find((img) => img.isPrimary) ?? mappedImages[0] ?? makePlaceholderImage(row.sku, row.name);

  const availableStock = Math.max(
    0,
    row.rentableStock - row.maintenanceStock - row.quarantinedStock,
  );

  const isPlaceholder =
    primaryImage.isPlaceholder ||
    detectPlaceholderText(row.name) ||
    detectPlaceholderText(row.sku);

  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    slug: row.slug,
    categoryId: row.category.id,
    categoryName: row.category.name,
    categorySlug: row.category.slug,
    shortDescription: row.shortDescription,
    description: row.description,
    specifications: parseSpecifications(row.specificationsJson),
    pricePerPeriod: row.pricePerPeriod,
    depositAmount: row.depositAmount,
    replacementValue: row.replacementValue,
    rentableStock: row.rentableStock,
    maintenanceStock: row.maintenanceStock,
    quarantinedStock: row.quarantinedStock,
    availableStock,
    isFeatured: row.isFeatured,
    isActive: row.isActive,
    isPlaceholder,
    primaryImage,
    images: mappedImages,
  };
}

function filterAndPaginateFallbackProducts(
  filters: CatalogProductFilters,
): CatalogProductsResult {
  const search = filters.search?.trim().toLowerCase();
  const page = Math.max(1, Math.trunc(filters.page ?? 1));
  const pageSize = Math.max(1, Math.min(48, Math.trunc(filters.pageSize ?? 12)));

  let list = [...FALLBACK_PRODUCTS];

  if (!filters.includeInactive) {
    list = list.filter((p) => p.isActive);
  }
  if (filters.categorySlug) {
    list = list.filter((p) => p.categorySlug === filters.categorySlug);
  }
  if (filters.featuredOnly) {
    list = list.filter((p) => p.isFeatured);
  }
  if (filters.availableOnly) {
    list = list.filter((p) => p.availableStock > 0);
  }
  if (filters.minPrice !== undefined) {
    const minPrice = filters.minPrice;
    list = list.filter((p) => p.pricePerPeriod >= minPrice);
  }
  if (filters.maxPrice !== undefined) {
    const maxPrice = filters.maxPrice;
    list = list.filter((p) => p.pricePerPeriod <= maxPrice);
  }
  if (search) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(search) ||
        p.sku.toLowerCase().includes(search) ||
        p.categoryName.toLowerCase().includes(search) ||
        (p.shortDescription?.toLowerCase().includes(search) ?? false),
    );
  }

  switch (filters.sort ?? "featured") {
    case "price_asc":
      list.sort((a, b) => Number(a.pricePerPeriod - b.pricePerPeriod));
      break;
    case "price_desc":
      list.sort((a, b) => Number(b.pricePerPeriod - a.pricePerPeriod));
      break;
    case "name_asc":
      list.sort((a, b) => a.name.localeCompare(b.name, "id"));
      break;
    case "newest":
      list.reverse();
      break;
    case "featured":
    default:
      list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
      break;
  }

  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;

  return {
    products: list.slice(startIndex, startIndex + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
    dataSource: "PLACEHOLDER_OFFLINE",
  };
}

export async function getCategories(options?: {
  includeInactive?: boolean;
}): Promise<{ categories: CatalogCategoryItem[]; dataSource: DataSource }> {
  const includeInactive = options?.includeInactive ?? false;

  if (!isDatabaseConfigured()) {
    return {
      categories: FALLBACK_CATEGORIES.filter((c) => includeInactive || c.isActive),
      dataSource: "PLACEHOLDER_OFFLINE",
    };
  }

  try {
    const rows = await prisma.category.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: {
            products: includeInactive ? true : { where: { isActive: true } },
          },
        },
      },
    });

    return {
      categories: rows.map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        sortOrder: row.sortOrder,
        isActive: row.isActive,
        productCount: row._count.products,
        isPlaceholder: detectPlaceholderText(row.name),
      })),
      dataSource: "DATABASE",
    };
  } catch {
    return {
      categories: FALLBACK_CATEGORIES.filter((c) => includeInactive || c.isActive),
      dataSource: "PLACEHOLDER_OFFLINE",
    };
  }
}

export async function getCatalogProducts(
  filters: CatalogProductFilters = {},
): Promise<CatalogProductsResult> {
  if (!isDatabaseConfigured()) {
    return filterAndPaginateFallbackProducts(filters);
  }

  const page = Math.max(1, Math.trunc(filters.page ?? 1));
  const pageSize = Math.max(1, Math.min(48, Math.trunc(filters.pageSize ?? 12)));
  const search = filters.search?.trim();

  const where: Prisma.ProductWhereInput = {
    ...(filters.includeInactive ? {} : { isActive: true }),
    ...(filters.featuredOnly ? { isFeatured: true } : {}),
    ...(filters.categorySlug ? { category: { slug: filters.categorySlug } } : {}),
    ...(filters.minPrice !== undefined || filters.maxPrice !== undefined
      ? {
          pricePerPeriod: {
            ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
            ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { sku: { contains: search, mode: "insensitive" } },
            { shortDescription: { contains: search, mode: "insensitive" } },
            { category: { name: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const orderBy: Prisma.ProductOrderByWithRelationInput[] = (() => {
    switch (filters.sort ?? "featured") {
      case "price_asc":
        return [{ pricePerPeriod: "asc" }, { name: "asc" }];
      case "price_desc":
        return [{ pricePerPeriod: "desc" }, { name: "asc" }];
      case "name_asc":
        return [{ name: "asc" }];
      case "newest":
        return [{ createdAt: "desc" }];
      case "featured":
      default:
        return [{ isFeatured: "desc" }, { createdAt: "desc" }];
    }
  })();

  try {
    // ponytail: availableOnly filters in JS on rentable-maintenance-quarantined because Prisma lacks column-difference where clauses; upgrade to raw SQL view if catalog exceeds ~500 SKUs.
    if (filters.availableOnly) {
      const allRows = await prisma.product.findMany({
        where,
        orderBy,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: "asc" } },
        },
      });
      const available = allRows.map(mapDbProduct).filter((p) => p.availableStock > 0);
      const total = available.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages);
      const startIndex = (safePage - 1) * pageSize;

      return {
        products: available.slice(startIndex, startIndex + pageSize),
        total,
        page: safePage,
        pageSize,
        totalPages,
        dataSource: "DATABASE",
      };
    }

    const [total, rows] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: "asc" } },
        },
      }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    return {
      products: rows.map(mapDbProduct),
      total,
      page: Math.min(page, totalPages),
      pageSize,
      totalPages,
      dataSource: "DATABASE",
    };
  } catch {
    return filterAndPaginateFallbackProducts(filters);
  }
}

export async function getProductBySlug(slug: string): Promise<{
  product: CatalogProductItem | null;
  relatedProducts: CatalogProductItem[];
  dataSource: DataSource;
}> {
  const normalizedSlug = slug.trim();

  if (!isDatabaseConfigured()) {
    const product = FALLBACK_PRODUCTS.find((p) => p.slug === normalizedSlug) ?? null;
    const relatedProducts = product
      ? FALLBACK_PRODUCTS.filter((p) => p.id !== product.id && p.isActive)
          .sort((a, b) => Number(b.categoryId === product.categoryId) - Number(a.categoryId === product.categoryId))
          .slice(0, 3)
      : [];
    return { product, relatedProducts, dataSource: "PLACEHOLDER_OFFLINE" };
  }

  try {
    const row = await prisma.product.findUnique({
      where: { slug: normalizedSlug },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
      },
    });

    if (!row || !row.isActive) {
      return { product: null, relatedProducts: [], dataSource: "DATABASE" };
    }

    const product = mapDbProduct(row);
    const relatedRows = await prisma.product.findMany({
      where: {
        isActive: true,
        id: { not: row.id },
        categoryId: row.categoryId,
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: 3,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
      },
    });

    return {
      product,
      relatedProducts: relatedRows.map(mapDbProduct),
      dataSource: "DATABASE",
    };
  } catch {
    const product = FALLBACK_PRODUCTS.find((p) => p.slug === normalizedSlug) ?? null;
    const relatedProducts = product
      ? FALLBACK_PRODUCTS.filter((p) => p.id !== product.id && p.isActive).slice(0, 3)
      : [];
    return { product, relatedProducts, dataSource: "PLACEHOLDER_OFFLINE" };
  }
}

export async function getDeliveryZones(options?: {
  includeInactive?: boolean;
}): Promise<{ zones: DeliveryZoneItem[]; dataSource: DataSource }> {
  const includeInactive = options?.includeInactive ?? false;

  if (!isDatabaseConfigured()) {
    return {
      zones: FALLBACK_DELIVERY_ZONES.filter((z) => includeInactive || z.isActive),
      dataSource: "PLACEHOLDER_OFFLINE",
    };
  }

  try {
    const rows = await prisma.deliveryZone.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });

    return {
      zones: rows.map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        deliveryFee: row.deliveryFee,
        pickupFee: row.pickupFee,
        minOrderAmount: row.minOrderAmount,
        isActive: row.isActive,
        sortOrder: row.sortOrder,
        isPlaceholder: detectPlaceholderText(row.name),
      })),
      dataSource: "DATABASE",
    };
  } catch {
    return {
      zones: FALLBACK_DELIVERY_ZONES.filter((z) => includeInactive || z.isActive),
      dataSource: "PLACEHOLDER_OFFLINE",
    };
  }
}

function buildFallbackDashboardSummary(): DashboardSummaryData {
  return {
    dataSource: "PLACEHOLDER_OFFLINE",
    isPlaceholder: true,
    kpis: {
      totalBookings: 0,
      pendingBookings: 0,
      activeRentals: 0,
      pendingPaymentReviews: 0,
      totalProducts: FALLBACK_PRODUCTS.length,
      activeProducts: FALLBACK_PRODUCTS.filter((p) => p.isActive).length,
      totalCustomers: 0,
      totalRentalRevenue: 0n,
    },
    recentBookings: [],
    lowStockProducts: FALLBACK_PRODUCTS.filter((p) => p.availableStock <= 3).map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      availableStock: p.availableStock,
      rentableStock: p.rentableStock,
      isPlaceholder: true,
    })),
  };
}

export async function getAdminDashboardSummary(): Promise<DashboardSummaryData> {
  if (!isDatabaseConfigured()) {
    return buildFallbackDashboardSummary();
  }

  try {
    const [
      totalBookings,
      pendingBookings,
      activeRentals,
      pendingPaymentReviews,
      totalProducts,
      activeProducts,
      totalCustomers,
      revenueAgg,
      recentBookingRows,
      productStockRows,
    ] = await Promise.all([
      prisma.booking.count(),
      prisma.booking.count({ where: { status: "PENDING" } }),
      prisma.booking.count({ where: { status: { in: ["CONFIRMED", "PREPARING", "RENTED"] } } }),
      prisma.payment.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
      prisma.product.count(),
      prisma.product.count({ where: { isActive: true } }),
      prisma.customer.count(),
      prisma.booking.aggregate({
        where: { status: { in: ["CONFIRMED", "PREPARING", "RENTED", "RETURNED", "COMPLETED"] } },
        _sum: { rentalTotalAmount: true },
      }),
      prisma.booking.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          bookingCode: true,
          customerNameSnapshot: true,
          status: true,
          paymentStatus: true,
          returnStatus: true,
          rentalStart: true,
          rentalEnd: true,
          rentalTotalAmount: true,
          _count: { select: { items: true } },
        },
      }),
      prisma.product.findMany({
        where: { isActive: true },
        select: {
          id: true,
          sku: true,
          name: true,
          rentableStock: true,
          maintenanceStock: true,
          quarantinedStock: true,
        },
      }),
    ]);

    const lowStockProducts = productStockRows
      .map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        availableStock: Math.max(0, p.rentableStock - p.maintenanceStock - p.quarantinedStock),
        rentableStock: p.rentableStock,
        isPlaceholder: detectPlaceholderText(p.name) || detectPlaceholderText(p.sku),
      }))
      .filter((p) => p.availableStock <= 2)
      .sort((a, b) => a.availableStock - b.availableStock)
      .slice(0, 6);

    return {
      dataSource: "DATABASE",
      isPlaceholder: false,
      kpis: {
        totalBookings,
        pendingBookings,
        activeRentals,
        pendingPaymentReviews,
        totalProducts,
        activeProducts,
        totalCustomers,
        totalRentalRevenue: revenueAgg._sum.rentalTotalAmount ?? 0n,
      },
      recentBookings: recentBookingRows.map((row) => ({
        id: row.id,
        bookingCode: row.bookingCode,
        customerName: row.customerNameSnapshot,
        status: row.status,
        paymentStatus: row.paymentStatus,
        returnStatus: row.returnStatus,
        rentalStart: row.rentalStart,
        rentalEnd: row.rentalEnd,
        rentalTotalAmount: row.rentalTotalAmount,
        itemCount: row._count.items,
      })),
      lowStockProducts,
    };
  } catch {
    return buildFallbackDashboardSummary();
  }
}
