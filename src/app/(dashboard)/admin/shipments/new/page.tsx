import { requireRole } from "@/lib/auth-guard";
import { ShippingOptionCreatePage } from "@/components/shipments/shipping-option-create-page";

export default async function AdminNewShippingOptionPage() {
  await requireRole("ADMIN");

  return (
    <ShippingOptionCreatePage basePath="/admin/shipments" />
  );
}
