import { requireRole } from "@/lib/auth-guard";
import { ShippingOptionManagementPage } from "@/components/shipments/shipping-option-management-page";

export default async function AdminShipmentsPage() {
  await requireRole("ADMIN");

  return (
    <ShippingOptionManagementPage basePath="/admin/shipments" />
  );
}
