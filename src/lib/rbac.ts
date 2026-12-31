import type { UserRole } from "@prisma/client";

/**
 * Matriks izin konservatif (Opsi A / BQ-08 — Principle of Least Privilege):
 * - STAFF: operasional booking, handover, pengembalian, inspeksi, baca inventaris & pelanggan.
 * - ADMIN: seluruh izin STAFF + verifikasi pembayaran, akses bukti transfer, CRUD katalog/stok/zona,
 *          pengaturan toko, manajemen pengguna, override booking, dan laporan keuangan/audit.
 */
export type Permission =
  | "booking:read"
  | "booking:operate"
  | "booking:override"
  | "handover:record"
  | "return:record"
  | "inventory:read"
  | "inventory:write"
  | "catalog:write"
  | "payment:proof:read"
  | "payment:verify"
  | "delivery:write"
  | "customer:read"
  | "settings:write"
  | "users:manage"
  | "reports:financial"
  | "audit:read";

const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
  STAFF: new Set<Permission>([
    "booking:read",
    "booking:operate",
    "handover:record",
    "return:record",
    "inventory:read",
    "customer:read",
  ]),
  ADMIN: new Set<Permission>([
    "booking:read",
    "booking:operate",
    "booking:override",
    "handover:record",
    "return:record",
    "inventory:read",
    "inventory:write",
    "catalog:write",
    "payment:proof:read",
    "payment:verify",
    "delivery:write",
    "customer:read",
    "settings:write",
    "users:manage",
    "reports:financial",
    "audit:read",
  ]),
};

export interface AuthenticatedActor {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

export class AuthError extends Error {
  readonly status: 401 | 403;
  readonly code: "UNAUTHENTICATED" | "FORBIDDEN" | "ACCOUNT_INACTIVE";

  constructor(code: "UNAUTHENTICATED" | "FORBIDDEN" | "ACCOUNT_INACTIVE", message: string) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.status = code === "UNAUTHENTICATED" ? 401 : 403;
  }
}

export interface RbacDependencies {
  getSession: () => Promise<{ user?: { id?: string | null } | null } | null>;
  findUserById: (id: string) => Promise<AuthenticatedActor | null>;
}

const defaultDeps: RbacDependencies = {
  getSession: async () => {
    const { auth } = await import("@/lib/auth");
    return auth();
  },
  findUserById: async (id) => {
    const { prisma } = await import("@/lib/db");
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });
  },
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}

/**
 * Verifikasi sesi server-side + validasi ulang status aktif & role terkini dari PostgreSQL
 * (defense-in-depth agar pencabutan akses/demosi berlaku segera tanpa menunggu JWT kedaluwarsa).
 */
export async function requireSession(
  deps: RbacDependencies = defaultDeps,
): Promise<AuthenticatedActor> {
  const session = await deps.getSession();
  const userId = session?.user?.id;

  if (!userId) {
    throw new AuthError("UNAUTHENTICATED", "Autentikasi diperlukan untuk mengakses fitur ini.");
  }

  const actor = await deps.findUserById(userId);
  if (!actor) {
    throw new AuthError("UNAUTHENTICATED", "Sesi tidak valid.");
  }

  if (!actor.isActive) {
    throw new AuthError("ACCOUNT_INACTIVE", "Akun tidak aktif. Hubungi administrator.");
  }

  return actor;
}

export async function requireRole(
  allowedRoles: readonly UserRole[],
  deps: RbacDependencies = defaultDeps,
): Promise<AuthenticatedActor> {
  const actor = await requireSession(deps);
  if (!allowedRoles.includes(actor.role)) {
    throw new AuthError("FORBIDDEN", "Anda tidak memiliki izin peran untuk operasi ini.");
  }
  return actor;
}

export async function requirePermission(
  permission: Permission,
  deps: RbacDependencies = defaultDeps,
): Promise<AuthenticatedActor> {
  const actor = await requireSession(deps);
  if (!hasPermission(actor.role, permission)) {
    throw new AuthError("FORBIDDEN", `Izin "${permission}" diperlukan untuk operasi ini.`);
  }
  return actor;
}
