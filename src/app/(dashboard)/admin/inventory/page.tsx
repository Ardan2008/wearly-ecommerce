import { requireRole } from "@/lib/auth-guard";
import { InventoryManagementPage } from "@/components/inventory/inventory-management-page";

export default async function AdminInventoryPage() {
  await requireRole("ADMIN");

  return <InventoryManagementPage />;
}
