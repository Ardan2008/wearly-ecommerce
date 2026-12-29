import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { requireAnyRole } from "@/lib/auth-guard";
import { VoucherEditPage } from "@/components/promotions/voucher-edit-page";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function OwnerEditVoucherPage({
  params,
}: PageProps) {
  await requireAnyRole(["OWNER"]);

  const { id } = await params;

  if (!/^[1-9]\d*$/.test(id)) {
    notFound();
  }

  const voucher = await prisma.voucher.findUnique({
    where: { id: BigInt(id) },
    select: {
      id: true,
      code: true,
      name: true,
      description: true,
      discountType: true,
      discountValue: true,
      minimumPurchase: true,
      maximumDiscount: true,
      usageLimit: true,
      usageLimitPerUser: true,
      startsAt: true,
      expiresAt: true,
    },
  });

  if (!voucher) {
    notFound();
  }

  return (
    <VoucherEditPage
      basePath="/owner/promotions"
      voucher={{
        id: voucher.id.toString(),
        code: voucher.code,
        name: voucher.name,
        description: voucher.description,
        discountType: voucher.discountType,
        discountValue: Number(voucher.discountValue),
        minimumPurchase: Number(voucher.minimumPurchase),
        maximumDiscount:
          voucher.maximumDiscount === null
            ? null
            : Number(voucher.maximumDiscount),
        usageLimit: voucher.usageLimit,
        usageLimitPerUser: voucher.usageLimitPerUser,
        startsAt: voucher.startsAt.toISOString(),
        expiresAt: voucher.expiresAt.toISOString(),
      }}
    />
  );
}
