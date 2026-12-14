
import { requireRole } from "@/lib/auth-guard";
import { OrderDetailPage } from "@/components/orders/order-detail-page";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminOrderDetailPage({
  params,
}: PageProps) {
  await requireRole("ADMIN");

  const { id } = await params;

  return (
    <OrderDetailPage
      orderId={id}
      basePath="/admin"
    />
  );
}
