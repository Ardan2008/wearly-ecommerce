import { prisma } from "@/lib/prisma";

import { ShippingOptionList } from "./shipping-option-list";

type ShippingOptionManagementPageProps = {
  basePath: "/owner/shipments" | "/admin/shipments";
};

export async function ShippingOptionManagementPage({
  basePath,
}: ShippingOptionManagementPageProps) {
  const shippingOptions = await prisma.shippingOption.findMany({
    orderBy: [
      { courierName: "asc" },
      { serviceName: "asc" },
    ],
    select: {
      id: true,
      courierName: true,
      serviceName: true,
      shippingCost: true,
      estimatedDelivery: true,
      isActive: true,
    },
  });

  const formattedShippingOptions = shippingOptions.map((option) => ({
    id: option.id.toString(),
    courierName: option.courierName,
    serviceName: option.serviceName,
    shippingCost: option.shippingCost.toString(),
    estimatedDelivery: option.estimatedDelivery,
    isActive: option.isActive,
  }));

  return (
    <ShippingOptionList
      shippingOptions={formattedShippingOptions}
      basePath={basePath}
      canDelete={basePath === "/owner/shipments"}
    />
  );
}
