import type { Metadata } from "next";
import { AdminShell } from "@/components/layout/admin-shell";
import { getProtectedAdminActor } from "@/app/admin/_lib/admin-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Dashboard Admin | Cahaya Outdoor",
    template: "%s | Admin Cahaya Outdoor",
  },
  description: "Panel operasional dan manajemen penyewaan internal Cahaya Outdoor.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await getProtectedAdminActor();

  return (
    <AdminShell
      user={{
        id: actor.id,
        name: actor.name,
        email: actor.email,
        role: actor.role,
      }}
    >
      {children}
    </AdminShell>
  );
}
