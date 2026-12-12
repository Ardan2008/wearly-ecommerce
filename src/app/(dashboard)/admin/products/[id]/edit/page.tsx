import { requireRole } from "@/lib/auth-guard";
import { ProductEditPage } from "@/components/products/product-edit-page";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminProductEditPage({
  params,
}: PageProps) {
  await requireRole("ADMIN");

  const { id } = await params;

  return (
    <ProductEditPage
      productId={id}
      basePath="/admin/products"
      role="ADMIN"
    />
  );
}
