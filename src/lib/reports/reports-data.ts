import { prisma } from "@/lib/prisma";

const TIME_ZONE = "Asia/Jakarta";
const DAY_MS = 24 * 60 * 60 * 1000;

export type ReportsDateRange = {
  start: Date;
  end: Date;
};

function getJakartaDateKey(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function getJakartaMidnight(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(
    Date.UTC(year, month - 1, day) - 7 * 60 * 60 * 1000,
  );
}

export function getReportsDateRange(
  period: string,
  customStart?: string,
  customEnd?: string,
): ReportsDateRange {
  const todayKey = getJakartaDateKey(new Date());
  const today = getJakartaMidnight(todayKey);

  if (
    period === "custom" &&
    customStart &&
    customEnd &&
    /^\d{4}-\d{2}-\d{2}$/.test(customStart) &&
    /^\d{4}-\d{2}-\d{2}$/.test(customEnd)
  ) {
    const start = getJakartaMidnight(customStart);
    const end = getJakartaMidnight(customEnd);

    if (
      !Number.isNaN(start.getTime()) &&
      !Number.isNaN(end.getTime()) &&
      customStart <= customEnd &&
      end.getTime() - start.getTime() <= 365 * DAY_MS
    ) {
      return {
        start,
        end: new Date(end.getTime() + DAY_MS),
      };
    }
  }

  const days =
    period === "today" ? 1 :
    period === "7days" ? 7 :
    period === "30days" ? 30 :
    period === "month" ? Number(todayKey.slice(8, 10)) :
    30;

  const start =
    period === "month"
      ? getJakartaMidnight(`${todayKey.slice(0, 7)}-01`)
      : new Date(today.getTime() - (days - 1) * DAY_MS);

  return {
    start,
    end: new Date(today.getTime() + DAY_MS),
  };
}

export async function getReportsData(range: ReportsDateRange) {
  const { start, end } = range;

  const [payments, orders, lowStockVariants] = await Promise.all([
    prisma.payment.findMany({
      where: {
        status: "PAID",
        paidAt: {
          gte: start,
          lt: end,
        },
      },
      select: {
        id: true,
        orderId: true,
        amount: true,
        paidAt: true,
        order: {
          select: {
            items: {
              select: {
                productName: true,
                quantity: true,
              },
            },
          },
        },
      },
      orderBy: {
        paidAt: "asc",
      },
    }),

    prisma.order.findMany({
      where: {
        createdAt: {
          gte: start,
          lt: end,
        },
      },
      select: {
        status: true,
      },
    }),

    prisma.productVariant.count({
      where: {
        isActive: true,
        stockQuantity: {
          lte: 5,
        },
        product: {
          is: {
            status: "ACTIVE",
          },
        },
      },
    }),
  ]);

  const totalRevenue = payments.reduce(
    (total, payment) => total + Number(payment.amount),
    0,
  );

  const dailyRevenue = new Map<string, number>();

  for (
    let timestamp = start.getTime();
    timestamp < end.getTime();
    timestamp += DAY_MS
  ) {
    dailyRevenue.set(
      getJakartaDateKey(new Date(timestamp)),
      0,
    );
  }

  const productSales = new Map<string, number>();

  for (const payment of payments) {
    if (payment.paidAt) {
      const dateKey = getJakartaDateKey(payment.paidAt);

      dailyRevenue.set(
        dateKey,
        (dailyRevenue.get(dateKey) ?? 0) + Number(payment.amount),
      );
    }

    for (const item of payment.order.items) {
      productSales.set(
        item.productName,
        (productSales.get(item.productName) ?? 0) + item.quantity,
      );
    }
  }

  const orderStatuses = new Map<string, number>();

  for (const order of orders) {
    orderStatuses.set(
      order.status,
      (orderStatuses.get(order.status) ?? 0) + 1,
    );
  }

  const bestSellingProducts = Array.from(productSales.entries())
    .map(([productName, quantity]) => ({
      productName,
      quantity,
    }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  const successfulOrderCount = new Set(
    payments.map((payment) => payment.orderId.toString()),
  ).size;

  return {
    totalRevenue,
    totalOrders: orders.length,
    successfulOrders: successfulOrderCount,
    averageOrderValue:
      successfulOrderCount > 0
        ? totalRevenue / successfulOrderCount
        : 0,
    dailyRevenue: Array.from(dailyRevenue.entries()).map(
      ([date, revenue]) => ({
        date,
        revenue,
      }),
    ),
    bestSellingProducts,
    orderStatuses: Array.from(orderStatuses.entries()).map(
      ([status, count]) => ({
        status,
        count,
      }),
    ),
    lowStockVariants,
  };
}
