import { requireRole } from "@/lib/auth-guard";
import { ShippingOptionManagementPage } from "@/components/shipments/shipping-option-management-page";

export default async function OwnerShipmentsPage() {
  await requireRole("OWNER");

  return (
    <ShippingOptionManagementPage basePath="/owner/shipments" />
  );
}
