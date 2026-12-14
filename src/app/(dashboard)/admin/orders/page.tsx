import { OrderManagementPage } from "@/components/orders/order-management-page";
import { requireRole } from "@/lib/auth-guard";

export default async function AdminOrdersPage() {
  await requireRole("ADMIN");

  return <OrderManagementPage basePath="/admin" />;
}