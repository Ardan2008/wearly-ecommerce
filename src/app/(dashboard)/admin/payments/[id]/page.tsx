import { requireRole } from "@/lib/auth-guard";
import { PaymentDetailPage } from "@/components/payments/payment-detail-page";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminPaymentDetailPage({
  params,
}: PageProps) {
  await requireRole("ADMIN");

  const { id } = await params;

  return (
    <PaymentDetailPage
      paymentId={id}
      basePath="/admin"
    />
  );
}
