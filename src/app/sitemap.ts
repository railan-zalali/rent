import type { MetadataRoute } from "next";
import { getCatalogProducts, getCategories } from "@/lib/catalog-data";

function getBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/katalog`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/cara-sewa`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/tentang-kami`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/kontak`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/kebijakan-sewa`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/kebijakan-privasi`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  const [categoriesResult, productsResult] = await Promise.all([
    getCategories(),
    getCatalogProducts({ pageSize: 48, sort: "newest" }),
  ]);

  // Hanya sertakan kategori & produk aktif dari database yang bukan placeholder demo
  const categoryRoutes: MetadataRoute.Sitemap =
    categoriesResult.dataSource === "DATABASE"
      ? categoriesResult.categories
          .filter((cat) => cat.isActive && !cat.isPlaceholder)
          .map((cat) => ({
            url: `${baseUrl}/kategori/${cat.slug}`,
            lastModified: now,
            changeFrequency: "weekly",
            priority: 0.8,
          }))
      : [];

  const productRoutes: MetadataRoute.Sitemap =
    productsResult.dataSource === "DATABASE"
      ? productsResult.products
          .filter((prod) => prod.isActive && !prod.isPlaceholder)
          .map((prod) => ({
            url: `${baseUrl}/produk/${prod.slug}`,
            lastModified: now,
            changeFrequency: "weekly",
            priority: 0.8,
          }))
      : [];

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
