import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CalendarClock, LockKeyhole, ShieldCheck, Tent } from "lucide-react";
import { isDatabaseConfigured } from "@/lib/env";
import { Badge, Card, CardContent, PlaceholderBanner } from "@/components/ui";
import { LoginForm } from "@/components/admin";
import { getAuthenticatedAdminOrNull } from "@/app/admin/_lib/admin-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Masuk Dashboard Admin | Cahaya Outdoor",
  description:
    "Portal autentikasi internal untuk Admin dan Staff operasional rental perlengkapan camping Cahaya Outdoor Ciwidey.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLoginPage() {
  const actor = await getAuthenticatedAdminOrNull();
  if (actor) {
    redirect("/admin/dashboard");
  }

  const dbConfigured = isDatabaseConfigured();

  return (
    <div className="min-h-screen bg-warm-cream text-charcoal">
      <div className="grid min-h-screen lg:grid-cols-12">
        {/* Left Editorial Brand Panel */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-deep-green p-10 text-warm-cream lg:col-span-5 lg:flex xl:p-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-forest-green/70 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-moss-green/20 blur-3xl"
          />

          <div className="relative z-10 flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl border border-sand-beige/25 bg-forest-green text-sand-beige">
              <Tent className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-heading text-lg font-bold tracking-tight text-white">
                Cahaya Outdoor
              </p>
              <p className="text-xs text-sand-beige/80">
                Ciwidey Operational Console
              </p>
            </div>
          </div>

          <div className="relative z-10 my-auto space-y-6 py-10">
            <Badge
              variant="sand"
              size="sm"
              className="border-sand-beige/30 bg-forest-green/80 text-sand-beige"
            >
              Internal Access Only
            </Badge>
            <h1 className="font-heading text-3xl leading-tight font-bold text-white xl:text-4xl">
              Kendali penuh inventaris, verifikasi transfer, dan serah-terima lapangan.
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-warm-cream/80">
              Sistem operasional Cahaya Outdoor memisahkan alur booking, verifikasi pembayaran
              manual, dan inspeksi pengembalian agar ketersediaan perlengkapan selalu akurat.
            </p>

            <ul className="space-y-3.5 pt-2 text-sm text-warm-cream/85">
              <li className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-sand-beige" aria-hidden="true" />
                <span>
                  Proteksi RBAC server-side (<strong className="text-white">ADMIN</strong> &{" "}
                  <strong className="text-white">STAFF</strong>) sesuai matriks izin konservatif.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <LockKeyhole className="mt-0.5 size-4 shrink-0 text-sand-beige" aria-hidden="true" />
                <span>
                  Verifikasi bukti transfer dilakukan manual oleh Admin dengan jejak audit
                  permanen.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CalendarClock
                  className="mt-0.5 size-4 shrink-0 text-sand-beige"
                  aria-hidden="true"
                />
                <span>
                  Seluruh jadwal sewa dievaluasi pada zona waktu{" "}
                  <strong className="text-white">Asia/Jakarta (WIB)</strong>.
                </span>
              </li>
            </ul>
          </div>

          <p className="relative z-10 text-xs text-sand-beige/70">
            Cahaya Outdoor • Ciwidey, Kabupaten Bandung • Sistem Rental Internal
          </p>
        </aside>

        {/* Right Login Form Panel */}
        <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-6 lg:col-span-7 lg:px-12">
          <div className="w-full max-w-md space-y-6">
            {/* Mobile Brand Header */}
            <div className="flex items-center justify-center gap-2.5 lg:hidden">
              <span className="flex size-10 items-center justify-center rounded-xl bg-forest-green text-sand-beige">
                <Tent className="size-5" aria-hidden="true" />
              </span>
              <div className="leading-tight">
                <p className="font-heading text-base font-bold text-forest-green">
                  Cahaya Outdoor
                </p>
                <p className="text-xs text-charcoal-muted">Operational Console</p>
              </div>
            </div>

            {!dbConfigured && (
              <PlaceholderBanner
                mode="offline"
                title="Database PostgreSQL Belum Terkonfigurasi"
                description="Proses login memerlukan koneksi PostgreSQL aktif dengan akun ADMIN/STAFF ter-seed. Konfigurasikan DATABASE_URL & AUTH_SECRET pada file .env lokal untuk masuk."
              />
            )}

            <Card className="border-stone-border bg-white shadow-[var(--shadow-editorial-lg)]">
              <CardContent className="p-6 sm:p-8">
                <div className="mb-6 space-y-1.5">
                  <p className="text-xs font-semibold tracking-[0.14em] text-moss-dark uppercase">
                    Autentikasi Staf & Admin
                  </p>
                  <h2 className="font-heading text-2xl font-bold text-forest-green">
                    Masuk ke Dashboard
                  </h2>
                  <p className="text-sm text-charcoal-muted">
                    Gunakan email dan kata sandi akun internal Anda untuk mengelola operasional
                    sewa.
                  </p>
                </div>

                <LoginForm />
              </CardContent>
            </Card>

            <p className="text-center text-xs leading-relaxed text-charcoal-muted">
              Halaman ini bersifat privat (<code className="font-mono">noindex</code>). Jika akun
              Anda dinonaktifkan atau lupa akses, hubungi pemilik/ADMIN Cahaya Outdoor.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
