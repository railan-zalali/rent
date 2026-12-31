import { redirect } from "next/navigation";

export default function AdminProtectedIndexPage() {
  redirect("/admin/dashboard");
}
