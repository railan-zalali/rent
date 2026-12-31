import { PrismaClient, RentalDurationMode, UserRole } from "@prisma/client";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "prisma/seed.ts adalah seed development [DEMO / PLACEHOLDER] dan tidak boleh dijalankan di production.",
    );
  }

  console.log("[DEMO / PLACEHOLDER] Menjalankan seed development Cahaya Outdoor...");

  // 1. StoreSetting singleton sesuai keputusan Opsi A pemilik (data bisnis resmi tetap null/placeholder)
  await prisma.storeSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      brandName: "Cahaya Outdoor",
      businessTimezone: "Asia/Jakarta",
      rentalDurationMode: RentalDurationMode.CALENDAR_DAY,
      holdDurationMinutes: 1440,
      turnaroundBufferMinutes: 0,
      depositEnabled: false,
      allowPartialPaymentConfirmation: true,
      requireFullPaymentForHandover: false,
      gracePeriodMinutes: null,
      lateFeePerPeriod: null,
      privacyRetentionDays: null,
      whatsappNumber: null,
      storeAddress:
        "[PLACEHOLDER_ALAMAT_TOKO — Menunggu konfirmasi pemilik, Ciwidey, Kab. Bandung]",
      mapsUrl: null,
      instagramUrl: null,
      operatingHoursJson: {
        placeholder: true,
        note: "[PLACEHOLDER_JAM_OPERASIONAL — Menunggu konfirmasi pemilik]",
      },
      bankAccountsJson: [
        {
          placeholder: true,
          bankName: "[PLACEHOLDER_BANK]",
          accountNumber: "[PLACEHOLDER_NO_REKENING]",
          accountHolder: "[PLACEHOLDER_NAMA_PEMILIK_REKENING]",
        },
      ],
      lateFeePolicyNote:
        "[PLACEHOLDER_KEBIJAKAN_DENDA — Tarif belum ditetapkan, input manual admin]",
      cancellationPolicyNote: "[PLACEHOLDER_KEBIJAKAN_PEMBATALAN — Menunggu konfirmasi pemilik]",
      depositPolicyNote:
        "[PLACEHOLDER_KEBIJAKAN_DEPOSIT — Deposit opsional (nonaktif default); bila diaktifkan dicatat terpisah dari pendapatan sewa]",
      isStorefrontPublished: false,
    },
  });

  // 2. Akun Admin Development via environment variables (TIDAK ADA password hardcoded)
  const devAdminEmail = process.env.DEV_ADMIN_EMAIL?.trim().toLowerCase();
  const devAdminPassword = process.env.DEV_ADMIN_PASSWORD;
  const devAdminName = process.env.DEV_ADMIN_NAME?.trim() || "Admin Development [DEMO]";

  if (devAdminEmail && devAdminPassword) {
    if (devAdminPassword.length < 8) {
      throw new Error("DEV_ADMIN_PASSWORD harus minimal 8 karakter.");
    }
    const passwordHash = await hashPassword(devAdminPassword);
    await prisma.user.upsert({
      where: { email: devAdminEmail },
      update: {
        name: devAdminName,
        passwordHash,
        role: UserRole.ADMIN,
        isActive: true,
      },
      create: {
        name: devAdminName,
        email: devAdminEmail,
        passwordHash,
        role: UserRole.ADMIN,
        isActive: true,
      },
    });
    console.log(`[DEMO] Akun admin dev siap untuk ${devAdminEmail}`);
  } else {
    console.warn(
      "[DEMO] Melewati pembuatan akun admin dev: set DEV_ADMIN_EMAIL dan DEV_ADMIN_PASSWORD di .env untuk membuat akun admin lokal.",
    );
  }

  // 3. Kategori demo berlabel [PLACEHOLDER]
  const categories = [
    {
      slug: "demo-tenda-shelter",
      name: "[PLACEHOLDER] Tenda & Shelter",
      description: "[DEMO / PLACEHOLDER] Kategori contoh tenda camping dan flysheet.",
      sortOrder: 1,
    },
    {
      slug: "demo-perlengkapan-tidur",
      name: "[PLACEHOLDER] Perlengkapan Tidur",
      description: "[DEMO / PLACEHOLDER] Kategori contoh sleeping bag dan matras.",
      sortOrder: 2,
    },
    {
      slug: "demo-masak-penerangan",
      name: "[PLACEHOLDER] Alat Masak & Penerangan",
      description:
        "[DEMO / PLACEHOLDER] Kategori contoh kompor portable, nesting, dan lampu tenda.",
      sortOrder: 3,
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categories) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        sortOrder: cat.sortOrder,
      },
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  // 4. Produk demo berlabel [PLACEHOLDER] — harga/stok fiktif jelas ditandai, deposit 0n, replacementValue null
  const demoProducts = [
    {
      sku: "DEMO-TENDA-001",
      slug: "demo-tenda-dome-4p",
      categorySlug: "demo-tenda-shelter",
      name: "[PLACEHOLDER] Tenda Dome Kapasitas 4 Orang (Contoh)",
      shortDescription:
        "[DEMO / PLACEHOLDER] Data produk contoh; harga & stok menunggu katalog resmi.",
      description:
        "[DEMO / PLACEHOLDER] Deskripsi produk ini hanya contoh untuk development dan pengujian. Bukan harga atau spesifikasi resmi Cahaya Outdoor.",
      specificationsJson: {
        placeholder: true,
        kapasitas: "[PLACEHOLDER] 4 Orang",
        catatan: "Menunggu data resmi pemilik",
      },
      pricePerPeriod: 45000n,
      depositAmount: 0n,
      replacementValue: null,
      rentableStock: 5,
      isFeatured: true,
    },
    {
      sku: "DEMO-SLEEP-001",
      slug: "demo-sleeping-bag-polar",
      categorySlug: "demo-perlengkapan-tidur",
      name: "[PLACEHOLDER] Sleeping Bag Polar Hangat (Contoh)",
      shortDescription:
        "[DEMO / PLACEHOLDER] Data produk contoh untuk pengembangan UI & availability.",
      description:
        "[DEMO / PLACEHOLDER] Deskripsi produk ini hanya contoh untuk development. Bukan katalog resmi Cahaya Outdoor.",
      specificationsJson: {
        placeholder: true,
        bahan: "[PLACEHOLDER] Polar Fleece",
      },
      pricePerPeriod: 15000n,
      depositAmount: 0n,
      replacementValue: null,
      rentableStock: 10,
      isFeatured: true,
    },
    {
      sku: "DEMO-COOK-001",
      slug: "demo-kompor-nesting-set",
      categorySlug: "demo-masak-penerangan",
      name: "[PLACEHOLDER] Paket Kompor & Nesting (Contoh)",
      shortDescription:
        "[DEMO / PLACEHOLDER] Data produk contoh untuk pengujian keranjang & checkout.",
      description:
        "[DEMO / PLACEHOLDER] Deskripsi produk ini hanya contoh untuk development. Bukan katalog resmi Cahaya Outdoor.",
      specificationsJson: {
        placeholder: true,
        isiPaket: "[PLACEHOLDER] Kompor portable + nesting set",
      },
      pricePerPeriod: 20000n,
      depositAmount: 0n,
      replacementValue: null,
      rentableStock: 6,
      isFeatured: false,
    },
  ];

  for (const prod of demoProducts) {
    const categoryId = categoryMap.get(prod.categorySlug);
    if (!categoryId) continue;

    const record = await prisma.product.upsert({
      where: { sku: prod.sku },
      update: {
        name: prod.name,
        shortDescription: prod.shortDescription,
        description: prod.description,
      },
      create: {
        categoryId,
        sku: prod.sku,
        slug: prod.slug,
        name: prod.name,
        shortDescription: prod.shortDescription,
        description: prod.description,
        specificationsJson: prod.specificationsJson,
        pricePerPeriod: prod.pricePerPeriod,
        depositAmount: prod.depositAmount,
        replacementValue: prod.replacementValue,
        rentableStock: prod.rentableStock,
        maintenanceStock: 0,
        quarantinedStock: 0,
        damagedOrLostCount: 0,
        isFeatured: prod.isFeatured,
        isActive: true,
      },
    });

    const existingImages = await prisma.productImage.count({
      where: { productId: record.id },
    });
    if (existingImages === 0) {
      await prisma.productImage.create({
        data: {
          productId: record.id,
          storageKey: `placeholder/${prod.sku.toLowerCase()}`,
          url: "/placeholder-gear.svg",
          altText: `[PLACEHOLDER] Ilustrasi contoh untuk ${prod.name}`,
          isPlaceholder: true,
          isPrimary: true,
          sortOrder: 0,
        },
      });
    }
  }

  // 5. 2 Zona Delivery [PLACEHOLDER]
  const demoZones = [
    {
      slug: "demo-zona-ciwidey-pusat",
      name: "[PLACEHOLDER] Zona A — Sekitar Ciwidey Pusat (Contoh)",
      description:
        "[DEMO / PLACEHOLDER] Tarif contoh; wajib diperbarui pemilik sebelum peluncuran.",
      deliveryFee: 25000n,
      pickupFee: 25000n,
      minOrderAmount: 50000n,
      sortOrder: 1,
    },
    {
      slug: "demo-zona-ranca-upas-patenggang",
      name: "[PLACEHOLDER] Zona B — Area Wisata Ranca Upas / Situ Patenggang (Contoh)",
      description:
        "[DEMO / PLACEHOLDER] Tarif contoh; wajib diperbarui pemilik sebelum peluncuran.",
      deliveryFee: 50000n,
      pickupFee: 50000n,
      minOrderAmount: 100000n,
      sortOrder: 2,
    },
  ];

  for (const zone of demoZones) {
    await prisma.deliveryZone.upsert({
      where: { slug: zone.slug },
      update: {
        name: zone.name,
        description: zone.description,
      },
      create: {
        ...zone,
        isActive: true,
      },
    });
  }

  console.log("[DEMO / PLACEHOLDER] Seed development selesai.");
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
