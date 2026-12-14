
import { requireRole } from "@/lib/auth-guard";
import { OrderDetailPage } from "@/components/orders/order-detail-page";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function OwnerOrderDetailPage({
  params,
}: PageProps) {
  await requireRole("OWNER");

  const { id } = await params;

  return (
    <OrderDetailPage
      orderId={id}
      basePath="/owner"
    />
  );
}
