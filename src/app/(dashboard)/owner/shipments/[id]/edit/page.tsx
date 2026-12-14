import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { ShippingOptionEditPage } from "@/components/shipments/shipping-option-edit-page";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function OwnerEditShippingOptionPage({
  params,
}: PageProps) {
  await requireRole("OWNER");

  const { id } = await params;

  if (!/^[1-9]\d*$/.test(id)) {
    notFound();
  }

  const shippingOption = await prisma.shippingOption.findUnique({
    where: { id: BigInt(id) },
    select: {
      id: true,
      courierName: true,
      serviceName: true,
      shippingCost: true,
      estimatedDelivery: true,
    },
  });

  if (!shippingOption) {
    notFound();
  }

  return (
    <ShippingOptionEditPage
      basePath="/owner/shipments"
      shippingOptionId={shippingOption.id.toString()}
      courierName={shippingOption.courierName}
      serviceName={shippingOption.serviceName}
      shippingCost={shippingOption.shippingCost.toString()}
      estimatedDelivery={shippingOption.estimatedDelivery}
    />
  );
}
