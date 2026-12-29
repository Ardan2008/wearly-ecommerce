import { prisma } from "@/lib/prisma";

import { VoucherList } from "./voucher-list";

type VoucherManagementPageProps = {
  basePath: "/owner/promotions" | "/admin/promotions";
};

export async function VoucherManagementPage({
  basePath,
}: VoucherManagementPageProps) {
  const [vouchers, voucherUsages] = await Promise.all([
    prisma.voucher.findMany({
      orderBy: [{ createdAt: "desc" }, { code: "asc" }],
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
        isActive: true,
        _count: {
          select: {
            orders: true,
          },
        },
      },
    }),

    prisma.voucherUsage.groupBy({
      by: ["voucherId"],
      where: {
        status: {
          in: ["RESERVED", "CONFIRMED"],
        },
      },
      _count: {
        _all: true,
      },
    }),
  ]);

  const usageCountMap = new Map(
    voucherUsages.map((usage) => [
      usage.voucherId.toString(),
      usage._count._all,
    ]),
  );

  const now = new Date();

  const formattedVouchers = vouchers.map((voucher) => {
    const id = voucher.id.toString();
    const usageCount = usageCountMap.get(id) ?? 0;

    let status:
      | "ACTIVE"
      | "INACTIVE"
      | "SCHEDULED"
      | "EXPIRED"
      | "LIMIT_REACHED";

    if (!voucher.isActive) {
      status = "INACTIVE";
    } else if (now < voucher.startsAt) {
      status = "SCHEDULED";
    } else if (now > voucher.expiresAt) {
      status = "EXPIRED";
    } else if (
      voucher.usageLimit !== null &&
      usageCount >= voucher.usageLimit
    ) {
      status = "LIMIT_REACHED";
    } else {
      status = "ACTIVE";
    }

    return {
      id,
      code: voucher.code,
      name: voucher.name,
      description: voucher.description,
      discountType: voucher.discountType,
      discountValue: Number(voucher.discountValue),
      minimumPurchase: Number(voucher.minimumPurchase),
      maximumDiscount:
        voucher.maximumDiscount !== null
          ? Number(voucher.maximumDiscount)
          : null,
      usageLimit: voucher.usageLimit,
      usageLimitPerUser: voucher.usageLimitPerUser,
      usageCount,
      orderCount: voucher._count.orders,
      startsAt: voucher.startsAt.toISOString(),
      expiresAt: voucher.expiresAt.toISOString(),
      isActive: voucher.isActive,
      status,
    };
  });

  return (
    <VoucherList
      vouchers={formattedVouchers}
      basePath={basePath}
      canDelete={basePath === "/owner/promotions"}
    />
  );
}
