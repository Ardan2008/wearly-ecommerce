import { Users } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { Card, CardContent, CardDescription } from "@/components/ui/card";

import { CustomerList } from "@/components/customers/customer-list";

export default async function CustomerManagementPage() {
  await requireRole("OWNER");

  const customers = await prisma.user.findMany({
    where: {
      role: {
        name: "CUSTOMER",
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      createdAt: true,
      _count: {
        select: {
          orders: true,
        },
      },
      orders: {
        where: {
          status: {
            notIn: ["CANCELLED", "REFUNDED"],
          },
          payments: {
            some: {
              status: "PAID",
            },
          },
        },
        select: {
          grandTotal: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const stats = [
    {
      label: "Total Customers",
      value: customers.length,
    },
    {
      label: "Active Customers",
      value: customers.filter((customer) => customer.status === "ACTIVE").length,
    },
    {
      label: "Inactive Customers",
      value: customers.filter((customer) => customer.status === "INACTIVE").length,
    },
    {
      label: "Suspended Customers",
      value: customers.filter((customer) => customer.status === "SUSPENDED").length,
    },
  ];

  const formattedCustomers = customers.map((customer) => ({
    id: customer.id.toString(),
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    status: customer.status,
    totalOrders: customer._count.orders,
    totalTransactions: customer.orders.reduce(
      (total, order) => total + Number(order.grandTotal),
      0,
    ),
    createdAt: customer.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Customer Management
        </h1>

        <p className="text-sm text-muted-foreground">
          Manage and monitor all WEARLY customers.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="space-y-2 p-5">
              <CardDescription>{stat.label}</CardDescription>

              <p className="text-2xl font-semibold tracking-tight tabular-nums">
                {stat.value.toLocaleString("id-ID")}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-muted p-2">
            <Users className="size-5 text-muted-foreground" />
          </div>

          <div>
            <h2 className="font-semibold">Customer List</h2>
            <p className="text-sm text-muted-foreground">
              View customer information and transaction summaries.
            </p>
          </div>
        </div>

        <CustomerList customers={formattedCustomers} />
      </div>
    </div>
  );
}
