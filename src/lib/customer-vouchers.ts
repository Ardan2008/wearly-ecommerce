import "server-only";

import { prisma } from "@/lib/prisma";
import type { CustomerVoucher } from "@/lib/customer-voucher-types";

type GetAvailableVouchersOptions = {
  customerId?: bigint | null;
  subtotal?: number;
  limit?: number;
  onlyApplicable?: boolean;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export async function getAvailableVouchers({
  customerId = null,
  subtotal,
  limit,
  onlyApplicable = false,
}: GetAvailableVouchersOptions = {}): Promise<CustomerVoucher[]> {
  const now = new Date();

  const [vouchers, globalUsage, customerUsage] = await Promise.all([
    prisma.voucher.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        expiresAt: { gte: now },
        OR: [
          {
            discountType: "PERCENTAGE",
            discountValue: { gte: 1, lte: 100 },
          },
          {
            discountType: "FIXED",
            discountValue: { gt: 0 },
          },
        ],
      },
      orderBy: [{ expiresAt: "asc" }, { code: "asc" }],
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
    }),

    prisma.voucherUsage.groupBy({
      by: ["voucherId"],
      where: {
        status: { in: ["RESERVED", "CONFIRMED"] },
      },
      _count: { _all: true },
    }),

    customerId
      ? prisma.voucherUsage.groupBy({
          by: ["voucherId"],
          where: {
            status: { in: ["RESERVED", "CONFIRMED"] },
            userId: customerId,
          },
          _count: { _all: true },
        })
      : Promise.resolve([]),
  ]);

  const globalUsageMap = new Map(
    globalUsage.map((usage) => [
      usage.voucherId.toString(),
      usage._count._all,
    ]),
  );

  const customerUsageMap = new Map(
    customerUsage.map((usage) => [
      usage.voucherId.toString(),
      usage._count._all,
    ]),
  );

  const availableVouchers: CustomerVoucher[] = [];

  for (const voucher of vouchers) {
    const minimumPurchase = Number(voucher.minimumPurchase);
    const discountValue = Number(voucher.discountValue);
    const maximumDiscount =
      voucher.maximumDiscount === null
        ? null
        : Number(voucher.maximumDiscount);

    if (
      !Number.isSafeInteger(minimumPurchase) ||
      minimumPurchase < 0 ||
      !Number.isSafeInteger(discountValue) ||
      (maximumDiscount !== null &&
        (!Number.isSafeInteger(maximumDiscount) || maximumDiscount < 0))
    ) {
      continue;
    }

    if (
      voucher.discountType === "PERCENTAGE" &&
      (discountValue < 1 || discountValue > 100)
    ) {
      continue;
    }

    if (voucher.discountType === "FIXED" && discountValue <= 0) {
      continue;
    }

    const id = voucher.id.toString();
    const usageCount = globalUsageMap.get(id) ?? 0;

    if (
      voucher.usageLimit !== null &&
      usageCount >= voucher.usageLimit
    ) {
      continue;
    }

    const userUsageCount = customerUsageMap.get(id) ?? 0;

    let limitation: CustomerVoucher["limitation"] = null;

    if (
      voucher.usageLimitPerUser !== null &&
      userUsageCount >= voucher.usageLimitPerUser
    ) {
      limitation = "USER_LIMIT_REACHED";
    } else if (
      subtotal !== undefined &&
      subtotal < minimumPurchase
    ) {
      limitation = "MINIMUM_PURCHASE";
    }

    if (onlyApplicable && limitation !== null) {
      continue;
    }

    availableVouchers.push({
      code: voucher.code,
      name: voucher.name,
      description: voucher.description,
      discountType: voucher.discountType,
      discountValue,
      minimumPurchase,
      maximumDiscount,
      usageLimit: voucher.usageLimit,
      usageLimitPerUser: voucher.usageLimitPerUser,
      startsAtLabel: dateFormatter.format(voucher.startsAt),
      expiresAtLabel: dateFormatter.format(voucher.expiresAt),
      canApply: limitation === null,
      limitation,
    });
  }

  return typeof limit === "number"
    ? availableVouchers.slice(0, limit)
    : availableVouchers;
}
