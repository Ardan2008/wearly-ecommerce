import { requireRole } from "@/lib/auth-guard";
import { VoucherManagementPage } from "@/components/promotions/voucher-management-page";

export default async function OwnerPromotionsPage() {
  await requireRole("OWNER");

  return (
    <VoucherManagementPage basePath="/owner/promotions" />
  );
}
