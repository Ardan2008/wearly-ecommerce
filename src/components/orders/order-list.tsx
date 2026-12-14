"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  recipientName: string;
  grandTotal: number;
  status:
    | "PENDING_PAYMENT"
    | "AWAITING_CONFIRMATION"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED"
    | "REFUNDED";
  paymentStatus: string | null;
  createdAt: string;
};

type OrderListProps = {
  orders: Order[];
  basePath: "/owner" | "/admin";
};

const ITEMS_PER_PAGE = 10;

const statusOptions = [
  { value: "ALL", label: "All Status" },
  { value: "PENDING_PAYMENT", label: "Pending Payment" },
  { value: "AWAITING_CONFIRMATION", label: "Awaiting Confirmation" },
  { value: "PROCESSING", label: "Processing" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REFUNDED", label: "Refunded" },
];

const paymentStatusLabels: Record<string, string> = {
  UNPAID: "Unpaid",
  PENDING: "Pending",
  PENDING_VERIFICATION: "Pending Verification",
  PAID: "Paid",
  REJECTED: "Rejected",
  FAILED: "Failed",
  EXPIRED: "Expired",
  REFUNDED: "Refunded",
};

const orderStatusLabels: Record<string, string> = {
  PENDING_PAYMENT: "Pending Payment",
  AWAITING_CONFIRMATION: "Awaiting Confirmation",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

const orderStatusVariants: Record<
  Order["status"],
  "default" | "secondary" | "outline" | "destructive"
> = {
  PENDING_PAYMENT: "outline",
  AWAITING_CONFIRMATION: "secondary",
  PROCESSING: "default",
  SHIPPED: "default",
  DELIVERED: "secondary",
  CANCELLED: "destructive",
  REFUNDED: "destructive",
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function OrderList({ orders, basePath }: OrderListProps) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        order.orderNumber.toLowerCase().includes(keyword) ||
        order.customerName.toLowerCase().includes(keyword) ||
        order.customerEmail.toLowerCase().includes(keyword) ||
        order.recipientName.toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "ALL" || order.status === statusFilter;

      const matchesPayment =
        paymentFilter === "ALL" ||
        order.paymentStatus === paymentFilter;

      return matchesSearch && matchesStatus && matchesPayment;
    });
  }, [orders, search, statusFilter, paymentFilter]);

  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);
  const safeCurrentPage = Math.min(
    currentPage,
    Math.max(totalPages, 1),
  );

  const paginatedOrders = filteredOrders.slice(
    (safeCurrentPage - 1) * ITEMS_PER_PAGE,
    safeCurrentPage * ITEMS_PER_PAGE,
  );

  function handleSearch(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleStatusFilter(value: string | null) {
    setStatusFilter(value ?? "ALL");
    setCurrentPage(1);
  }

  function handlePaymentFilter(value: string | null) {
    setPaymentFilter(value ?? "ALL");
    setCurrentPage(1);
  }

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="gap-4 border-b px-5 py-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle>Order List</CardTitle>

            <CardDescription>
              Showing {filteredOrders.length} of {orders.length} orders.
            </CardDescription>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="relative">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                type="search"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                placeholder="Search orders..."
                className="pl-9 sm:w-64"
              />
            </div>

            <div className="w-full space-y-1.5 sm:w-48">
              <label className="text-xs font-medium text-muted-foreground">
                Order Status
              </label>

              <Select
                value={statusFilter}
                onValueChange={handleStatusFilter}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>

                <SelectContent>
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-full space-y-1.5 sm:w-48">
              <label className="text-xs font-medium text-muted-foreground">
                Payment Status
              </label>

              <Select
                value={paymentFilter}
                onValueChange={handlePaymentFilter}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All Payments" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="ALL">All Payments</SelectItem>
                  <SelectItem value="UNPAID">Unpaid</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="PENDING_VERIFICATION">
                    Pending Verification
                  </SelectItem>
                  <SelectItem value="PAID">Paid</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                  <SelectItem value="FAILED">Failed</SelectItem>
                  <SelectItem value="EXPIRED">Expired</SelectItem>
                  <SelectItem value="REFUNDED">Refunded</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table className="min-w-240">
            <TableHeader>
              <TableRow>
                <TableHead className="px-5">Order Number</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Order Status</TableHead>
                <TableHead>Payment Status</TableHead>
                <TableHead className="px-5 text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {paginatedOrders.length > 0 ? (
                paginatedOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="px-5 font-medium">
                      {order.orderNumber}
                    </TableCell>

                    <TableCell>
                      <div className="space-y-1">
                        <p className="font-medium">{order.customerName}</p>
                        <p className="text-xs text-muted-foreground">
                          {order.customerEmail}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDate(order.createdAt)}
                    </TableCell>

                    <TableCell className="whitespace-nowrap font-medium tabular-nums">
                      {formatRupiah(order.grandTotal)}
                    </TableCell>

                    <TableCell>
                      <Badge variant={orderStatusVariants[order.status]}>
                        {orderStatusLabels[order.status]}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      {order.paymentStatus ? (
                        <Badge
                          variant={
                            order.paymentStatus === "PAID"
                              ? "default"
                              : "secondary"
                          }
                        >
                          {paymentStatusLabels[order.paymentStatus] ??
                            order.paymentStatus}
                        </Badge>
                      ) : (
                        <span className="text-sm text-muted-foreground">
                          Not Available
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="px-5">
                      <div className="flex justify-center">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="View Order Details"
                          aria-label={`View ${order.orderNumber}`}
                          onClick={() =>
                            router.push(
                              `${basePath}/orders/${order.id}`,
                            )
                          }
                        >
                          <Eye className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="rounded-full bg-muted p-3">
                        <Search className="size-5 text-muted-foreground" />
                      </div>

                      <p className="font-medium">No Orders Found</p>

                      <p className="text-sm text-muted-foreground">
                        Try changing your search keyword or filters.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {filteredOrders.length > 0 && (
          <div className="flex flex-col gap-4 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Showing{" "}
              {(safeCurrentPage - 1) * ITEMS_PER_PAGE + 1}–{" "}
              {Math.min(
                safeCurrentPage * ITEMS_PER_PAGE,
                filteredOrders.length,
              )}{" "}
              of {filteredOrders.length} orders
            </p>

            {totalPages > 1 && (
              <Pagination className="mx-0 w-auto justify-end">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      text="Previous"
                      aria-disabled={safeCurrentPage === 1}
                      className={
                        safeCurrentPage === 1
                          ? "pointer-events-none opacity-50"
                          : ""
                      }
                      onClick={(event) => {
                        event.preventDefault();
                        setCurrentPage((page) => Math.max(1, page - 1));
                      }}
                    />
                  </PaginationItem>

                  {Array.from(
                    { length: totalPages },
                    (_, index) => index + 1,
                  ).map((page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        href="#"
                        isActive={page === safeCurrentPage}
                        aria-label={`Page ${page}`}
                        onClick={(event) => {
                          event.preventDefault();
                          setCurrentPage(page);
                        }}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}

                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      text="Next"
                      aria-disabled={safeCurrentPage === totalPages}
                      className={
                        safeCurrentPage === totalPages
                          ? "pointer-events-none opacity-50"
                          : ""
                      }
                      onClick={(event) => {
                        event.preventDefault();
                        setCurrentPage((page) =>
                          Math.min(totalPages, page + 1),
                        );
                      }}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
