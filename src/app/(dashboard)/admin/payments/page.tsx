import { PaymentManagementPage } from "@/components/payments/payment-management-page";
import { requireRole } from "@/lib/auth-guard";

export default async function AdminPaymentsPage() {
  await requireRole("ADMIN");

  return <PaymentManagementPage basePath="/admin" />;
}
