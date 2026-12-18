import { CreditCard } from "lucide-react";

import { prisma } from "@/lib/prisma";
import {
  Card,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { PaymentList } from "./payment-list";

type PaymentManagementPageProps = {
  basePath: "/owner" | "/admin";
};

export async function PaymentManagementPage({
  basePath,
}: PaymentManagementPageProps) {
  const [
    totalPayments,
    unpaid,
    pendingVerification,
    paid,
    rejected,
    failed,
    paymentRecords,
  ] = await Promise.all([
    prisma.payment.count(),
    prisma.payment.count({
      where: { status: "UNPAID" },
    }),
    prisma.payment.count({
      where: { status: "PENDING_VERIFICATION" },
    }),
    prisma.payment.count({
      where: { status: "PAID" },
    }),
    prisma.payment.count({
      where: { status: "REJECTED" },
    }),
    prisma.payment.count({
      where: { status: "FAILED" },
    }),
    prisma.payment.findMany({
      orderBy: {
        createdAt: "desc",
      },
      include: {
        order: {
          include: {
            user: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        },
      },
    }),
  ]);

  const stats = [
    { label: "Total Payments", value: totalPayments },
    { label: "Unpaid", value: unpaid },
    { label: "Pending Verification", value: pendingVerification },
    { label: "Paid", value: paid },
    { label: "Rejected", value: rejected },
    { label: "Failed", value: failed },
  ];

  const payments = paymentRecords.map((payment) => ({
    id: payment.id.toString(),
    orderNumber: payment.order.orderNumber,
    customerName: payment.order.user.name ?? "Unknown Customer",
    customerEmail: payment.order.user.email ?? "",
    paymentMethod: payment.paymentMethod,
    amount: Number(payment.amount),
    status: payment.status,
    createdAt: payment.createdAt.toISOString(),
    paidAt: payment.paidAt?.toISOString() ?? null,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Payment Management
        </h1>

        <p className="text-sm text-muted-foreground">
          Manage and monitor all WEARLY payment transactions.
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
            <CreditCard className="size-5 text-muted-foreground" />
          </div>

          <div>
            <h2 className="font-semibold">Payment Transactions</h2>
            <p className="text-sm text-muted-foreground">
              View and monitor payments made by customers.
            </p>
          </div>
        </div>

        <PaymentList
          payments={payments}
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
