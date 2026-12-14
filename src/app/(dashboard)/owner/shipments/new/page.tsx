import { requireRole } from "@/lib/auth-guard";
import { ShippingOptionCreatePage } from "@/components/shipments/shipping-option-create-page";

export default async function OwnerNewShippingOptionPage() {
  await requireRole("OWNER");

  return (
    <ShippingOptionCreatePage basePath="/owner/shipments" />
  );
}
