import { requireRole } from "@/lib/auth-guard";
import { ProductDetailPage } from "@/components/products/product-detail-page";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminProductDetailPage({
  params,
}: PageProps) {
  await requireRole("ADMIN");

  const { id } = await params;

  return (
    <ProductDetailPage
      productId={id}
      basePath="/admin/products"
    />
  );
}
