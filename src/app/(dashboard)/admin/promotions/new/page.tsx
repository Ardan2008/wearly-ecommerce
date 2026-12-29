import { requireRole } from "@/lib/auth-guard";
import { VoucherCreatePage } from "@/components/promotions/voucher-create-page";

export default async function NewAdminVoucherPage() {
  await requireRole("ADMIN");

  return <VoucherCreatePage basePath="/admin/promotions" />;
}