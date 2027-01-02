import { requireRole } from "@/lib/auth-guard";
import { InventoryManagementPage } from "@/components/inventory/inventory-management-page";

export default async function OwnerInventoryPage() {
  await requireRole("OWNER");

  return <InventoryManagementPage />;
}
