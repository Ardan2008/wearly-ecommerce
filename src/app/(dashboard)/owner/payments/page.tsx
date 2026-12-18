import { PaymentManagementPage } from "@/components/payments/payment-management-page";
import { requireRole } from "@/lib/auth-guard";

export default async function OwnerPaymentsPage() {
  await requireRole("OWNER");

  return <PaymentManagementPage basePath="/owner" />;
}
