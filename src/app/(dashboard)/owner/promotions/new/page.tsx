import { requireRole } from "@/lib/auth-guard";
import { VoucherCreatePage } from "@/components/promotions/voucher-create-page";

export default async function NewOwnerVoucherPage() {
  await requireRole("OWNER");

  return <VoucherCreatePage basePath="/owner/promotions" />;
}
