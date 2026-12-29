import { requireRole } from "@/lib/auth-guard";
import { VoucherManagementPage } from "@/components/promotions/voucher-management-page";

export default async function AdminPromotionsPage() {
  await requireRole("ADMIN");

  return (
    <VoucherManagementPage basePath="/admin/promotions" />
  );
}
