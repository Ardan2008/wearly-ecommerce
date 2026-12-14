import { OrderManagementPage } from "@/components/orders/order-management-page";
import { requireRole } from "@/lib/auth-guard";

export default async function OwnerOrdersPage() {
  await requireRole("OWNER");

  return <OrderManagementPage basePath="/owner" />;
}