
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Search } from "lucide-react";

import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { Badge } from "@/components/ui/badge";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

type PaymentRecord = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  paymentMethod: string;
  amount: number;
  status: string;
  createdAt: string;
  paidAt: string | null;
};

type PaymentListProps = {
  payments: PaymentRecord[];
  basePath: "/owner" | "/admin";
};

const ITEMS_PER_PAGE = 10;

const statusLabels: Record<string, string> = {
  UNPAID: "Unpaid",
  PENDING: "Pending",
  PENDING_VERIFICATION: "Pending Verification",
  PAID: "Paid",
  REJECTED: "Rejected",
  FAILED: "Failed",
  EXPIRED: "Expired",
  REFUNDED: "Refunded",
};

const statusVariants: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  UNPAID: "secondary",
  PENDING: "secondary",
  PENDING_VERIFICATION: "outline",
  PAID: "default",
  REJECTED: "destructive",
  FAILED: "destructive",
  EXPIRED: "destructive",
  REFUNDED: "outline",
};

const methodLabels: Record<string, string> = {
  BANK_TRANSFER: "Bank Transfer",
  QRIS_SIMULATION: "QRIS Simulation",
  BANK_TRANSFER_SIMULATION: "Bank Transfer Simulation",
  E_WALLET_SIMULATION: "E-Wallet Simulation",
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export function PaymentList({
  payments,
  basePath,
}: PaymentListProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredPayments = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const matchesSearch =
        !keyword ||
        payment.orderNumber.toLowerCase().includes(keyword) ||
        payment.customerName.toLowerCase().includes(keyword) ||
        payment.customerEmail.toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "ALL" || payment.status === statusFilter;

      const matchesMethod =
        methodFilter === "ALL" ||
        payment.paymentMethod === methodFilter;

      return matchesSearch && matchesStatus && matchesMethod;
    });
  }, [payments, search, statusFilter, methodFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPayments.length / ITEMS_PER_PAGE),
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedPayments = filteredPayments.slice(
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

  function handleMethodFilter(value: string | null) {
    setMethodFilter(value ?? "ALL");
    setCurrentPage(1);
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              value={search}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder="Search order number or customer..."
              className="pl-9"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={handleStatusFilter}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by payment status" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="ALL">All Payment Statuses</SelectItem>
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

          <Select
            value={methodFilter}
            onValueChange={handleMethodFilter}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by payment method" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="ALL">All Payment Methods</SelectItem>
              <SelectItem value="BANK_TRANSFER">
                Bank Transfer
              </SelectItem>
              <SelectItem value="QRIS_SIMULATION">
                QRIS Simulation
              </SelectItem>
              <SelectItem value="BANK_TRANSFER_SIMULATION">
                Bank Transfer Simulation
              </SelectItem>
              <SelectItem value="E_WALLET_SIMULATION">
                E-Wallet Simulation
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Payment ID</TableHead>
                <TableHead>Order Number</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Payment Method</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Payment Status</TableHead>
                <TableHead>Payment Date</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {paginatedPayments.length > 0 ? (
                paginatedPayments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-medium">
                      #{payment.id}
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      {payment.orderNumber}
                    </TableCell>

                    <TableCell>
                      <div className="min-w-36">
                        <p className="font-medium">
                          {payment.customerName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {payment.customerEmail}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      {methodLabels[payment.paymentMethod] ??
                        payment.paymentMethod}
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      {formatCurrency(payment.amount)}
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={
                          statusVariants[payment.status] ?? "secondary"
                        }
                      >
                        {statusLabels[payment.status] ?? payment.status}
                      </Badge>
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      {formatDate(payment.paidAt ?? payment.createdAt)}
                    </TableCell>

                    <TableCell className="text-right">
                      <Link
                        href={`${basePath}/payments/${payment.id}`}
                        aria-label={`View payment ${payment.id}`}
                        className="inline-flex size-8 items-center justify-center rounded-md text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                      >
                        <Eye className="size-4" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No payment transactions found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {paginatedPayments.length} of{" "}
            {filteredPayments.length} payments
          </p>

          <Pagination className="mx-0 w-auto justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(event) => {
                    event.preventDefault();
                    setCurrentPage((page) => Math.max(1, page - 1));
                  }}
                  aria-disabled={safeCurrentPage === 1}
                  className={
                    safeCurrentPage === 1
                      ? "pointer-events-none opacity-50"
                      : ""
                  }
                />
              </PaginationItem>

              {Array.from({ length: totalPages }, (_, index) => index + 1)
                .filter(
                  (page) =>
                    page === 1 ||
                    page === totalPages ||
                    Math.abs(page - safeCurrentPage) <= 1,
                )
                .map((page, index, visiblePages) => (
                  <span key={page} className="contents">
                    {index > 0 &&
                      page - visiblePages[index - 1] > 1 && (
                        <PaginationItem>
                          <PaginationEllipsis />
                        </PaginationItem>
                      )}

                    <PaginationItem>
                      <PaginationLink
                        href="#"
                        isActive={page === safeCurrentPage}
                        onClick={(event) => {
                          event.preventDefault();
                          setCurrentPage(page);
                        }}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  </span>
                ))}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(event) => {
                    event.preventDefault();
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1),
                    );
                  }}
                  aria-disabled={safeCurrentPage === totalPages}
                  className={
                    safeCurrentPage === totalPages
                      ? "pointer-events-none opacity-50"
                      : ""
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </CardContent>
    </Card>
  );
}
