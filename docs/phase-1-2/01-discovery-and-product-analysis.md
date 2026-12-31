# Cahaya Outdoor — Analisis Produk, Discovery, Sitemap & User Journeys (Fase 1–2)

> **Status Dokumen:** Final Fase 1–2 (Diselaraskan dengan Keputusan Bisnis **Opsi A** Pemilik)  
> **Versi:** 1.1 • **Tanggal:** 31 Desember 2026  
> **Brand:** Cahaya Outdoor • **Lokasi Operasional:** Ciwidey, Kabupaten Bandung, Jawa Barat  
> **Tema Visual Wajib:** Modern Outdoor Premium  
> **Sumber Rujukan:** [PRD v1.0](file:///d:/Railan/apl/rent/cahaya_outdoor_product_requirements_document_prd_v1_0.md) & [Master AI Build Prompt v1.0](file:///d:/Railan/apl/rent/cahaya_outdoor_master_ai_build_prompt_v1_0.md)

---

## Ringkasan Tujuan Dokumen

Dokumen ini menjadi fondasi bisnis dan produk untuk **Fase 1 (Discovery)** dan sebagian **Fase 2 (Sitemap, User Journeys & Traceability)** proyek **Cahaya Outdoor**. Fokus dokumen ini adalah:
1. Membedah model bisnis rental perlengkapan camping di Ciwidey, pemisahan domain sistem, serta risiko operasional utama.
2. Mendokumentasikan seluruh asumsi teknis/bisnis dan item yang **wajib** berupa konfigurasi/placeholder tanpa mengarang data operasional apa pun.
3. Memisahkan **Pertanyaan Memblokir (Blocking Questions)** dari **Keputusan Non-Blocking**, dilengkapi **Owner Sign-Off Checklist** sebelum go-live.
4. Menyusun **Sitemap Lengkap** (publik & admin) beserta strategi rendering Next.js App Router, kontrol autentikasi/RBAC, dan strategi SEO/structured data terverifikasi.
5. Memetakan **User Journeys End-to-End** (Pelanggan, Staff, Admin) dan seluruh skenario edge-case kritis menggunakan konvensi status eksak PRD §8.
6. Menyediakan **Traceability Matrix** dari `FR-01` s/d `FR-15` dan `NFR` ke rute, modul layanan, dan roadmap implementasi Fase 0–6.

---

## 1. Analisis Mendalam Sistem

### 1.1 Model Bisnis Rental Perlengkapan Camping Ciwidey

Cahaya Outdoor beroperasi sebagai penyedia layanan penyewaan perlengkapan camping di kawasan Ciwidey, Kabupaten Bandung, Jawa Barat. Karakteristik operasional bisnis ini menentukan keputusan arsitektur secara langsung:

- **Permintaan Berbasis Periode & Puncak Musiman:** Penyewaan perlengkapan outdoor memiliki pola permintaan tinggi pada akhir pekan, libur panjang, dan musim liburan. Ketersediaan unit bukan sekadar "stok berkurang seperti e-commerce ritel", melainkan **alokasi kapasitas berbasis rentang waktu** `[rental_start, rental_end)` yang harus akurat lintas pesanan yang saling berdekatan atau tumpang tindih.
- **Dominasi Trafik Mobile & Friksi Rendah:** Mayoritas calon penyewa merencanakan perjalanan outdoor melalui ponsel. Oleh karena itu, alur **guest checkout** (tanpa kewajiban registrasi akun pelanggan pada MVP) dan integrasi **WhatsApp deep link (`wa.me`)** yang terisi otomatis menjadi kunci konversi.
- **Struktur Pendapatan vs Dana Jaminan (Deposit):**
  - Pendapatan sewa berasal dari tarif sewa per unit per periode (default awal PRD 24 jam, dan atas konfirmasi pemilik pada **Opsi A** default aktif ditetapkan ke **hari kalender / `CALENDAR_DAY`**, tetap dapat dikonfigurasi ke `PERIOD_24H` di `/admin/pengaturan`), biaya antar/jemput berbasis zona layanan (`DeliveryZone`), dan biaya tambahan yang disetujui, dikurangi diskon.
  - **Deposit** bersifat **opsional** (`StoreSetting.depositEnabled = false`, `Product.depositAmount = 0` sebagai default Opsi A); apabila diaktifkan atau bernilai non-zero, dana jaminan tetap dicatat dan dilaporkan **terpisah** dari pendapatan sewa serta tunduk pada aturan pengembalian/pemotongan saat serah-terima kembali.
- **Operasional Pembayaran Transfer Manual (Human-in-the-Loop):** Pada MVP, pembayaran menggunakan transfer bank manual dengan unggah bukti transfer oleh pelanggan dan verifikasi manual oleh Admin. Sistem **tidak** mengasumsikan bukti transfer sebagai pembayaran sah sebelum diverifikasi manusia terhadap mutasi bank aktual.
- **Fulfillment Hibrida:** Pelanggan dapat memilih **ambil di toko (pickup)** atau **pengantaran/penjemputan (delivery/pickup service)** berdasarkan zona layanan, tarif, dan aturan minimum order yang dikonfigurasi Admin.
- **Siklus Aset Fisik Berulang:** Perlengkapan yang kembali tidak otomatis langsung siap disewakan kembali. Aset harus melewati pemeriksaan kondisi (inspeksi); unit yang rusak, hilang, atau membutuhkan perawatan/pembersihan ditahan dari stok layak sewa hingga dinyatakan pulih.

### 1.2 Value Proposition

| Segmen Pengguna | Masalah yang Diselesaikan | Value Proposition Cahaya Outdoor |
| :--- | :--- | :--- |
| **Pengunjung & Pelanggan (Penyewa)** | Harus bertanya manual satu per satu lewat chat untuk mengetahui harga, ketersediaan tanggal, dan total biaya; tampilan rental biasa terasa tidak rapi/kurang meyakinkan. | Katalog editorial *Modern Outdoor Premium* yang ramah mobile, cek ketersediaan berdasarkan tanggal sewa secara langsung, transparansi biaya sewa + deposit sebelum checkout, guest checkout cepat, dan ringkasan booking siap kirim ke WhatsApp. |
| **Staff Operasional** | Pencatatan jadwal keluar-masuk barang tersebar di chat/catatan kertas; rawan salah hitung unit atau lupa mencatat kondisi barang saat keluar/kembali. | Daftar booking terpusat, checklist serah-terima keluar yang terstruktur, serta alur pencatatan pengembalian dan inspeksi barang yang jelas per transaksi. |
| **Admin / Pemilik Usaha** | Risiko double booking saat akhir pekan, bukti transfer sulit dilacak, dana deposit tercampur dengan omzet sewa, dan minim data utilisasi peralatan. | PostgreSQL sebagai *single source of truth*, proteksi double booking atomik, antrean verifikasi transfer dengan jejak audit, pemisahan omzet sewa vs deposit, pengaturan bisnis fleksibel, dan laporan operasional untuk pengambilan keputusan. |

### 1.3 Pemisahan Domain Sistem (Modular Bounded Contexts)

Sistem dipisahkan menjadi lima domain utama agar aturan bisnis, hak akses, dan pemeliharaan kode tetap bersih dan terukur:

```mermaid
flowchart LR
    SF["1. Storefront & Discovery"] --> RC["2. Rental Core (Availability, Pricing, Booking)"]
    RC --> MT["3. Manual Transfer Ops (Payment & Verification)"]
    MT --> HR["4. Handover, Return & Inventory Ops"]
    HR --> GOV["5. Governance, Reports & Audit"]
    RC --> GOV
    MT --> GOV
```

1. **Domain Storefront & Discovery**
   - Menangani etalase publik: homepage, katalog dengan pencarian/filter/sort/pagination, halaman kategori, detail produk, informasi bisnis, halaman edukasi (`cara-sewa`, `faq`, `kebijakan-sewa`, `kebijakan-privasi`), serta fondasi SEO (`metadata`, `sitemap.xml`, `robots.txt`, structured data terverifikasi).
   - Membaca data dari PostgreSQL melalui Server Components tanpa mengekspos data internal atau harga/stok yang belum dipublikasikan.
2. **Domain Rental Core (`availability`, `pricing`, `booking`, `delivery`)**
   - Menjadi inti akurasi bisnis: perhitungan ketersediaan stok pada interval `[rental_start, rental_end)` (`timestamptz`, tampilan `Asia/Jakarta`), manajemen keranjang, kalkulasi harga/deposit/ongkir/diskon 100% di server dalam integer Rupiah (`BIGINT`), snapshot harga & deposit ke `booking_items`, pembuatan booking secara atomik dengan proteksi concurrency, manajemen masa berlaku hold `PENDING` (auto-expiry idempotent), dan generator deep link WhatsApp (`wa.me`).
3. **Domain Manual Transfer Ops (`payment`)**
   - Menangani seluruh siklus pembayaran non-gateway: instruksi rekening (dari konfigurasi), unggah bukti transfer secara aman (allowlist ekstensi/MIME, validasi signature, batas ukuran, nama acak, object storage privat), dan alur review manual oleh Admin (`UNPAID` -> `SUBMITTED` -> `UNDER_REVIEW` -> `PARTIALLY_PAID` / `PAID` / `REJECTED` / `REFUNDED`).
   - Memastikan pemisahan status pembayaran dari status booking dan memastikan upload bukti tidak pernah otomatis melunasi tagihan.
4. **Domain Handover, Return & Inventory Ops (`inventory`, `handover`, `return`)**
   - Mengelola stok layak sewa vs stok maintenance/karantina, ledger pergerakan inventaris (`InventoryMovement`), serah-terima barang keluar (checklist jumlah, kondisi awal, waktu, PIC), dan pengembalian barang (inspeksi, pencatatan parsial, kerusakan, kehilangan, keterlambatan, serta implikasi terhadap deposit/biaya ganti rugi).
   - Menegakkan aturan bahwa pengembalian barang yang rusak, hilang, atau belum lolos inspeksi tidak otomatis menambah stok layak sewa.
5. **Domain Governance, Reports & Audit (`audit`, `auth/rbac`, `settings`, `reports`)**
   - Menyediakan autentikasi & otorisasi RBAC (`ADMIN`, `STAFF`) di sisi server, konfigurasi bisnis terpusat (`/admin/pengaturan`), laporan manajerial (booking, pendapatan sewa terpisah dari deposit, pembayaran, utilisasi produk, stok), serta `AuditLog` permanen untuk setiap perubahan status, koreksi harga manual, keputusan pembayaran, dan penyesuaian stok.

### 1.4 Ruang Lingkup MVP vs Out-of-Scope (Penegakan Disiplin Scope)

| In Scope (MVP — PRD §3.1) | Out of Scope (Non-MVP — PRD §3.2) |
| :--- | :--- |
| Website publik lengkap + SEO dasar & data terverifikasi | Payment gateway otomatis & rekonsiliasi mutasi bank otomatis |
| Cek ketersediaan berbasis tanggal/waktu & jumlah unit | Aplikasi mobile native Android / iOS |
| Keranjang & guest checkout (tanpa akun pelanggan wajib) | Dynamic pricing berbasis musim atau lonjakan permintaan |
| Booking atomik di PostgreSQL dengan kode unik + akses aman | Integrasi kurir pihak ketiga & pelacakan GPS real-time |
| WhatsApp deep link (`wa.me`) pre-filled, dikirim oleh pengguna | Chat internal real-time atau WhatsApp Business API otomatis |
| Transfer manual, upload bukti aman, verifikasi manual admin | Program loyalitas, poin, referral, dan multi-cabang |
| Dashboard admin: katalog, stok, booking, bayar, serah-terima, kembali, delivery zones, laporan dasar | Akuntansi perpajakan/ERP penuh di luar laporan operasional dasar |

### 1.5 Analisis Risiko Bisnis & Operasional Utama

| ID | Kategori Risiko | Dampak Bisnis / Operasional | Mitigasi Sistem & Prosedur |
| :--- | :--- | :--- | :--- |
| **R-01** | **Double Booking / Overselling** | Dua pelanggan memesan unit terakhir pada periode tumpang tindih; menyebabkan gagal penuhi pesanan dan merusak reputasi brand. | Validasi ketersediaan ulang di server dalam transaksi DB atomik, locking/concurrency control bebas deadlock, bounded retry, dan tes integrasi konkurensi. |
| **R-02** | **Bukti Transfer Palsu / Nominal Tidak Sesuai** | Barang diserahkan padahal dana belum masuk rekening Cahaya Outdoor. | Verifikasi manusia wajib di `/admin/pembayaran`; upload bukti hanya mengubah payment ke `SUBMITTED` (tidak pernah auto-`PAID`); catat reviewer, waktu, dan alasan. |
| **R-03** | **Upload File Berbahaya** | Eksekusi skrip jahat, penyimpanan file tak sah, atau kebocoran bukti transfer pelanggan lain. | Allowlist tipe/ekstensi, validasi file signature (magic bytes) di server, batas ukuran ketat, nama file acak, penyimpanan object storage privat, akses admin terotorisasi. |
| **R-04** | **Ghost Booking (Hold Menumpuk)** | Stok terkunci terus-menerus oleh booking `PENDING` yang tidak dibayar, menghilangkan peluang penjualan pelanggan lain. | Masa hold `PENDING` yang dapat dikonfigurasi + background job expiry yang idempotent untuk melepas stok tepat sekali dan mencatat audit. |
| **R-05** | **Manipulasi Harga / Stok dari Browser** | Pelanggan nakal mengubah subtotal, ongkir, atau jumlah di client untuk membayar lebih murah. | Server mengabaikan kalkulasi browser, membaca ulang harga/deposit/tarif zona dari PostgreSQL, menghitung dengan `BIGINT`, dan menyimpan snapshot di `booking_items`. |
| **R-06** | **Auto-Restock Barang Rusak / Belum Diinspeksi** | Unit yang robek/basah/rusak dari penyewa sebelumnya langsung terpesan penyewa berikutnya. | Pengembalian masuk status `INSPECTION` / `ISSUE_RECORDED`; unit hanya kembali ke stok layak sewa setelah lolos inspeksi dan dicatat pada pergerakan inventaris. |
| **R-07** | **Informasi Bisnis Tidak Akurat / Fiktif** | Sengketa harga, salah transfer rekening, alamat salah, atau klaim foto palsu yang melanggar kepercayaan pelanggan. | Disiplin ketat **Zero Fabricated Data**: seluruh data belum terverifikasi disimpan sebagai placeholder/konfigurasi dan wajib melewati *Owner Sign-Off Checklist* sebelum launch. |
| **R-08** | **Kebocoran Data Pribadi & IDOR Booking** | Pihak lain menebak kode booking untuk melihat nama, nomor WA, alamat, atau bukti transfer pelanggan. | Kode booking non-guessable + cryptographic access token ter-hash di DB untuk `/booking/[kode]`, minimasi data tampil, otorisasi server-side pada seluruh rute admin, dan kebijakan retensi data. |
| **R-09** | **Batas Koneksi Database Serverless** | Error timeout atau gagal checkout saat lonjakan trafik akhir pekan pada deployment serverless. | Gunakan connection pooler PostgreSQL yang sesuai untuk runtime dan pisahkan direct URL untuk migrasi (arsitektur tetap vendor-neutral). |
| **R-10** | **Scope Creep di Luar MVP** | Keterlambatan rilis dan kompleksitas operasional melebihi kebutuhan awal bisnis. | Penegakan daftar Out-of-Scope PRD §3.2; setiap fitur tambahan di luar MVP wajib melalui mekanisme change request terpisah. |

---

## 2. Asumsi & Placeholder Eksplisit

> **Prinsip Mutlak (PRD §12 & Master Prompt):** Dokumen ini dan seluruh implementasi selanjutnya **TIDAK PERNAH** mengarang harga sewa, jumlah stok, nomor rekening, nomor WhatsApp, alamat rinci, tarif antar/jemput, jam operasional, testimoni pelanggan, konten destinasi spesifik tanpa verifikasi, atau kebijakan bisnis final. Seluruh nilai tersebut wajib berbentuk konfigurasi/placeholder sampai disetujui pemilik.

### 2.1 Daftar Asumsi Teknis & Bisnis (Baseline Arsitektur)

| ID | Domain | Asumsi Baseline | Dasar Rujukan & Catatan |
| :--- | :--- | :--- | :--- |
| **ASM-01** | Mata Uang | Seluruh transaksi menggunakan mata uang tunggal **IDR (Rupiah)** tanpa pecahan sen, disimpan dan dihitung di server sebagai integer `BIGINT`. | PRD §7: dilarang menggunakan floating point untuk nominal rupiah. |
| **ASM-02** | Waktu & Timezone | Seluruh timestamp operasional dan periode sewa disimpan sebagai `timestamptz` (UTC di database) dan ditampilkan/dievaluasi berdasarkan zona waktu bisnis tunggal `Asia/Jakarta` (WIB). | PRD §7 & Master Prompt. |
| **ASM-03** | Semantik Interval | Interval rental menggunakan setengah-terbuka `[rental_start, rental_end)`. Booking `[10, 12)` dan `[12, 14)` tidak tumpang tindih dengan default **Opsi A** `turnaroundBufferMinutes = 0` (karena toko memiliki stok cadangan; tetap configurable di `StoreSetting`, sementara unit rusak/belum inspeksi tetap masuk `quarantinedStock`). | PRD §7, §14 & Keputusan Opsi A (`BQ-02`). |
| **ASM-04** | Satuan Durasi Default | PRD §7 menetapkan default awal 24 jam yang dapat dikonfigurasi ke hari kalender; pada keputusan **Opsi A**, pemilik memilih default aktif **hari kalender (`RentalDurationMode.CALENDAR_DAY`)** yang tetap dapat diubah ke **`PERIOD_24H`** melalui `/admin/pengaturan`. | PRD §7 & Keputusan Opsi A (`BQ-01`): aturan aktif wajib ditampilkan jelas sebelum checkout. |
| **ASM-05** | Model Akun Pelanggan | MVP menggunakan **guest checkout** (tanpa login wajib bagi pelanggan). Pelanggan mengakses detail booking melalui tautan/kode aman `/booking/[kode]` + token akses terverifikasi. | PRD §3.1 & §7. |
| **ASM-06** | Model Stok Produk | Inventaris pada MVP dimodelkan berbasis **kuantitas per SKU/Produk** (`rentableStock`, `maintenanceStock`, `quarantinedStock`), bukan pelacakan serial number per unit fisik individual (kecuali pemilik memintanya secara eksplisit di luar MVP). | Selaras dengan PRD §7 & §13 (*quantity-based rental stock*) serta `schema.draft.prisma`. |
| **ASM-07** | Pemisahan 3 Status | Status `Booking`, `Payment`, dan `Return` disimpan pada kolom/domain terpisah dan tidak digabungkan dalam satu enum tunggal. | PRD §8 (catatan wajib). |
| **ASM-08** | Alur WhatsApp | Aplikasi menyusun deep link `https://wa.me/...` dengan pesan ter-URL-encode yang dapat dibuka di aplikasi/web WhatsApp. Pengiriman pesan tetap dilakukan secara sadar oleh pengguna, bukan broadcast/bot otomatis. | PRD §3.1, §3.2, §9 (FR-07). |
| **ASM-09** | Penyimpanan Media & Bukti | Foto produk (publik) dan bukti transfer (privat) disimpan di object storage eksternal (mis. Cloudinary atau S3-compatible), bukan filesystem lokal serverless. | PRD §13 & Master Prompt. |
| **ASM-10** | Deployment & Portabilitas | Target awal deployment adalah Vercel + PostgreSQL terkelola (mis. Supabase), namun kode aplikasi dan Prisma tetap vendor-neutral (menggunakan variabel lingkungan standar). | Master Prompt (Stack Wajib). |
| **ASM-11** | Bahasa Antarmuka | Antarmuka website publik dan dashboard admin menggunakan **Bahasa Indonesia** yang natural, profesional, dan konsisten dengan karakter *Modern Outdoor Premium*. | PRD & konteks bisnis Ciwidey, Indonesia. |

### 2.2 Daftar Item Wajib Konfigurasi / Placeholder

Seluruh item di bawah ini **wajib** disimpan di `StoreSetting`, tabel katalog/zona, atau environment/CMS konfigurasi dan ditandai eksplisit sebagai placeholder selama fase pengembangan hingga pemilik memberikan persetujuan tertulis:

| ID | Kategori | Item yang Wajib Placeholder / Konfigurasi | Format Placeholder Aman (Dev/Staging) | Risiko Jika Dikarang |
| :--- | :--- | :--- | :--- | :--- |
| **PLH-01** | Identitas Brand | Nama legal badan usaha, logo resmi (SVG/PNG), favicon, tagline resmi | `[PLACEHOLDER_LEGAL_NAME]`, asset mark sementara berlabel *"Logo Resmi Belum Diunggah"* | Pelanggaran merek/identitas bisnis. |
| **PLH-02** | Lokasi & Kontak | Alamat toko lengkap, patokan lokasi, link/koordinat pin Google Maps, email bisnis | `[PLACEHOLDER_STORE_ADDRESS]`, `[PLACEHOLDER_MAPS_URL]`, `[PLACEHOLDER_EMAIL]` | Pelanggan datang ke lokasi yang salah; JSON-LD `LocalBusiness` tidak valid. |
| **PLH-03** | WhatsApp Resmi | Nomor WhatsApp admin/CS (format E.164 tanpa `+` untuk `wa.me`), template pembuka pesan | `NEXT_PUBLIC_WHATSAPP_NUMBER` / `StoreSetting.whatsappNumber = "[PLACEHOLDER_WA_NUMBER]"` | Pesan booking pelanggan terkirim ke nomor salah/orang asing. |
| **PLH-04** | Jam Operasional | Jam buka-tutup harian, hari libur operasional, batas jam ambil/kembali barang | `StoreSetting.operatingHoursJson = null` (placeholder UI: *"Jam Operasional Menunggu Konfirmasi"*) | Konflik jadwal pengambilan/pengembalian di lapangan. |
| **PLH-05** | Pembayaran Manual | Nama bank, nomor rekening, nama pemilik rekening, instruksi transfer tambahan | `StoreSetting.bankAccountsJson = null` (dev placeholder: `[{ bank: "[PLACEHOLDER_BANK]", accountNumber: "[PLACEHOLDER_ACCOUNT_NO]", accountHolder: "[PLACEHOLDER_HOLDER]" }]`) | Pelanggan mentransfer dana ke rekening yang tidak valid. |
| **PLH-06** | Katalog & Harga | Daftar produk riil, kategori, deskripsi, spesifikasi teknis, harga sewa per periode (`BIGINT`), nominal deposit (`BIGINT`), stok layak sewa, nilai ganti rugi rusak/hilang | Data seed development berlabel `[DEMO / PLACEHOLDER]` — **wajib dibersihkan** sebelum go-live | Sengketa harga sewa dan ketidakcocokan stok fisik. |
| **PLH-07** | Aset Fotografi | Foto hero, foto produk asli, foto suasana toko/peralatan Cahaya Outdoor | Komponen placeholder visual eksplisit berlabel *"Placeholder — menunggu foto asli Cahaya Outdoor"* | Melanggar PRD §11: dilarang memakai foto stok sebagai klaim foto produk/lokasi asli. |
| **PLH-08** | Zona & Tarif Antar | Daftar area/zona Ciwidey & sekitarnya, biaya antar (`BIGINT`), biaya jemput (`BIGINT`), minimum order (`BIGINT`), status aktif | Seed tabel `DeliveryZone` dengan label `[PLACEHOLDER_ZONE]` | Salah penagihan ongkos kirim/jemput. |
| **PLH-09** | Kebijakan Rental | Aturan durasi final, masa hold `PENDING`, grace period keterlambatan, tarif denda telat/rusak/hilang, kebijakan pembatalan/reschedule/refund/deposit | Halaman `/kebijakan-sewa` berbanner *"Draft Kebijakan — Menunggu Pengesahan Pemilik"* | Tidak ada dasar hukum operasional saat terjadi sengketa. |
| **PLH-10** | Kebijakan Privasi | Kebijakan pengumpulan data minimal, tujuan pemrosesan, durasi retensi data & bukti transfer, kontak permintaan hapus data | Halaman `/kebijakan-privasi` berbanner *"Draft Privasi — Menunggu Pengesahan Pemilik"* | Risiko kepatuhan privasi data pelanggan. |
| **PLH-11** | Konten Sosial & Bukti Sosial | Domain produksi, tautan Instagram/media sosial resmi, testimoni asli pelanggan, daftar destinasi camping sekitar Ciwidey yang terverifikasi | Section testimoni & destinasi disembunyikan (atau tampil dalam mode placeholder staging) sampai aset terverifikasi tersedia | Klaim testimoni palsu / informasi wisata tidak akurat. |
| **PLH-12** | Pengguna Admin & Staff | Daftar PIC Admin dan Staff sebenarnya beserta email login dan peran RBAC masing-masing | Akun development lokal saja (password tidak di-hardcode di repo) | Akses tidak sah pada dashboard operasional. |

---

## 3. Daftar Keputusan Bisnis & Pertanyaan

Sesuai arahan Master Prompt (*"ajukan hanya pertanyaan yang memblokir, buat daftar keputusan yang perlu disahkan pemilik"*), seluruh ketidakpastian bisnis dipisahkan menjadi **Blocking Questions** dan **Non-Blocking Decisions**.

### 3.1 Pertanyaan Memblokir (Blocking Questions) & Status Keputusan Pemilik (Opsi A)

Seluruh pertanyaan memblokir untuk Fase 3–5 (`BQ-01` s/d `BQ-09` serta kebijakan placeholder `BQ-10`) telah **dikonfirmasi pemilik melalui Keputusan Opsi A**, sehingga pengembangan dapat berlanjut ke **Fase 3 (Design)** dan **Fase 4 (Foundation)**. Pengesahan data operasional nyata & aset resmi (`BQ-10`) tetap menjadi gerbang wajib sebelum **Fase 6 (Launch)**:

| ID | Memblokir Fase | Topik Keputusan | Pertanyaan Spesifik untuk Pemilik | Status & Keputusan Terkunci (Opsi A) |
| :--- | :--- | :--- | :--- | :--- |
| **BQ-01** | Fase 3 (Rental Core) | **Aturan Durasi & Pembulatan Periode** | Apakah sewa dihitung per **24 jam** (default PRD) atau **hari kalender**? | **TERKUNCI (Opsi A):** Default memakai **hari kalender** (`StoreSetting.rentalDurationMode = CALENDAR_DAY`), tetap dapat dikonfigurasi ke `PERIOD_24H` di `/admin/pengaturan`. |
| **BQ-02** | Fase 3 (Rental Core) | **Jeda Inspeksi Antar Booking (Turnaround Buffer)** | Untuk dua booking bersebelahan `[10, 12)` dan `[12, 14)`, apakah barang boleh langsung dipesan di slot berikutnya (buffer = 0) atau butuh jeda wajib? | **TERKUNCI (Opsi A):** Default **`StoreSetting.turnaroundBufferMinutes = 0`** (slot bersebelahan diizinkan karena toko memiliki produk cadangan; tetap configurable, dan unit kembali/rusak tetap masuk `quarantinedStock` sampai lolos inspeksi). |
| **BQ-03** | Fase 3 & 4 (Core & Ops) | **Skema Pembayaran: Lunas vs DP (`PARTIALLY_PAID`)** | Apakah booking dapat menjadi `CONFIRMED` dengan DP (`PARTIALLY_PAID`), atau wajib lunas (`PAID`)? | **TERKUNCI (Opsi A):** **Bisa keduanya** — baik `PARTIALLY_PAID` (DP) maupun `PAID` (lunas) diizinkan untuk `PENDING -> CONFIRMED` (`StoreSetting.allowPartialPaymentConfirmation = true`). Tersedia flag konfigurasi opsional `StoreSetting.requireFullPaymentForHandover` (default `false`) bila kelak serah-terima diwajibkan lunas. |
| **BQ-04** | Fase 3 & 4 (Core & Ops) | **Skema & Pengelolaan Deposit (Dana Jaminan)** | Apakah deposit wajib dipakai, bagaimana perhitungannya, dan bagaimana pemisahannya dari sewa? | **TERKUNCI (Opsi A):** Deposit bersifat **opsional** — `StoreSetting.depositEnabled = false` dan `Product.depositAmount = 0` (`BigInt`) sebagai default. Bila diaktifkan/non-zero, deposit tetap dicatat & ditampilkan terpisah dari pendapatan sewa. |
| **BQ-05** | Fase 3 & 4 (Core & Ops) | **Masa Hold `PENDING` & Interaksi Upload Bukti** | Berapa lama masa tunggu pembayaran (hold) sebelum `EXPIRED`, dan bagaimana jika bukti sudah diunggah? | **TERKUNCI (Opsi A):** Masa hold **24 jam** (`StoreSetting.holdDurationMinutes = 1440`, tetap configurable). *Grace hold* saat pembayaran sudah `SUBMITTED`/`UNDER_REVIEW` tetap berlaku. |
| **BQ-06** | Fase 4 (Operations) | **Kebijakan Denda Keterlambatan, Kerusakan & Kehilangan** | Bagaimana formula denda keterlambatan, kerusakan, dan kehilangan? | **TERKUNCI (Opsi A — Tarif Dikosongkan):** Kolom tarif denda dibiarkan **`null`** karena belum ada nominal asli. Sistem mendukung input nominal manual opsional oleh `ADMIN` pada `/admin/pengembalian` lengkap dengan alasan wajib & jejak `AuditLog`. |
| **BQ-07** | Fase 4 (Operations) | **Kebijakan Pembatalan & Refund** | Apakah pembatalan `CONFIRMED` & pencatatan `REFUNDED` didukung, dan bagaimana aturan potongannya? | **TERKUNCI (Opsi A — Kebijakan Teks Placeholder):** Transisi `CONFIRMED -> CANCELLED` dan pencatatan `REFUNDED` manual berjejak audit disiapkan untuk `ADMIN`; teks aturan potongan pembatalan tetap berupa placeholder (`StoreSetting.cancellationPolicyNote = null`) hingga disahkan sebelum Go-Live. |
| **BQ-08** | Fase 4 (Operations) | **Matriks Izin RBAC: `ADMIN` vs `STAFF`** | Mana aksi khusus `ADMIN` dan mana yang diizinkan untuk `STAFF`? | **TERKUNCI (Opsi A — Default Konservatif):** **`ADMIN`** untuk verifikasi/tolak pembayaran, override harga/diskon/denda manual, CRUD katalog/zona, pembatalan `CONFIRMED`/refund, `/admin/pengaturan`, `/admin/pengguna`, dan `/admin/laporan` keuangan. **`STAFF`** untuk operasional booking harian, persiapan (`PREPARING`), serah-terima (`/admin/serah-terima`), dan penerimaan/inspeksi pengembalian (`/admin/pengembalian`). |
| **BQ-09** | Fase 4 & 6 (Ops & Privacy) | **Verifikasi Identitas Penyewa Saat Serah-Terima** | Apakah serah-terima memeriksa KTP/SIM fisik tanpa menyimpan foto KTP di database? | **TERKUNCI (Opsi A):** Pemeriksaan fisik KTP/SIM di lokasi dicatat sebagai flag boolean `Handover.identityVerified` (default `false`) **tanpa** mengunggah/menyimpan foto atau NIK KTP demi minimasi data. |
| **BQ-10** | Fase 6 (Launch) | **Pengesahan Data Operasional & Aset Resmi (PRD §12)** | Apakah Fase 3–5 berjalan dengan placeholder terkontrol sebelum pengesahan data nyata? | **TERKUNCI (Opsi A untuk Dev/Staging; MASIH MEMBLOKIR FASE 6 LAUNCH):** Ya — Fase 3–5 menggunakan placeholder eksplisit (`[PLACEHOLDER_*]`, `isPlaceholder = true`, `isStorefrontPublished = false`). Seluruh data & aset asli wajib disahkan lewat Checklist §3.3 sebelum publikasi production. |

### 3.2 Keputusan Non-Blocking & Konfigurasi Default Aktif di `/admin/pengaturan`

Seluruh parameter berikut dapat diubah secara dinamis oleh `ADMIN` di `/admin/pengaturan` tanpa mengubah kode aplikasi (dengan nilai default aktif diselaraskan ke **Keputusan Opsi A**):

| ID | Keputusan Operasional | Default Konfigurasi Aktif (Selaras Opsi A) | Lokasi Pengaturan | Catatan Perubahan |
| :--- | :--- | :--- | :--- | :--- |
| **NBQ-01** | Satuan durasi default | `RentalDurationMode.CALENDAR_DAY` (hari kalender, sesuai Opsi A `BQ-01`) | `/admin/pengaturan` (`StoreSetting.rentalDurationMode`) | Dapat diganti ke `PERIOD_24H`; hanya berlaku untuk booking baru (booking lama memakai snapshot). |
| **NBQ-02** | Zona waktu bisnis & tampilan | `Asia/Jakarta` (WIB) | `/admin/pengaturan` (`StoreSetting.businessTimezone`) | Tetap menyimpan `timestamptz` di PostgreSQL. |
| **NBQ-03** | Masa berlaku hold `PENDING` | `StoreSetting.holdDurationMinutes = 1440` (24 jam, sesuai Opsi A `BQ-05`) | `/admin/pengaturan` (Aturan Rental) | Perubahan hanya memengaruhi `holdExpiresAt` booking baru. |
| **NBQ-04** | Perilaku auto-expiry saat bukti sudah diunggah | **Jeda auto-expiry** jika payment sudah berstatus `SUBMITTED`, `UNDER_REVIEW`, `PARTIALLY_PAID`, atau `PAID` (agar tidak membatalkan transaksi yang sedang menunggu/lolos verifikasi manusia) | `/admin/pengaturan` (Aturan Rental) | Admin tetap dapat menolak (`REJECTED`) atau membatalkan secara manual jika bukti tidak valid. |
| **NBQ-05** | Grace period keterlambatan & tarif denda | `StoreSetting.gracePeriodMinutes = null` dan kolom tarif denda `null` (sesuai Opsi A `BQ-06`, tanpa mengarang nominal denda) | `/admin/pengaturan` (Aturan Rental) | Tidak mengubah transaksi pengembalian yang sudah ditutup; admin tetap bisa input denda manual berjejak audit. |
| **NBQ-06** | Turnaround buffer, DP & Deposit | `turnaroundBufferMinutes = 0` (`BQ-02`), `allowPartialPaymentConfirmation = true` & `requireFullPaymentForHandover = false` (`BQ-03`), `depositEnabled = false` (`BQ-04`) | `/admin/pengaturan` (Aturan Rental) | Seluruhnya dapat diubah sewaktu-waktu dari dashboard tanpa migrasi skema; perubahan tidak mengubah snapshot transaksi lama. |
| **NBQ-07** | Tampilan section konten opsional (Destinasi Sekitar, Testimoni, Announcement Bar, Instagram) | **Hidden-when-empty / Feature-flagged**: tidak dirender di publik apabila belum ada konten terverifikasi dari pemilik (termasuk `StoreSetting.isStorefrontPublished = false` sebelum sign-off) | `/admin/pengaturan` (Konten & Tampilan) | Mencegah tampilan kosong yang canggung atau konten fiktif di production. |
| **NBQ-08** | Batas teknis unggah bukti transfer | Allowlist ekstensi/MIME gambar terverifikasi (`image/jpeg`, `image/png`, `image/webp`; PDF opsional bila diaktifkan), validasi magic-bytes, batas ukuran teknis (mis. `5 MB`) | Konfigurasi aplikasi / `/admin/pengaturan` | Ditegakkan di server; tidak percaya `Content-Type` browser. |
| **NBQ-09** | Jumlah item per halaman katalog & dashboard | Pagination standar (mis. 12 produk/halaman di katalog, 20 baris/halaman di tabel admin) | Konfigurasi aplikasi | Mendukung performa query dan target Core Web Vitals. |
| **NBQ-10** | Retensi arsip bukti transfer & data booking | Parameter konfigurasi `StoreSetting.privacyRetentionDays = null` (terdokumentasi pada `/kebijakan-privasi` setelah disahkan pemilik) | `/admin/pengaturan` (Privasi & Retensi) | Menjaga kepatuhan privasi dan efisiensi storage. |

### 3.3 Owner Sign-Off Checklist (Gate Verifikasi Sebelum Go-Live — Mengacu PRD §12)

Seluruh butir di bawah ini wajib diverifikasi dan ditandatangani pemilik Cahaya Outdoor sebelum aplikasi dipublikasikan ke production (Fase 6 Launch):

| No | Kategori (PRD §12) | Item Verifikasi Wajib | Tujuan Pengisian di Sistem | Status | PIC & Tanggal |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **01** | Identitas Brand | Nama legal/brand final, logo resmi, favicon, dan panduan penulisan nama brand telah disahkan. | Aset publik, metadata, header/footer | `[ ]` | `____________` |
| **02** | Lokasi & Kontak | Alamat operasional lengkap di Ciwidey, tautan/koordinat pin Google Maps akurat, nomor WhatsApp resmi aktif, email kontak, dan jam operasional resmi telah diverifikasi. | `/admin/pengaturan`, `/kontak`, JSON-LD `LocalBusiness` | `[ ]` | `____________` |
| **03** | Katalog & Inventaris | Seluruh daftar produk, kategori, foto asli (bukan stok foto/placeholder), spesifikasi, jumlah stok layak sewa aktual, harga sewa per periode, deposit, dan panduan biaya rusak/hilang telah diinput dan dicek ulang. | `/admin/kategori`, `/admin/produk`, `/admin/inventaris` | `[ ]` | `____________` |
| **04** | Aturan Bisnis Rental | Keputusan Opsi A (`BQ-01`–`BQ-09`) telah diverifikasi ulang untuk production beserta teks final kebijakan keterlambatan, pembatalan, refund, dan deposit di `/kebijakan-sewa`. | `/admin/pengaturan`, `/kebijakan-sewa` | `[ ]` | `____________` |
| **05** | Rekening Pembayaran | Daftar bank, nomor rekening, dan nama pemilik rekening penerima transfer manual telah diuji dan dipastikan benar tanpa salah ketik. | `/admin/pengaturan`, `/booking/[kode]` | `[ ]` | `____________` |
| **06** | Pengantaran (Delivery) | Seluruh zona layanan pengantaran/penjemputan, tarif antar, tarif jemput, dan aturan minimum order telah dikonfigurasi dan diuji pada alur `/checkout`. | `/admin/pengaturan` (Delivery Zones), `/checkout` | `[ ]` | `____________` |
| **07** | Akses Admin & Staff | Daftar akun PIC Admin dan Staff final telah dibuat dengan kredensial aman, tidak ada akun seed/demo tersisa, dan matriks izin RBAC (`BQ-08`) telah diverifikasi. | `/admin/pengguna`, Auth & RBAC | `[ ]` | `____________` |
| **08** | Domain, Sosial & Konten | Domain produksi + SSL aktif, tautan Instagram/media sosial terverifikasi, konten destinasi sekitar & testimoni asli (bila diaktifkan) sudah disetujui, serta tidak ada teks/gambar placeholder tersisa. | DNS/Hosting, `/admin/pengaturan`, Homepage | `[ ]` | `____________` |
| **09** | Privasi & Kepatuhan | Teks final `/kebijakan-privasi` (minimasi data, penggunaan data, retensi bukti transfer, kontak penghapusan data) telah disahkan pemilik. | `/kebijakan-privasi`, `/checkout` | `[ ]` | `____________` |
| **10** | Pengujian UAT Lapangan | Pemilik/Staff telah mencoba end-to-end 1 transaksi uji coba (checkout mobile -> WA -> upload bukti -> approve -> handover -> return -> laporan) dan membersihkan data uji sebelum launch. | Staging / Pre-Production UAT | `[ ]` | `____________` |

---

## 4. Sitemap Lengkap (Publik & Admin)

### 4.1 Arsitektur Rute Website Publik

Mencakup seluruh rute pada PRD §5.1, tambahan `/kebijakan-privasi` dari Master Prompt, serta rute teknis SEO:

| Rute | Tujuan & Modul Utama | Strategi Rendering (Next.js App Router) | Autentikasi & Akses | SEO, Metadata & Structured Data |
| :--- | :--- | :--- | :--- | :--- |
| `/` | Homepage *Modern Outdoor Premium*: announcement, navbar, hero editorial, widget pencarian tanggal rental, kategori, produk unggulan, keunggulan, ringkasan cara sewa, destinasi sekitar (terverifikasi), testimoni asli (terverifikasi), tautan Instagram, FAQ ringkas, footer. | **Server Component** (default, fetch katalog unggulan & konfigurasi publik dengan revalidasi terkontrol) + **Client Component islands** khusus untuk date-range search bar, mobile drawer, dan FAQ accordion. | Publik (`Pengunjung`) | `index, follow`; canonical `/`; Open Graph; JSON-LD `LocalBusiness` **hanya jika** identitas, alamat, koordinat, jam buka, dan kontak sudah terverifikasi pemilik. |
| `/katalog` | Eksplorasi seluruh produk: search keyword, filter kategori/harga/ketersediaan berbasis tanggal (`start`, `end`), sorting, pagination. | **Server Component** (baca `searchParams`, query PostgreSQL + `availability` service secara dinamis/no-stale untuk filter tanggal) + **Client Component** untuk form filter, date picker, dan kontrol sort. | Publik (`Pengunjung`) | `index, follow` untuk halaman katalog utama; canonical ke `/katalog` (hindari duplikasi indeks pada kombinasi query filter/tanggal acak via canonical/`noindex` untuk parameter filter kompleks). |
| `/kategori/[slug]` | Daftar produk terkurasi per kategori (mis. tenda, alat tidur, peralatan masak) dengan filter ketersediaan & sorting. | **Server Component** (dynamic data + `generateMetadata` per slug, 404 jika kategori tidak aktif/tidak ada) + **Client Component** untuk filter ketersediaan. | Publik (`Pengunjung`) | `index, follow`; metadata & canonical spesifik kategori; JSON-LD `BreadcrumbList` + `CollectionPage`. |
| `/produk/[slug]` | Detail produk: galeri foto, deskripsi, spesifikasi, harga sewa per periode, nominal deposit, status ketersediaan real-time sesuai date range, pemilih jumlah, estimasi biaya, kebijakan ringkas, produk terkait. | **Server Component** (data produk, spesifikasi, produk terkait, `generateMetadata`) + **Client Component** untuk galeri interaktif, date range picker, cek ketersediaan via API/Server Action, dan tombol tambah ke keranjang. | Publik (`Pengunjung`) | `index, follow`; canonical `/produk/[slug]`; Open Graph foto produk asli; JSON-LD `Product` + `Offer` + `BreadcrumbList` **hanya untuk** produk aktif dengan harga/foto terverifikasi. |
| `/keranjang` | Ringkasan item pilihan, ubah jumlah unit, ubah rentang tanggal sewa, hapus item, validasi ulang stok & estimasi subtotal/deposit. | **Server Component** wrapper + **Client Component** untuk manajemen state keranjang + pemanggilan server untuk re-validasi stok & kalkulasi estimasi. | Publik (`Pengunjung` / `Pelanggan`) | `noindex, nofollow` (halaman transaksional personal). |
| `/checkout` | Form guest checkout: nama penyewa, nomor WhatsApp, email opsional, opsi pickup vs delivery (pilih `DeliveryZone` + alamat detail), konfirmasi tanggal & catatan, tampilan aturan durasi & ringkasan final dari server. | **Server Component** (load daftar `DeliveryZone` aktif & aturan durasi dari konfigurasi) + **Client Component** (React Hook Form + Zod client-side UX; validasi & kalkulasi ulang wajib di server saat submit). | Publik (`Pengunjung` / `Pelanggan`); rate-limited | `noindex, nofollow` (halaman transaksional). |
| `/booking/[kode]` | Halaman status & instruksi booking: kode booking unik, status terpisah (`Booking`, `Payment`, `Return`), rincian item & snapshot harga/deposit/ongkir, batas waktu hold `PENDING`, instruksi rekening transfer, form upload bukti transfer, dan tombol CTA WhatsApp deep link (`wa.me`). | **Server Component** (verifikasi kode + access token kriptografis di server, render snapshot data minimal) + **Client Component** untuk countdown/info batas hold, upload bukti transfer, dan aksi copy kode/rekening. | **Publik Terproteksi Token** (wajib kode booking non-guessable + token akses valid atau mekanisme verifikasi; anti-IDOR, data PII diminimalkan). | `noindex, nofollow`; header `Cache-Control: no-store` agar data pelanggan tidak ter-cache publik. |
| `/cara-sewa` | Panduan visual langkah demi langkah penyewaan, pembayaran manual, serah-terima, dan pengembalian. | **Server Component** statis/revalidated. | Publik | `index, follow`; metadata & canonical spesifik. |
| `/tentang-kami` | Cerita brand Cahaya Outdoor, standar kebersihan/perawatan peralatan, dan komitmen layanan di Ciwidey. | **Server Component** statis/revalidated. | Publik | `index, follow`; metadata & canonical spesifik. |
| `/kontak` | Alamat operasional, embed/tautan pin Maps, nomor WhatsApp resmi, jam operasional, tautan media sosial (mencakup kebutuhan "halaman lokasi" PRD §3.1; opsional menyediakan alias/rute `/lokasi` jika dipisah). | **Server Component** (membaca `StoreSetting` publik terverifikasi) + **Client Component** minimal untuk CTA/salin alamat. | Publik | `index, follow`; JSON-LD `LocalBusiness` hanya jika seluruh field lokasi & kontak telah terverifikasi pemilik. |
| `/faq` | Daftar pertanyaan & jawaban umum seputar sewa, deposit, transfer manual, pengantaran, dan keterlambatan. | **Server Component** + **Client Component** accordion yang aksesibel (keyboard & ARIA). | Publik | `index, follow`; JSON-LD `FAQPage` opsional setelah konten FAQ final disahkan pemilik. |
| `/kebijakan-sewa` | Dokumen kebijakan operasional: aturan durasi sewa, deposit, keterlambatan, kerusakan, kehilangan, pembatalan, dan pengembalian dana. | **Server Component** (membaca konten kebijakan terverifikasi/konfigurasi). | Publik | `index, follow`; metadata & canonical spesifik. |
| `/kebijakan-privasi` | Kebijakan privasi sesuai Master Prompt & PRD §10: prinsip minimasi data, tujuan pemrosesan data pelanggan & bukti transfer, durasi retensi, dan kontak permintaan penghapusan data. | **Server Component**. | Publik | `index, follow`; metadata & canonical spesifik. |
| `/sitemap.xml` & `/robots.txt` | Peta situs otomatis (hanya URL publik indeksabel aktif) dan aturan perayapan (memblokir `/admin`, `/checkout`, `/keranjang`, `/booking`). | **Next.js Metadata Route Handlers** (`app/sitemap.ts`, `app/robots.ts`). | Publik | Wajib aktif sebelum launch; hanya menyertakan kategori & produk berstatus aktif. |

### 4.2 Arsitektur Rute Dashboard Admin (Privat)

Mencakup seluruh rute pada PRD §5.2 ditambah `/admin/login` serta sub-rute operasional yang diperlukan. **Seluruh rute `/admin/*` wajib menerapkan `noindex, nofollow` dan verifikasi autentikasi + RBAC di server (Server Component, Server Action, dan Route Handler — bukan hanya middleware).**

| Rute | Tujuan & Modul Utama | Strategi Rendering | Autentikasi & RBAC (Selaras Opsi A `BQ-08` — Default Konservatif) |
| :--- | :--- | :--- | :--- |
| `/admin/login` | Halaman masuk Staff & Admin via Auth.js (kredensial aman + proteksi rate limit). | **Server Component** wrapper + **Client Component** form login. | Publik (redirect ke `/admin/dashboard` jika sudah login); `noindex, nofollow`. |
| `/admin/dashboard` | Ringkasan KPI: total booking, pendapatan sewa (terpisah dari deposit), jumlah pembayaran menunggu verifikasi, barang sedang disewa, booking jatuh tempo hari ini, dan feed aktivitas audit terbaru. | **Server Component** (query agregasi real-time/dynamic) + **Client Component** untuk grafik Recharts (bila digunakan). | Auth Wajib: `ADMIN` (penuh termasuk metrik finansial); `STAFF` (KPI operasional non-finansial). |
| `/admin/produk` *(+ `/baru`, `/[id]`)* | CRUD produk: nama, slug, kategori, deskripsi, spesifikasi, foto (upload Cloudinary/object storage), harga sewa (`BIGINT`), deposit (`BIGINT`, default `0`), stok layak sewa, status aktif/arsip. | **Server Component** (tabel/detail) + **Client Component** (form React Hook Form + Zod, uploader galeri). | Auth Wajib: `ADMIN` (CRUD penuh); `STAFF` (read-only). |
| `/admin/kategori` | CRUD kategori produk, slug, urutan tampilan, dan status aktif. | **Server Component** + **Client Component** modal/form CRUD. | Auth Wajib: `ADMIN` (CRUD penuh); `STAFF` (read-only). |
| `/admin/inventaris` | Monitoring stok fisik vs stok layak sewa vs stok terikat booking vs maintenance/karantina; input penyesuaian stok manual dan log `InventoryMovement` berjejak audit. | **Server Component** (ledger & filter) + **Client Component** (form penyesuaian stok / pindah status maintenance). | Auth Wajib: `ADMIN` (penuh); `STAFF` (lihat & catat karantina/inspeksi pengembalian). |
| `/admin/booking` *(+ `/[id]`)* | Daftar & tampilan kalender booking dengan pencarian kode/nama/WA, filter status (`Booking`, `Payment`, `Return`), detail transaksi lengkap, perubahan status operasional, dan timeline `AuditLog`. | **Server Component** + **Client Component** (calendar view, filter bar, modal konfirmasi perubahan status). | Auth Wajib: `ADMIN` (penuh termasuk pembatalan `CONFIRMED` & override); `STAFF` (operasional harian & persiapan `PREPARING`). |
| `/admin/pembayaran` | Antrean verifikasi transfer manual: daftar bukti masuk (`SUBMITTED`/`UNDER_REVIEW`), preview gambar bukti dari object storage privat via signed/authorized endpoint, catat nominal terverifikasi, approve (`PAID`/`PARTIALLY_PAID`) atau reject (`REJECTED`) dengan alasan wajib, serta pencatatan `REFUNDED`. | **Server Component** + **Client Component** (modal viewer bukti privat & form keputusan review). | Auth Wajib: `ADMIN` Only (verifikasi pembayaran, approval/rejection, dan refund). |
| `/admin/serah-terima` | Daftar booking siap ambil/antar (`CONFIRMED`/`PREPARING`), form checklist item keluar, jumlah diserahkan, verifikasi KTP/SIM fisik (`Handover.identityVerified`, tanpa simpan foto KTP), catatan kondisi awal barang, waktu serah-terima, PIC, transisi ke `RENTED`. | **Server Component** + **Client Component** (checklist interaktif mobile/tablet-friendly untuk petugas lapangan). | Auth Wajib: `ADMIN`, `STAFF`. |
| `/admin/pengembalian` | Daftar booking aktif/kembali (`RENTED`/`RETURNED`), form inspeksi pengembalian per item (kembali baik, kembali sebagian/`PARTIAL`, rusak, hilang, terlambat), pemisahan unit rusak ke karantina/maintenance, pencatatan denda/potongan deposit (`ISSUE_RECORDED` -> `COMPLETED`). | **Server Component** + **Client Component** (form inspeksi item & kalkulasi penyelesaian). | Auth Wajib: `ADMIN` (penuh termasuk input/override denda manual & penutupan finansial); `STAFF` (pencatatan penerimaan & inspeksi fisik). |
| `/admin/pelanggan` | Direktori pelanggan (nama, nomor WA, email opsional, riwayat booking & catatan insiden); tampilan menghormati minimasi data. | **Server Component** + **Client Component** pencarian & pagination. | Auth Wajib: `ADMIN`, `STAFF` (read-only untuk Staff; ekspor/hapus data hanya `ADMIN`). |
| `/admin/laporan` | Laporan periodik: ringkasan jumlah booking, **pendapatan sewa** (dipisah jelas dari **total deposit aktif/dikembalikan**), status pembayaran, utilisasi per produk, dan kesehatan stok. | **Server Component** (agregasi SQL/Prisma berdasarkan rentang tanggal `Asia/Jakarta`) + **Client Component** (filter tanggal & grafik Recharts). | Auth Wajib: `ADMIN` (khusus manajemen/pemilik). |
| `/admin/pengaturan` | Manajemen konfigurasi bisnis & `DeliveryZone`: nomor WA, alamat, pin Maps, jam operasional, rekening bank, aturan durasi, masa hold, grace period, turnaround buffer, zona/tarif antar-jemput & minimum order, teks kebijakan & toggle konten terverifikasi. | **Server Component** + **Client Component** (tab pengaturan + CRUD delivery zones). | Auth Wajib: `ADMIN` Only. |
| `/admin/pengguna` | Manajemen akun Staff & Admin: tambah pengguna, ubah peran (`ADMIN`/`STAFF`), nonaktifkan akun, lihat histori aktivitas login/audit. | **Server Component** + **Client Component** form manajemen pengguna. | Auth Wajib: `ADMIN` Only. |

---

## 5. User Journeys End-to-End

Seluruh alur di bawah ini menggunakan nama status **persis** sesuai PRD §8:
- **Booking Status:** `PENDING`, `CONFIRMED`, `PREPARING`, `RENTED`, `RETURNED`, `COMPLETED`, `CANCELLED`, `EXPIRED`
- **Payment Status:** `UNPAID`, `SUBMITTED`, `UNDER_REVIEW`, `PARTIALLY_PAID`, `PAID`, `REJECTED`, `REFUNDED`
- **Return Status:** `NOT_STARTED`, `PARTIAL`, `INSPECTION`, `COMPLETED`, `ISSUE_RECORDED`

### 5.1 Diagram Alur End-to-End (Happy Path Lintas Peran)

```mermaid
flowchart TD
    A["Pelanggan buka / atau /katalog (Mobile-First)"] --> B["Pilih tanggal sewa dan jumlah unit"]
    B --> C["Server cek availability interval start-end"]
    C --> D["Tambah ke /keranjang lalu ke /checkout (Guest)"]
    D --> E["Server validasi, hitung BIGINT, lock stok, buat Booking"]
    E --> F["Booking: PENDING | Payment: UNPAID | Return: NOT_STARTED"]
    F --> G["Halaman /booking/kode: Klik WhatsApp deep link dan transfer manual"]
    G --> H["Pelanggan unggah bukti transfer tervalidasi"]
    H --> I["Payment: SUBMITTED (Booking tetap PENDING)"]
    I --> J["Admin cek mutasi bank di /admin/pembayaran (UNDER_REVIEW)"]
    J --> K["Admin Approve: Payment PAID atau PARTIALLY_PAID -> Booking CONFIRMED"]
    K --> L["Staff/Admin siapkan barang: Booking PREPARING"]
    L --> M["Serah-terima di /admin/serah-terima: Booking RENTED"]
    M --> N["Barang kembali di /admin/pengembalian: Booking RETURNED, Return INSPECTION"]
    N --> O["Inspeksi lolos 100 persen: Return COMPLETED, stok kembali layak sewa"]
    O --> P["Booking COMPLETED + Deposit diproses sesuai kebijakan"]
```

### 5.2 Journey 1: Pelanggan (Mobile-First, Guest Checkout, WhatsApp & Upload Bukti)

| Tahap | Rute | Aksi Pelanggan | Respons Sistem & Aturan Bisnis | Transisi Status |
| :--- | :--- | :--- | :--- | :--- |
| **1. Discovery** | `/` -> `/katalog` atau `/kategori/[slug]` | Membuka situs di ponsel, memilih tanggal mulai & selesai (WIB/`Asia/Jakarta`), mencari atau memfilter perlengkapan. | Server memvalidasi rentang tanggal (`rental_start < rental_end`) dan menghitung ketersediaan real-time pada interval `[rental_start, rental_end)` dikurangi booking aktif, hold aktif, dan maintenance/karantina. | — |
| **2. Evaluasi Produk** | `/produk/[slug]` | Melihat galeri, spesifikasi, harga per periode, nominal deposit (terpisah dari sewa), aturan durasi aktif, memilih jumlah unit, lalu menambahkan ke keranjang. | Sistem menampilkan status stok tersedia untuk tanggal tersebut dan estimasi biaya awal tanpa horizontal overflow di layar mobile. | — |
| **3. Review Keranjang** | `/keranjang` | Menyesuaikan jumlah unit atau mengganti rentang tanggal. | Server melakukan re-validasi stok dan menghitung ulang estimasi subtotal, deposit, dan jumlah periode. | — |
| **4. Guest Checkout** | `/checkout` | Mengisi nama lengkap, nomor WhatsApp, email opsional, memilih **Pickup** atau **Delivery** (memilih zona layanan + alamat detail), membaca ringkasan aturan durasi & kebijakan, lalu menekan *"Buat Booking"*. | Server memvalidasi schema Zod, mengabaikan total dari browser, membaca ulang harga/deposit/ongkir dari PostgreSQL, menghitung total dengan `BIGINT`, mengunci stok secara atomik, menyimpan snapshot ke `booking_items`, membuat kode booking non-guessable + hash access token, dan mencatat `AuditLog`. | Booking: `PENDING`<br>Payment: `UNPAID`<br>Return: `NOT_STARTED` |
| **5. Konfirmasi WhatsApp** | `/booking/[kode]` | Melihat kode booking, rincian tagihan, batas waktu hold `PENDING`, instruksi rekening (dari konfigurasi), lalu mengetuk CTA **"Konfirmasi via WhatsApp"**. | Sistem membangun deep link `wa.me/<nomor_konfigurasi>?text=<pesan_ter_url_encode>` berisi kode booking, tanggal, ringkasan item, dan total. Pengiriman pesan dilakukan sendiri oleh pelanggan di aplikasi WhatsApp. | Tetap: `PENDING` / `UNPAID` / `NOT_STARTED` |
| **6. Pembayaran & Upload Bukti** | `/booking/[kode]` | Melakukan transfer manual di m-banking/ATM, lalu mengunggah foto/file bukti transfer melalui form upload aman. | Server memverifikasi token akses booking, allowlist ekstensi/MIME, file signature (magic bytes), dan batas ukuran; menyimpan ke object storage privat dengan nama acak. **Tidak pernah mengubah status menjadi `PAID`.** | Booking: `PENDING`<br>Payment: `UNPAID` -> `SUBMITTED`<br>Return: `NOT_STARTED` |
| **7. Menunggu & Menerima Konfirmasi** | `/booking/[kode]` | Memantau pembaruan status booking & pembayaran setelah Admin menyelesaikan review. | Setelah Admin menyetujui, halaman menampilkan status `CONFIRMED` beserta jadwal pengambilan/pengantaran. | Booking: `CONFIRMED`<br>Payment: `PAID` (atau `PARTIALLY_PAID`) |
| **8. Penggunaan & Pengembalian** | Fisik / `/booking/[kode]` | Mengambil atau menerima barang saat serah-terima, menggunakan perlengkapan, lalu mengembalikan sesuai jadwal. | Status bergerak mengikuti pencatatan Staff/Admin hingga inspeksi selesai dan transaksi ditutup (`COMPLETED`). | Booking: `PREPARING` -> `RENTED` -> `RETURNED` -> `COMPLETED` |

### 5.3 Journey 2: Staff Operasional (Persiapan, Serah-Terima & Pengembalian)

| Tahap | Rute | Aksi Staff | Respons Sistem & Kontrol RBAC | Transisi Status & Audit |
| :--- | :--- | :--- | :--- | :--- |
| **1. Login & Briefing Harian** | `/admin/login` -> `/admin/dashboard` | Masuk dengan akun `STAFF`, meninjau daftar pengambilan, pengantaran, dan jadwal pengembalian hari ini. | Server memverifikasi sesi Auth.js & role `STAFF`. Rute khusus `ADMIN` (mis. `/admin/pengaturan`, `/admin/pengguna`) ditolak di server. | — |
| **2. Persiapan Barang** | `/admin/booking/[id]` | Mengecek pesanan berstatus `CONFIRMED`, menyiapkan perlengkapan fisik, lalu menandai mulai disiapkan. | Sistem mencatat perubahan status dan aktor pada `AuditLog`. | Booking: `CONFIRMED` -> `PREPARING` |
| **3. Serah-Terima Keluar** | `/admin/serah-terima` | Memverifikasi KTP/SIM fisik & kode booking penyewa (`Handover.identityVerified`, tanpa menyimpan foto KTP), memastikan syarat pembayaran (`StoreSetting.requireFullPaymentForHandover`, default `false` pada Opsi A), mengisi checklist setiap item, jumlah unit keluar, dan kondisi awal barang, lalu simpan serah-terima. | Sistem menyimpan `Handover` (`identityVerified`, `handedOverAt`, PIC) & `HandoverItem`, mencatat pergerakan keluar pada `InventoryMovement`, serta menulis `AuditLog`. | Booking: `PREPARING` -> `RENTED` |
| **4. Penerimaan Barang Kembali** | `/admin/pengembalian` | Menerima barang dari pelanggan (atau saat penjemputan), mencatat waktu kembali aktual dan memulai inspeksi fisik item per item. | Sistem membandingkan waktu kembali vs `rental_end + grace_period`, memindahkan unit yang diterima ke `quarantinedStock` (`RETURN_TO_QUARANTINE`, belum otomatis dilepas ke stok siap sewa). Bila pengembalian **parsial**, `Booking` **tetap `RENTED`** agar sisa unit yang belum kembali tetap terikat di `boundUnits`. Transisi `RENTED -> RETURNED` hanya terjadi ketika seluruh unit pada semua `BookingItem` telah dikembalikan atau dinyatakan hilang (`returnedQuantity + lostQuantity == quantity`). | Parsial: Booking tetap `RENTED`, Return `NOT_STARTED` -> `PARTIAL`<br>Lengkap: Booking `RENTED` -> `RETURNED`, Return `NOT_STARTED`/`PARTIAL` -> `INSPECTION` |
| **5. Penyelesaian Inspeksi Normal** | `/admin/pengembalian` | Mengonfirmasi seluruh unit kembali lengkap, tepat waktu, dan dalam kondisi layak sewa. | Sistem mencatat `ReturnRecord`/`ReturnItem`, mengembalikan jumlah unit ke stok layak sewa melalui `InventoryMovement`, menulis `AuditLog`, dan menyelesaikan booking (serta memicu catatan pengembalian deposit jika ada). | Return: `INSPECTION` -> `COMPLETED`<br>Booking: `RETURNED` -> `COMPLETED` |

### 5.4 Journey 3: Admin (Pemilik / Pengelola Bisnis)

| Tahap | Rute | Aksi Admin | Respons Sistem & Kontrol Bisnis | Transisi Status & Audit |
| :--- | :--- | :--- | :--- | :--- |
| **1. Setup & Pemeliharaan Bisnis** | `/admin/pengaturan`, `/admin/kategori`, `/admin/produk`, `/admin/inventaris` | Mengonfigurasi WA, rekening, jam buka, aturan durasi/hold/grace, `DeliveryZone`, katalog produk, harga, deposit, dan stok fisik. | Validasi server-side; perubahan harga/deposit katalog **tidak mengubah** transaksi lama karena booking menyimpan snapshot di `booking_items`. Setiap perubahan konfigurasi & stok dicatat di `AuditLog` & `InventoryMovement`. | — |
| **2. Verifikasi Transfer Manual** | `/admin/pembayaran` | Membuka antrean bukti `SUBMITTED`, menandai sedang ditinjau (`UNDER_REVIEW`), membuka bukti dari storage privat via URL terotorisasi, mencocokkan mutasi bank nyata, lalu menyetujui (`PAID` atau `PARTIALLY_PAID`) dengan nominal terverifikasi atau menolak (`REJECTED`) dengan alasan wajib. | Server memvalidasi otorisasi `ADMIN`, mencatat reviewer, waktu, nominal, dan alasan di `Payment`/`PaymentProof` serta `AuditLog`. Jika disetujui sesuai kebijakan (`BQ-03`), booking berubah menjadi `CONFIRMED`. | Payment: `SUBMITTED` -> `UNDER_REVIEW` -> `PAID` / `PARTIALLY_PAID` / `REJECTED`<br>Booking: `PENDING` -> `CONFIRMED` (jika syarat terpenuhi) |
| **3. Penanganan Eskalasi & Refund** | `/admin/pengembalian`, `/admin/pembayaran`, `/admin/booking/[id]` | Meninjau kasus `ISSUE_RECORDED` (rusak/hilang/telat), menetapkan biaya denda/potongan deposit atau memproses pengembalian dana/deposit (`REFUNDED`), serta menindaklanjuti perbaikan unit di `/admin/inventaris`. | Setiap koreksi nominal manual, potongan deposit, perubahan stok rusak/hilang, dan status `REFUNDED` mewajibkan catatan alasan dan tercatat di `AuditLog`. Setelah isu tuntas, `ReturnStatus` ditutup ke `COMPLETED` (riwayat isu tetap tersimpan di `ReturnRecord.inspectionStatus = ISSUE_FOUND`, `ReturnItem`, dan `AuditLog`) sebelum menutup booking. | Return: `ISSUE_RECORDED` -> `COMPLETED`<br>Payment: `...` -> `REFUNDED` (bila ada refund)<br>Booking: `RETURNED` -> `COMPLETED` |
| **4. Evaluasi Laporan & Governance** | `/admin/laporan`, `/admin/pengguna` | Meninjau performa booking, **pendapatan sewa** (terpisah dari deposit), pembayaran tertunda, utilisasi produk tertinggi/terendah, serta mengelola akun `STAFF`/`ADMIN`. | Laporan menggunakan data terverifikasi dari PostgreSQL dalam `BIGINT` Rupiah dengan pemisahan ketat antara omzet sewa dan kas deposit. | — |

### 5.5 Edge-Case Journeys (Skenario Kritis)

#### Edge Case A: Hold `PENDING` Kedaluwarsa (`EXPIRED`)
1. **Pemicu:** Pelanggan menyelesaikan checkout (`Booking: PENDING`, `Payment: UNPAID`, stok terikat sementara) namun tidak melakukan pembayaran & tidak mengunggah bukti hingga waktu `now() > holdExpiresAt`.
2. **Proses Sistem (Idempotent Expiry Job):**
   - Scheduled job/cron memindai booking dengan `status = PENDING`, `holdExpiresAt <= now()`, dan `paymentStatus IN ('UNPAID', 'REJECTED')` (bukan `SUBMITTED`/`UNDER_REVIEW`/`PARTIALLY_PAID`/`PAID`).
   - Di dalam transaksi atomik dengan kondisi `WHERE status = 'PENDING'`, sistem mengubah status booking menjadi `EXPIRED`, melepas keterikatan stok tepat satu kali (eksekusi ulang job tidak menggandakan pelepasan atau audit), dan menulis `AuditLog` dengan aktor sistem (`SYSTEM_EXPIRY_JOB`).
3. **Pengalaman Pelanggan:** Saat membuka `/booking/[kode]`, pelanggan melihat status `EXPIRED`, tombol unggah bukti dinonaktifkan, dan tersedia CTA *"Cek Ketersediaan & Buat Booking Baru"* yang mengarah kembali ke `/katalog`.
4. **Race Condition Upload vs Expiry:** Jika pelanggan menekan unggah bukti pada detik yang sama dengan cron expiry, transaksi database memastikan hanya salah satu yang menang: jika `EXPIRED` lebih dulu, upload ditolak ramah (*"Batas waktu pembayaran telah habis"*) dan file tidak disimpan; jika `SUBMITTED` lebih dulu, expiry job melewati booking tersebut agar Admin dapat meninjau bukti.

#### Edge Case B: Bukti Transfer Ditolak (`REJECTED`)
1. **Sub-kasus B1 — Validasi Teknis Gagal Saat Upload:** Pelanggan mengunggah file bukan gambar/ekstensi terlarang, file rusak/spoofed `Content-Type`, atau melebihi batas ukuran. Server langsung menolak request sebelum menyimpan ke object storage, status payment tetap `UNPAID`, dan tampil pesan validasi jelas di mobile.
2. **Sub-kasus B2 — Penolakan Manual oleh Admin:** Bukti tersimpan (`SUBMITTED`), Admin meninjau (`UNDER_REVIEW`) dan menemukan bukti buram, nominal kurang/tidak sesuai, atau tidak ada dana masuk di mutasi bank.
   - Admin menekan **Tolak** dan **wajib** mengisi alasan penolakan.
   - Payment berubah menjadi `REJECTED`, `AuditLog` mencatat reviewer + alasan.
   - Booking tetap `PENDING` selama masih dalam batas hold (atau jendela unggah ulang sesuai kebijakan `BQ-05`).
   - Pelanggan melihat status `REJECTED` beserta alasan dari Admin di `/booking/[kode]`, dapat menghubungi admin lewat tombol WhatsApp, dan dapat mengunggah ulang bukti baru (membuat entri `PaymentProof` baru tanpa menghapus bukti lama demi jejak audit, lalu mengembalikan status payment ke `SUBMITTED`).
   - Jika pelanggan tidak memperbaiki bukti hingga masa hold habis, booking berakhir menjadi `EXPIRED` dan stok dilepas.

#### Edge Case C: Rebutan Stok Terakhir (Concurrent Booking Race Condition)
1. **Situasi:** Produk X memiliki `1 unit` tersedia pada interval `[2026-06-12 10:00 WIB, 2026-06-14 10:00 WIB)`. Pelanggan A dan Pelanggan B membuka `/checkout` secara bersamaan dan sama-sama menekan *"Buat Booking"*.
2. **Mekanisme Server:**
   - Kedua permintaan masuk ke `booking.createBooking()` yang membuka transaksi PostgreSQL dan mengunci baris produk terkait secara konsisten (urutan deterministik by `productId` untuk mencegah deadlock).
   - Transaksi A mengevaluasi stok tersedia (`1 >= 1`), membuat booking `PENDING`, mengikat `1` unit, dan commit.
   - Transaksi B (setelah lock dilepas atau saat retry terbatas jika terjadi serialization conflict) mengevaluasi ulang stok tersedia (`0 < 1`) lalu gagal secara bersih tanpa membuat booking.
3. **Pengalaman Pengguna:** Pelanggan A diarahkan ke `/booking/[kode]` dengan sukses. Pelanggan B menerima pesan ramah pengguna (*"Maaf, stok untuk [Nama Produk] pada tanggal yang dipilih baru saja habis dipesan. Silakan ubah tanggal atau jumlah unit."*), data form input pelanggan tetap terjaga agar tidak perlu mengetik ulang.

#### Edge Case D: Barang Kembali Rusak, Hilang, Sebagian, atau Terlambat
1. **Barang Kembali Sebagian (`PARTIAL`):** Pelanggan menyewa 3 tenda tetapi baru mengembalikan 2 tenda. Staff mencatat qty kembali = 2 di `/admin/pengembalian` -> `Return: PARTIAL`, sedangkan **`Booking` WAJIB tetap `RENTED`** (bukan `RETURNED`) agar sisa 1 unit yang belum kembali tetap terikat pada `boundUnits`. Sementara itu, 2 unit yang sudah kembali langsung masuk `quarantinedStock` (via `RETURN_TO_QUARANTINE`) hingga lolos inspeksi (`INSPECTION_RELEASE`). Transisi `Booking: RENTED -> RETURNED` hanya terjadi ketika seluruh unit pada semua `BookingItem` sudah dikembalikan atau dinyatakan hilang (`returnedQuantity + lostQuantity == quantity`).
2. **Barang Terlambat:** Waktu pengembalian aktual melewati `rental_end + grace_period`. Sistem menandai status keterlambatan dan durasi telat, menempatkan `Return: INSPECTION` -> `ISSUE_RECORDED`, serta menghitung/mencatat biaya keterlambatan sesuai kebijakan `BQ-06` + `AuditLog`.
3. **Barang Rusak / Perlu Perawatan:** Saat inspeksi ditemukan kerusakan (mis. frame patah, kain robek, basah berat/kotor ekstrem). Staff/Admin mencatat jumlah unit rusak pada `ReturnItem` -> `Return: ISSUE_RECORDED`. **Aturan Mutlak:** unit kembali langsung masuk `quarantinedStock` (via `RETURN_TO_QUARANTINE`) dan unit rusak **tidak** otomatis dikembalikan ke stok siap sewa, melainkan tetap tertahan di `quarantinedStock` / dipindahkan ke `maintenanceStock` (atau `DAMAGE_WRITE_OFF`) melalui `InventoryMovement`. Biaya perbaikan/potongan deposit dicatat dan diverifikasi Admin.
4. **Barang Hilang:** Unit dinyatakan hilang -> `Return: ISSUE_RECORDED`, stok fisik/layak sewa dikurangi melalui `InventoryMovement` bertipe kehilangan (*loss/write-off*) setelah konfirmasi Admin, dan tagihan ganti rugi/pemotongan deposit dicatat.
5. **Penutupan Kasus:** Setelah isu selesai secara operasional & finansial (ganti rugi lunas atau deposit dipotong/dikembalikan `REFUNDED`, serta penanganan stok rusak/hilang selesai), `ReturnStatus` bertransisi `ISSUE_RECORDED -> COMPLETED` (riwayat isu tetap tersimpan permanen pada `ReturnRecord.inspectionStatus = ISSUE_FOUND`, `ReturnItem`, dan `AuditLog`), lalu Admin menutup booking sehingga `BookingStatus` bertransisi `RETURNED -> COMPLETED`.

#### Edge Case E: Tampering Payload di Browser & Booking Bersebelahan
- **Tampering Harga/Diskon/Ongkir:** Jika klien memodifikasi request checkout (mis. mengganti harga menjadi `0` atau memalsukan zona gratis), server mengabaikan seluruh nilai finansial dari payload klien, menghitung ulang dari PostgreSQL (`BIGINT`), dan memvalidasi keaktifan produk & `DeliveryZone`.
- **Booking Bersebelahan `[10, 12)` dan `[12, 14)`:** Karena semantik interval setengah-terbuka, kondisi overlap adalah `existing.rentalStart < requested.rentalEnd AND existing.rentalEnd > requested.rentalStart`. Dengan demikian, booking yang berakhir tepat pukul `12:00` tidak dianggap bentrok dengan booking yang dimulai pukul `12:00` (kecuali pemilik menetapkan turnaround buffer pada `BQ-02`).

---

## 6. Traceability Matrix (FR, NFR & Roadmap Fase 0–6)

### 6.1 Pemetaan Kebutuhan Fungsional (`FR-01` s/d `FR-15`)

| ID | Modul (PRD §9) | Ringkasan Kriteria Kebutuhan | Rute Terkait | Domain Service / Modul Teknis | Entitas / Status Kunci | Roadmap (PRD §15) | Skenario Uji Utama (PRD §14) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-01** | Katalog | Cari produk, filter kategori/harga/ketersediaan, sort, pagination. | `/`, `/katalog`, `/kategori/[slug]` | `catalog` query + `availability` | `Category`, `Product`, `ProductImage` | Fase 2 (Storefront) | Produk tersedia tampil akurat; responsif mobile. |
| **FR-02** | Detail produk | Tampilkan foto, deskripsi, spesifikasi, harga, deposit, kebijakan. | `/produk/[slug]` | `catalog`, `settings` | `Product`, `ProductImage`, `StoreSetting` | Fase 2 (Storefront) | Harga & deposit tampil terpisah; placeholder jelas bila belum ada foto asli. |
| **FR-03** | Availability | Hitung stok tersedia berdasarkan rentang waktu `[start, end)` dan jumlah. | `/`, `/katalog`, `/produk/[slug]`, `/keranjang`, `/checkout` | `availability` | `Product`, `Booking`, `BookingItem` (`PENDING` hold aktif, `CONFIRMED`, `PREPARING`, `RENTED`, `RETURNED` pra-inspeksi) | Fase 3 (Rental Core) | Produk tersedia, tanggal overlap mengurangi stok, tanggal bersebelahan `[10,12)` & `[12,14)` tidak overlap. |
| **FR-04** | Cart | Simpan item & jumlah; validasi ulang tanggal dan stok. | `/keranjang` | `availability`, `pricing` | Cart state + server validation | Fase 3 (Rental Core) | Update tanggal/qty langsung memvalidasi stok di server. |
| **FR-05** | Checkout | Kumpulkan data penyewa, catatan, dan opsi pickup/delivery + zona. | `/checkout` | `delivery`, `pricing`, `availability` | `Customer`, `DeliveryZone` | Fase 3 (Rental Core) | Mobile checkout tanpa overflow & validasi form jelas. |
| **FR-06** | Booking | Buat kode booking unik non-guessable, token akses, snapshot harga/deposit di server secara atomik. | `/checkout`, `/booking/[kode]` | `booking`, `pricing`, `availability`, `audit` | `Booking` (`PENDING`), `BookingItem`, `AuditLog` | Fase 3 (Rental Core) | Stok terakhir dipesan serentak (maks 1 sukses); harga diubah di browser diabaikan server; expiry hold idempotent (`EXPIRED`). |
| **FR-07** | WhatsApp | Susun deep link `wa.me` dengan pesan ringkasan booking ter-URL-encode. | `/booking/[kode]`, `/kontak` | `whatsapp` helper, `settings` | `StoreSetting.whatsappNumber`, `Booking` | Fase 3 (Rental Core) | Tautan `wa.me` valid, ter-encode benar, tidak mengirim otomatis. |
| **FR-08** | Payment proof | Unggah bukti transfer dengan validasi tipe, signature, ukuran, dan otorisasi token booking. | `/booking/[kode]` | `payment`, object storage service | `Payment` (`UNPAID`->`SUBMITTED`), `PaymentProof` | Fase 4 (Operations) | Bukti format salah/palsu ditolak atau menunggu review; tidak otomatis `PAID`. |
| **FR-09** | Payment review | Admin menyetujui/menolak bukti transfer dengan alasan wajib dan jejak audit. | `/admin/pembayaran`, `/admin/booking/[id]` | `payment`, `booking`, `audit` | `Payment` (`UNDER_REVIEW`->`PAID`/`PARTIALLY_PAID`/`REJECTED`/`REFUNDED`), `Booking` (`CONFIRMED`), `AuditLog` | Fase 4 (Operations) | Admin tanpa izin ditolak server; approve/reject selalu tercatat aktor & alasan. |
| **FR-10** | Inventory | Admin kelola stok layak sewa, maintenance/karantina, dan log pergerakan inventaris. | `/admin/produk`, `/admin/kategori`, `/admin/inventaris` | `inventory`, `audit` | `Product`, `InventoryMovement`, `AuditLog` | Fase 4 (Operations) | Pergerakan stok tercatat penuh; unit maintenance tidak dihitung tersedia. |
| **FR-11** | Handover | Admin/Staff mencatat waktu keluar, jumlah, checklist, kondisi awal barang. | `/admin/serah-terima`, `/admin/booking/[id]` | `handover`, `inventory`, `audit` | `Handover`, `HandoverItem`, `Booking` (`PREPARING`->`RENTED`), `InventoryMovement` | Fase 4 (Operations) | Checklist & kondisi awal tersimpan dengan PIC dan waktu. |
| **FR-12** | Return | Admin/Staff mencatat barang kembali, parsial, kerusakan, kehilangan, keterlambatan, dan dampak stok/deposit. | `/admin/pengembalian`, `/admin/booking/[id]` | `return`, `inventory`, `payment`, `audit` | `ReturnRecord`, `ReturnItem`, `ReturnStatus` (`PARTIAL`/`INSPECTION`/`COMPLETED`/`ISSUE_RECORDED`), `Booking` (`RETURNED`->`COMPLETED`) | Fase 4 (Operations) | Barang rusak/hilang/perlu inspeksi tidak otomatis kembali ke stok layak sewa; issue tercatat. |
| **FR-13** | Delivery | Tarif, zona layanan, biaya antar/jemput, dan minimum order dikelola admin & diterapkan di checkout. | `/admin/pengaturan`, `/checkout` | `delivery`, `pricing` | `DeliveryZone`, `Booking` | Fase 3 (Checkout) & Fase 4 (CRUD Admin) | Ongkir dihitung ulang server berdasarkan zona aktif & minimum order. |
| **FR-14** | Reports | Ringkasan booking, pendapatan sewa (terpisah dari deposit), pembayaran, utilisasi stok. | `/admin/dashboard`, `/admin/laporan`, `/admin/pelanggan` | `reports` | Agregasi `Booking`, `BookingItem`, `Payment`, `Product` | Fase 4 (Operations) | Deposit tidak bercampur dengan omzet sewa; angka cocok dengan transaksi terverifikasi. |
| **FR-15** | Audit | Setiap perubahan status, harga manual, pembayaran, dan stok tercatat dengan aktor & waktu. | Seluruh `/admin/*` & mutasi booking/expiry | `audit` | `AuditLog` | Fase 1 (Schema), Fase 3–4 (Implementasi), Fase 5 (Verifikasi) | Jejak audit lengkap (aktor, role, entitas, before/after, timestamp) pada setiap operasi kritis. |

### 6.2 Pemetaan Kebutuhan Non-Fungsional (`NFR-01` s/d `NFR-08`)

| ID | Area (PRD §10) | Persyaratan Spesifik | Cakupan Rute / Komponen | Mekanisme Teknis | Fase Roadmap |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **NFR-01** | **Security** | Otorisasi server-side di setiap operasi admin; secrets hanya di server; rate limit endpoint sensitif; upload aman (OWASP); anti-IDOR `/booking/[kode]`. | Seluruh `/admin/*`, `/checkout`, `/booking/[kode]`, Route Handlers, Server Actions | Auth.js + RBAC guard di server, hashed access token, Zod validation, magic-bytes upload check, private object storage, rate limiter. | Fase 1, 3, 4, 5 |
| **NFR-02** | **Performance** | Target Core Web Vitals: `LCP <= 2,5 dtk`, `INP <= 200 ms`, `CLS <= 0,1` pada p75 data lapangan. | Seluruh halaman publik (`/`, `/katalog`, `/produk/[slug]`, `/checkout`) | Server Components default, `next/image` optimization, font optimization (`Plus Jakarta Sans`/`Outfit` + `Inter`), pagination, indeks DB komposit, caching terkontrol. | Fase 2, 5, 6 |
| **NFR-03** | **Responsive** | Mobile-first; bebas horizontal overflow pada ponsel, tablet, dan desktop. | Seluruh rute publik & admin (khususnya `/katalog`, `/produk/[slug]`, `/checkout`, `/admin/serah-terima`) | TailwindCSS mobile-first layout, touch targets memadai, uji viewport 360px–1440px. | Fase 2, 3, 4, 5 |
| **NFR-04** | **Accessibility** | Navigasi keyboard, label form jelas, kontras warna memadai (palet *Modern Outdoor Premium*), alt text, focus visible. | Seluruh komponen UI & form | Semantic HTML, ARIA state, kontras `#173D32`/`#252A27` pada `#F5F2E9`/`#FFFFFF`, audit keyboard & screen reader. | Fase 2, 5 |
| **NFR-05** | **Reliability** | Transaksi booking atomik, bounded retry, idempotent expiry job, error handling, structured logging, backup DB terjadwal. | `booking`, `availability`, cron expiry, PostgreSQL | PostgreSQL transactions + row locking, serverless connection pooler, backup & monitoring production, runbook operasional. | Fase 1, 3, 5, 6 |
| **NFR-06** | **Maintainability** | TypeScript strict, modular domain services, schema validation, Prisma migrations, automated tests. | Seluruh repository | Strict `tsconfig`, pemisahan 7 domain services, Zod schemas, migrasi Prisma terkontrol, CI lint/typecheck/test/build. | Fase 1–5 |
| **NFR-07** | **SEO** | Metadata per halaman, canonical, `sitemap.xml`, `robots.txt`, Open Graph, structured data (`LocalBusiness`/`Product`) hanya dari fakta terverifikasi. | Halaman publik indeksabel + metadata routes | Next.js Metadata API, JSON-LD bersyarat status verifikasi pemilik, `noindex` halaman transaksional & admin. | Fase 2, 5, 6 |
| **NFR-08** | **Privacy** | Minimasi data pelanggan, kebijakan privasi & retensi jelas, logging aman tanpa membocorkan PII/token. | `/checkout`, `/booking/[kode]`, `/kebijakan-privasi`, `/admin/pelanggan`, `AuditLog` | Pengumpulan field minimum, redaksi PII pada log, akses bukti privat terotorisasi, konfigurasi retensi data. | Fase 3, 4, 5, 6 |

### 6.3 Sinkronisasi Roadmap PRD §15 (Fase 0–6) dengan Tahap Kerja Master Prompt (Tahap 1–9)

| Fase Roadmap PRD §15 | Padanan Tahap Master Prompt | Deliverable Utama & Gerbang Keluar (Exit Gate) |
| :--- | :--- | :--- |
| **Fase 0 — Discovery** | Tahap 1 (Discovery) & Tahap 2 (Architecture) | Dokumen Analisis Produk & Discovery (dokumen ini), ERD & Prisma draft, State Machines, Strategi Concurrency & Security, serta daftar `BQ-01` s/d `BQ-10` untuk disahkan pemilik. |
| **Fase 1 — Foundation** | Tahap 3 (Design Tokens/System) & Tahap 4 (Foundation) | Inisialisasi Next.js App Router + TypeScript strict, design tokens *Modern Outdoor Premium*, Prisma + PostgreSQL + migrations + dev seed berlabel placeholder, Auth.js + RBAC, CI checks. |
| **Fase 2 — Storefront** | Tahap 3 (UI Layout/Komponen) & Tahap 5 (Storefront) | Homepage, `/katalog`, `/kategori/[slug]`, `/produk/[slug]`, halaman informatif (`/cara-sewa`, `/tentang-kami`, `/kontak`, `/faq`, `/kebijakan-sewa`, `/kebijakan-privasi`), SEO dasar, responsive mobile-first. |
| **Fase 3 — Rental Core** | Tahap 6 (Rental Core) | `availability`, `pricing`, `delivery`, `booking` atomik + locking + bounded retry, `/keranjang`, `/checkout`, `/booking/[kode]` dengan access token, WhatsApp deep link, idempotent expiry job. **Gate:** `BQ-01` s/d `BQ-05` sudah disahkan (Opsi A). |
| **Fase 4 — Operations** | Tahap 7 (Operations) | Upload bukti aman, `/admin/pembayaran`, `/admin/produk`, `/admin/kategori`, `/admin/inventaris`, `/admin/booking`, `/admin/serah-terima`, `/admin/pengembalian`, `/admin/pelanggan`, `/admin/laporan`, `/admin/pengaturan`, `/admin/pengguna`, `AuditLog`. **Gate:** `BQ-06` s/d `BQ-09` sudah disahkan (Opsi A). |
| **Fase 5 — Quality** | Tahap 8 (Quality) | Unit, integration, E2E, tes konkurensi stok terakhir, audit keamanan & upload hardening, audit aksesibilitas, SEO, dan optimasi performa CWV. |
| **Fase 6 — Launch** | Tahap 9 (Launch) | Seluruh 10 butir **Owner Sign-Off Checklist (§3.3)** lulus (`BQ-10`), domain + SSL, production PostgreSQL + pooler + backup, error monitoring, analytics, dan runbook operasional. |
