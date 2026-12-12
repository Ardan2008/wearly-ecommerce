import { requireRole } from "@/lib/auth-guard";
import { ProductEditPage } from "@/components/products/product-edit-page";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function OwnerProductEditPage({
  params,
}: PageProps) {
  await requireRole("OWNER");

  const { id } = await params;

  return (
    <ProductEditPage
      productId={id}
      basePath="/owner/products"
      role="OWNER"
    />
  );
}
