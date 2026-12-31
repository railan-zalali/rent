import Link from "next/link";
import type { UserRole } from "@prisma/client";
import { ArrowLeft, CalendarRange, ShieldAlert } from "lucide-react";
import type { Permission } from "@/lib/rbac";
import { Badge, Card, CardContent, buttonVariants } from "@/components/ui";

export interface AccessDeniedProps {
  moduleName: string;
  requiredPermission: Permission;
  currentRole: UserRole;
  explanation?: string;
}

export function AccessDenied({
  moduleName,
  requiredPermission,
  currentRole,
  explanation = "Berdasarkan matriks izin RBAC konservatif Cahaya Outdoor (Opsi A / BQ-08), modul ini hanya dapat diakses oleh peran ADMIN untuk menjaga pemisahan kewenangan finansial, katalog, dan konfigurasi sistem.",
}: AccessDeniedProps) {
  return (
    <Card className="mx-auto max-w-2xl border-danger-border/70">
      <CardContent className="flex flex-col items-center px-6 py-12 text-center sm:px-10">
        <div className="flex size-14 items-center justify-center rounded-2xl border border-danger-border bg-danger-bg text-danger">
          <ShieldAlert className="size-7" aria-hidden="true" />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Badge variant="danger" size="sm">
            403 • Akses Dibatasi
          </Badge>
          <Badge variant="neutral" size="sm">
            Peran Anda: {currentRole}
          </Badge>
          <Badge variant="forest" size="sm">
            Izin Diperlukan: {requiredPermission}
          </Badge>
        </div>

        <h1 className="mt-4 font-heading text-2xl font-bold text-forest-green">
          Akses ke Modul {moduleName} Ditolak
        </h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-charcoal-muted">
          {explanation}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link href="/admin/dashboard" className={buttonVariants({ variant: "primary" })}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Kembali ke Dashboard</span>
          </Link>
          <Link href="/admin/booking" className={buttonVariants({ variant: "outline" })}>
            <CalendarRange className="size-4" aria-hidden="true" />
            <span>Buka Operasional Booking</span>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
