import { ClipboardList } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardDescription } from "@/components/ui/card";
import { OrderList } from "./order-list";

type OrderManagementPageProps = {
  basePath: "/owner" | "/admin";
};

export async function OrderManagementPage({
  basePath,
}: OrderManagementPageProps) {
  const [
    totalOrders,
    pendingPayment,
    processing,
    shipped,
    delivered,
    cancelled,
    orders,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { status: "PENDING_PAYMENT" } }),
    prisma.order.count({ where: { status: "PROCESSING" } }),
    prisma.order.count({ where: { status: "SHIPPED" } }),
    prisma.order.count({ where: { status: "DELIVERED" } }),
    prisma.order.count({ where: { status: "CANCELLED" } }),
    prisma.order.findMany({
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        orderNumber: true,
        recipientName: true,
        grandTotal: true,
        status: true,
        createdAt: true,
        user: {
          select: {
            name: true,
            email: true,
          },
        },
        payments: {
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
          select: {
            status: true,
          },
        },
      },
    }),
  ]);

  const stats = [
    { label: "Total Orders", value: totalOrders },
    { label: "Pending Payment", value: pendingPayment },
    { label: "Processing", value: processing },
    { label: "Shipped", value: shipped },
    { label: "Delivered", value: delivered },
    { label: "Cancelled", value: cancelled },
  ];

  const formattedOrders = orders.map((order) => ({
    id: order.id.toString(),
    orderNumber: order.orderNumber,
    customerName: order.user.name,
    customerEmail: order.user.email,
    recipientName: order.recipientName,
    grandTotal: Number(order.grandTotal),
    status: order.status,
    paymentStatus: order.payments[0]?.status ?? null,
    createdAt: order.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Order Management
        </h1>

        <p className="text-sm text-muted-foreground">
          Manage and monitor all WEARLY orders.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {stats.map((stat) => (
          <StatCard
            key={stat.label}
            label={stat.label}
            value={stat.value}
          />
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-muted p-2">
            <ClipboardList className="size-5 text-muted-foreground" />
          </div>

          <div>
            <h2 className="font-semibold">Order Transactions</h2>
            <p className="text-sm text-muted-foreground">
              Manage orders placed by customers.
            </p>
          </div>
        </div>

        <OrderList
          orders={formattedOrders}
          basePath={basePath}
        />
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <Card>
      <CardContent className="space-y-2 p-5">
        <CardDescription>{label}</CardDescription>

        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {value.toLocaleString("id-ID")}
        </p>
      </CardContent>
    </Card>
  );
}
