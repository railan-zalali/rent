# CAHAYA OUTDOOR — ARSITEKTUR TEKNIS, KONKURENSI INVENTARIS, KEAMANAN & ACCEPTANCE CRITERIA

> **Fase:** 2 — Architecture (Systems, Concurrency, Security & Verification Plan)  
> **Dokumen:** `03-concurrency-security-and-architecture.md`  
> **Status:** Terverifikasi & Diselaraskan dengan Keputusan Pemilik Opsi A (Siap Lanjut Fase 3 Design & Fase 4 Foundation)  
> **Acuan Wajib:** PRD Cahaya Outdoor v1.0, Master AI Build Prompt v1.0 & Keputusan Opsi A Pemilik  
> **Catatan Data:** Kebijakan default operasional telah dikunci sesuai Opsi A pemilik (`CALENDAR_DAY`, `turnaroundBufferMinutes = 0`, DP & Lunas diizinkan, `depositEnabled = false` opsional, `holdDurationMinutes = 1440`, tarif denda dikosongkan/`null`, RBAC konservatif, cek KTP/SIM fisik via `identityVerified` tanpa simpan foto). Seluruh data bisnis spesifik toko (harga, stok asli, nomor rekening, nomor WhatsApp, tarif zona, jam operasional, dan alamat rinci) tetap bersifat **konfigurasi/placeholder** hingga sign-off Fase 6 (PRD §12). Contoh angka pada bagian formula atau skenario pengujian adalah **data uji sintetis** semata.

---

## 1. Arsitektur Teknis Next.js App Router & Modular Services

### 1.1 Prinsip Arsitektur Inti

1. **PostgreSQL sebagai Single Source of Truth:** Browser dan client state (keranjang lokal, form checkout, tampilan estimasi) tidak pernah dipercaya untuk harga, deposit, diskon, ongkir, maupun ketersediaan stok. Seluruh perhitungan dan validasi final berjalan di server dengan nominal Rupiah bertipe `BigInt`.
2. **Server Components sebagai Default:** Seluruh halaman publik berbasis data (`/`, `/katalog`, `/kategori/[slug]`, `/produk/[slug]`, halaman informatif) dan seluruh halaman dashboard admin (`/admin/**`) dirender sebagai **React Server Components (RSC)**.
3. **Client Components Minimal (Leaf Pattern):** Direktif `"use client"` hanya ditempatkan pada komponen daun (*leaf components*) yang mutlak memerlukan interaksi browser: *date range picker*, interaksi keranjang, form checkout kompleks (React Hook Form + Zod), unggah bukti transfer dengan pratinjau, galeri foto, filter/sort sinkron URL (`searchParams`), modal konfirmasi, toast, dan grafik Recharts.
4. **Thin Transport Layer, Rich Domain Services:** Server Actions dan Route Handlers tidak boleh mengandung logika bisnis kompleks atau query Prisma mentah lintas tabel. Lapisan transport hanya bertugas melakukan: *(a)* rate limiting, *(b)* autentikasi & otorisasi server-side, *(c)* parsing & validasi input dengan Zod, *(d)* memanggil domain service yang sesuai, dan *(e)* memetakan hasil/error ke respons HTTP/UI + revalidasi cache.
5. **TypeScript Strict & Vendor-Neutral Infrastructure:** Mengaktifkan `strict: true` dan `noUncheckedIndexedAccess: true`. Deployment target awal adalah Vercel + PostgreSQL terkelola (misalnya Supabase) + object storage (Cloudinary atau S3-compatible), namun seluruh integrasi dibungkus kontrak antarmuka tipis agar dapat dipindahkan antar penyedia tanpa mengubah logika domain.

### 1.2 Diagram Arsitektur Lapisan Sistem

```mermaid
flowchart TD
    Browser["Browser Pelanggan / Admin (Mobile & Desktop)"] --> Edge["Edge / Middleware (Redirect UX & Security Headers)"]
    Edge --> RSC["Next.js App Router (Server Components Default)"]
    Edge --> Actions["Server Actions (Mutasi UI Internal)"]
    Edge --> API["Route Handlers /api/* (Publik, Upload, Cron, Auth)"]

    Actions --> Guard["Boundary Layer: Rate Limit + Auth/RBAC + Zod"]
    API --> Guard
    RSC --> Guard

    Guard --> Services["Modular Domain Services"]
    Services --> S1["availability & pricing"]
    Services --> S2["booking & inventory"]
    Services --> S3["payment & return & delivery"]
    Services --> S4["audit & whatsapp helper"]

    S1 --> Prisma["Prisma ORM Client (Pooled Runtime)"]
    S2 --> Prisma
    S3 --> Prisma
    S4 --> Prisma

    Prisma --> PG["PostgreSQL Primary (Source of Truth)"]
    S3 --> Storage["Object Storage Provider (Public Media & Private Proofs)"]
    Cron["Scheduler / Cron Terautentikasi"] --> API
```

### 1.3 Batas Tanggung Jawab: Server Actions vs Route Handlers

| Dimensi | Server Actions (`src/actions/**`) | Route Handlers (`src/app/api/**`) |
| :--- | :--- | :--- |
| **Peruntukan Utama** | Mutasi internal yang dipicu langsung dari komponen UI React pada domain yang sama | Endpoint HTTP eksplisit: query live publik, upload file multipart, proxy media privat, cron terjadwal, autentikasi Auth.js, healthcheck |
| **Contoh Operasi** | CRUD produk/kategori/zona/pengaturan admin, verifikasi pembayaran (`approve`/`reject`), pencatatan handover & return, penyesuaian stok, mutasi checkout internal | `GET /api/availability`, `POST /api/bookings` (opsional/integrasi), `GET /api/bookings/[code]`, `POST /api/bookings/[code]/payment-proof`, `GET /api/admin/payment-proofs/[id]`, `POST /api/cron/expire-bookings`, `GET/POST /api/auth/[...nextauth]`, `GET /api/health` |
| **Keunggulan** | Terintegrasi langsung dengan `revalidatePath`/`revalidateTag`, type-safety end-to-end, proteksi Origin-check bawaan Next.js | Kontrol penuh atas status HTTP (`401`/`403`/`404`/`409`/`429`/`503`), header keamanan (`Referrer-Policy`, `Cache-Control`, `Content-Disposition`), streaming biner, dan pemanggilan dari luar browser (cron/test HTTP) |
| **Aturan Wajib Bersama** | Wajib memanggil `requireRole`/`requirePermission` (untuk admin), validasi Zod, lalu mendelegasikan ke `src/services/*` | Wajib menerapkan rate limit, autentikasi/otorisasi atau token booking, validasi Zod/magic-bytes, lalu mendelegasikan ke `src/services/*` |

> **Prinsip Satu Sumber Kebenaran:** Apabila alur pembuatan booking dapat dipicu baik melalui Server Action checkout maupun `POST /api/bookings` (misalnya untuk integrasi dan pengujian konkurensi), keduanya **wajib** memanggil fungsi tunggal `bookingService.createBooking(...)` sehingga seluruh jaminan locking, validasi stok, perhitungan `BigInt`, dan audit identik 100%.

### 1.4 Struktur Folder yang Direkomendasikan

```text
cahaya-outdoor/
├── prisma/
│   ├── schema.prisma                 # Sumber skema PostgreSQL (finalisasi Fase 4 dari schema.draft.prisma)
│   ├── migrations/                   # Migrasi SQL terversi (dijalankan via DIRECT_URL)
│   └── seed.ts                       # Seed development berlabel [PLACEHOLDER] & akun dev
├── src/
│   ├── app/
│   │   ├── (public)/                 # Route group storefront publik
│   │   │   ├── layout.tsx            # Navbar, Announcement, Footer, Font, Theme Tokens
│   │   │   ├── page.tsx              # Homepage (/)
│   │   │   ├── katalog/page.tsx      # Katalog (/katalog)
│   │   │   ├── kategori/[slug]/page.tsx
│   │   │   ├── produk/[slug]/page.tsx
│   │   │   ├── keranjang/page.tsx
│   │   │   ├── checkout/page.tsx
│   │   │   ├── booking/[kode]/page.tsx   # Ringkasan publik ber-token akses + upload bukti
│   │   │   ├── cara-sewa/page.tsx
│   │   │   ├── tentang-kami/page.tsx
│   │   │   ├── kontak/page.tsx
│   │   │   ├── faq/page.tsx
│   │   │   ├── kebijakan-sewa/page.tsx
│   │   │   └── kebijakan-privasi/page.tsx
│   │   ├── admin/                    # Area dashboard internal (RBAC)
│   │   │   ├── login/page.tsx        # Halaman login publik admin (DI LUAR layout terproteksi, cegah redirect loop)
│   │   │   └── (protected)/          # Route group terproteksi sesi + RBAC
│   │   │       ├── layout.tsx        # Server-side session check + shell dashboard
│   │   │       ├── dashboard/page.tsx
│   │   │       ├── produk/page.tsx
│   │   │       ├── kategori/page.tsx
│   │   │       ├── inventaris/page.tsx
│   │   │       ├── booking/page.tsx
│   │   │       ├── booking/[id]/page.tsx
│   │   │       ├── pembayaran/page.tsx
│   │   │       ├── serah-terima/page.tsx
│   │   │       ├── pengembalian/page.tsx
│   │   │       ├── pelanggan/page.tsx
│   │   │       ├── laporan/page.tsx
│   │   │       ├── pengaturan/page.tsx
│   │   │       └── pengguna/page.tsx
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/route.ts
│   │   │   ├── availability/route.ts
│   │   │   ├── bookings/route.ts
│   │   │   ├── bookings/[code]/route.ts
│   │   │   ├── bookings/[code]/payment-proof/route.ts
│   │   │   ├── admin/payment-proofs/[id]/route.ts
│   │   │   ├── cron/expire-bookings/route.ts
│   │   │   └── health/route.ts
│   │   ├── sitemap.ts
│   │   └── robots.ts
│   ├── actions/                      # Thin Server Actions (delegasi ke services)
│   │   ├── checkout.actions.ts
│   │   ├── catalog.actions.ts
│   │   ├── booking-admin.actions.ts
│   │   ├── payment-admin.actions.ts
│   │   ├── inventory.actions.ts
│   │   ├── operations.actions.ts     # Handover & Return
│   │   ├── delivery.actions.ts
│   │   └── settings.actions.ts
│   ├── services/                     # 7 Domain Services Wajib + Audit & WhatsApp Helper
│   │   ├── availability.service.ts
│   │   ├── pricing.service.ts
│   │   ├── booking.service.ts
│   │   ├── inventory.service.ts
│   │   ├── payment.service.ts
│   │   ├── return.service.ts
│   │   ├── delivery.service.ts
│   │   ├── audit.service.ts
│   │   └── whatsapp.helper.ts
│   ├── schemas/                      # Skema validasi Zod per domain
│   │   ├── booking.schema.ts
│   │   ├── catalog.schema.ts
│   │   ├── payment.schema.ts
│   │   ├── inventory.schema.ts
│   │   ├── operations.schema.ts
│   │   └── settings.schema.ts
│   ├── lib/                          # Utilitas infrastruktur (server-only di-mark jelas)
│   │   ├── db.ts                     # Singleton PrismaClient
│   │   ├── auth.ts                   # Konfigurasi Auth.js
│   │   ├── rbac.ts                   # requireSession, requireRole, requirePermission
│   │   ├── storage.ts                # StorageProvider interface + Cloudinary/S3 adapter
│   │   ├── file-validation.ts        # Allowlist ekstensi/MIME + verifikasi magic-bytes
│   │   ├── rate-limit.ts             # Sliding-window rate limiter (Redis/Upstash + dev fallback)
│   │   ├── tokens.ts                 # Generator kode booking & SHA-256 token + timingSafeEqual
│   │   ├── time.ts                   # Utilitas Asia/Jakarta, interval [start, end), durasi periode
│   │   ├── money.ts                  # Aritmetika BigInt Rupiah & formatter IDR
│   │   ├── retry.ts                  # Bounded exponential backoff + jitter (40001 / 40P01)
│   │   ├── logger.ts                 # Structured JSON logger dengan redaction PII/secret
│   │   └── env.ts                    # Validasi environment variables saat startup (Zod)
│   └── components/
│       ├── ui/                       # Primitif UI aksesibel (shadcn/ui terkurasi)
│       ├── storefront/               # Komponen website publik
│       └── admin/                    # Komponen dashboard admin
└── tests/
    ├── unit/                         # Pricing, time/interval, token, magic-bytes, state guard
    ├── integration/
    │   ├── concurrency/              # Tes 2+ transaksi simultan stok terakhir & deadlock
    │   └── expiry/                   # Tes idempotency expiry job & race vs approval
    └── e2e/                          # Playwright: mobile checkout, upload bukti, RBAC admin
```

### 1.5 Kontrak 7 Domain Services Wajib (+ Audit & WhatsApp Helper)

Seluruh domain service bersifat *framework-agnostic* (menerima parameter typed murni, bukan objek `NextRequest` atau `FormData` mentah) dan menerima opsional Prisma transaction client (`tx?: Prisma.TransactionClient`) bila perlu dijalankan atomik dalam satu transaksi.

| Service | Tanggung Jawab Utama | Operasi / Kontrak Kunci | Invariant & Batasan Wajib |
| :--- | :--- | :--- | :--- |
| **`availability.service`** | Menghitung ketersediaan stok akurat pada interval `[rentalStart, rentalEnd)` untuk 1 atau banyak produk | `checkProductAvailability(productId, range, tx?)`, `checkBatchAvailability(items, range, tx?)` | Hanya memakai interval setengah-terbuka `[start, end)` dalam `timestamptz`; mengecualikan booking `PENDING` kedaluwarsa (`holdExpiresAt <= NOW()` dan `paymentStatus IN ('UNPAID', 'REJECTED')`); memperhitungkan `rentableStock`, unit terikat, `maintenanceStock`, dan `quarantinedStock` tanpa *double-counting*. |
| **`pricing.service`** | Menghitung durasi sewa, subtotal item, ongkir, diskon, total sewa, dan total deposit di server | `calculateRentalPeriods(range, policy)`, `calculateBookingQuote(input, tx?)` | 100% kalkulasi memakai `BigInt` Rupiah; tidak pernah membaca angka nominal dari client; membaca `StoreSetting.rentalDurationMode` (default Opsi A: `CALENDAR_DAY`, configurable ke `PERIOD_24H`) dan `StoreSetting.depositEnabled` (default `false` — bila `false`, `depositTotalAmount = 0n`; bila aktif/non-zero, tetap dipisahkan secara tegas dari `itemsSubtotal` & `rentalTotalAmount`). |
| **`booking.service`** | Orkestrasi pembuatan booking atomik, pembacaan ringkasan publik ber-token, transisi status booking, pembatalan, dan expiry job | `createBooking(input)`, `getPublicBookingByCodeAndToken(code, rawToken)`, `transitionBookingStatus(bookingId, toStatus, actor, reason?)`, `cancelBooking(bookingId, actor, reason)`, `expirePendingBookings(batchSize?)` | Pembuatan booking selalu melalui transaksi atomik + row locking terurut (`ORDER BY id ASC`) + bounded retry; menghasilkan `bookingCode` non-guessable + `publicAccessTokenHash` (SHA-256); menyalin snapshot harga/deposit ke `BookingItem`; membaca `StoreSetting.holdDurationMinutes` (default Opsi A: `1440` menit / 24 jam) & `turnaroundBufferMinutes` (default `0`); expiry bersifat idempotent. |
| **`inventory.service`** | Pengelolaan stok layak sewa (`rentableStock`), `maintenanceStock`, `quarantinedStock`, `damagedOrLostCount`, penyesuaian stok manual, dan ledger pergerakan stok | `adjustStock(input, actor)`, `moveToMaintenance(productId, qty, reason, actor, tx?)`, `moveToQuarantine(productId, qty, ref, actor, tx?)`, `releaseFromInspectionToRentable(productId, qty, ref, actor, tx?)`, `recordLossOrDamage(productId, qty, ref, actor, tx?)`, `getMovementLedger(filter)` | Setiap perubahan stok wajib menulis baris *append-only* ke `InventoryMovement` (memakai `InventoryMovementType`: `STOCK_IN`, `STOCK_OUT`, `HANDOVER_OUT`, `RETURN_TO_QUARANTINE`, `INSPECTION_RELEASE`, `MOVE_TO_MAINTENANCE`, `RELEASE_FROM_MAINTENANCE`, `DAMAGE_WRITE_OFF`, `LOST_WRITE_OFF`, `STOCK_ADJUSTMENT`) dalam transaksi yang sama beserta `AuditLog`; menjaga invariant `maintenanceStock + quarantinedStock <= rentableStock`; barang rusak/hilang/belum lolos inspeksi tidak pernah otomatis kembali tersedia. |
| **`payment.service`** | Penerimaan unggahan bukti transfer dan alur verifikasi manual admin (approve, reject, partial, refund) | `submitPaymentProof(code, rawToken, verifiedFile, metadata)`, `reviewPaymentApprove(paymentId, verifiedAmount, actor, notes)`, `reviewPaymentReject(paymentId, actor, reason)`, `recordRefund(paymentId, amount, actor, notes)` | Upload bukti membuat `PaymentProof` dengan `reviewStatus = PENDING_REVIEW` dan hanya menaikkan `Payment.status` / `Booking.paymentStatus` ke `SUBMITTED` / `UNDER_REVIEW` (**TIDAK PERNAH** otomatis `PAID`); verifikasi wajib dilakukan manual oleh `ADMIN` (`Payment.verifiedAmount`, `Payment.purpose`); sesuai Opsi A (`StoreSetting.allowPartialPaymentConfirmation = true`), baik `PARTIALLY_PAID` (DP) maupun `PAID` (lunas) dapat mengonfirmasi `PENDING -> CONFIRMED`; `rejectionReason` wajib diisi saat `REJECTED`; nominal memakai `BigInt`; mencatat `AuditLog`. |
| **`return.service`** | Operasional serah-terima barang keluar (`Handover` + `HandoverItem`) dan pengembalian + inspeksi (`ReturnRecord` + `ReturnItem`) | `recordHandover(bookingId, itemsChecklist, actor)`, `recordReturnIntake(bookingId, returnedItems, actor)`, `completeInspection(returnRecordId, inspectionResult, actor)` | Memisahkan `ReturnStatus` (`NOT_STARTED`, `PARTIAL`, `INSPECTION`, `COMPLETED`, `ISSUE_RECORDED`) dan `ReturnInspectionStatus` (`PENDING_INSPECTION`, `IN_PROGRESS`, `PASSED`, `ISSUE_FOUND`) dari `BookingStatus`; `recordHandover` mematuhi `StoreSetting.requireFullPaymentForHandover` (default `false`) dan mencatat verifikasi KTP/SIM fisik via boolean `Handover.identityVerified` (tanpa menyimpan foto KTP); saat barang kembali, unit masuk `quarantinedStock` lewat `RETURN_TO_QUARANTINE` hingga lulus inspeksi (`INSPECTION_RELEASE`), atau masuk `maintenanceStock`/write-off bila rusak/hilang; mendukung input manual denda opsional (`lateFeeAmount`, `damageFeeAmount`, `lossFeeAmount`, tanpa tarif hardcoded) + `AuditLog` serta pemisahan `depositDeductionAmount`/`depositRefundAmount`/`additionalChargeAmount` dari pendapatan sewa. |
| **`delivery.service`** | Pengelolaan zona pengantaran (`DeliveryZone`) dan resolusi tarif antar/jemput pada checkout | `listActiveZones()`, `resolveDeliveryFee(zoneId, fulfillmentType, itemsSubtotal)`, `upsertZone(input, actor)` | Mendukung `FulfillmentType` (`STORE_PICKUP`, `DELIVERY_ONLY`, `DELIVERY_AND_PICKUP`); memvalidasi `isActive` dan syarat `minOrderAmount` (`BigInt`); `deliveryFee`, `pickupFee`, dan `deliveryZoneNameSnapshot` di-snapshot ke `Booking` saat checkout agar perubahan tarif zona tidak mengubah pesanan lama. |
| **`audit.service`** *(Helper lintas-domain)* | Pencatatan jejak audit standar (`AuditLog`) untuk seluruh operasi bisnis dan perubahan konfigurasi sensitif | `logAudit(entry, tx?)` | Wajib dipanggil di dalam `tx` yang sama saat mutasi status booking, pembayaran, harga manual, stok, handover, return, zona, pengguna, dan pengaturan (FR-15); menulis `actorUserId`, `actorType` (`USER`/`CUSTOMER`/`SYSTEM`), `actorRole`, `entityType`, `entityId`, `action`, `beforeData`, `afterData`, `reason`, `ipHash`, `requestId`; otomatis men-scrub field sensitif (token/password/PII berlebih). |
| **`whatsapp.helper`** *(Helper lintas-domain)* | Menyusun URL deep link `https://wa.me/...` ter-URL-encode untuk konfirmasi manual pelanggan | `buildBookingWhatsAppUrl(bookingSummary, storeSettings)` | Mengambil nomor WhatsApp resmi dari `StoreSetting` (tidak di-hardcode); melakukan `encodeURIComponent` penuh; tidak mengirim pesan otomatis (sesuai Out of Scope MVP — pengiriman dilakukan pelanggan di aplikasi WhatsApp). |

### 1.6 Konfigurasi PostgreSQL Serverless, Object Storage & Strategi Caching

#### A. PostgreSQL Serverless (Vendor-Neutral)
- **Pemisahan Koneksi Runtime vs Migrasi:**
  - `DATABASE_URL`: Mengarah ke **connection pooler** (misalnya PgBouncer / Supabase Transaction Pooler port `6543` dengan parameter pooling sesuai provider, seperti `?pgbouncer=true&connection_limit=1` atau nilai rekomendasi resmi provider serverless) untuk seluruh traffic runtime Next.js.
  - `DIRECT_URL`: Mengarah ke **koneksi langsung PostgreSQL** (port `5432`) khusus untuk `prisma migrate deploy`, `prisma migrate dev`, dan operasi DDL/introspection di CI/CD.
- **Kompatibilitas Interactive Transaction pada Transaction Pooler:**
  - Pada PgBouncer *transaction pooling mode*, satu koneksi fisik di-pin ke klien selama satu blok `BEGIN ... COMMIT`. Oleh karena itu, transaksi atomik Prisma dengan `SELECT ... FOR UPDATE` berjalan aman dan konsisten selama prepared statements dinonaktifkan saat mode PgBouncer aktif (`pgbouncer=true`) dan tidak ada ketergantungan pada *session-level state* (seperti `SET` tanpa `LOCAL`, temporary table lintas transaksi, atau advisory lock level sesi).
  - **Durasi Transaksi Singkat:** Seluruh blok `$transaction` diwajibkan murni operasi database (< 200 ms target p95) dengan batas `maxWait: 5000` ms dan `timeout: 10000` ms. Tidak boleh ada pemanggilan HTTP/upload object storage di dalam transaksi database.
- **Singleton PrismaClient:** Inisialisasi tunggal di `src/lib/db.ts` menggunakan `globalThis` guard pada mode development untuk mencegah kebocoran koneksi akibat hot-reload.
- **Verifikasi Versi di Fase 4:** Versi pasti Next.js, Prisma ORM, driver/adapter PostgreSQL, dan Auth.js akan diverifikasi dari `package.json` aktual saat instalasi Fase 4 (tidak mengasumsikan versi sebelum repo dibentuk).

#### B. Object Storage (Cloudinary / S3-Compatible)
- **Abstraksi `StorageProvider` (`src/lib/storage.ts`):**
  - Antarmuka minimal: `uploadPublicMedia`, `uploadPrivateProof`, `createSignedPrivateUrl(objectKey, ttlSeconds)`, `deleteObject(objectKey)`.
  - Implementasi awal dapat menggunakan Cloudinary (atau S3/Cloudflare R2) tanpa mengubah satu baris pun di `payment.service` atau `catalog.actions`.
- **Segmentasi Akses:**
  - **Aset Katalog Publik (foto produk/kategori):** Disimpan pada folder/bucket publik dengan optimasi gambar otomatis (format WebP/AVIF, ukuran responsif via `next/image`).
  - **Bukti Transfer Pembayaran (`PaymentProof`):** Wajib disimpan pada **private / authenticated storage** (misalnya Cloudinary `type: "authenticated"` / `access_mode: "authenticated"` atau S3 private bucket tanpa public read policy). URL mentah tidak pernah diekspos ke publik.
- **Larangan Filesystem Lokal:** Tidak ada file upload pengguna yang boleh ditulis ke disk lokal container/serverless (`public/uploads` atau `/tmp` permanen).

#### C. Strategi Caching & Revalidation

| Kategori Data / Rute | Strategi Caching | Mekanisme Invalidation | Alasan |
| :--- | :--- | :--- | :--- |
| Halaman informatif (`/cara-sewa`, `/tentang-kami`, `/kontak`, `/faq`, `/kebijakan-*`) | Static / ISR dengan tag `store-settings` | `revalidateTag('store-settings')` saat Admin mengubah pengaturan | Jarang berubah, mempercepat LCP & efisiensi serverless |
| Daftar kategori & katalog produk (`/`, `/katalog`, `/kategori/[slug]`, `/produk/[slug]`) | Cache metadata katalog dengan tag `categories`, `products`, `product:${slug}` | `revalidateTag(...)` saat Admin CRUD produk/kategori | Membantu performa halaman publik & SEO tanpa query berulang |
| **Ketersediaan stok real-time** (`/api/availability`, widget cek tanggal di `/produk/[slug]`) | **NO-CACHE** (`Cache-Control: no-store`, `dynamic = 'force-dynamic'`) | N/A (selalu baca langsung dari PostgreSQL) | Stok berubah setiap detik saat ada booking baru, expiry, atau inspeksi |
| **Keranjang, Checkout, Detail Booking publik** (`/keranjang`, `/checkout`, `/booking/[kode]`) | **NO-CACHE** (`no-store`, `private`) | N/A | Data transaksional & privat pelanggan; tidak boleh ter-cache di CDN/proxy |
| **Seluruh Dashboard Admin** (`/admin/**`) | **NO-CACHE** (`force-dynamic`) | `revalidatePath('/admin/...')` pasca mutasi | Memerlukan status operasional & pembayaran terkini serta otorisasi per request |

---

## 2. Strategi Inventory Concurrency & Proteksi Double Booking

### 2.1 Model Interval Setengah-Terbuka `[rental_start, rental_end)` & Timezone Bisnis

1. **Tipe Waktu & Timezone:**
   - Seluruh kolom waktu operasional (`rentalStart`, `rentalEnd`, `holdExpiresAt`, `createdAt`, `updatedAt`, `handedOverAt`, `returnedAt`) disimpan sebagai PostgreSQL `timestamptz` (`@db.Timestamptz(6)` di Prisma), yaitu dalam UTC secara internal.
   - Seluruh presentasi UI, validasi jam operasional, perhitungan hari kalender, dan penghitungan keterlambatan menggunakan timezone bisnis resmi **`Asia/Jakarta` (`UTC+07:00`)** melalui utilitas terpusat `src/lib/time.ts`.
2. **Definisi Matematis Overlap Interval Setengah-Terbuka:**
   Untuk dua interval $[S_1, E_1)$ dan $[S_2, E_2)$ dengan syarat validitas $S_1 < E_1$ dan $S_2 < E_2$:
   $$\text{Overlap}(I_1, I_2) \iff (S_1 < E_2) \;\land\; (E_1 > S_2)$$
   - **Edge Case Tanggal Bersebelahan (Adjacent Intervals):**
     Misalkan *Booking A* memiliki interval `[2027-01-10 09:00+07, 2027-01-12 09:00+07)` dan *Booking B* memiliki interval `[2027-01-12 09:00+07, 2027-01-14 09:00+07)`.
     Evaluasi: `S_A < E_B` (`10 < 14`, benar) **AND** `E_A > S_B` (`12 > 12`, **salah**).
     Hasil: **TIDAK OVERLAP**. Unit yang sama dapat langsung dipakai oleh *Booking B* tepat saat *Booking A* berakhir (sesuai PRD §7 & §14).
   - **Turnaround / Cleaning Buffer (`StoreSetting.turnaroundBufferMinutes`, Default Opsi A = `0`):**
     Sesuai konfirmasi pemilik (BQ-02), `StoreSetting.turnaroundBufferMinutes` diset default **`0` menit** (karena toko menyediakan stok cadangan) sehingga slot bersebelahan `[10, 12)` dan `[12, 14)` diizinkan tanpa overlap. Nilainya tetap dapat dikonfigurasi oleh Admin di `/admin/pengaturan`: bila `> 0`, batas akhir efektif pada query overlap diperluas menjadi `(effective_end + turnaround_buffer_minutes * INTERVAL '1 minute') > reqStart`. Unit kembali yang rusak/belum lolos inspeksi tetap ditahan melalui `quarantinedStock`.
3. **Kebijakan Durasi Sewa (`RentalDurationMode`: Default Opsi A `CALENDAR_DAY` vs `PERIOD_24H`):**
   - **Mode Default Aktif (Keputusan Opsi A — `RentalDurationMode.CALENDAR_DAY`):** Pemilik menetapkan default perhitungan durasi berbasis **hari kalender** pada zona waktu bisnis `Asia/Jakarta` (tetap dapat diubah ke `PERIOD_24H` melalui `/admin/pengaturan`):
     - Konversi `rentalStart` dan `rentalEnd` (validasi wajib: `rentalEnd > rentalStart`) ke tanggal kalender lokal `Asia/Jakarta` (`startDate`, `endDate`).
     - Hitung selisih hari kalender setengah-terbuka: `diffDays = calendarDayDiff(startDate, endDate)` dengan batas minimal `1` periode (`periods = Math.max(1, diffDays)`). Contoh sintetis: sewa `[2027-01-10, 2027-01-12)` = `2` hari kalender; sewa di hari kalender yang sama = `1` hari kalender.
   - **Mode Alternatif Terkonfigurasi (`RentalDurationMode.PERIOD_24H`):** 1 periode = 24 jam penuh (86.400.000 ms), sesuai baseline PRD §7 bila Admin mengalihkan mode di `/admin/pengaturan`:
     - Jika `StoreSetting.gracePeriodMinutes` diisi (`> 0`), kelebihan waktu $\le$ `gracePeriodMinutes` tidak menambah periode baru: `effectiveMs = Math.max(1, diffMs - graceMs)` dan `periods = Math.max(1, Math.ceil(effectiveMs / 86_400_000))`.
   - **Transparansi & Snapshot:** Kebijakan durasi yang sedang aktif (`CALENDAR_DAY` atau `PERIOD_24H`) **wajib ditampilkan jelas sebelum checkout** (PRD §7), dan hasilnya di-snapshot ke `Booking.rentalDurationModeSnapshot` serta `Booking.rentalPeriods`.

### 2.2 Rumus Pasti Ketersediaan Stok & Definisi Unit Terikat

Selaras 100% dengan `docs/phase-1-2/schema.draft.prisma` dan `docs/phase-1-2/02-data-model-and-state-machines.md`, untuk suatu produk $p$ pada interval permintaan $[S, E)$ (dengan $E > S$) pada waktu evaluasi server `NOW()`:

$$\text{available}(p, S, E) = \max\Big(0,\; \text{rentableStock}(p) - \text{boundUnits}(p, S, E) - \text{maintenanceStock}(p) - \text{quarantinedStock}(p)\Big)$$

#### Semantik Pool Stok pada `Product` & Pencegahan Double-Counting
Agar akuntansi stok **100% konsisten** tanpa kebocoran stok saat inspeksi maupun pengurangan ganda (*double subtraction*):

- **`Product.rentableStock`**: Kapasitas total stok layak sewa terdaftar milik toko (tidak termasuk unit rusak permanen/hilang yang sudah di-write-off ke `Product.damagedOrLostCount`).
- **`Product.maintenanceStock`**: Subset unit dari `rentableStock` yang sedang dalam perbaikan/perawatan (`InventoryMovementType.MOVE_TO_MAINTENANCE`).
- **`Product.quarantinedStock`**: Subset unit dari `rentableStock` yang baru dikembalikan oleh penyewa (`InventoryMovementType.RETURN_TO_QUARANTINE`) dan **belum lolos inspeksi** untuk kembali layak sewa.
- **Invariant Database Wajib:**
  - `rentable_stock >= 0`, `maintenance_stock >= 0`, `quarantined_stock >= 0`
  - `maintenance_stock + quarantined_stock <= rentable_stock`
  - Pada `booking_items`: `quantity >= 1`, `returned_quantity >= 0`, `lost_quantity >= 0`, dan `returned_quantity + lost_quantity <= quantity`.
- **Pencegahan Double-Counting Saat Pengembalian & Inspeksi:**
  Setiap unit fisik hanya dihitung pada **tepat satu** pengurang pada satu waktu:
  1. Saat unit masih dipesan / disiapkan / berada di penyewa (`PENDING` aktif, `CONFIRMED`, `PREPARING`, `RENTED`), unit dihitung melalui `boundUnits(p, S, E)` dengan besar `(bi.quantity - bi.returned_quantity - bi.lost_quantity)`.
  2. Segera setelah unit diterima kembali di toko (baik *partial return* saat `RENTED` maupun *full return* saat `RETURNED`), `bi.returned_quantity` dinaikkan **bersamaan secara atomik** dengan pemindahan unit ke `products.quarantined_stock` (`RETURN_TO_QUARANTINE`). Akibatnya, unit yang belum lolos inspeksi **tetap mengurangi ketersediaan** (bahkan untuk slot bersebelahan `[12, 14)`) melalui `quarantinedStock`, tanpa dihitung dua kali oleh `boundUnits`.
  3. Hanya setelah inspeksi selesai dan dinyatakan layak (`INSPECTION_RELEASE`), `quarantinedStock` diturunkan sehingga unit kembali tersedia. Jika rusak/hilang, unit dipindahkan ke `maintenanceStock` (`MOVE_TO_MAINTENANCE`) atau di-write-off dari `rentableStock` ke `damagedOrLostCount` (`DAMAGE_WRITE_OFF` / `LOST_WRITE_OFF`).

#### Definisi Eksplisit Status yang Mengikat Stok (`boundUnits`)

Sebuah baris `BookingItem bi` milik `Booking b` berkontribusi sebesar `(bi.quantity - bi.returnedQuantity - bi.lostQuantity)` ke `boundUnits(p, S, E)` **jika dan hanya jika** intervalnya tumpang tindih:
- Normal: `b.rentalStart < E AND b.rentalEnd > S`
- Khusus `b.status = 'RENTED'` (antisipasi penyewa terlambat mengembalikan / *overdue*): `b.rentalStart < E AND GREATEST(b.rentalEnd, NOW()) > S`

**DAN** status booking memenuhi tabel keterikatan berikut:

| `BookingStatus` | Mengikat via `boundUnits(S, E)`? | Mengikat via `quarantinedStock` / `maintenanceStock`? | Penjelasan Operasional |
| :--- | :---: | :---: | :--- |
| **`PENDING`** *(hold aktif: `holdExpiresAt > NOW()` atau `paymentStatus IN ('SUBMITTED', 'UNDER_REVIEW', 'PARTIALLY_PAID', 'PAID')`\*)* | **YA** (`quantity`) | Tidak | Mengikat stok selama masa hold aktif, selama bukti transfer sedang antre verifikasi admin, atau bila pembayaran sebagian/penuh sudah tercatat namun booking belum dipindah ke `CONFIRMED` (komplemen logis 100% terhadap Expiry Job; \*kebijakan *grace hold* menunggu konfirmasi final pemilik). |
| **`PENDING`** *(kedaluwarsa: `holdExpiresAt <= NOW()` & `paymentStatus IN ('UNPAID', 'REJECTED')`)* | **TIDAK** | Tidak | Diabaikan oleh query ketersediaan (*fail-safe live expiry guard*) meskipun Expiry Job belum sempat menyapu barisnya. |
| **`CONFIRMED`** | **YA** (`quantity`) | Tidak | Pembayaran terverifikasi / booking dikonfirmasi; stok dikunci penuh. |
| **`PREPARING`** | **YA** (`quantity`) | Tidak | Barang sedang disiapkan/dipacking untuk serah-terima. |
| **`RENTED`** *(normal & partial return)* | **YA** (`quantity - returnedQuantity - lostQuantity`) | **YA** *(khusus `returnedQuantity` yang sudah masuk `quarantinedStock`)* | Unit masih di tangan penyewa; jika overdue (`NOW() > rentalEnd`), akhir efektif diperluas ke `GREATEST(rentalEnd, NOW())`. |
| **`RETURNED`** *(menunggu inspeksi / issue)* | **TIDAK** *(karena seluruh unit telah dipindah saat return intake)* | **YA** *(seluruh unit fisik kembali berada di `quarantinedStock` hingga inspeksi selesai)* | Barang **belum lolos inspeksi** tetap terikat penuh dan tidak dapat disewa ulang tanpa *double-counting* (PRD §7). |
| **`COMPLETED`** | **TIDAK** | Hanya unit yang dipindah ke `maintenanceStock` | Unit lolos inspeksi dilepas (`INSPECTION_RELEASE`); unit rusak tetap di `maintenanceStock` atau sudah di-write-off dari `rentableStock`. |
| **`CANCELLED`** | **TIDAK** | Tidak | Booking dibatalkan; ikatan stok dilepas dan tercatat di `AuditLog`. |
| **`EXPIRED`** | **TIDAK** | Tidak | Hold habis; dilepas tepat sekali secara idempotent oleh Expiry Job. |

### 2.3 Perbandingan Mekanisme Konkurensi PostgreSQL + Prisma

Untuk mencegah *double booking* (overselling pada stok terakhir oleh 2+ transaksi simultan), berikut perbandingan mendalam tiga pendekatan PostgreSQL:

| Kriteria | Pendekatan A: Row Lock `Product` Terurut (`SELECT ... FOR UPDATE ORDER BY id ASC`) dalam `READ COMMITTED` *(REKOMENDASI UTAMA)* | Pendekatan B: `SERIALIZABLE` Isolation Level (SSI) | Pendekatan C: Unit-Level Exclusion Constraint (`EXCLUDE USING gist`) |
| :--- | :--- | :--- | :--- |
| **Cara Kerja** | Sebelum menghitung ketersediaan & melakukan `INSERT` booking, transaksi mengunci baris induk `Product` untuk semua `productId` di keranjang dengan urutan `ORDER BY id ASC FOR UPDATE`. | Transaksi berjalan di `IsolationLevel.Serializable`; PostgreSQL mendeteksi *rw-dependency cycle* (write skew) dan menggugurkan salah satu transaksi dengan kode `40001`. | Setiap unit fisik memiliki baris sendiri (`ProductUnit` bernomor seri); constraint GiST melarang dua booking overlap pada `product_unit_id` yang sama. |
| **Proteksi Double Booking Quantity-Based** | **Sangat Kuat (Deterministik):** Seluruh transaksi yang memesan SKU sama diserialisasi per-produk; tidak ada *check-then-act race* maupun *phantom insert* pada `booking_items`. | **Kuat**, tetapi bergantung pada deteksi konflik pasca-eksekusi (optimistic abort) yang memerlukan loop retry lebih intensif. | **Sangat Kuat pada level database engine**, namun menuntut model *serialized unit* (setiap barang ber-ID fisik unik). |
| **Proteksi Deadlock Multi-Item Cart** | **Bebas Deadlock secara Matematis:** Karena seluruh `productId` dideduplikasi & diurutkan ascending (`ORDER BY id ASC`), kondisi *circular wait* tidak pernah terbentuk walau Transaksi 1 memesan `[A, B]` dan Transaksi 2 memesan `[B, A]`. | Rentan abort `40001` tinggi saat dua transaksi menyentuh halaman indeks berdekatan (*false-positive SIREAD lock conflicts*). | Tetap membutuhkan pemilihan unit secara atomik (`FOR UPDATE SKIP LOCKED`) untuk mencegah dua transaksi memilih unit fisik yang sama sekaligus. |
| **Performa & Kompatibilitas Serverless Pooler** | **Optimal:** Lock hanya menahan SKU yang dipesan selama beberapa milidetik; 100% kompatibel dengan Prisma Interactive Transaction + PgBouncer transaction pooling. | Overhead retry lebih tinggi di bawah lonjakan trafik pada produk populer; tetap butuh `FOR UPDATE` atau penanganan `40001` agresif. | Memerlukan manajemen aset individual (barcode/serial number per unit) yang melebihi cakupan operasional MVP. |
| **Keputusan Arsitektur** | **DIPILIH UNTUK MVP CAHAYA OUTDOOR** (dikombinasikan dengan bounded retry untuk `40001`/`40P01` sebagai jaring pengaman). | Tidak dipilih sebagai mekanisme utama (terlalu banyak false abort), tetapi handler retry `40001` tetap disediakan. | **Upgrade Path Pasca-MVP:** Direkomendasikan jika bisnis kelak melacak nomor seri individual per unit peralatan. |

### 2.4 Urutan Eksekusi Atomik Transaksi `createBooking` (SQL / Prisma)

Seluruh langkah berikut dijalankan di dalam satu `prisma.$transaction(async (tx) => { ... }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, maxWait: 5000, timeout: 10000 })` yang dibungkus utilitas `withRetry(...)`. **Tidak ada panggilan I/O eksternal (network/storage) di dalam blok ini.**

```mermaid
sequenceDiagram
    participant C1 as Pelanggan A (Checkout)
    participant C2 as Pelanggan B (Checkout)
    participant API as booking.service
    participant PG as PostgreSQL (Product Row Lock)

    par Permintaan Simultan Stok Terakhir (1 unit)
        C1->>API: createBooking(Product X, qty=1, [10,12))
    and
        C2->>API: createBooking(Product X, qty=1, [10,12))
    end

    API->>PG: Tx1: BEGIN (READ COMMITTED)
    API->>PG: Tx2: BEGIN (READ COMMITTED)
    API->>PG: Tx1: SELECT id FROM products WHERE id = X ORDER BY id ASC FOR UPDATE
    PG-->>API: Tx1 memperoleh ROW LOCK pada Product X
    API->>PG: Tx2: SELECT id FROM products WHERE id = X ORDER BY id ASC FOR UPDATE
    Note over PG: Tx2 antre menunggu lock Tx1 dilepas

    API->>PG: Tx1: Hitung SUM(bound_units) overlap [10,12) -> 0 terikat
    API->>PG: Tx1: available = 1 - 0 = 1 >= 1 (LOLOS)
    API->>PG: Tx1: INSERT bookings + booking_items + payments(UNPAID) + audit_logs
    API->>PG: Tx1: COMMIT (Lock Product X dilepas)
    API-->>C1: 201 Created (Kode Booking + Token Akses)

    PG-->>API: Tx2 kini memperoleh ROW LOCK pada Product X (membaca state committed Tx1)
    API->>PG: Tx2: Hitung SUM(bound_units) overlap [10,12) -> 1 terikat
    API->>PG: Tx2: available = 1 - 1 = 0 < 1 (GAGAL)
    API->>PG: Tx2: ROLLBACK (Lock dilepas)
    API-->>C2: 409 Conflict (Stok tidak mencukupi, sisa: 0)
```

#### Langkah Eksekusi Terurut di Dalam Transaksi Atomik

1. **Pra-transaksi (di luar DB lock):**
   - Validasi payload input dengan Zod (tolak field harga/total dari client; pastikan `rentalEnd > rentalStart`; pastikan `items.length > 0`, `quantity >= 1` integer positif).
   - Deduplikasi & gabungkan item dengan `productId` yang sama, lalu urutkan daftar `uniqueProductIds` secara **ascending deterministik** (`sort((a, b) => a.localeCompare(b))`).
   - Hasilkan kandidat `bookingCode` non-guessable dan pasangan `(rawPublicToken, publicAccessTokenHash = sha256(rawPublicToken))` di memori.
2. **Mulai Transaksi DB (`BEGIN` — `READ COMMITTED`) & Set Lock Timeout Lokal:**
   - Jalankan `SET LOCAL lock_timeout = '3000ms'` agar transaksi tidak pernah menggantung tanpa batas bila terjadi anomali lock.
3. **Akuisisi Row-Level Exclusive Lock Terurut pada `Product` (`products`):**
   ```sql
   -- Mengunci seluruh baris produk target secara deterministik (bebas deadlock)
   SELECT id, sku, name, slug, is_active,
          rentable_stock, maintenance_stock, quarantined_stock,
          price_per_period, deposit_amount
   FROM products
   WHERE id = ANY($1::text[])
   ORDER BY id ASC
   FOR UPDATE;
   ```
   - Verifikasi semua `productId` ditemukan dan berstatus aktif (`is_active === true`). Jika tidak, lempar `DomainError('PRODUCT_UNAVAILABLE')` dan rollback.
4. **Baca `StoreSetting` (`store_settings`) & `DeliveryZone` (`delivery_zones`, bila delivery):**
   - Ambil konfigurasi aktif: `rental_duration_mode` (default Opsi A: `CALENDAR_DAY`, configurable ke `PERIOD_24H`), `hold_duration_minutes` (default Opsi A: `1440` / 24 jam), `turnaround_buffer_minutes` (default Opsi A: `0`), `grace_period_minutes`, `deposit_enabled` (default Opsi A: `false`), `allow_partial_payment_confirmation` (default `true`), dan tarif zona aktif (`delivery_fee`, `pickup_fee`, validasi `min_order_amount`).
   - **Fail-Safe Guard Konfigurasi Hold:** Meskipun default Opsi A menetapkan `holdDurationMinutes = 1440`, transaksi tetap memasang guard keamanan: jika nilai di DB tidak valid (`NULL` atau `<= 0` akibat salah konfigurasi), transaksi **WAJIB** digagalkan aman dengan `DomainError('STORE_CONFIG_INCOMPLETE')` dan `ROLLBACK`. Sistem dilarang keras membuat booking `PENDING` dengan `holdExpiresAt = NULL`.
5. **Hitung Ketersediaan Stok Aktual di Dalam Lock:**
   ```sql
   -- Agregasi unit yang sedang terikat pada interval overlap [S, E)
   -- Parameter: $1 = productIds[], $2 = reqStart, $3 = reqEnd, $4 = turnaroundBufferMinutes (default 0)
   SELECT bi.product_id,
          COALESCE(SUM(bi.quantity - bi.returned_quantity - bi.lost_quantity), 0)::int AS bound_qty
   FROM booking_items bi
   INNER JOIN bookings b ON b.id = bi.booking_id
   WHERE bi.product_id = ANY($1::text[])
     AND b.rental_start < $3::timestamptz
     AND (
       (
         CASE
           WHEN b.status = 'RENTED' THEN GREATEST(b.rental_end, NOW())
           ELSE b.rental_end
         END
       ) + ($4::int * INTERVAL '1 minute')
     ) > $2::timestamptz
     AND (
       (b.status = 'PENDING' AND (b.hold_expires_at > NOW() OR b.payment_status IN ('SUBMITTED', 'UNDER_REVIEW', 'PARTIALLY_PAID', 'PAID')))
       OR b.status IN ('CONFIRMED', 'PREPARING', 'RENTED')
     )
   GROUP BY bi.product_id;
   ```
   - Untuk setiap item yang diminta, evaluasi:
     `available = Math.max(0, product.rentableStock - boundQty - product.maintenanceStock - product.quarantinedStock)`
     *(selaras 100% dengan rumus anti double-counting §2.2 dan `schema.draft.prisma`).*
   - Jika ada 1 saja item dengan `requestedQty > available`, kumpulkan seluruh daftar kekurangan stok dan lempar `InsufficientStockError(shortages)` $\rightarrow$ transaksi otomatis `ROLLBACK`.
6. **Kalkulasi Harga & Deposit 100% di Server (`BigInt` Rupiah):**
   - Panggil `pricing.service`: hitung `rentalPeriods` sesuai `rentalDurationMode` (`CALENDAR_DAY` default atau `PERIOD_24H`), per item `lineSubtotal = unitPricePerPeriod * BigInt(rentalPeriods) * BigInt(quantity)`. Untuk deposit: jika `StoreSetting.depositEnabled === true`, `effectiveUnitDeposit = product.depositAmount` (`lineDepositTotal = effectiveUnitDeposit * BigInt(quantity)`); jika `depositEnabled === false` (default Opsi A), `effectiveUnitDeposit = 0n` dan `lineDepositTotal = 0n`. Lalu agregasi `itemsSubtotal`, `deliveryFee`, `pickupFee`, `otherApprovedFees`, `discountAmount` (default `0n` di guest checkout), `rentalTotalAmount`, `depositTotalAmount` terpisah, dan `grandTotalDue = rentalTotalAmount + depositTotalAmount`.
7. **Upsert/Create `Customer` & Insert `Booking` + `BookingItem` Snapshot + `Payment` Awal:**
   - Simpan `Booking` dengan `bookingCode`, `publicAccessTokenHash` (HANYA hash SHA-256), `publicAccessTokenExpiresAt`, `status = 'PENDING'`, `paymentStatus = 'UNPAID'`, `returnStatus = 'NOT_STARTED'`, `rentalDurationModeSnapshot`, `rentalPeriods`, `holdExpiresAt = NOW() + holdDurationMinutes`, snapshot kontak pelanggan (`customerNameSnapshot`, `customerWhatsappSnapshot`, `customerEmailSnapshot`), `deliveryZoneNameSnapshot`, serta seluruh snapshot nominal `BigInt`.
   - Simpan seluruh `BookingItem` dengan `productSkuSnapshot`, `productNameSnapshot`, `unitPricePerPeriod`, `unitDepositAmount`, `quantity`, `lineSubtotal`, `lineDepositTotal`.
   - Buat record **`Payment` awal** secara atomik di transaksi yang sama (`paymentCode` unik, `bookingId = booking.id`, `purpose = 'RENTAL_AND_DEPOSIT'`, `method = 'BANK_TRANSFER_MANUAL'`, `status = 'UNPAID'`, `expectedAmount = grandTotalDue`) sesuai state machine `02-data-model-and-state-machines.md` §5.2 dan FK non-nullable `PaymentProof.paymentId` agar pelanggan dapat langsung mengunggah bukti transfer pada `/booking/[kode]`.
8. **Catat `AuditLog` (Atomik di Transaksi yang Sama):**
   - Tulis baris ke `audit_logs`: `actorType = 'CUSTOMER'`, `actorRole = 'GUEST'`, `entityType = 'Booking'`, `entityId = booking.id`, `action = 'BOOKING_CREATED'`, `afterData` berisi ringkasan non-sensitif (`bookingCode`, `status`, `rentalStart`, `rentalEnd`, `rentalTotalAmount`, `depositTotalAmount`), `ipHash`, `requestId`.
9. **`COMMIT` & Kembalikan Hasil:**
   - Setelah commit sukses, kembalikan `bookingCode`, `rawPublicToken` (hanya sekali di respons pembuatan booking agar pelanggan diarahkan ke `/booking/[kode]?token=...`), ringkasan biaya, dan tautan WhatsApp dari `whatsapp.helper`.

### 2.5 Strategi Bounded Retry & Error Handling Ramah Pengguna

Meskipun urutan lock `ORDER BY id ASC` mencegah deadlock antar checkout, PostgreSQL tetap dapat mengembalikan error konkurensi sementara akibat interaksi dengan operasi admin atau timeout lock.

- **Kode Error yang Memicu Retry:**
  - PostgreSQL `40001` (`serialization_failure`) / Prisma `P2034` (*Transaction failed due to a write conflict or a deadlock*).
  - PostgreSQL `40P01` (`deadlock_detected`).
  - PostgreSQL `55P03` (`lock_not_available` akibat `lock_timeout`).
  - Khusus tabrakan kode booking unik sangat langka (`P2002` pada constraint `bookings.booking_code`): regenerasi `bookingCode` dan ulangi dalam batas retry yang sama.
- **Kode Error yang TIDAK Boleh di-Retry:**
  - Error validasi Zod (`400`), `INSUFFICIENT_STOCK` (`409`), `PRODUCT_INACTIVE` (`422`), `BELOW_MINIMUM_ORDER` (`422`), `STORE_CONFIG_INCOMPLETE` (`503`), `UNAUTHORIZED`/`FORBIDDEN` (`401`/`403`).
- **Kebijakan Bounded Retry (`src/lib/retry.ts`):**
  - `MAX_RETRIES = 3` (maksimal 4 kali eksekusi total).
  - Exponential backoff dengan **Full Jitter**: `delayMs = Math.floor(Math.random() * Math.min(400, 50 * 2 ** attempt))` (rentang kasar 0–50 ms, 0–100 ms, 0–200 ms) untuk mencegah *thundering herd*.
  - Setiap retry dicatat pada structured log level `warn` beserta `attempt`, `pgCode`, dan `requestId` (tanpa PII).
- **Pemetaan Respons Ramah Pengguna (Bahasa Indonesia):**

| Kondisi Error | HTTP Status | Kode Internal | Pesan untuk Pengguna (UI) |
| :--- | :---: | :--- | :--- |
| Stok kalah cepat saat transaksi | `409 Conflict` | `INSUFFICIENT_STOCK` | *"Maaf, stok untuk [Nama Produk] pada tanggal yang dipilih baru saja berkurang (tersisa [N] unit). Silakan sesuaikan jumlah atau ubah tanggal sewa."* + data sisa stok per item |
| Retry habis akibat contention / lock timeout | `503 Service Unavailable` | `CONCURRENCY_BUSY` | *"Permintaan pada perlengkapan ini sedang tinggi. Mohon tunggu beberapa detik lalu coba kirim ulang pesanan Anda."* |
| Tanggal tidak valid (`end <= start` atau di masa lalu) | `400 Bad Request` | `INVALID_DATE_RANGE` | *"Tanggal dan waktu pengembalian harus lebih akhir dari waktu pengambilan."* |
| Minimum order delivery tidak terpenuhi | `422 Unprocessable Entity` | `BELOW_MINIMUM_ORDER` | *"Total sewa belum memenuhi minimum order untuk zona pengantaran yang dipilih. Silakan tambah item atau pilih ambil di toko."* |
| Konfigurasi operasional toko belum lengkap (`holdDurationMinutes = NULL`) | `503 Service Unavailable` | `STORE_CONFIG_INCOMPLETE` | *"Pemesanan online sedang dalam persiapan konfigurasi toko. Silakan hubungi admin melalui kontak yang tersedia."* |

### 2.6 Desain Idempotent Expiry Job (Pelepasan Hold `PENDING`)

Booking berstatus `PENDING` memiliki masa hold terbatas (`holdExpiresAt` berdasarkan `StoreSetting.holdDurationMinutes`, default Opsi A = **`1440` menit / 24 jam**, tetap configurable di `/admin/pengaturan`).

#### Mekanisme Eksekusi & Keamanan Endpoint
- **Endpoint:** `POST /api/cron/expire-bookings`
- **Pemicu:** Vercel Cron Jobs atau scheduler eksternal (misalnya tiap 5 atau 10 menit, dapat dikonfigurasi).
- **Autentikasi:** Wajib mengirim header `Authorization: Bearer <CRON_SECRET>` yang diverifikasi dengan `crypto.timingSafeEqual`. Request tanpa token valid langsung ditolak dengan `401 Unauthorized` tanpa membocorkan detail.

#### Jaminan Idempotensi & Anti-Race Condition
1. **Batch Selection dengan `FOR UPDATE SKIP LOCKED`:**
   Bila dua worker cron berjalan bersamaan, `SKIP LOCKED` memastikan tiap worker mengambil subset booking berbeda tanpa saling menunggu atau memproses baris yang sama:
   ```sql
   SELECT id, booking_code
   FROM bookings
   WHERE status = 'PENDING'
     AND payment_status IN ('UNPAID', 'REJECTED')
     AND hold_expires_at <= NOW()
   ORDER BY hold_expires_at ASC
   LIMIT 50
   FOR UPDATE SKIP LOCKED;
   ```
2. **Perlindungan Terhadap Pelanggan yang Baru Saja Mengunggah Bukti / Admin Baru Mengonfirmasi:**
   - **Aturan Default Aman (Terkonfigurasi di `StoreSetting` untuk konfirmasi pemilik):** Booking `PENDING` yang sudah memiliki `paymentStatus IN ('SUBMITTED', 'UNDER_REVIEW', 'PARTIALLY_PAID', 'PAID')` **TIDAK** di-expire otomatis oleh cron karena pelanggan sudah menyerahkan bukti dan kini tanggung jawab verifikasi ada pada admin.
   - **Conditional Atomic Update Guard:** Di dalam transaksi yang sama untuk setiap kandidat (atau batch), jalankan pembaruan bersyarat:
     ```sql
     UPDATE bookings
     SET status = 'EXPIRED',
         expired_at = NOW(),
         updated_at = NOW()
     WHERE id = $1
       AND status = 'PENDING'
       AND payment_status IN ('UNPAID', 'REJECTED')
       AND hold_expires_at <= NOW()
     RETURNING id, booking_code;
     ```
   - Jika `RETURNING` kosong (karena pada milidetik yang sama pelanggan baru mengunggah bukti atau admin baru menekan Approve), **lewati tanpa error** dan **JANGAN** menulis `AuditLog` `BOOKING_EXPIRED`.
   - Jika `RETURNING` mengembalikan baris, tulis `AuditLog` (`actorType = 'SYSTEM'`, `actorRole = 'EXPIRY_CRON'`, `entityType = 'Booking'`, `entityId = booking.id`, `action = 'BOOKING_EXPIRED'`, `beforeData: { status: 'PENDING' }`, `afterData: { status: 'EXPIRED' }`) dalam transaksi yang sama. Dengan demikian, pemanggilan cron berulang kali (2x, 10x, paralel) **dijamin menghasilkan tepat 1 transisi status dan tepat 1 catatan audit** per booking kedaluwarsa.
3. **Sinkronisasi dengan Upload Bukti & Approve Admin:**
   - Baik `paymentService.submitPaymentProof` maupun `paymentService.reviewPaymentApprove` juga mengunci baris `Booking` (`SELECT ... FOR UPDATE`) sebelum mengubah status. Jika booking sudah `EXPIRED`, `submitPaymentProof` menolak unggahan secara bersih (`BOOKING_EXPIRED`) sehingga tidak pernah muncul state rusak (`status = EXPIRED` sekaligus `paymentStatus = PAID`).
4. **Fail-Safe Live Expiry Guard:**
   - Bahkan jika cron terlambat berjalan beberapa menit, rumus ketersediaan (§2.2) sudah mengecualikan `PENDING` yang `holdExpiresAt <= NOW()` dan `paymentStatus IN ('UNPAID', 'REJECTED')`, sehingga stok tidak terjebak (*ghost hold*).

### 2.7 Spesifikasi Tes Konkurensi Integrasi

Tes konkurensi **wajib** dijalankan terhadap database PostgreSQL nyata (Docker/test DB terpisah), **bukan** mock Prisma, karena hanya engine PostgreSQL yang menegakkan locking dan isolasi transaksi.

| ID Tes | Skenario Konkurensi | Setup Data Uji Sintetis | Eksekusi | Assertion Wajib |
| :--- | :--- | :--- | :--- | :--- |
| **CONC-01** | **Last-Unit Simultaneous Booking (2 & 10 klien)** | Produk A (`rentableStock = 1`), interval sama `[T0, T0+48h)` | Jalankan 2 (dan uji beban 10) `bookingService.createBooking` serentak via `Promise.allSettled` | Tepat **1** `fulfilled`, sisanya `rejected` dengan `INSUFFICIENT_STOCK`; total `SUM(quantity)` booking aktif di DB = `1`. |
| **CONC-02** | **Partial-Stock Contention** | Produk A (`rentableStock = 3`), dua klien masing-masing memesan qty `2` pada interval overlap | 2 `createBooking` serentak via `Promise.allSettled` | Tepat **1** sukses (qty `2`), tepat **1** gagal dengan info sisa tersedia = `1`; tidak ada overselling (`total <= 3`). |
| **CONC-03** | **Multi-Item Reverse-Order Deadlock Test** | Produk A (`rentableStock = 10`) & Produk B (`rentableStock = 10`) | 20 pasangan paralel: Tx1 memesan `[A, B]`, Tx2 memesan `[B, A]` pada interval sama | **0** error deadlock (`40P01`) yang lolos ke pemanggil; seluruh transaksi konsisten dengan batas stok. |
| **CONC-04** | **Adjacent Interval Non-Overlap** | Produk A (`rentableStock = 1`), buffer = `0` | Tx1 `[10, 12)` dan Tx2 `[12, 14)` dijalankan serentak | **Keduanya sukses** (`2 fulfilled`). |
| **CONC-05** | **Idempotent Parallel Expiry Workers** | 5 booking `PENDING` (`UNPAID`) lewat `holdExpiresAt` + 1 booking `PENDING` (`SUBMITTED`) lewat `holdExpiresAt` | Jalankan 3 pemanggilan `expirePendingBookings()` secara serentak | Tepat **5** booking berubah ke `EXPIRED`, tepat **5** entri `AuditLog` (`BOOKING_EXPIRED`), dan 1 booking `SUBMITTED` tetap `PENDING`. |
| **CONC-06** | **Expiry Job vs Payment Upload / Admin Approve Race** | 1 booking `PENDING` tepat pada batas `holdExpiresAt` | Jalankan `expirePendingBookings()` dan `submitPaymentProof()` / `reviewPaymentApprove()` serentak | Tepat 1 menang secara atomik; tidak pernah terbentuk kombinasi inkonsisten (`EXPIRED` + `PAID` atau `EXPIRED` + `SUBMITTED`). |

---

## 3. Security Boundaries, Upload Hardening & Threat Model

### 3.1 Batas Kepercayaan (Trust Boundaries) & Threat Model

```mermaid
flowchart LR
    Untrusted["Zona Tidak Dipercaya (Browser Pengunjung & Pelanggan)"] -->|"HTTPS + Rate Limit + Zod"| PublicGW["Public Boundary (Storefront & /api/bookings)"]
    PublicGW -->|"Token SHA-256 + Magic Bytes"| Core["Trusted Server Core (Domain Services + BigInt Pricing)"]
    AdminClient["Browser Admin / Staff"] -->|"HTTPS + Auth.js Session + RBAC Check"| AdminGW["Admin Boundary (/admin & Server Actions)"]
    AdminGW --> Core
    CronSys["Scheduler Eksternal"] -->|"Bearer CRON_SECRET (timingSafeEqual)"| CronGW["Cron Boundary (/api/cron/*)"]
    CronGW --> Core
    Core --> DB["PostgreSQL Private"]
    Core --> PrivStore["Private Object Storage (Bukti Transfer)"]
```

| Ancaman (STRIDE) | Vektor Serangan | Mitigasi Wajib di Cahaya Outdoor |
| :--- | :--- | :--- |
| **Tampering (Harga/Stok/Ongkir)** | Pelanggan memodifikasi payload checkout di DevTools (ubah harga jadi `0` atau ongkir jadi negatif) | Zod `.strict()` menolak field harga; server selalu baca harga/deposit/ongkir dari PostgreSQL, hitung ulang pakai `BigInt`, dan simpan snapshot ke `BookingItem`. |
| **Information Disclosure / IDOR** | Penyerang menebak URL `/booking/1001` untuk mencuri data penyewa lain | Kode booking acak non-guessable + cryptographic access token 256-bit (disimpan SHA-256 hash di DB); respons `404` generik; `Referrer-Policy: no-referrer`; `noindex`; minimasi/masking PII. |
| **Spoofing / Fake Payment** | Pelanggan mengunggah file palsu / gambar editan dan berharap booking otomatis lunas | Upload bukti **tidak pernah** mengubah status ke `PAID` atau `CONFIRMED`; hanya `SUBMITTED`/`UNDER_REVIEW` menunggu verifikasi manual Admin. |
| **Malicious File Upload (XSS/RCE/DoS)** | Unggah file `.svg` berisi `<script>`, polyglot PHP/HTML dengan header `Content-Type: image/jpeg` palsu, atau file raksasa 500 MB | Allowlist ekstensi & MIME, verifikasi **magic-bytes** di server, batas ukuran 5 MB, nama file acak UUID, stripping EXIF/re-encode gambar, private object storage (bukan disk lokal), `X-Content-Type-Options: nosniff`. |
| **Elevation of Privilege** | Staff memanggil langsung URL/Server Action admin untuk mengubah rekening bank atau menghapus user | Defense-in-depth: cek `requireRole`/`requirePermission` + status aktif user di DB pada **setiap** Server Component, Server Action, dan Route Handler (tidak mengandalkan middleware saja). |
| **Denial of Service / Abuse** | Bot melakukan spam checkout untuk mengunci semua stok (*inventory hoarding*) atau brute-force login admin | Rate limiting ketat per-IP & per-route (checkout, availability, lookup booking, upload bukti, login), hold expiry otomatis, dan validasi payload. |
| **Secret / PII Leakage** | Kebocoran `DATABASE_URL` atau `publicAccessToken` di log server / bundle client | Validasi env ketat (non-`NEXT_PUBLIC_`), redaction otomatis di structured logger, pesan error generik ke client. |

### 3.2 Autentikasi Auth.js & Otorisasi RBAC Server-Side (Defense-in-Depth)

1. **Cakupan Autentikasi:**
   - Auth.js digunakan untuk akun operasional internal (`ADMIN` dan `STAFF`). Pelanggan tetap dapat melakukan *guest checkout* pada MVP (PRD §3.1).
   - Cookie sesi wajib memiliki atribut `HttpOnly`, `Secure` (production), dan `SameSite=Lax`.
   - Password (bila menggunakan credentials provider) di-hash menggunakan **Argon2id** atau **bcrypt (cost $\ge 12$)**; dilarang menyimpan plaintext atau hash cepat (MD5/SHA).
2. **Defense-in-Depth (Tidak Bergantung Middleware Saja):**
   - `middleware.ts` hanya bertugas untuk redirect UX (mengalihkan pengguna tanpa cookie sesi ke `/admin/login`) dan injeksi header keamanan dasar.
   - **SETIAP** Server Component admin, Server Action admin, dan Route Handler `/api/admin/**` **WAJIB** memanggil helper otorisasi `requireRole(...)` atau `requirePermission(...)` di `src/lib/rbac.ts` yang:
     1. Memverifikasi sesi Auth.js secara kriptografis di server.
     2. Memastikan pengguna masih berstatus aktif (`isActive === true`) dan membaca role terkini dari PostgreSQL (sehingga pencabutan akses atau demosi berlaku seketika).
     3. Mengembalikan `401 Unauthorized` (belum login) atau `403 Forbidden` (role tidak berhak) serta mencatat upaya akses tidak sah di security log.
3. **Matriks Izin RBAC Default (Principle of Least Privilege):**

| Modul / Operasi | Pengunjung (Anon) | Pelanggan (Token Booking Valid) | `STAFF` | `ADMIN` |
| :--- | :---: | :---: | :---: | :---: |
| Baca katalog, produk, cek availability | Ya | Ya | Ya | Ya |
| Buat booking baru (guest checkout) | Ya (Rate Limited) | Ya | Ya | Ya |
| Lihat ringkasan `/booking/[kode]` & unggah bukti | Tidak | Ya (hanya miliknya) | Ya (via admin) | Ya |
| Lihat daftar/detail booking & kalender admin | Tidak | Tidak | Ya | Ya |
| Catat serah-terima (`Handover`) & pengembalian (`ReturnRecord`) | Tidak | Tidak | Ya | Ya |
| Kelola inspeksi & karantina pengembalian | Tidak | Tidak | Ya | Ya |
| Lihat bukti transfer pembayaran (via signed access) | Tidak | Tidak *(hanya status)* | Opsional* | Ya |
| **Verifikasi Pembayaran (`Approve` / `Reject` / `Refund`)** | Tidak | Tidak | Tidak* | **Ya** |
| **CRUD Produk, Kategori, Harga, Deposit, Stok Manual** | Tidak | Tidak | Tidak* | **Ya** |
| **Kelola Delivery Zones & Tarif Ongkir** | Tidak | Tidak | Tidak | **Ya** |
| **Kelola Pengaturan Toko (Rekening, WA, Kebijakan, Hold)** | Tidak | Tidak | Tidak | **Ya** |
| **Kelola Pengguna Admin/Staff & Lihat Laporan Keuangan/Audit** | Tidak | Tidak | Tidak | **Ya** |

> *Keputusan Pemilik Opsi A (BQ-08):* Matriks RBAC konservatif di atas telah **disetujui** sebagai baseline (`ADMIN` untuk verifikasi bayar/override/katalog/tarif/pengaturan/pengguna/laporan keuangan; `STAFF` untuk operasional booking harian, handover, dan return). Penyesuaian granuler atas izin bertanda `*` tetap dapat dikonfigurasi bila diperlukan sebelum go-live.

### 3.3 Keamanan Tautan Publik `/booking/[kode]`

1. **Format Kode Booking Non-Guessable:**
   - Format: `CO-YYYYMMDD-XXXXXXXX` di mana `XXXXXXXX` adalah 8 karakter acak **Crockford Base32** (tanpa huruf ambigu `I, L, O, U`) yang dihasilkan dari `crypto.randomBytes` (40-bit entropi per hari).
   - Menjamin kode mudah dibaca/disebutkan lewat WhatsApp, sekaligus tidak bisa ditebak berurutan seperti `CO-0001`.
2. **Cryptographic Access Token (Hashed at Rest):**
   - Setiap booking menghasilkan token akses 32 byte acak (`crypto.randomBytes(32).toString('base64url')`, 256-bit entropi).
   - Database **HANYA menyimpan hash SHA-256** (`publicAccessTokenHash`) + batas waktu berlaku token (`publicAccessTokenExpiresAt`, mis. aktif hingga $N$ hari pasca booking selesai/batal/kedaluwarsa — `[KONFIGURASI]`).
   - Saat pelanggan mengakses `/booking/[kode]?token=<rawToken>` (atau melalui cookie sesi booking HttpOnly yang di-set pada kunjungan pertama valid agar token tidak perlu terus-menerus menempel di URL address bar), server menghitung `sha256(incomingToken)` dan membandingkannya dengan `publicAccessTokenHash` menggunakan **`crypto.timingSafeEqual`**.
3. **Pencegahan IDOR, Enumerasi & Kebocoran Referrer:**
   - Jika kode booking tidak ditemukan **ATAU** token tidak ada/tidak cocok/kedaluwarsa, kembalikan respons identik **`404 Not Found`** dengan pesan generik (*"Pesanan tidak ditemukan atau tautan akses sudah tidak berlaku"*).
   - Set header respons khusus rute `/booking/[kode]`:
     - `Referrer-Policy: no-referrer` (mencegah `?token=...` terbawa ke header `Referer` saat klik link eksternal seperti WhatsApp).
     - `X-Robots-Tag: noindex, nofollow, noarchive` (mencegah indeksasi mesin pencari).
     - `Cache-Control: private, no-store, max-age=0`.
4. **Minimasi Data yang Ditampilkan:**
   - Hanya tampilkan data esensial: kode booking, status booking/pembayaran/pengembalian, daftar item & rentang sewa (`Asia/Jakarta`), rincian biaya sewa + deposit terpisah, instruksi transfer (rekening dari konfigurasi), status review bukti bayar (tanpa URL publik langsung ke file bukti), dan tombol CTA WhatsApp.
   - Data sensitif penyewa ditampilkan minimal/di-mask (mis. nama depan/inisial dan 4 digit terakhir nomor WhatsApp) untuk memperkecil dampak bila tautan diteruskan ke orang lain.

### 3.4 Anti-Tampering Harga, Stok, Diskon & Deposit

- **Validasi Input Boundary (Zod):** Schema checkout hanya menerima identitas produk (`productId`), jumlah (`quantity` integer `1..maxPerOrder`), `rentalStart`, `rentalEnd`, `fulfillmentType`, `deliveryZoneId`, dan data kontak pelanggan. Seluruh field harga/subtotal/total/deposit yang disisipkan penyerang diabaikan/ditolak (`.strict()`).
- **Rekalkulasi Server 100% `BigInt`:** Server selalu menarik `Product.pricePerPeriod`, `Product.depositAmount`, serta `DeliveryZone.deliveryFee` & `pickupFee` terbaru dari PostgreSQL dalam transaksi yang sama dengan lock stok, lalu menghitung seluruh nominal memakai tipe `BigInt` Rupiah.
- **Snapshot Historis:** Nilai hasil kalkulasi disalin ke `BookingItem` (`productSkuSnapshot`, `productNameSnapshot`, `unitPricePerPeriod`, `unitDepositAmount`, `lineSubtotal`, `lineDepositTotal`) dan `Booking` (`itemsSubtotal`, `deliveryFee`, `pickupFee`, `otherApprovedFees`, `discountAmount`, `rentalTotalAmount`, `depositTotalAmount`, `grandTotalDue`) sehingga pembaruan katalog di masa depan tidak pernah mengubah nilai kontrak transaksi lama.
- **Pemisahan Deposit vs Revenue (Opsional Sesuai Opsi A):** Sesuai keputusan BQ-04, deposit bersifat opsional (`StoreSetting.depositEnabled` default `false`, `Product.depositAmount` default `0n`). Apabila diaktifkan (`depositEnabled = true`) dan nominal `> 0n`, deposit tetap disimpan di kolom terpisah (`depositTotalAmount`, `depositDeductedAmount`, `depositRefundedAmount`), ditampilkan terpisah pada ringkasan checkout & invoice, dan **tidak pernah dijumlahkan ke metrik pendapatan sewa (`rentalTotalAmount`)** pada dashboard maupun laporan admin.

### 3.5 Upload Hardening Bukti Transfer (OWASP File Upload Cheat Sheet)

Implementasi `POST /api/bookings/[code]/payment-proof` wajib menerapkan seluruh kontrol berlapis berikut sebelum satu byte pun masuk ke object storage:

1. **Verifikasi Otorisasi & State Booking Terlebih Dahulu:** Cek rate limit, validasi `code` + `publicAccessTokenHash` (`timingSafeEqual`), pastikan status booking masih `PENDING` (atau `CONFIRMED` bila pelunasan `PARTIALLY_PAID`), belum `EXPIRED`/`CANCELLED`, dan jumlah unggahan belum melebihi batas per booking (mis. maks 5 file).
2. **Batas Ukuran File Keras:** Maksimal **`5 MB`** (5.242.880 byte) ditegakkan di konfigurasi request/handler sebelum buffer penuh diproses.
3. **Allowlist Ekstensi & MIME Ketat:**
   - Default utama: gambar `.jpg`, `.jpeg`, `.png`, `.webp` (`image/jpeg`, `image/png`, `image/webp`).
   - Opsional (jika disetujui pemilik untuk resi e-banking): `.pdf` (`application/pdf`).
   - **Daftar Tolak Mutlak:** `.svg` (vektor XSS), `.html`, `.htm`, `.js`, `.mjs`, `.php`, `.exe`, `.sh`, `.zip`, file dengan *double extension* berbahaya atau null byte (`\0`).
4. **Validasi Magic-Bytes Signature di Server:**
   - Server membaca header byte aktual dari `ArrayBuffer`/`Buffer` — **tidak pernah mempercayai `file.type` (`Content-Type`) atau ekstensi dari browser**:
     - JPEG: `FF D8 FF`
     - PNG: `89 50 4E 47 0D 0A 1A 0A`
     - WebP: `52 49 46 46` (bytes 0–3 `RIFF`) + `57 45 42 50` (bytes 8–11 `WEBP`)
     - PDF *(hanya jika diaktifkan)*: `25 50 44 46 2D` (`%PDF-`)
   - Ekstensi penyimpanan ditentukan dari hasil deteksi magic-bytes server, bukan dari nama file kiriman pengguna.
5. **Sanitasi / Re-Encode Gambar & Strip Metadata:**
   - Untuk file gambar, lakukan verifikasi dekode dimensi aman (anti *decompression bomb*, mis. maks `6000x6000` px) dan hapus metadata EXIF/GPS (melalui Sharp atau transformasi ingestion storage) agar data lokasi pribadi pelanggan tidak tersimpan.
6. **Penamaan File Acak (UUID) & Metadata Terverifikasi:**
   - Simpan pada object key acak: `private/payment-proofs/<bookingId>/<crypto.randomUUID()>.<verifiedExt>` dan simpan di tabel `payment_proofs` pada kolom `storageKey`, `randomizedFileName`, `validatedMimeType`, `validatedExtension`, `fileSizeBytes`, serta `sha256Checksum`. Nama file asli dari perangkat pelanggan tidak pernah dipakai sebagai path atau URL.
7. **Private Storage & Akses Admin Terotorisasi:**
   - File diunggah ke storage privat/authenticated (bukan URL publik permanen).
   - Admin melihat bukti melalui `GET /api/admin/payment-proofs/[id]` yang memverifikasi sesi + RBAC lalu mengeluarkan **signed URL berumur pendek** (TTL `60–300 detik`) atau stream biner dengan header `X-Content-Type-Options: nosniff` dan `Cache-Control: private, no-store`.
8. **Aturan Bisnis Mutlak — Tidak Pernah Auto-`PAID`:**
   - Unggahan yang lolos seluruh validasi teknis hanya membuat baris `PaymentProof` dengan `reviewStatus = 'PENDING_REVIEW'` dan mengubah `Payment.status` serta `Booking.paymentStatus` menjadi `SUBMITTED` (atau `UNDER_REVIEW`), lalu mencatat `AuditLog`. Status `PAID` dan `CONFIRMED` **hanya** dapat ditetapkan melalui aksi verifikasi manual oleh Admin.

### 3.6 Rate Limiting, Secrets, Logging Aman, Privasi & HTTP Security Headers

#### A. Rate Limiting Endpoint Publik & Sensitif
Gunakan *sliding-window rate limiter* berbasis Redis serverless (misalnya Upstash Redis atau Redis-compatible store; fallback in-memory hanya untuk development lokal) agar konsisten di seluruh instance serverless:

| Endpoint / Operasi | Kunci Pembatasan | Batas Rekomendasi Awal *(Terkonfigurasi)* | Respons Saat Terlampaui |
| :--- | :--- | :--- | :--- |
| `GET /api/availability` | IP | 60 request / 1 menit | `429 Too Many Requests` + `Retry-After` |
| `POST /api/bookings` / Checkout Action | IP | 10 request / 10 menit | `429 Too Many Requests` |
| `GET /api/bookings/[code]` | IP + kode | 30 request / 5 menit | `429 Too Many Requests` |
| `POST /api/bookings/[code]/payment-proof` | IP & per `bookingId` | 5 request / 15 menit | `429 Too Many Requests` |
| Login Admin (`/api/auth/**`) | IP + email (normalized) | 5 percobaan gagal / 15 menit | `429 Too Many Requests` + audit peringatan |

#### B. Pengelolaan Secrets & Environment Variables
- Seluruh variabel rahasia divalidasi saat startup aplikasi menggunakan Zod (`src/lib/env.ts`).
- Daftar environment variables yang dibutuhkan (disediakan di `.env.example` **tanpa nilai asli**):
  - **Server-only (DILARANG memakai prefix `NEXT_PUBLIC_`):** `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `STORAGE_PROVIDER`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (atau `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`), `CRON_SECRET`, `RATE_LIMIT_REDIS_URL`, `RATE_LIMIT_REDIS_TOKEN`, `SENTRY_DSN` *(opsional)*.
  - **Public non-secret:** `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SITE_NAME`.
- Tidak ada secret yang di-commit ke Git atau dikirim ke props Client Components.

#### C. Safe Logging & Error Handling
- Gunakan structured JSON logger (`src/lib/logger.ts`) dengan daftar **redaction otomatis** untuk key: `password`, `passwordHash`, `token`, `rawToken`, `publicAccessToken`, `authorization`, `cookie`, `secret`, `whatsappNumber`, `phone`, `address`, `bankAccountNumber`.
- Stack trace, raw query SQL, dan detail skema Prisma hanya dicatat di log server / error monitoring privat, tidak pernah dikembalikan ke browser pelanggan.

#### D. Privasi & Retensi Data (PRD §10)
- **Minimasi Data:** Kumpulkan hanya data esensial transaksi (nama, nomor WhatsApp, email opsional, alamat hanya wajib bila memilih layanan pengantaran). Sesuai keputusan Opsi A (BQ-09), verifikasi identitas saat serah-terima dilakukan dengan mengecek KTP/SIM fisik di tempat dan mencatat boolean `Handover.identityVerified` **tanpa menyimpan foto/scan KTP** di database maupun object storage.
- **Transparansi:** Sediakan halaman `/kebijakan-privasi` yang menjelaskan tujuan pemrosesan data, penyimpanan bukti transfer, dan kontak permintaan penghapusan data.
- **Retensi Data:** Tetapkan jadwal retensi/pembersihan bukti transfer dan anonimisasi PII booking lama sesuai kewajiban pembukuan bisnis (`[KONFIGURASI — MENUNGGU KONFIRMASI PEMILIK]`, misalnya penghapusan file bukti transfer setelah X bulan/tahun pasca transaksi selesai).

#### E. Proteksi CSRF, XSS & Security Headers
- **CSRF:** Server Actions menggunakan verifikasi bawaan Next.js (`Origin` vs `Host`); Route Handlers mutasi non-cron memeriksa `Origin`/`Sec-Fetch-Site` atau membutuhkan token akses booking / sesi Auth.js yang sah.
- **XSS:** Mengandalkan auto-escaping React, melarang `dangerouslySetInnerHTML` untuk seluruh konten dinamis/input user, dan sanitasi ketat pada JSON-LD structured data (`JSON.stringify` dengan escape `<`).
- **HTTP Security Headers (dikonfigurasi di `next.config` / middleware):**
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin` *(di-override menjadi `no-referrer` pada `/booking/[kode]`)*
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Content-Security-Policy`: membatasi `default-src 'self'`, mengizinkan domain gambar object storage resmi pada `img-src`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`.

---

## 4. Ringkasan Kesiapan UI/UX (Handoff Fase 3) & Acceptance Criteria

### 4.1 Checklist Design Tokens & Constraints — Modern Outdoor Premium

Sebagai jembatan langsung menuju **Fase 3 (Design)**, seluruh antarmuka publik dan dashboard admin wajib mematuhi spesifikasi berikut (PRD §10–12 & Master Prompt):

#### A. Palet Warna & Kontras
| Token | Nilai Hex | Peran Utama | Catatan Kontras & Aksesibilitas |
| :--- | :--- | :--- | :--- |
| `--color-forest-green` | `#173D32` | Warna primer brand, tombol CTA utama, navigasi | Kontras tinggi dengan teks `#FFFFFF` dan `#F5F2E9` (lolos WCAG AAA) |
| `--color-deep-green` | `#102A24` | Hero overlay, footer, permukaan gelap | Gunakan teks `#FFFFFF` atau `#F5F2E9` |
| `--color-moss-green` | `#6C8766` | Aksen natural, badge status positif/tersedia, elemen sekunder | Untuk teks di atas `#F5F2E9`/`#FFFFFF`, gunakan shade lebih gelap bila teks ukuran kecil agar tetap $\ge 4.5:1$ |
| `--color-warm-cream` | `#F5F2E9` | Latar utama halaman & section editorial | Padukan dengan teks `--color-charcoal` (`#252A27`) |
| `--color-sand-beige` | `#D9C9A8` | Aksen hangat, surface sekunder, border lembut | Gunakan teks gelap `--color-charcoal` / `--color-deep-green` |
| `--color-charcoal` | `#252A27` | Teks utama (body & heading terang) | Kontras sangat tinggi pada `#FFFFFF` dan `#F5F2E9` |
| `--color-white` | `#FFFFFF` | Card, modal, input form, area konten utama | Beri border halus / elevasi lembut agar tidak tampak flat |

*(Warna semantik tambahan untuk state `error`, `warning`, dan `info` diturunkan dengan nada earthy/muted yang harmonis dan wajib lolos kontras minimal WCAG AA 4.5:1 untuk teks normal serta 3:1 untuk komponen UI.)*

#### B. Tipografi, Komposisi, Performa & Aksesibilitas
- **Tipografi:** `Plus Jakarta Sans` atau `Outfit` untuk heading (hierarki tegas, editorial), dan `Inter` untuk body & angka tabular (`tabular-nums` wajib untuk seluruh tampilan harga Rupiah, deposit, dan stok agar kolom sejajar rapi). Dimuat melalui `next/font/google` dengan `display: 'swap'`.
- **Mobile-First & Responsive:** Dirancang mulai dari lebar layar ponsel `360px–390px` (tanpa horizontal overflow), meningkat progresif ke tablet (`768px`) dan desktop (`1280px+`). Target sentuh (*touch target*) tombol/input minimal `44x44px`.
- **Target Core Web Vitals (p75 field data):**
  - `LCP <= 2,5 detik` (prioritaskan gambar hero dengan `priority` & dimensi eksplisit).
  - `INP <= 200 ms` (minimalkan JavaScript Client Components & blokir main thread).
  - `CLS <= 0,1` (aspect-ratio eksplisit pada semua gambar produk & skeleton yang seukuran konten).
- **Komponen & UI States Wajib:** Setiap komponen interaktif harus memiliki state lengkap: `default`, `hover`, `focus-visible` (ring kontras jelas), `disabled`, `loading` (skeleton/spinner), `empty`, `error`, dan `success`.
- **Aksesibilitas (WCAG 2.1 AA):** Semantic HTML (`header`, `nav`, `main`, `section`, `footer`), `<label>` terikat untuk semua input, navigasi keyboard penuh (termasuk date picker & modal), teks `alt` deskriptif, dan pengumuman error/status via `role="alert"` / `aria-live="polite"`.
- **Disiplin Aset Placeholder & Anti-Fabrication:** Dilarang keras menampilkan foto stok sebagai klaim produk asli atau lokasi fisik Cahaya Outdoor. Seluruh foto sementara wajib ditandai `ProductImage.isPlaceholder = true` di database, dan seluruh teks destinasi sekitar, testimoni, harga, rekening, nomor WA, serta alamat wajib ditandai jelas sebagai **`[PLACEHOLDER — MENUNGGU ASET/KONFIRMASI PEMILIK]`** hingga disahkan pemilik (`StoreSetting.isStorefrontPublished` tetap `false` sampai sign-off).

---

### 4.2 Tabel Acceptance Criteria & Rencana Pengujian Menyeluruh

Tabel berikut mencakup seluruh **10 skenario wajib PRD §14 (AC-01 s/d AC-10)** ditambah kriteria keamanan, konkurensi, operasional, aksesibilitas, dan kualitas data (**AC-11 s/d AC-20**).

| ID | Kategori | Skenario Uji | Kriteria Lulus (Expected Result) | Level Uji | Rujukan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **AC-01** | Availability | **Produk tersedia** | Jumlah tersedia yang dikembalikan server tepat sama dengan `rentableStock` dikurangi unit terikat aktif pada periode diminta dan unit maintenance/karantina/belum inspeksi. | Unit + Integration | PRD §7, §14 |
| **AC-02** | Availability | **Tanggal tumpang tindih** | Booking aktif pada `[10, 13)` mengurangi ketersediaan permintaan pada `[11, 14)`, `[9, 11)`, maupun `[11, 12)`. | Unit + Integration | PRD §7, §14 |
| **AC-03** | Availability | **Tanggal bersebelahan** | Dengan turnaround buffer = `0`, booking `[10, 12)` dan `[12, 14)` dinyatakan **tidak overlap** dan unit yang sama tersedia untuk booking kedua. | Unit + Integration | PRD §7, §14 |
| **AC-04** | Concurrency | **Stok terakhir dipesan serentak** | 2 hingga 10 permintaan paralel untuk unit terakhir pada interval overlap menghasilkan **maksimal 1 booking berhasil**; sisanya ditolak dengan `409 Conflict` & informasi sisa stok. | Concurrency Integration | PRD §7.2, §14 |
| **AC-05** | Pricing & Security | **Harga diubah di browser** | Payload checkout dengan harga/total/ongkir/diskon dimanipulasi ditolak atau diabaikan; server menghitung ulang 100% memakai `BigInt` Rupiah dari DB dan menyimpan snapshot di `BookingItem`. | Integration + Security | PRD §6, §7, §14 |
| **AC-06** | Upload & Payment | **Bukti transfer palsu / format salah** | File dengan ekstensi/MIME terlarang (`.svg`, `.html`, `.exe`) atau magic-bytes palsu (`Content-Type: image/jpeg` tapi isi teks/HTML) atau > 5 MB ditolak (`400`/`415`/`413`). File valid disimpan di storage privat dengan nama UUID dan status menjadi `SUBMITTED`/`UNDER_REVIEW`, **TIDAK PERNAH** otomatis `PAID`. | Integration + Security | PRD §9 (FR-08/09), §14 |
| **AC-07** | Auth & RBAC | **Admin tanpa izin** | Pengguna anonim atau `STAFF` yang memanggil langsung URL `/admin/pengaturan`, `/admin/pengguna`, Server Action approval pembayaran, atau `/api/admin/payment-proofs/[id]` ditolak server (`401`/`403`), bukan sekadar disembunyikan di UI. | Integration + E2E Security | PRD §4, §10, §14 |
| **AC-08** | Lifecycle & Idempotency | **Booking kedaluwarsa** | Expiry job melepas hold booking `PENDING` (`UNPAID`/`REJECTED`) yang melewati `holdExpiresAt` tepat **satu kali** meski cron dipanggil paralel; mencatat 1 `AuditLog`; tidak meng-expire booking yang sudah `SUBMITTED`/`PAID`. | Concurrency Integration | PRD §7, §14 |
| **AC-09** | Operations & Inventory | **Barang rusak / hilang / belum inspeksi saat kembali** | Pencatatan pengembalian rusak/hilang/perlu cek **tidak otomatis** menambah `rentableStock`; unit masuk karantina/maintenance, `ReturnStatus` mencatat `INSPECTION`/`ISSUE_RECORDED`, dan tercatat di `InventoryMovement` + `AuditLog`. | Integration | PRD §7, §9 (FR-12), §14 |
| **AC-10** | Mobile UX | **Mobile checkout** | Alur `/katalog` $\rightarrow$ `/produk/[slug]` $\rightarrow$ `/keranjang` $\rightarrow$ `/checkout` $\rightarrow$ `/booking/[kode]` dapat diselesaikan tuntas di viewport `360px–390px` tanpa horizontal overflow, dengan validasi error jelas dan target sentuh $\ge 44$ px. | E2E (Playwright Mobile) | PRD §2, §10, §14 |
| **AC-11** | Security (IDOR) | **Akses `/booking/[kode]` tanpa/salah token** | Permintaan tanpa token atau token salah mengembalikan `404` generik identik dengan kode tak ada; header `Referrer-Policy: no-referrer` dan `X-Robots-Tag: noindex, nofollow` hadir; data PII diminimalkan. | Integration + Security | PRD §7, §16 |
| **AC-12** | Financial Integrity | **Pemisahan deposit vs revenue** | Deposit tercatat di kolom terpisah, ditampilkan terpisah di checkout & `/booking/[kode]`, dan laporan pendapatan sewa admin tidak memasukkan nilai deposit ke dalam revenue. | Unit + Integration | PRD §7.1, §9 (FR-14) |
| **AC-13** | Concurrency | **Multi-item reverse-order deadlock** | Transaksi simultan memesan `[Produk A, Produk B]` dan `[Produk B, Produk A]` tidak memicu deadlock permanen (`40P01`) karena akuisisi row lock terurut ascending by `id`. | Concurrency Integration | PRD §7.2 |
| **AC-14** | Reliability | **Bounded retry konflik transaksi** | Simulasi transient conflict (`40001`/`P2034`) melakukan retry maksimal 3 kali dengan backoff + jitter; jika masih gagal mengembalikan `503` dengan pesan ramah pengguna tanpa stack trace. | Unit + Integration | PRD §7.2 |
| **AC-15** | WhatsApp Integration | **Deep link WhatsApp ter-encode** | Tombol WhatsApp pada `/booking/[kode]` membentuk URL `https://wa.me/<nomor_konfigurasi>?text=<encoded>` dengan ringkasan akurat dalam timezone `Asia/Jakarta` tanpa mengirim pesan otomatis via API. | Unit + E2E | PRD §3.1, §9 (FR-07) |
| **AC-16** | Business Policy | **Kebijakan durasi `CALENDAR_DAY` vs `PERIOD_24H` & deposit opsional** | Perhitungan periode default Opsi A (`CALENDAR_DAY`) maupun `PERIOD_24H` bekerja akurat di `Asia/Jakarta`, dan `depositEnabled = false` menghasilkan deposit `0n` (sedangkan `true` memisahkan deposit dari revenue); perubahan konfigurasi di `StoreSetting` langsung tercermin pada informasi pra-checkout dan booking baru tanpa mengubah snapshot booking lama. | Unit + Integration | PRD §7, Opsi A |
| **AC-17** | Auditability | **Jejak audit lintas operasi** | Setiap perubahan status booking, verifikasi/penolakan pembayaran, perubahan harga manual, pergerakan stok, handover, return, dan perubahan pengaturan menghasilkan baris `AuditLog` berisi aktor, role, aksi, dan waktu. | Integration | PRD §2, §9 (FR-15) |
| **AC-18** | Data Integrity | **Zero fabricated production data** | Audit kode & seed memastikan tidak ada harga, stok, rekening bank, nomor WA, alamat rinci, tarif antar, jam operasional, atau testimoni fiktif yang di-hardcode sebagai data asli Cahaya Outdoor. | Code Audit + Checklist | PRD §12 |
| **AC-19** | Perf & A11y | **Aksesibilitas & Core Web Vitals** | Audit otomatis (axe/Lighthouse) bebas pelanggaran kritis WCAG AA, navigasi keyboard penuh berfungsi, dan target CWV (`LCP <= 2,5 dtk`, `INP <= 200 ms`, `CLS <= 0,1`) terukur pada lingkungan staging/field. | E2E A11y + Perf Audit | PRD §10 |
| **AC-20** | Security Hardening | **Rate limiting & HTTP security headers** | Lonjakan request melebihi batas pada `/api/availability`, checkout, `/booking/[kode]`, upload bukti, dan login menghasilkan `429`; header HSTS, CSP, `X-Frame-Options`, `nosniff` aktif. | Integration + Security | PRD §10, §16 |

---

### 4.3 Gate Criteria Menuju Fase 3 (Design) & Fase 4 (Foundation)

Sesuai aturan Master Prompt (*"Jangan lanjut ke fase berikutnya jika acceptance criteria fase berjalan belum terpenuhi"*), berikut gerbang verifikasi eksplisit sebelum implementasi dimulai:

#### Gate A — Syarat Selesai Fase 1–2 & Izin Lanjut ke Fase 3 (Design)
- [ ] **Seluruh Artefak Fase 1–2 Terverifikasi Konsisten:**
  - `01-discovery-and-product-analysis.md` (analisis bisnis, daftar pertanyaan blocking vs non-blocking, owner sign-off checklist, sitemap, user journeys, traceability matrix).
  - `02-data-model-and-state-machines.md` & `schema.draft.prisma` (ERD valid, skema Prisma valid dengan `BigInt` & `timestamptz`, 3 state machine terpisah, aturan keterikatan stok).
  - `03-concurrency-security-and-architecture.md` (arsitektur Next.js, kontrak 7 services, strategi concurrency bebas deadlock, idempotent expiry, security boundaries, upload hardening, acceptance criteria).
- [ ] **Konsistensi Lintas Dokumen 100%:** Nama entitas, enum status, kolom stok/waktu/token, dan rute sitemap cocok persis di seluruh dokumen tanpa kontradiksi.
- [ ] **Zero Fabricated Data:** Seluruh data bisnis yang belum dikonfirmasi pemilik ditandai eksplisit sebagai placeholder/konfigurasi (PRD §12).
- [ ] **Design Tokens Disepakati:** Palet warna Modern Outdoor Premium, tipografi, mobile-first breakpoints, dan disiplin aset placeholder disetujui sebagai dasar pembuatan UI Fase 3.

#### Gate B — Syarat Lanjut ke Fase 4 (Foundation: Next.js, Prisma, Auth, DB)
- [x] **Keputusan Kebijakan Operasional Opsi A Dikunci Pemilik:** `rentalDurationMode = CALENDAR_DAY` (configurable ke `PERIOD_24H`), `turnaroundBufferMinutes = 0`, DP (`PARTIALLY_PAID`) & Lunas (`PAID`) diizinkan, `depositEnabled = false` (opsional), `holdDurationMinutes = 1440` (24 jam), tarif denda dikosongkan/`null` (input manual admin + audit), RBAC konservatif, `Handover.identityVerified` (cek fisik tanpa foto KTP), serta placeholder terkontrol (`[PLACEHOLDER_*]`, `isPlaceholder = true`, `isStorefrontPublished = false`) untuk Fase 3–5.
- [ ] **Keputusan Teknis Infrastruktur & Verifikasi Dependency Aktual (Fase 4):** Versi final Next.js, React, Prisma, Auth.js, TailwindCSS, Zod, dan Vitest/Playwright diverifikasi dari `package.json` aktual; koneksi `DATABASE_URL` (pooled) vs `DIRECT_URL`, object storage privat/publik, dan rate-limit Redis disiapkan.
- [ ] **Sign-Off Data Resmi Bisnis (Wajib Sebelum Go-Live / Fase 6):** Sebelum `StoreSetting.isStorefrontPublished` diubah ke `true`, pemilik wajib mengesahkan seluruh data operasional nyata (PRD §12): daftar produk asli, foto asli, harga & stok aktual, nomor rekening resmi, nomor WhatsApp resmi, alamat rinci & pin Maps, jam operasional, zona & tarif pengantaran, serta kebijakan tertulis pembatalan/denda/privasi.
- [ ] **Kesiapan Lingkungan Pengujian:** Database PostgreSQL uji terpisah tersedia untuk menjalankan seluruh suite tes integrasi konkurensi (`CONC-01` s/d `CONC-06`) dan tes idempotency expiry di CI.
