import { requireRole } from "@/lib/auth-guard";
import { ProductDetailPage } from "@/components/products/product-detail-page";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function OwnerProductDetailPage({
  params,
}: PageProps) {
  await requireRole("OWNER");

  const { id } = await params;

  return (
    <ProductDetailPage
      productId={id}
      basePath="/owner/products"
    />
  );
}
