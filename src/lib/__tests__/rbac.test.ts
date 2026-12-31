import { describe, expect, it } from "vitest";
import {
  AuthError,
  hasPermission,
  requirePermission,
  requireRole,
  requireSession,
  type AuthenticatedActor,
  type Permission,
  type RbacDependencies,
} from "@/lib/rbac";

const adminActor: AuthenticatedActor = {
  id: "usr_admin",
  name: "Admin Utama",
  email: "admin@example.com",
  role: "ADMIN",
  isActive: true,
};

const staffActor: AuthenticatedActor = {
  id: "usr_staff",
  name: "Staf Lapangan",
  email: "staff@example.com",
  role: "STAFF",
  isActive: true,
};

const inactiveAdmin: AuthenticatedActor = {
  ...adminActor,
  id: "usr_inactive",
  isActive: false,
};

function makeDeps(
  sessionUserId: string | null,
  dbActor: AuthenticatedActor | null,
): RbacDependencies {
  return {
    getSession: async () => (sessionUserId ? { user: { id: sessionUserId } } : null),
    findUserById: async (id) => (dbActor && dbActor.id === id ? dbActor : null),
  };
}

describe("hasPermission (conservative Option A RBAC matrix)", () => {
  const staffAllowed: Permission[] = [
    "booking:read",
    "booking:operate",
    "handover:record",
    "return:record",
    "inventory:read",
    "customer:read",
  ];

  const adminOnly: Permission[] = [
    "booking:override",
    "inventory:write",
    "catalog:write",
    "payment:proof:read",
    "payment:verify",
    "delivery:write",
    "settings:write",
    "users:manage",
    "reports:financial",
    "audit:read",
  ];

  it("grants operational permissions to STAFF and denies financial/admin permissions", () => {
    for (const perm of staffAllowed) {
      expect(hasPermission("STAFF", perm)).toBe(true);
    }
    for (const perm of adminOnly) {
      expect(hasPermission("STAFF", perm)).toBe(false);
    }
  });

  it("grants all operational and administrative permissions to ADMIN", () => {
    for (const perm of [...staffAllowed, ...adminOnly]) {
      expect(hasPermission("ADMIN", perm)).toBe(true);
    }
  });
});

describe("requireSession / requireRole / requirePermission (server-side defense-in-depth)", () => {
  it("throws 401 UNAUTHENTICATED when session is missing", async () => {
    const deps = makeDeps(null, null);
    await expect(requireSession(deps)).rejects.toMatchObject({
      name: "AuthError",
      status: 401,
      code: "UNAUTHENTICATED",
    });
  });

  it("throws 403 ACCOUNT_INACTIVE when DB user is deactivated even with an existing JWT", async () => {
    const deps = makeDeps(inactiveAdmin.id, inactiveAdmin);
    await expect(requireSession(deps)).rejects.toBeInstanceOf(AuthError);
    await expect(requireSession(deps)).rejects.toMatchObject({
      status: 403,
      code: "ACCOUNT_INACTIVE",
    });
  });

  it("enforces role checks using current DB role", async () => {
    const staffDeps = makeDeps(staffActor.id, staffActor);
    await expect(requireRole(["ADMIN"], staffDeps)).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });
    await expect(requireRole(["ADMIN", "STAFF"], staffDeps)).resolves.toEqual(staffActor);
  });

  it("enforces permission checks strictly on server", async () => {
    const staffDeps = makeDeps(staffActor.id, staffActor);
    const adminDeps = makeDeps(adminActor.id, adminActor);

    await expect(requirePermission("handover:record", staffDeps)).resolves.toEqual(staffActor);
    await expect(requirePermission("payment:verify", staffDeps)).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });
    await expect(requirePermission("settings:write", staffDeps)).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });
    await expect(requirePermission("payment:verify", adminDeps)).resolves.toEqual(adminActor);
    await expect(requirePermission("settings:write", adminDeps)).resolves.toEqual(adminActor);
  });
});
