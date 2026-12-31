# CAHAYA OUTDOOR — PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Website Rental Perlengkapan Camping & Sistem Manajemen Penyewaan**

> **PRD** | **Versi 1.0** | **31 Desember 2026**  
> **Tema:** Modern Outdoor Premium  
> **Brand:** Cahaya Outdoor • **Lokasi operasional:** Ciwidey, Kabupaten Bandung, Jawa Barat

---

## 1. Ringkasan Eksekutif

Cahaya Outdoor adalah platform digital untuk bisnis penyewaan perlengkapan camping di kawasan Ciwidey. Produk terdiri dari website publik untuk menemukan dan memesan perlengkapan, serta dashboard privat untuk mengelola katalog, inventaris, booking, pembayaran transfer manual, serah-terima, pengembalian, dan laporan.

**Prinsip produk:** Pelanggan dapat memahami pilihan dan biaya sewa dengan cepat; pemilik usaha dapat mengelola pesanan dan ketersediaan stok secara akurat; setiap perubahan transaksi memiliki jejak audit.

---

## 2. Tujuan Produk dan Indikator Keberhasilan

- Meningkatkan jumlah pertanyaan dan pemesanan rental dari kanal online.
- Menyediakan katalog yang mudah dicari, difilter, dan dipahami di perangkat mobile.
- Mengurangi konflik pemesanan dengan pemeriksaan ketersediaan berbasis periode.
- Memusatkan pencatatan booking, pembayaran, pengambilan, dan pengembalian.
- Menyediakan laporan operasional yang dapat dipakai pemilik untuk mengambil keputusan.

| Indikator | Definisi / Target Awal |
| :--- | :--- |
| **Conversion to booking** | Booking berhasil dibuat $\div$ sesi katalog; ukur baseline setelah peluncuran. |
| **Booking completion** | Persentase booking yang berakhir sebagai transaksi selesai. |
| **Inventory conflict** | Target: tidak ada overselling akibat race condition. |
| **Mobile usability** | Alur katalog $\rightarrow$ checkout dapat diselesaikan pada layar ponsel. |
| **Operational traceability** | Setiap perubahan status dan pembayaran tercatat dengan aktor dan waktu. |

---

## 3. Ruang Lingkup

### 3.1 In Scope — MVP
- Website publik: homepage, katalog, kategori, detail produk, cara sewa, tentang, kontak, FAQ, dan halaman lokasi.
- Pencarian ketersediaan berdasarkan tanggal/waktu dan jumlah unit.
- Keranjang rental dan checkout sebagai guest; akun pelanggan tidak wajib pada MVP.
- Pembuatan booking tersimpan di PostgreSQL dengan kode booking unik.
- Konfirmasi WhatsApp menggunakan pesan yang telah diisi otomatis; pengiriman pesan dilakukan oleh pengguna melalui WhatsApp.
- Pembayaran transfer manual, unggah bukti transfer, serta verifikasi admin.
- Dashboard admin: produk, kategori, stok, booking, pembayaran, pelanggan, serah-terima, pengembalian, dan laporan dasar.
- Opsi ambil di toko atau pengantaran/penjemputan berdasarkan zona dan tarif yang diatur admin.
- SEO dasar, metadata, sitemap, `robots.txt`, dan data bisnis yang telah diverifikasi.

### 3.2 Out of Scope — MVP
- Payment gateway otomatis dan rekonsiliasi bank otomatis.
- Aplikasi native Android/iOS.
- Dynamic pricing berbasis permintaan atau musim.
- Integrasi kurir pihak ketiga dan pelacakan GPS real-time.
- Program loyalitas, poin, referral, dan multi-cabang.
- Chat internal real-time atau WhatsApp Business API otomatis.

---

## 4. Pengguna dan Hak Akses

| Peran | Kebutuhan | Hak Akses |
| :--- | :--- | :--- |
| **Pengunjung** | Menjelajah produk dan memahami harga/ketersediaan. | Baca halaman publik, cek ketersediaan, mulai checkout. |
| **Pelanggan** | Membuat booking dan mengirim bukti pembayaran. | Mengirim data booking dan bukti bayar; melihat ringkasan booking melalui tautan/kode aman. |
| **Staff** | Menangani booking dan operasional harian. | Melihat/memperbarui booking sesuai izin, serah-terima, pengembalian. |
| **Admin** | Mengelola seluruh bisnis. | CRUD produk, stok, pengguna, pembayaran, tarif, laporan, dan konfigurasi. |

---

## 5. Sitemap dan Modul

### 5.1 Website Publik
- `/` — homepage dan pencarian rental
- `/katalog` — katalog dengan pencarian, filter, sorting, pagination
- `/kategori/[slug]` — daftar produk per kategori
- `/produk/[slug]` — detail produk, foto, spesifikasi, harga, deposit, ketersediaan
- `/keranjang` — item, jumlah, tanggal, estimasi biaya
- `/checkout` — data penyewa, metode pengambilan, alamat, ringkasan
- `/booking/[kode]` — ringkasan dan instruksi pembayaran dengan akses aman
- `/cara-sewa`, `/tentang-kami`, `/kontak`, `/faq`, `/kebijakan-sewa`

### 5.2 Dashboard Admin
- `/admin/dashboard` — KPI dan aktivitas
- `/admin/produk` dan `/admin/kategori` — katalog
- `/admin/inventaris` — stok fisik dan pergerakan
- `/admin/booking` — kalender/daftar pesanan dan detail
- `/admin/pembayaran` — bukti transfer, verifikasi, penolakan
- `/admin/serah-terima` — checklist keluar/masuk
- `/admin/pengembalian` — kondisi, kehilangan, kerusakan, keterlambatan
- `/admin/pelanggan`, `/admin/laporan`, `/admin/pengaturan`, `/admin/pengguna`

---

## 6. Alur Utama Pelanggan

1. Pelanggan membuka homepage atau katalog.
2. Pelanggan memilih tanggal mulai dan tanggal selesai, lalu jumlah unit.
3. Sistem menghitung ketersediaan untuk seluruh item yang diminta.
4. Pelanggan memasukkan nama, nomor WhatsApp, dan opsi pengambilan.
5. Server menghitung ulang harga, deposit, diskon, ongkir, dan stok; browser tidak menjadi sumber kebenaran.
6. Sistem membuat booking dengan kode unik dan status pembayaran awal.
7. Pelanggan membuka WhatsApp dengan ringkasan booking untuk berkomunikasi dengan admin.
8. Pelanggan mentransfer pembayaran dan mengunggah bukti.
9. Admin memeriksa bukti secara manual dan menyetujui/menolak dengan catatan.
10. Admin menyiapkan barang, mencatat serah-terima, lalu mencatat pengembalian dan kondisi barang.

---

## 7. Aturan Bisnis Rental

- Satuan durasi default adalah periode 24 jam. Pemilik dapat mengubah kebijakan menjadi hitungan hari kalender bila bisnis menghendaki; aturan harus ditampilkan sebelum checkout.
- Simpan waktu rental sebagai `timestamptz`; gunakan zona waktu bisnis `Asia/Jakarta` untuk tampilan dan kebijakan operasional.
- Gunakan interval `[rental_start, rental_end)` sehingga booking yang berakhir tepat saat booking berikutnya mulai tidak dianggap tumpang tindih.
- Stok tersedia = stok layak sewa $-$ unit yang sudah terikat pada booking yang masih aktif dalam periode tersebut $-$ unit yang sedang maintenance/ditahan.
- Status `PENDING` memiliki masa berlaku/hold yang dapat dikonfigurasi. Setelah kedaluwarsa, reservasi dilepas secara otomatis melalui job terjadwal atau proses expiry yang idempotent.
- Status yang mengikat stok harus didefinisikan eksplisit; minimal menunggu pembayaran selama hold aktif, dikonfirmasi, disiapkan, dan sedang disewa.
- Pembatalan atau kedaluwarsa melepaskan stok sesuai kebijakan; perubahan harus tercatat.
- Pengembalian barang tidak otomatis menambah stok layak sewa jika barang rusak, hilang, atau perlu pemeriksaan.
- Harga dan deposit disalin sebagai snapshot ke `booking_items` agar perubahan harga katalog tidak mengubah transaksi lama.
- Semua kalkulasi nominal dilakukan di server menggunakan integer rupiah (`BIGINT`), bukan floating point.
- Booking harus memiliki kode unik yang tidak mudah ditebak; halaman status publik menggunakan token akses acak atau mekanisme verifikasi.

### 7.1 Contoh Formula
- $\text{Subtotal item} = \text{harga sewa per unit per periode} \times \text{jumlah periode} \times \text{jumlah unit}$
- $\text{Total tagihan} = \text{subtotal} + \text{biaya antar/penjemputan} + \text{biaya lain yang disetujui} - \text{diskon}$
- Deposit dicatat terpisah dari pendapatan sewa dan ditampilkan jelas sebagai dana jaminan yang tunduk pada kebijakan pengembalian.

### 7.2 Proteksi Double Booking
- Validasi ketersediaan dilakukan di server saat pencarian dan diperiksa ulang saat pembuatan booking.
- Operasi membuat booking dan mengikat stok dilakukan dalam transaksi database.
- Gunakan strategi konkurensi yang benar: row locking/serializable transaction atau model reservasi unit yang disertai constraint yang sesuai.
- Tangani serialization failure/deadlock dengan retry terbatas dan respons ramah pengguna.
- Tambahkan tes integrasi untuk dua permintaan bersamaan atas stok terakhir.

---

## 8. Status Booking dan Pembayaran

| Domain | Status yang Disarankan |
| :--- | :--- |
| **Booking** | `PENDING`, `CONFIRMED`, `PREPARING`, `RENTED`, `RETURNED`, `COMPLETED`, `CANCELLED`, `EXPIRED` |
| **Payment** | `UNPAID`, `SUBMITTED`, `UNDER_REVIEW`, `PARTIALLY_PAID`, `PAID`, `REJECTED`, `REFUNDED` |
| **Return** | `NOT_STARTED`, `PARTIAL`, `INSPECTION`, `COMPLETED`, `ISSUE_RECORDED` |

> **Catatan:** Pisahkan status booking, pembayaran, dan pengembalian. Jangan mencampur semuanya dalam satu kolom status.

---

## 9. Kebutuhan Fungsional

| ID | Modul | Kriteria Kebutuhan |
| :--- | :--- | :--- |
| **FR-01** | Katalog | Pengunjung dapat mencari, memfilter kategori/harga, dan mengurutkan produk. |
| **FR-02** | Detail produk | Menampilkan foto, deskripsi, spesifikasi, harga, deposit, dan kebijakan. |
| **FR-03** | Availability | Menghitung stok tersedia sesuai rentang waktu dan jumlah. |
| **FR-04** | Cart | Menyimpan item dan jumlah; memvalidasi tanggal dan stok. |
| **FR-05** | Checkout | Mengumpulkan data penyewa dan opsi pickup/delivery. |
| **FR-06** | Booking | Membuat kode booking dan snapshot harga melalui server. |
| **FR-07** | WhatsApp | Menyusun deep link `wa.me` dengan pesan ter-URL-encode. |
| **FR-08** | Payment proof | Mengunggah bukti transfer dengan validasi tipe, ukuran, dan otorisasi. |
| **FR-09** | Payment review | Admin dapat menyetujui/menolak bukti dengan alasan dan jejak audit. |
| **FR-10** | Inventory | Admin mengelola stok, maintenance, dan pergerakan inventaris. |
| **FR-11** | Handover | Admin mencatat waktu, jumlah, checklist, dan kondisi barang keluar. |
| **FR-12** | Return | Admin mencatat barang kembali, kerusakan, kehilangan, dan keterlambatan. |
| **FR-13** | Delivery | Tarif dan area layanan dikelola admin; checkout menampilkan biaya yang berlaku. |
| **FR-14** | Reports | Admin melihat ringkasan booking, pendapatan sewa, pembayaran, dan utilisasi stok. |
| **FR-15** | Audit | Perubahan status, harga manual, pembayaran, dan stok tercatat. |

---

## 10. Kebutuhan Non-Fungsional

| Area | Persyaratan |
| :--- | :--- |
| **Security** | Otorisasi server-side untuk setiap operasi admin; secrets hanya di server; rate limit endpoint sensitif. |
| **Performance** | Target Core Web Vitals: LCP $\le$ 2,5 dtk, INP $\le$ 200 ms, CLS $\le$ 0,1 pada persentil ke-75 setelah ada data lapangan. |
| **Responsive** | Mobile-first; mendukung ponsel, tablet, dan desktop. |
| **Accessibility** | Navigasi keyboard, label form, kontras memadai, alt text, fokus terlihat. |
| **Reliability** | Transaksi booking atomik, error handling, logging, backup database terjadwal. |
| **Maintainability** | TypeScript strict, modular services, schema validation, migrations, automated tests. |
| **SEO** | Metadata per halaman, canonical, sitemap, robots, Open Graph, structured data tervalidasi. |
| **Privacy** | Kumpulkan data pelanggan seperlunya; tampilkan kebijakan privasi dan retensi data. |

---

## 11. Arah UI/UX — Modern Outdoor Premium

Arah visual: editorial outdoor premium, hangat, tenang, natural, berorientasi fotografi, dengan hierarki tipografi tegas dan ruang kosong yang cukup. Hindari tampilan marketplace generik dan dashboard yang terasa seperti template.

| Token | Nilai | Penggunaan |
| :--- | :--- | :--- |
| **Forest Green** | `#173D32` | Warna utama, tombol primer, navigasi |
| **Deep Green** | `#102A24` | Hero overlay, footer, area gelap |
| **Moss Green** | `#6C8766` | Aksen, status positif, elemen sekunder |
| **Warm Cream** | `#F5F2E9` | Latar halaman dan section |
| **Sand Beige** | `#D9C9A8` | Aksen hangat dan surface |
| **Charcoal** | `#252A27` | Teks utama |
| **White** | `#FFFFFF` | Card dan area konten |

- **Tipografi:** Plus Jakarta Sans atau Outfit untuk heading; Inter untuk body.
- **Fotografi:** Camping di pegunungan, kabut pagi, tekstur bahan, detail peralatan; gunakan foto asli bisnis jika tersedia.
- **Komposisi:** Hero editorial, katalog grid yang lapang, foto produk konsisten, CTA jelas.
- **Komponen:** Tombol dengan state hover/focus/disabled, badge stok, date range picker, price summary, modal konfirmasi, toast, skeleton, empty state.
- Jangan memakai stok foto sebagai klaim lokasi atau foto produk asli. Tandai placeholder sampai aset resmi diberikan.
- Prioritaskan aksesibilitas, keterbacaan, dan kecepatan dibanding dekorasi.

---

## 12. Data yang Harus Dikonfirmasi Pemilik

- Nama legal/brand final dan logo resmi.
- Alamat lengkap, pin Maps, nomor WhatsApp, jam operasional.
- Daftar produk, foto asli, spesifikasi, stok layak sewa, harga per periode, deposit, biaya kerusakan/hilang.
- Aturan durasi, grace period, jam serah-terima, keterlambatan, pembatalan, refund, dan deposit.
- Rekening pembayaran dan nama pemilik rekening.
- Zona pengantaran, biaya antar, biaya jemput, serta minimum order.
- PIC admin/staff dan matriks izin.
- Domain dan identitas media sosial yang akan ditautkan.

> **Penting:** Semua data yang belum diverifikasi harus berupa konfigurasi/placeholder. Jangan mengarang nomor rekening, nomor WhatsApp, harga, stok, tarif, alamat detail, testimoni, atau jam operasional.

---

## 13. Arsitektur Teknis yang Disarankan

- Next.js App Router + TypeScript strict; gunakan Server Components untuk halaman berbasis data dan Client Components hanya untuk interaksi browser.
- Server Actions untuk mutasi internal yang sesuai; Route Handlers untuk endpoint publik, upload, callback, dan integrasi.
- PostgreSQL sebagai sumber kebenaran; Prisma ORM untuk schema, migrations, dan typed data access.
- Pisahkan domain logic ke services: `booking`, `availability`, `pricing`, `payments`, `inventory`, `returns`.
- Autentikasi admin melalui solusi terpelihara (misalnya Auth.js) dan otorisasi berbasis role/permission yang diperiksa di server.
- Gunakan object storage seperti Cloudinary untuk gambar; jangan menyimpan file upload sembarang di filesystem serverless.
- Untuk deployment serverless, pilih koneksi database/pooler yang sesuai dan ikuti panduan provider; pisahkan URL koneksi runtime dan direct/migration jika diperlukan.
- Gunakan background job/cron untuk expiry booking, pengingat, dan laporan terjadwal; pastikan proses idempotent.

---

## 14. Rencana Pengujian dan Acceptance Criteria

| Skenario | Hasil yang Diharapkan |
| :--- | :--- |
| **Produk tersedia** | Jumlah tersedia sesuai stok layak sewa dan booking aktif pada periode. |
| **Tanggal tumpang tindih** | Booking yang overlap mengurangi ketersediaan. |
| **Tanggal bersebelahan** | Booking `[10, 12)` dan `[12, 14)` tidak overlap bila aturan operasional mengizinkan. |
| **Stok terakhir dipesan serentak** | Maksimal satu booking berhasil mengikat unit terakhir. |
| **Harga diubah di browser** | Server mengabaikan total dari browser dan menghitung ulang. |
| **Bukti transfer palsu/format salah** | Upload ditolak atau menunggu verifikasi; tidak otomatis paid. |
| **Admin tanpa izin** | Akses ditolak pada server meskipun URL dipanggil langsung. |
| **Booking kedaluwarsa** | Hold dilepas satu kali secara idempotent dan tercatat. |
| **Barang rusak saat kembali** | Stok tidak otomatis menjadi layak sewa; issue tercatat. |
| **Mobile checkout** | Form dapat diselesaikan tanpa horizontal overflow dan dengan validasi jelas. |

---

## 15. Roadmap Implementasi

| Fase | Output |
| :--- | :--- |
| **0. Discovery** | Konfirmasi kebijakan bisnis, aset, harga, stok, delivery zones. |
| **1. Foundation** | Repo, Next.js, design tokens, Prisma, PostgreSQL, auth, CI checks. |
| **2. Storefront** | Homepage, katalog, detail produk, SEO, responsive UI. |
| **3. Rental core** | Availability, cart, pricing, checkout, booking, concurrency protection. |
| **4. Operations** | Admin, payment review, handover, return, inventory movements. |
| **5. Quality** | Automated tests, security review, accessibility, performance, UAT. |
| **6. Launch** | Domain, production database, backup, monitoring, analytics, runbook. |

---

## 16. Risiko dan Mitigasi

| Risiko | Mitigasi |
| :--- | :--- |
| **Double booking** | Transaksi atomik, locking/constraint, concurrency tests. |
| **Informasi bisnis tidak akurat** | Data placeholder dan approval pemilik sebelum publish. |
| **Bukti transfer palsu** | Verifikasi manual admin; jangan auto-confirm. |
| **Upload berbahaya** | Allowlist tipe, validasi signature, batas ukuran, nama acak, storage privat. |
| **Data pribadi bocor** | Minimasi data, otorisasi, token akses, logging aman, kebijakan retensi. |
| **Serverless DB connection limit** | Pooler yang sesuai dan konfigurasi Prisma/provider. |
| **Scope melebar** | MVP dan out-of-scope ditegakkan; perubahan melalui change request. |

---

## 17. Referensi Teknis

- Next.js App Router: https://nextjs.org/docs/app
- Next.js Route Handlers: https://nextjs.org/docs/app/getting-started/route-handlers
- Next.js deployment: https://nextjs.org/docs/app/getting-started/deploying
- Prisma ORM: https://www.prisma.io/docs/orm
- Prisma transactions: https://www.prisma.io/docs/orm/fundamentals/transactions
- Supabase PostgreSQL connections: https://supabase.com/docs/guides/database/connecting-to-postgres
- Supabase pooling and limits: https://supabase.com/docs/guides/database/connecting-to-postgres/pooling-and-limits
- OWASP File Upload Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html

---

*Dokumen ini adalah baseline product requirements. Kebijakan bisnis, tarif, stok, lokasi rinci, dan informasi pembayaran wajib disetujui pemilik sebelum dipakai di production.*