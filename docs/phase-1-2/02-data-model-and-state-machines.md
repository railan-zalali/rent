# CAHAYA OUTDOOR — DATA MODEL, ERD, PRISMA SCHEMA AWAL & STATE MACHINES (FASE 2)

> **Fase:** Fase 2 — Architecture (Data & Domain Modeling)  
> **Status Dokumen:** Draft Arsitektur (belum masuk implementasi kode Next.js / migrasi DB)  
> **Referensi Utama:**
> - [PRD Cahaya Outdoor v1.0](file:///d:/Railan/apl/rent/cahaya_outdoor_product_requirements_document_prd_v1_0.md)
> - [Master AI Build Prompt v1.0](file:///d:/Railan/apl/rent/cahaya_outdoor_master_ai_build_prompt_v1_0.md)
> - [Prisma Schema Awal (schema.draft.prisma)](file:///d:/Railan/apl/rent/docs/phase-1-2/schema.draft.prisma)

---

## 1. Ringkasan Prinsip Arsitektur Data

Model data Cahaya Outdoor dirancang dengan prinsip berikut sesuai aturan bisnis PRD dan Master Prompt:

1. **PostgreSQL sebagai Single Source of Truth:** Seluruh ketersediaan stok, durasi, harga sewa, deposit, ongkir, diskon, dan status transaksi dihitung serta divalidasi di server menggunakan PostgreSQL. Data dari browser hanya diperlakukan sebagai input permintaan, bukan kebenaran.
2. **Aritmetika Rupiah Berbasis `BigInt`:** Seluruh kolom nominal uang menggunakan integer Rupiah (`BigInt` / PostgreSQL `BIGINT`). Tipe `Float` dan `Decimal` tidak digunakan untuk nominal Rupiah guna menghilangkan kesalahan pembulatan.
3. **Waktu Operasional `timestamptz` & Interval Setengah-Terbuka `[rentalStart, rentalEnd)`:** Semua timestamp operasional, rental, pembayaran, dan audit disimpan sebagai `TIMESTAMPTZ` (`@db.Timestamptz(6)`). Tampilan dan kebijakan bisnis menggunakan zona waktu `Asia/Jakarta`. Interval `[rentalStart, rentalEnd)` memastikan booking yang berakhir tepat saat booking berikutnya dimulai (misal `[10, 12)` dan `[12, 14)`) tidak dianggap tumpang tindih.
4. **Pemisahan Tiga Domain Status:** `BookingStatus`, `PaymentStatus`, dan `ReturnStatus` dipisah ke dalam tiga enum dan kolom terpisah agar operasional tidak rancu (misal barang sudah dikembalikan tetapi inspeksi belum selesai, atau pembayaran sebagian sudah diterima sebelum pelunasan).
5. **Immutability Transaksi Historis (Snapshot):** Harga sewa per periode, deposit per unit, SKU/nama produk, nama zona pengantaran, mode durasi, dan identitas kontak pelanggan disalin sebagai snapshot ke `Booking` dan `BookingItem`. Perubahan katalog tidak pernah mengubah transaksi historis.
6. **Pemisahan Dana Jaminan (Deposit) dari Pendapatan Sewa:** Nilai deposit (`depositTotalAmount`, `depositRefundedAmount`, `depositDeductedAmount`) dicatat pada kolom terpisah dari nilai sewa (`rentalTotalAmount`) sehingga laporan pendapatan sewa tidak tercampur dengan dana jaminan pelanggan.
7. **Verifikasi Pembayaran Manual & Inspeksi Pengembalian Wajib:** Mengunggah `PaymentProof` tidak pernah otomatis mengubah pembayaran menjadi `PAID`. Pengembalian barang masuk ke karantina inspeksi (`quarantinedStock`) terlebih dahulu; unit rusak, hilang, atau belum lolos inspeksi tidak pernah otomatis menambah stok layak sewa.
8. **Zero Fabricated Business Data:** Seluruh data bisnis yang belum dikonfirmasi pemilik (harga, stok, nomor rekening, nomor WhatsApp, alamat lengkap, tarif antar, jam operasional, masa hold, grace period, kebijakan denda/refund/pembatalan) dimodelkan sebagai konfigurasi/placeholder pada `StoreSetting`, `Product`, dan `DeliveryZone`.

---

## 2. Entity Relationship Diagram (ERD)

Diagram berikut mencakup seluruh entitas domain inti Cahaya Outdoor. Tabel dukungan adapter Auth.js (`Account`, `Session`, `VerificationToken`) juga didefinisikan lengkap di [schema.draft.prisma](file:///d:/Railan/apl/rent/docs/phase-1-2/schema.draft.prisma) dengan relasi `1:N` ke `User` untuk kesiapan autentikasi Fase 4.

```mermaid
erDiagram
    Category {
        string id PK
        string name
        string slug UK
        int sortOrder
        boolean isActive
    }

    Product {
        string id PK
        string categoryId FK
        string sku UK
        string name
        string slug UK
        bigint pricePerPeriod
        bigint depositAmount
        bigint replacementValue
        int rentableStock
        int maintenanceStock
        int quarantinedStock
        int damagedOrLostCount
        boolean isFeatured
        boolean isActive
    }

    ProductImage {
        string id PK
        string productId FK
        string storageKey
        string url
        string altText
        boolean isPlaceholder
        boolean isPrimary
        int sortOrder
    }

    InventoryMovement {
        string id PK
        string productId FK
        enum type
        int quantity
        int rentableDelta
        int maintenanceDelta
        int quarantineDelta
        int rentableAfter
        int maintenanceAfter
        int quarantineAfter
        string bookingId FK
        string handoverId FK
        string returnRecordId FK
        string actorUserId FK
        timestamptz createdAt
    }

    DeliveryZone {
        string id PK
        string name UK
        string slug UK
        bigint deliveryFee
        bigint pickupFee
        bigint minOrderAmount
        boolean isActive
    }

    Customer {
        string id PK
        string fullName
        string whatsappNumber UK
        string email
        string defaultAddress
    }

    Booking {
        string id PK
        string bookingCode UK
        string publicAccessTokenHash UK
        timestamptz publicAccessTokenExpiresAt
        string customerId FK
        enum status
        enum paymentStatus
        enum returnStatus
        timestamptz rentalStart
        timestamptz rentalEnd
        enum rentalDurationModeSnapshot
        int rentalPeriods
        timestamptz holdExpiresAt
        enum fulfillmentType
        string deliveryZoneId FK
        bigint itemsSubtotal
        bigint deliveryFee
        bigint pickupFee
        bigint otherApprovedFees
        bigint discountAmount
        bigint rentalTotalAmount
        bigint depositTotalAmount
        bigint grandTotalDue
        bigint paidAmount
        bigint depositRefundedAmount
        bigint depositDeductedAmount
    }

    BookingItem {
        string id PK
        string bookingId FK
        string productId FK
        string productSkuSnapshot
        string productNameSnapshot
        bigint unitPricePerPeriod
        bigint unitDepositAmount
        int quantity
        int returnedQuantity
        int lostQuantity
        bigint lineSubtotal
        bigint lineDepositTotal
    }

    Payment {
        string id PK
        string bookingId FK
        string paymentCode UK
        enum purpose
        enum method
        enum status
        bigint expectedAmount
        bigint claimedAmount
        bigint verifiedAmount
        string verifiedByUserId FK
        timestamptz verifiedAt
    }

    PaymentProof {
        string id PK
        string paymentId FK
        string bookingId FK
        string storageKey UK
        string randomizedFileName
        string validatedMimeType
        string validatedExtension
        int fileSizeBytes
        string sha256Checksum
        enum reviewStatus
        string reviewedByUserId FK
        timestamptz reviewedAt
        timestamptz uploadedAt
    }

    Handover {
        string id PK
        string bookingId FK
        string handedOverByUserId FK
        string recipientName
        boolean identityVerified
        timestamptz handedOverAt
    }

    HandoverItem {
        string id PK
        string handoverId FK
        string bookingItemId FK
        string productId FK
        int quantityHandedOver
        enum initialCondition
        json checklistJson
    }

    ReturnRecord {
        string id PK
        string bookingId FK
        string processedByUserId FK
        string inspectedByUserId FK
        timestamptz returnedAt
        enum inspectionStatus
        int lateMinutes
        bigint lateFeeAmount
        bigint damageFeeAmount
        bigint lossFeeAmount
        bigint totalPenaltyAmount
        bigint depositDeductionAmount
        bigint depositRefundAmount
        bigint additionalChargeAmount
    }

    ReturnItem {
        string id PK
        string returnRecordId FK
        string bookingItemId FK
        string productId FK
        int quantityReturnedGood
        int quantityPendingInspection
        int quantityDamagedRepairable
        int quantityDamagedUnusable
        int quantityLost
        bigint assessedFeeAmount
    }

    User {
        string id PK
        string name
        string email UK
        enum role
        boolean isActive
        timestamptz lastLoginAt
    }

    StoreSetting {
        string id PK
        string brandName
        string businessTimezone
        enum rentalDurationMode
        int holdDurationMinutes
        int turnaroundBufferMinutes
        boolean depositEnabled
        boolean allowPartialPaymentConfirmation
        boolean requireFullPaymentForHandover
        int gracePeriodMinutes
        bigint lateFeePerPeriod
        boolean isStorefrontPublished
        string updatedById FK
    }

    AuditLog {
        string id PK
        string actorUserId FK
        enum actorType
        string actorRole
        string entityType
        string entityId
        string action
        json beforeData
        json afterData
        string ipHash
        timestamptz createdAt
    }

    Category ||--o{ Product : "mengelompokkan"
    Product ||--o{ ProductImage : "memiliki foto"
    Product ||--o{ InventoryMovement : "mencatat mutasi"
    Product ||--o{ BookingItem : "dipesan sebagai"
    Product ||--o{ HandoverItem : "diserahkan sebagai"
    Product ||--o{ ReturnItem : "dikembalikan sebagai"

    Customer ||--o{ Booking : "membuat"
    DeliveryZone |o--o{ Booking : "melayani pengantaran"
    Booking ||--|{ BookingItem : "berisi item"
    Booking ||--o{ Payment : "memiliki tagihan"
    Booking ||--o{ PaymentProof : "memiliki bukti"
    Booking ||--o{ Handover : "diserahterimakan"
    Booking ||--o{ ReturnRecord : "dikembalikan"
    Booking |o--o{ InventoryMovement : "terkait mutasi"

    BookingItem ||--o{ HandoverItem : "dicatat keluar"
    BookingItem ||--o{ ReturnItem : "dicatat kembali"

    Payment ||--o{ PaymentProof : "dilampiri bukti"
    Handover ||--|{ HandoverItem : "berisi checklist"
    Handover |o--o{ InventoryMovement : "mencatat keluar"
    ReturnRecord ||--|{ ReturnItem : "berisi hasil inspeksi"
    ReturnRecord |o--o{ InventoryMovement : "memicu mutasi stok"

    User |o--o{ InventoryMovement : "melakukan mutasi"
    User |o--o{ Payment : "memverifikasi"
    User |o--o{ PaymentProof : "mereview bukti"
    User ||--o{ Handover : "PIC serah-terima"
    User ||--o{ ReturnRecord : "PIC penerima"
    User |o--o{ ReturnRecord : "PIC inspektor"
    User |o--o{ AuditLog : "aktor audit"
    User |o--o{ StoreSetting : "memperbarui config"
```

---

## 3. Kamus Entitas & Penjelasan Domain

| Domain | Model Prisma | Tabel PostgreSQL | Tujuan Utama & Aturan Integritas Kunci |
| :--- | :--- | :--- | :--- |
| **Auth & RBAC** | `User` | `users` | Akun internal `ADMIN` dan `STAFF`. Siap untuk Auth.js (`emailVerified`, `image`, `passwordHash` opsional). Otorisasi diperiksa ulang di server berdasarkan `role` dan `isActive`. |
| **Auth.js Adapter** | `Account`, `Session`, `VerificationToken` | `accounts`, `sessions`, `verification_tokens` | Tabel standar Auth.js Prisma Adapter agar Fase 4 dapat mengaktifkan session/provider tanpa redesign tabel auth. |
| **Konfigurasi** | `StoreSetting` | `store_settings` | Record singleton (`id = "default"`) menyimpan default Opsi A (`rentalDurationMode = CALENDAR_DAY`, `holdDurationMinutes = 1440`, `turnaroundBufferMinutes = 0`, `depositEnabled = false`, `allowPartialPaymentConfirmation = true`, `requireFullPaymentForHandover = false`) serta seluruh placeholder data resmi (WA, alamat, Maps, jam operasional, rekening bank, `gracePeriodMinutes`, `lateFeePerPeriod`, kebijakan, retensi data, flag `isStorefrontPublished`). |
| **Audit Trail** | `AuditLog` | `audit_logs` | Ledger immutable untuk setiap mutasi status, harga manual, pembayaran, konfigurasi, dan stok (FR-15). Menyimpan `beforeData`/`afterData` ter-sanitasi dan `ipHash` tanpa membocorkan token/secret. |
| **Katalog** | `Category` | `categories` | Pengelompokan produk publik dan admin dengan `slug` unik, urutan tampil, dan status aktif. |
| **Katalog** | `Product` | `products` | Master item sewa (`sku` & `slug` unik), nominal `BigInt` (`pricePerPeriod`, `depositAmount`, `replacementValue`), serta counter stok (`rentableStock`, `maintenanceStock`, `quarantinedStock`, `damagedOrLostCount`). Menjadi target row-lock `SELECT ... FOR UPDATE` saat pembuatan booking. |
| **Katalog** | `ProductImage` | `product_images` | Galeri foto produk pada object storage (Cloudinary/S3). Memuat `altText` (aksesibilitas) dan flag `isPlaceholder` agar foto placeholder tidak diklaim sebagai aset asli. |
| **Inventaris** | `InventoryMovement` | `inventory_movements` | Ledger append-only seluruh mutasi stok (masuk, keluar, handover, karantina inspeksi, rilis inspeksi, maintenance, rusak write-off, hilang write-off, penyesuaian) lengkap dengan delta & saldo sesudah mutasi + referensi transaksi & aktor. |
| **Pengantaran** | `DeliveryZone` | `delivery_zones` | Zona layanan antar/jemput yang dikelola admin (`deliveryFee`, `pickupFee`, `minOrderAmount` dalam `BigInt`, `isActive`). |
| **Pelanggan** | `Customer` | `customers` | Profil pelanggan guest checkout dengan normalisasi `whatsappNumber` unik untuk histori CRM di `/admin/pelanggan` tanpa mewajibkan login pelanggan pada MVP. |
| **Booking** | `Booking` | `bookings` | Header transaksi sewa: `bookingCode` non-guessable, `publicAccessTokenHash` (SHA-256) + expiry/rotasi, 3 status terpisah, interval `[rentalStart, rentalEnd)`, `holdExpiresAt`, pickup/delivery, serta snapshot finansial `BigInt` dengan pemisahan sewa vs deposit. |
| **Booking** | `BookingItem` | `booking_items` | Baris item per booking (`@@unique([bookingId, productId])`) menyimpan snapshot SKU, nama, harga/deposit per unit, qty dipesan, `returnedQuantity`, `lostQuantity`, `lineSubtotal`, dan `lineDepositTotal`. |
| **Pembayaran** | `Payment` | `payments` | Record tagihan/pembayaran manual (DP, pelunasan, penyelesaian denda, atau refund) yang memisahkan `expectedAmount`, `claimedAmount`, dan `verifiedAmount` (`BigInt`). |
| **Pembayaran** | `PaymentProof` | `payment_proofs` | Metadata berkas bukti transfer di object storage privat (`storageKey`, `randomizedFileName`, `validatedMimeType`, `validatedExtension`, `fileSizeBytes`, `sha256Checksum`, `reviewStatus`, `reviewedByUserId`, `reviewNotes`). Memungkinkan re-upload jika bukti sebelumnya ditolak tanpa menghapus riwayat. |
| **Operasional** | `Handover` & `HandoverItem` | `handovers`, `handover_items` | Checklist serah-terima keluar (PIC, penerima, flag boolean `identityVerified` untuk cek KTP/SIM fisik tanpa menyimpan foto KTP, waktu keluar, kondisi awal, checklist aksesoris JSON). |
| **Operasional** | `ReturnRecord` & `ReturnItem` | `return_records`, `return_items` | Pencatatan pengembalian penuh/bertahap, keterlambatan (`lateMinutes`), status inspeksi, pemilahan qty (`good`, `pendingInspection`, `damagedRepairable`, `damagedUnusable`, `lost`), denda, serta perhitungan potongan/pengembalian deposit. |

> **Kebijakan `onDelete`:** Seluruh relasi transaksi finansial, booking, inventaris, dan operasional menggunakan `Restrict` (atau `SetNull` pada FK aktor/opsional) agar data historis dan jejak audit tidak pernah terhapus berantai (*cascade delete*).

---

## 4. Ringkasan Prisma Schema Awal, Indeks Strategis & Konfigurasi Serverless

Schema lengkap yang valid secara sintaks Prisma PostgreSQL tersedia pada [schema.draft.prisma](file:///d:/Railan/apl/rent/docs/phase-1-2/schema.draft.prisma).

### 4.1 Indeks Komposit Strategis

| Tabel | Indeks | Tujuan Query |
| :--- | :--- | :--- |
| `bookings` | `@@index([status, rentalStart, rentalEnd])` | Query ketersediaan overlap `[rentalStart, rentalEnd)` pada status yang mengikat stok. |
| `bookings` *(SQL Fase 4)* | Partial index `ON bookings (rental_start, rental_end) WHERE status IN ('PENDING', 'CONFIRMED', 'PREPARING', 'RENTED')` | Memperkecil ukuran indeks overlap agar tetap cepat meski data historis `COMPLETED`/`CANCELLED`/`EXPIRED` tumbuh besar. |
| `bookings` | `@@index([status, holdExpiresAt])` | Background job/cron expiry idempotent untuk mencari booking `PENDING` dengan `hold_expires_at <= NOW()`. |
| `booking_items` | `@@index([productId, bookingId])` | Join cepat dari daftar produk yang dicek ketersediaannya ke tabel `bookings`. |
| `bookings` | `@@index([paymentStatus, createdAt(sort: Desc)])` | Antrean verifikasi pembayaran manual di `/admin/pembayaran`. |
| `bookings` | `@@index([returnStatus, rentalEnd])` | Pemantauan jadwal pengembalian, keterlambatan, dan antrean inspeksi di `/admin/pengembalian`. |
| `payment_proofs` | `@@index([reviewStatus, uploadedAt(sort: Desc)])` | Daftar bukti transfer yang menunggu verifikasi manual admin. |
| `inventory_movements` | `@@index([productId, createdAt(sort: Desc)])` | Kartu stok (stock ledger) per produk pada `/admin/inventaris`. |
| `audit_logs` | `@@index([entityType, entityId, createdAt(sort: Desc)])` | Timeline riwayat perubahan pada detail booking, pembayaran, dan produk. |

### 4.2 PostgreSQL `CHECK` Constraints Wajib pada Migrasi Fase 4

Karena sintaks standar Prisma schema tidak mengekspresikan SQL `CHECK` constraint, migrasi SQL pertama pada Fase 4 wajib menyertakan:

1. `store_settings`: `CHECK (hold_duration_minutes > 0 AND turnaround_buffer_minutes >= 0)`.
2. `bookings`: `CHECK (rental_end > rental_start)` dan `CHECK (rental_periods >= 1)`.
3. `bookings`: `CHECK (items_subtotal >= 0 AND delivery_fee >= 0 AND pickup_fee >= 0 AND other_approved_fees >= 0 AND discount_amount >= 0 AND rental_total_amount >= 0 AND deposit_total_amount >= 0 AND grand_total_due >= 0 AND paid_amount >= 0)`.
4. `products`: `CHECK (price_per_period >= 0 AND deposit_amount >= 0 AND rentable_stock >= 0 AND maintenance_stock >= 0 AND quarantined_stock >= 0 AND damaged_or_lost_count >= 0)` serta `CHECK (maintenance_stock + quarantined_stock <= rentable_stock)`.
5. `booking_items`: `CHECK (quantity >= 1 AND returned_quantity >= 0 AND lost_quantity >= 0 AND returned_quantity + lost_quantity <= quantity)`.
6. `delivery_zones`: `CHECK (delivery_fee >= 0 AND pickup_fee >= 0 AND min_order_amount >= 0)`.

### 4.3 Konfigurasi Koneksi Serverless PostgreSQL & Prinsip Verifikasi Versi Prisma

- **Pemisahan Koneksi Runtime vs Migrasi (Vendor-Neutral):**
  - `DATABASE_URL`: URL koneksi melalui connection pooler (misal PgBouncer transaction pooler pada Supabase/Neon/PostgreSQL terkelola) untuk runtime serverless (Next.js Server Components, Server Actions, Route Handlers) agar tidak menembus batas koneksi PostgreSQL.
  - `DIRECT_URL`: URL koneksi langsung (non-pooled / session) khusus untuk CLI migrasi (`prisma migrate deploy` / `prisma migrate dev`) yang membutuhkan advisory locks dan DDL sesi penuh.
- **Verifikasi Versi Final Prisma di Fase 4 (Foundation):**
  - [schema.draft.prisma](file:///d:/Railan/apl/rent/docs/phase-1-2/schema.draft.prisma) menggunakan blok `datasource db` standar PostgreSQL (`url` + `directUrl`, kompatibel Prisma 5/6).
  - Apabila pada Fase 4 paket yang terpasang adalah **Prisma 7+**, konfigurasi `url`/`directUrl` dipindahkan ke `prisma.config.ts` dengan driver adapter PostgreSQL resmi. Tim Fase 4 wajib memverifikasi versi dependency terpasang sebelum menjalankan migrasi pertama.

---

## 5. Definisi 3 State Machine Terpisah

Sesuai PRD §8, status **Booking**, **Payment**, dan **Return** dikelola secara independen dalam 3 state machine terpisah. Tidak ada satu pun transisi otomatis yang melompati verifikasi manusia untuk pembayaran maupun inspeksi barang kembali.

---

### 5.1 Booking State Machine (`BookingStatus`)

Status resmi: `PENDING`, `CONFIRMED`, `PREPARING`, `RENTED`, `RETURNED`, `COMPLETED`, `CANCELLED`, `EXPIRED`.

```mermaid
stateDiagram-v2
    [*] --> PENDING : Checkout sukses (hold aktif)

    PENDING --> CONFIRMED : Pembayaran diverifikasi Admin
    PENDING --> EXPIRED : Hold kedaluwarsa (Expiry Job)
    PENDING --> CANCELLED : Dibatalkan Admin atau Pelanggan

    CONFIRMED --> PREPARING : Mulai penyiapan barang
    CONFIRMED --> CANCELLED : Pembatalan setelah konfirmasi

    PREPARING --> RENTED : Serah-terima keluar (Handover)
    PREPARING --> CANCELLED : Pembatalan sebelum handover

    RENTED --> RETURNED : Seluruh item diterima kembali di toko

    RETURNED --> COMPLETED : Inspeksi selesai dan deposit diselesaikan

    COMPLETED --> [*]
    CANCELLED --> [*]
    EXPIRED --> [*]
```

#### Tabel Transisi `BookingStatus`

| From | To | Trigger | Aktor Berwenang | Guard Conditions | Side-Effect Stok & Inventaris | Side-Effect Audit & Operasional |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| *(Baru)* | `PENDING` | Checkout booking dibuat | Pelanggan (via server) | Validasi Zod lolos; stok tersedia pada `[rentalStart, rentalEnd)` di dalam transaksi terkunci; `holdDurationMinutes > 0` (default Opsi A: `1440` menit / 24 jam). | Unit terikat dalam `boundUnits` selama `holdExpiresAt > NOW()` atau `paymentStatus IN ('SUBMITTED', 'UNDER_REVIEW', 'PARTIALLY_PAID', 'PAID')`. | Buat `bookingCode` non-guessable + hash token akses + record `Payment` awal (`UNPAID`); catat `AuditLog(BOOKING_CREATED)`. |
| `PENDING` | `CONFIRMED` | Persetujuan pembayaran manual | `ADMIN` | Minimal satu `Payment` diverifikasi manual memenuhi syarat konfirmasi (`PAID`, atau `PARTIALLY_PAID` / DP karena Opsi A menetapkan `allowPartialPaymentConfirmation = true`); booking belum `EXPIRED` (`holdExpiresAt` dicek atau di-override eksplisit oleh Admin jika stok masih tersedia saat re-check). | Unit tetap terikat dalam `boundUnits`; `holdExpiresAt` dikosongkan (`null`) karena hold sementara berubah menjadi reservasi terkonfirmasi. | Set `confirmedAt`; catat `AuditLog(BOOKING_CONFIRMED)`. |
| `PENDING` | `EXPIRED` | Eksekusi Expiry Job terjadwal | `SYSTEM` (cron idempotent) | `status = PENDING` AND `holdExpiresAt <= NOW()` AND `paymentStatus IN ('UNPAID', 'REJECTED')` AND tidak ada proses verifikasi aktif yang sedang mengunci baris. *(Komplemen logis 100% terhadap predikat `boundUnits` di §6.2; bila bukti/pembayaran sudah `SUBMITTED`/`UNDER_REVIEW`/`PARTIALLY_PAID`/`PAID`, berlaku grace hold — jika pemilik memilih kebijakan strict expiry tanpa grace hold di Fase 0, kedua predikat Expiry Job dan `boundUnits` wajib diubah bersamaan.)* | Melepaskan ikatan stok dari `boundUnits` tepat sekali (idempotent). | Set `expiredAt`; catat `AuditLog(BOOKING_EXPIRED)` dengan aktor `SYSTEM`. |
| `PENDING` | `CANCELLED` | Pembatalan manual sebelum konfirmasi | `ADMIN`, `STAFF` *(sesuai matriks izin)*, atau Pelanggan *(via konfirmasi WA -> diproses Admin/Staff pada MVP)* | `status = PENDING`. Wajib menyertakan `cancellationReason`. | Melepaskan ikatan stok dari `boundUnits`. | Set `cancelledAt` & `cancellationReason`; catat `AuditLog(BOOKING_CANCELLED)`. |
| `CONFIRMED` | `PREPARING` | Penyiapan & pengecekan alat sebelum pickup/delivery | `ADMIN`, `STAFF` | `status = CONFIRMED`; pembayaran memenuhi syarat persiapan sesuai kebijakan pemilik. | Unit tetap terikat dalam `boundUnits`. | Catat `AuditLog(BOOKING_PREPARING)`. |
| `CONFIRMED` | `CANCELLED` | Pembatalan pasca-konfirmasi | `ADMIN` | `status = CONFIRMED`; wajib `cancellationReason`. Jika sudah ada pembayaran masuk, proses refund mengikuti kebijakan pemilik pada domain `Payment`. | Melepaskan ikatan stok dari `boundUnits`. | Set `cancelledAt`; catat `AuditLog(BOOKING_CANCELLED)` dengan detail dampak pembayaran/refund. |
| `PREPARING` | `RENTED` | Pencatatan `Handover` keluar selesai | `ADMIN`, `STAFF` | `status = PREPARING`; checklist `Handover` (`identityVerified` untuk cek KTP/SIM fisik tanpa menyimpan foto) & `HandoverItem` terisi; bila `StoreSetting.requireFullPaymentForHandover = true`, maka `paymentStatus` wajib `PAID` (default Opsi A: `false`, sehingga `PARTIALLY_PAID` maupun `PAID` dapat diserahterimakan sesuai konfigurasi). | Unit tetap terikat dalam `boundUnits`; catat `InventoryMovement(HANDOVER_OUT)` sebagai jejak fisik keluar. | Simpan `Handover`; catat `AuditLog(BOOKING_HANDED_OVER)`. |
| `PREPARING` | `CANCELLED` | Pembatalan sebelum barang diserahkan | `ADMIN` | `status = PREPARING`; belum ada `Handover` keluar; wajib `cancellationReason`. | Melepaskan ikatan stok dari `boundUnits`. | Set `cancelledAt`; catat `AuditLog(BOOKING_CANCELLED)`. |
| `RENTED` | `RETURNED` | Seluruh unit booking telah diterima kembali (atau dinyatakan hilang pada pencatatan akhir) | `ADMIN`, `STAFF` | `status = RENTED`; `ReturnRecord` tercatat dan untuk semua `BookingItem` berlaku `returnedQuantity + lostQuantity == quantity`. (Jika baru sebagian kembali, `BookingStatus` tetap `RENTED` dan `ReturnStatus` menjadi `PARTIAL`). | Unit yang kembali fisik dipindahkan dari `boundUnits` ke `quarantinedStock` (`RETURN_TO_QUARANTINE`); unit hilang langsung dikurangi dari `rentableStock` (`LOST_WRITE_OFF`). | Simpan `ReturnRecord`; update `returnStatus` ke `INSPECTION` atau `ISSUE_RECORDED`; catat `AuditLog(BOOKING_RETURNED)`. |
| `RETURNED` | `COMPLETED` | Penyelesaian inspeksi, denda, dan deposit | `ADMIN` *(atau `STAFF` bila tanpa issue/potongan sesuai matriks izin)* | `status = RETURNED`; seluruh `ReturnItem` selesai diinspeksi (`quantityPendingInspection == 0`); `returnStatus = COMPLETED` *(baik langsung dari `INSPECTION -> COMPLETED` maupun setelah penyelesaian kasus `ISSUE_RECORDED -> COMPLETED`; riwayat isu tetap tersimpan permanen pada `ReturnRecord.inspectionStatus = ISSUE_FOUND`, `ReturnItem`, dan `AuditLog`)* dengan penyelesaian finansial (pengembalian deposit / pembayaran penalti tambahan) telah tercatat. | Seluruh unit `RETURNED` sudah keluar dari `quarantinedStock` (baik dirilis layak sewa, dipindah ke `maintenanceStock`, atau di-write-off). | Set `completedAt`; catat `AuditLog(BOOKING_COMPLETED)`. |

---

### 5.2 Payment State Machine (`PaymentStatus`)

Status resmi: `UNPAID`, `SUBMITTED`, `UNDER_REVIEW`, `PARTIALLY_PAID`, `PAID`, `REJECTED`, `REFUNDED`.

```mermaid
stateDiagram-v2
    [*] --> UNPAID : Booking dibuat

    UNPAID --> SUBMITTED : Pelanggan unggah bukti transfer
    UNPAID --> PAID : Admin catat bayar tunai penuh di toko
    UNPAID --> PARTIALLY_PAID : Admin catat DP terverifikasi

    SUBMITTED --> UNDER_REVIEW : Admin membuka review bukti
    SUBMITTED --> PARTIALLY_PAID : Admin setujui nominal parsial
    SUBMITTED --> PAID : Admin setujui nominal penuh
    SUBMITTED --> REJECTED : Admin tolak bukti dengan alasan

    UNDER_REVIEW --> PARTIALLY_PAID : Admin setujui nominal parsial
    UNDER_REVIEW --> PAID : Admin setujui nominal penuh
    UNDER_REVIEW --> REJECTED : Admin tolak bukti dengan alasan

    REJECTED --> SUBMITTED : Pelanggan unggah ulang bukti baru

    PARTIALLY_PAID --> SUBMITTED : Pelanggan unggah bukti pelunasan
    PARTIALLY_PAID --> PAID : Admin verifikasi pelunasan penuh
    PARTIALLY_PAID --> REFUNDED : Refund pembatalan atau penyesuaian

    PAID --> REFUNDED : Pengembalian dana terverifikasi Admin

    REFUNDED --> [*]
```

#### Tabel Transisi `PaymentStatus`

| From | To | Trigger | Aktor Berwenang | Guard Conditions | Side-Effect Stok & Inventaris | Side-Effect Audit & Finansial |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| *(Baru)* | `UNPAID` | Pembuatan booking & record `Payment` awal | `SYSTEM` (checkout) | `Booking` dibuat dengan `grandTotalDue > 0`. | Tidak langsung mengubah stok (terikat oleh `BookingStatus = PENDING`). | Inisialisasi `Booking.paymentStatus = UNPAID`, `paidAmount = 0`. |
| `UNPAID` / `REJECTED` / `PARTIALLY_PAID` | `SUBMITTED` | Pelanggan mengunggah berkas `PaymentProof` | Pelanggan (token akses valid) atau `ADMIN`/`STAFF` atas nama pelanggan | File lolos allowlist ekstensi, validasi magic-bytes server, batas ukuran; `Booking.status` bukan `CANCELLED`/`EXPIRED`/`COMPLETED`. **TIDAK PERNAH langsung menjadi `PAID`.** | Tidak ada perubahan stok. | Simpan `PaymentProof` (`reviewStatus = PENDING_REVIEW`), simpan `claimedAmount`; update `Payment.status` & `Booking.paymentStatus = SUBMITTED`; catat `AuditLog(PAYMENT_PROOF_SUBMITTED)`. |
| `SUBMITTED` | `UNDER_REVIEW` | Admin mulai meninjau bukti transfer | `ADMIN` | `PaymentProof.reviewStatus = PENDING_REVIEW`. | Tidak ada perubahan stok. | Set `PaymentProof.reviewStatus = UNDER_REVIEW`, `Payment.status = UNDER_REVIEW`, `Booking.paymentStatus = UNDER_REVIEW`; catat `AuditLog(PAYMENT_REVIEW_STARTED)`. |
| `SUBMITTED` / `UNDER_REVIEW` | `REJECTED` | Admin menolak bukti transfer | `ADMIN` | Wajib mengisi `rejectionReason` / `reviewNotes` (misal nominal tidak sesuai, mutasi tidak ditemukan, bukti tidak terbaca/palsu). | Tidak mengubah stok (`Booking` tetap `PENDING` selama `holdExpiresAt` aktif, atau dapat kedaluwarsa oleh Expiry Job). | Set `PaymentProof.reviewStatus = REJECTED`, `reviewedByUserId`, `reviewedAt`; `paidAmount` TIDAK bertambah; catat `AuditLog(PAYMENT_REJECTED)`. |
| `SUBMITTED` / `UNDER_REVIEW` / `UNPAID` | `PARTIALLY_PAID` | Admin memverifikasi pembayaran parsial / DP | `ADMIN` | Nominal mutasi terverifikasi (`verifiedAmount > 0`) tetapi akumulasi `Booking.paidAmount < Booking.grandTotalDue`. | Jika kebijakan pemilik mengizinkan DP untuk konfirmasi booking, Admin dapat memicu `BookingStatus: PENDING -> CONFIRMED`. | Tambah `Booking.paidAmount += verifiedAmount`; set `PaymentProof.reviewStatus = APPROVED`; catat `AuditLog(PAYMENT_PARTIALLY_APPROVED)`. |
| `SUBMITTED` / `UNDER_REVIEW` / `PARTIALLY_PAID` / `UNPAID` | `PAID` | Admin memverifikasi pembayaran penuh (transfer atau tunai di toko) | `ADMIN` | Akumulasi `Booking.paidAmount >= Booking.grandTotalDue` berdasarkan `verifiedAmount` sah oleh manusia. | Jika `Booking.status = PENDING`, biasanya dilanjutkan atomik ke `CONFIRMED` (`holdExpiresAt = null`) setelah re-check booking belum kedaluwarsa. | Update `Booking.paidAmount`, `Payment.verifiedByUserId`, `verifiedAt`; set `PaymentProof.reviewStatus = APPROVED`; catat `AuditLog(PAYMENT_APPROVED)`. |
| `PARTIALLY_PAID` / `PAID` | `REFUNDED` | Pengembalian dana pembatalan atau pengembalian penuh setelah transaksi dibatalkan | `ADMIN` | Wajib menyertakan alasan & catatan nominal refund sesuai kebijakan pembatalan/refund pemilik; dicatat lewat record `Payment` dengan `purpose = RENTAL_REFUND` / `DEPOSIT_REFUND`. | Tidak langsung mengubah stok (pelepasan stok ditangani oleh transisi `BookingStatus -> CANCELLED` atau `ReturnStatus`). | Catat nominal refund, pisahkan pengembalian sewa vs pengembalian deposit (`depositRefundedAmount`); catat `AuditLog(PAYMENT_REFUNDED)`. |

> **Catatan Pemisahan Deposit Refund vs Status Pembayaran Sewa:** Pada siklus rental normal yang selesai (`BookingStatus = COMPLETED`), pengembalian dana jaminan (deposit) dicatat melalui `Booking.depositRefundedAmount` + `ReturnRecord.depositRefundAmount` (dan opsional record `Payment` ber-`purpose = DEPOSIT_REFUND`) **tanpa** mengubah `Booking.paymentStatus` dari `PAID` menjadi `REFUNDED` agar pendapatan sewa tetap terbaca sebagai transaksi lunas (`PAID`), sedangkan `Booking.paymentStatus = REFUNDED` digunakan khusus untuk pengembalian dana pembayaran sewa (misal pembatalan yang direfund). Aturan detail ini ditandai untuk konfirmasi final pemilik di Fase 0.

---

### 5.3 Return State Machine (`ReturnStatus`)

Status resmi: `NOT_STARTED`, `PARTIAL`, `INSPECTION`, `COMPLETED`, `ISSUE_RECORDED`.

```mermaid
stateDiagram-v2
    [*] --> NOT_STARTED : Booking dibuat hingga sedang disewa

    NOT_STARTED --> PARTIAL : Sebagian unit dikembalikan
    NOT_STARTED --> INSPECTION : Seluruh unit kembali, menunggu inspeksi

    PARTIAL --> PARTIAL : Pengembalian bertahap berikutnya (masih ada sisa)
    PARTIAL --> INSPECTION : Sisa unit terakhir dikembalikan
    PARTIAL --> ISSUE_RECORDED : Sisa unit dinyatakan hilang atau rusak

    INSPECTION --> COMPLETED : Semua unit lolos inspeksi tanpa masalah
    INSPECTION --> ISSUE_RECORDED : Ditemukan kerusakan, kehilangan, atau keterlambatan

    ISSUE_RECORDED --> COMPLETED : Seluruh issue, denda, dan deposit selesai ditangani

    COMPLETED --> [*]
```

#### Tabel Transisi `ReturnStatus`

| From | To | Trigger | Aktor Berwenang | Guard Conditions | Side-Effect Stok & Inventaris | Side-Effect Audit & Operasional |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| *(Baru)* | `NOT_STARTED` | Booking dibuat sampai `RENTED` | `SYSTEM` | Belum ada barang yang dikembalikan. | Mengikuti `BookingStatus`. | Default saat pembuatan `Booking`. |
| `NOT_STARTED` / `PARTIAL` | `PARTIAL` | Pencatatan pengembalian sebagian unit | `ADMIN`, `STAFF` | `Booking.status = RENTED`; total `returnedQuantity + lostQuantity < quantity` pada minimal satu `BookingItem`. | Untuk unit yang kembali fisik: increment `BookingItem.returnedQuantity`, increment `Product.quarantinedStock` + `InventoryMovement(RETURN_TO_QUARANTINE)`. Unit yang belum kembali tetap terikat di `boundUnits`. **TIDAK otomatis layak sewa.** | Buat `ReturnRecord` (`PENDING_INSPECTION`); hitung `lateMinutes` bila melewati `rentalEnd + gracePeriodMinutes`; catat `AuditLog(RETURN_PARTIAL_RECORDED)`. |
| `NOT_STARTED` / `PARTIAL` | `INSPECTION` | Seluruh unit yang disewa telah kembali fisik untuk diperiksa | `ADMIN`, `STAFF` | `Booking.status = RENTED`; semua `BookingItem` memenuhi `returnedQuantity == quantity`. | Seluruh unit yang baru kembali dipindahkan dari `boundUnits` ke `Product.quarantinedStock` (`RETURN_TO_QUARANTINE`); `Booking.status` berubah ke `RETURNED`. **Stok belum tersedia untuk disewa sampai inspeksi lulus.** | Buat `ReturnRecord` (`PENDING_INSPECTION`/`IN_PROGRESS`); hitung keterlambatan server-side; catat `AuditLog(RETURN_IN_INSPECTION)`. |
| `INSPECTION` / `PARTIAL` | `ISSUE_RECORDED` | Inspeksi menemukan kerusakan, kehilangan, atau denda keterlambatan | `ADMIN`, `STAFF` *(penentuan nominal denda/potongan deposit final memerlukan `ADMIN`)* | Minimal satu dari: `quantityDamagedRepairable > 0`, `quantityDamagedUnusable > 0`, `quantityLost > 0`, atau `lateFeeAmount > 0`. Wajib isi `conditionNotes`. | **Unit TIDAK otomatis menjadi layak sewa:** (1) Unit lolos (`quantityReturnedGood`): `quarantinedStock -= q` (`INSPECTION_RELEASE`); (2) Rusak bisa diperbaiki (`quantityDamagedRepairable`): `quarantinedStock -= q`, `maintenanceStock += q` (`MOVE_TO_MAINTENANCE`); (3) Rusak permanen (`quantityDamagedUnusable`): `quarantinedStock -= q`, `rentableStock -= q`, `damagedOrLostCount += q` (`DAMAGE_WRITE_OFF`); (4) Hilang (`quantityLost`): `rentableStock -= q`, `damagedOrLostCount += q` (`LOST_WRITE_OFF`). | Set `ReturnRecord.inspectionStatus = ISSUE_FOUND`; hitung `totalPenaltyAmount`, `depositDeductionAmount`, `depositRefundAmount`, `additionalChargeAmount`; catat `AuditLog(RETURN_ISSUE_RECORDED)`. |
| `INSPECTION` | `COMPLETED` | Seluruh unit lolos inspeksi dalam kondisi baik tanpa denda | `ADMIN`, `STAFF` | Seluruh `BookingItem` sudah kembali (`returnedQuantity == quantity`), `quantityPendingInspection == 0`, tidak ada kerusakan/kehilangan/denda. | `Product.quarantinedStock -= q` melalui `InventoryMovement(INSPECTION_RELEASE)` -> unit kembali tersedia di pool layak sewa. | Set `ReturnRecord.inspectionStatus = PASSED`, `inspectedByUserId`, `inspectedAt`; catat pengembalian deposit penuh (`depositRefundAmount`); `Booking` siap ditutup ke `COMPLETED`; catat `AuditLog(RETURN_INSPECTION_PASSED)`. |
| `ISSUE_RECORDED` | `COMPLETED` | Penyelesaian administrasi denda, potongan deposit, dan penutupan kasus | `ADMIN` | Seluruh unit sudah diputuskan nasib stoknya (`quantityPendingInspection == 0`); potongan deposit dan/atau pelunasan `additionalChargeAmount` sudah terverifikasi. | Tidak ada penambahan stok otomatis untuk unit maintenance/write-off (unit maintenance baru kembali tersedia setelah tindakan eksplisit `RELEASE_FROM_MAINTENANCE` di `/admin/inventaris`). | Update `Booking.depositDeductedAmount`, `depositRefundedAmount`; `Booking` siap ditutup ke `COMPLETED`; catat `AuditLog(RETURN_ISSUE_RESOLVED)`. |

---

## 6. Aturan Keterikatan Stok & Interaksi Lintas-Domain

### 6.1 Matriks Status Booking vs Keterikatan Stok (Anti Double-Counting & Anti Leak)

Untuk menghindari dua bug klasik pada sistem rental — (a) **stok bocor** saat barang baru kembali tetapi belum diinspeksi sehingga langsung dipesan untuk slot bersebelahan `[12, 14)`, dan (b) **double subtraction** saat barang kembali lebih awal — setiap unit fisik hanya boleh dihitung pada **tepat satu** pengurang ketersediaan pada satu waktu:

| `BookingStatus` | Mengikat via `boundUnits(start, end)`? | Mengikat via `quarantinedStock` / `maintenanceStock`? | Penjelasan Perilaku Stok |
| :--- | :---: | :---: | :--- |
| `PENDING` *(hold aktif / grace hold: `holdExpiresAt > NOW() OR paymentStatus IN ('SUBMITTED', 'UNDER_REVIEW', 'PARTIALLY_PAID', 'PAID')`)* | **YA** | Tidak | Mengikat `quantity` pada interval `[rentalStart, rentalEnd)` selama masa hold aktif maupun selama bukti/pembayaran parsial sedang diproses admin, sehingga menjadi komplemen logis 100% terhadap Expiry Job tanpa celah double booking. |
| `PENDING` *(lewat waktu & belum bayar: `holdExpiresAt <= NOW() AND paymentStatus IN ('UNPAID', 'REJECTED')`)* | **TIDAK** | Tidak | Diabaikan oleh query ketersediaan bahkan sebelum cron expiry sempat berjalan (perlindungan *defense-in-depth*), lalu segera ditransisikan ke `EXPIRED` oleh Expiry Job secara idempotent. |
| `CONFIRMED` | **YA** | Tidak | Mengikat penuh `quantity` pada `[rentalStart, rentalEnd)`. |
| `PREPARING` | **YA** | Tidak | Mengikat penuh `quantity` pada `[rentalStart, rentalEnd)`. |
| `RENTED` *(normal & partial return)* | **YA** *(sisa belum kembali: `quantity - returnedQuantity - lostQuantity`)* | **YA** *(khusus `returnedQuantity` yang sudah diterima masuk `quarantinedStock`)* | Jika overdue (`NOW() > rentalEnd` dan masih ada unit belum kembali), batas akhir efektif diperluas menjadi `GREATEST(rentalEnd, NOW())` sehingga unit yang belum kembali tidak bisa dipesan pada slot langsung berikutnya. |
| `RETURNED` *(menunggu inspeksi / penyelesaian issue)* | **TIDAK** *(karena seluruh unit telah dipindah saat transisi `RETURNED`)* | **YA** *(seluruh unit fisik kembali berada di `quarantinedStock` hingga inspeksi selesai)* | Memastikan stok **tetap terikat** (tidak dapat disewa bahkan untuk interval bersebelahan `[12, 14)`) selama proses inspeksi berlangsung, tanpa double-counting apabila pelanggan mengembalikan lebih awal. |
| `COMPLETED` | **TIDAK** | Hanya unit yang dipindah ke `maintenanceStock` | Unit lolos inspeksi dilepas (`INSPECTION_RELEASE`). Unit rusak tetap di `maintenanceStock` (atau sudah di-write-off dari `rentableStock`) sampai diperbaiki manual oleh Admin. |
| `CANCELLED` | **TIDAK** | Tidak | Ikatan stok dilepas penuh dan tercatat di `AuditLog`. |
| `EXPIRED` | **TIDAK** | Tidak | Ikatan stok dilepas tepat sekali secara idempotent dan tercatat di `AuditLog`. |

### 6.2 Rumus Pasti Ketersediaan Stok & Invariant

Untuk setiap `productId` dan rentang permintaan `[reqStart, reqEnd)` (`reqEnd > reqStart`):

```text
availableStock(productId, reqStart, reqEnd) =
  MAX(
    0,
    product.rentableStock
      - boundUnits(productId, reqStart, reqEnd)
      - product.maintenanceStock
      - product.quarantinedStock
  )
```

Di mana `boundUnits(productId, reqStart, reqEnd)` adalah:

```text
SUM(bi.quantity - bi.returnedQuantity - bi.lostQuantity)
dari `booking_items bi` JOIN `bookings b ON b.id = bi.booking_id`
WHERE bi.product_id = :productId
  AND (
    (
      b.status = 'PENDING'
      AND (
        b.hold_expires_at > NOW()
        OR b.payment_status IN ('SUBMITTED', 'UNDER_REVIEW', 'PARTIALLY_PAID', 'PAID')
      )
    )
    OR b.status IN ('CONFIRMED', 'PREPARING', 'RENTED')
  )
  AND b.rental_start < :reqEnd
  AND (
    CASE
      WHEN b.status = 'RENTED' THEN GREATEST(b.rental_end, NOW())
      ELSE b.rental_end
    END
  ) > :reqStart
```

> **Komplemen Logis terhadap Expiry Job:** Predikat `PENDING` yang mengikat stok (`b.hold_expires_at > NOW() OR b.payment_status IN ('SUBMITTED', 'UNDER_REVIEW', 'PARTIALLY_PAID', 'PAID')`) adalah negasi eksak dari predikat Expiry Job (`b.hold_expires_at <= NOW() AND b.payment_status IN ('UNPAID', 'REJECTED')`), sehingga tidak ada kondisi di mana sebuah booking luput dari expiry tetapi stoknya terlepas ke pelanggan lain.

**Invariant yang wajib selalu dijaga di dalam transaksi database:**
1. `product.rentableStock >= 0`, `product.maintenanceStock >= 0`, `product.quarantinedStock >= 0`.
2. `product.maintenanceStock + product.quarantinedStock <= product.rentableStock`.
3. `bookingItem.returnedQuantity + bookingItem.lostQuantity <= bookingItem.quantity`.
4. Setiap perubahan pada `rentableStock`, `maintenanceStock`, atau `quarantinedStock` **WAJIB** dijalankan dalam transaksi atomik bersama pembuatan baris `InventoryMovement` dan (untuk aksi admin) `AuditLog`.

### 6.3 Rumus Finansial & Pemisahan Deposit vs Pendapatan Sewa (`BigInt` Rupiah)

Seluruh perhitungan dieksekusi di server (bukan di browser):

- **Per Item (`BookingItem`):**
  - `lineSubtotal = unitPricePerPeriod * BigInt(rentalPeriods) * BigInt(quantity)`
  - `effectiveUnitDeposit = storeSetting.depositEnabled ? product.depositAmount : 0n` *(Opsi A: deposit opsional dengan default `depositEnabled = false` dan `depositAmount = 0n`)*
  - `lineDepositTotal = effectiveUnitDeposit * BigInt(quantity)`
- **Header Booking (`Booking`):**
  - `itemsSubtotal = SUM(lineSubtotal)`
  - `rentalTotalAmount = itemsSubtotal + deliveryFee + pickupFee + otherApprovedFees - discountAmount` *(dasar pengakuan **Pendapatan Sewa** pada laporan admin; wajib `>= 0`)*
  - `depositTotalAmount = SUM(lineDepositTotal)` *(dicatat sebagai **Dana Jaminan / Kewajiban**, TIDAK pernah digabung ke omzet sewa)*
  - `grandTotalDue = rentalTotalAmount + depositTotalAmount` *(ditampilkan terpisah kepada pelanggan: rincian sewa + ongkir + diskon vs rincian dana jaminan)*
- **Penyelesaian Pengembalian (`ReturnRecord`):**
  - `totalPenaltyAmount = lateFeeAmount + damageFeeAmount + lossFeeAmount`
  - `depositDeductionAmount = MIN(depositTotalAmount, totalPenaltyAmount)` *(sesuai kebijakan deposit pemilik)*
  - `depositRefundAmount = depositTotalAmount - depositDeductionAmount`
  - `additionalChargeAmount = MAX(0, totalPenaltyAmount - depositTotalAmount)` *(jika denda/kehilangan melebihi deposit)*

### 6.4 Aturan Penjaga Lintas-Domain (Cross-Domain Invariants)

1. **Upload Bukti != Lunas:** `POST` upload `PaymentProof` hanya boleh memvalidasi file, menyimpan ke object storage privat, dan mengubah status ke `SUBMITTED`. Tidak ada endpoint publik yang diizinkan menulis `PaymentStatus = PAID` atau `BookingStatus = CONFIRMED`.
2. **Konfirmasi Booking Memerlukan Verifikasi Manusia:** Transisi `BookingStatus: PENDING -> CONFIRMED` hanya dapat dijalankan oleh `ADMIN` terautentikasi bersamaan atau sesudah verifikasi manual `Payment`.
3. **Pengembalian Bermasalah Tidak Auto-Restock:** `ReturnItem` dengan status `quantityPendingInspection > 0`, `quantityDamagedRepairable > 0`, `quantityDamagedUnusable > 0`, atau `quantityLost > 0` tidak pernah mengembalikan unit ke stok siap sewa secara otomatis.
4. **Rilis Maintenance Harus Eksplisit:** Unit pada `maintenanceStock` hanya dapat kembali tersedia melalui aksi eksplisit `ADMIN` (`InventoryMovement(RELEASE_FROM_MAINTENANCE)` + `AuditLog`).

---

## 7. Keputusan Opsi A Terkonfirmasi & Placeholder Data Resmi (PRD §12)

Tabel berikut membedakan secara tegas **keputusan operasional Opsi A yang telah dikunci pemilik** dari **item data/aset resmi yang tetap berstatus PLACEHOLDER** sampai sign-off Fase 6 (tanpa mengarang data bisnis):

| Area | Kolom / Tabel Terkait | Status | Keputusan Opsi A / Catatan Konfirmasi |
| :--- | :--- | :--- | :--- |
| **Aturan Durasi Sewa (BQ-01)** | `StoreSetting.rentalDurationMode` | `TERKONFIRMASI (OPSI A)` | Default **`CALENDAR_DAY`** (hari kalender), tetap dapat dikonfigurasi ke `PERIOD_24H` melalui `/admin/pengaturan`. |
| **Turnaround Buffer (BQ-02)** | `StoreSetting.turnaroundBufferMinutes` | `TERKONFIRMASI (OPSI A)` | Default **`0` menit** (slot bersebelahan `[10, 12)` dan `[12, 14)` diizinkan karena toko memiliki stok cadangan; tetap configurable, dan barang kembali rusak/belum inspeksi tetap masuk `quarantinedStock`). |
| **Skema DP vs Lunas (BQ-03)** | `StoreSetting.allowPartialPaymentConfirmation`, `requireFullPaymentForHandover` | `TERKONFIRMASI (OPSI A)` | **Bisa keduanya:** `allowPartialPaymentConfirmation = true` (`PARTIALLY_PAID` maupun `PAID` dapat mengonfirmasi `PENDING -> CONFIRMED`), `requireFullPaymentForHandover = false` (dapat diaktifkan bila nanti pelunasan wajib sebelum serah-terima). |
| **Deposit Opsional (BQ-04)** | `StoreSetting.depositEnabled`, `Product.depositAmount` | `TERKONFIRMASI (OPSI A)` | **Opsional:** `depositEnabled = false` default dan `Product.depositAmount = 0n`; bila diaktifkan/non-zero, deposit tetap dicatat & ditampilkan terpisah dari pendapatan sewa. |
| **Masa Hold Booking `PENDING` (BQ-05)** | `StoreSetting.holdDurationMinutes` | `TERKONFIRMASI (OPSI A)` | Default **24 jam (`1440` menit)**, tetap configurable di `/admin/pengaturan`; *grace hold* berlaku selama `paymentStatus IN ('SUBMITTED', 'UNDER_REVIEW', 'PARTIALLY_PAID', 'PAID')`. |
| **Tarif Denda & Grace Period (BQ-06/07)** | `StoreSetting.gracePeriodMinutes`, `lateFeePerPeriod`, `lateFeePolicyNote`, `Product.replacementValue` | `TERKONFIRMASI KOSONG (NULL)` | Nominal tarif denda keterlambatan/kerusakan/kehilangan **dikosongkan (`NULL`)** karena belum ada nominal asli; sistem mendukung input manual opsional oleh `ADMIN` pada `ReturnRecord` dengan jejak `AuditLog`. |
| **Matriks Izin `STAFF` vs `ADMIN` (BQ-08)** | RBAC Server-Side (`UserRole`) | `TERKONFIRMASI (OPSI A)` | Konservatif: `ADMIN` untuk verifikasi/penolakan bayar, override, katalog, pengaturan, laporan keuangan, dan penentuan denda/refund final; `STAFF` untuk operasional harian booking, penyiapan, handover, dan pengembalian awal. |
| **Verifikasi Identitas Handover (BQ-09)** | `Handover.identityVerified`, `recipientIdentityNote` | `TERKONFIRMASI (OPSI A)` | Cek KTP/SIM fisik dicatat lewat flag boolean `identityVerified` (+ catatan singkat opsional) **tanpa** menyimpan foto/scan KTP demi privasi data. |
| **Data & Aset Resmi Toko (BQ-10)** | `StoreSetting.whatsappNumber`, `bankAccountsJson`, `storeAddress`, `mapsUrl`, `operatingHoursJson`, `instagramUrl`, `isStorefrontPublished` | `PLACEHOLDER (NULL)` | Fase 3–5 memakai placeholder terkontrol (`[PLACEHOLDER_*]`, `isStorefrontPublished = false`) sampai sign-off pemilik pada Fase 6. |
| **Katalog, Harga, Deposit, Stok Awal & Foto Asli (BQ-10)** | `Product`, `ProductImage` | `PLACEHOLDER` | Tidak mengarang harga/stok/foto produk asli; data demo dev wajib berlabel `[PLACEHOLDER]` dengan `ProductImage.isPlaceholder = true`. |
| **Zona Pengantaran & Tarif (BQ-10)** | `DeliveryZone` | `PLACEHOLDER` | Area layanan Ciwidey & sekitarnya, biaya antar, biaya jemput, dan minimum order wajib dikonfirmasi pemilik sebelum go-live. |
| **Retensi Data & Privasi Pelanggan** | `StoreSetting.privacyRetentionDays`, `Booking.publicAccessTokenExpiresAt` | `PLACEHOLDER (NULL)` | Lama retensi data pelanggan, bukti transfer, dan masa aktif tautan publik dikonfirmasi sebelum publikasi produksi. |
