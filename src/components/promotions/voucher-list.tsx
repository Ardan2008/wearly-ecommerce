"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { VoucherRowActions } from "./voucher-row-actions";
import {
  CalendarDays,
  Clock,
  Gift,
  Pencil,
  Search,
  Ticket,
} from "lucide-react";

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

type VoucherStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "SCHEDULED"
  | "EXPIRED"
  | "LIMIT_REACHED";

type Voucher = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  minimumPurchase: number;
  maximumDiscount: number | null;
  usageLimit: number | null;
  usageLimitPerUser: number | null;
  usageCount: number;
  orderCount: number;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
  status: VoucherStatus;
};

type VoucherListProps = {
  vouchers: Voucher[];
  basePath: "/owner/promotions" | "/admin/promotions";
  canDelete: boolean;
};

const ITEMS_PER_PAGE = 10;

const statusOptions = [
  { value: "ALL", label: "All Status" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "EXPIRED", label: "Expired" },
  { value: "LIMIT_REACHED", label: "Limit Reached" },
];

const statusLabels: Record<VoucherStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SCHEDULED: "Scheduled",
  EXPIRED: "Expired",
  LIMIT_REACHED: "Limit Reached",
};

const statusVariants: Record<
  VoucherStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  ACTIVE: "default",
  INACTIVE: "secondary",
  SCHEDULED: "outline",
  EXPIRED: "destructive",
  LIMIT_REACHED: "destructive",
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDiscount(voucher: Voucher) {
  if (voucher.discountType === "PERCENTAGE") {
    return `${voucher.discountValue}%`;
  }

  return formatRupiah(voucher.discountValue);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function VoucherList({
  vouchers,
  basePath,
  canDelete,
}: VoucherListProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredVouchers = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return vouchers.filter((voucher) => {
      const matchesSearch =
        voucher.code.toLowerCase().includes(keyword) ||
        voucher.name.toLowerCase().includes(keyword) ||
        (voucher.description ?? "").toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "ALL" || voucher.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [vouchers, search, statusFilter]);

  const totalPages = Math.ceil(filteredVouchers.length / ITEMS_PER_PAGE);

  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));

  const paginatedVouchers = filteredVouchers.slice(
    (safeCurrentPage - 1) * ITEMS_PER_PAGE,
    safeCurrentPage * ITEMS_PER_PAGE,
  );

  const activeCount = vouchers.filter(
    (voucher) => voucher.status === "ACTIVE",
  ).length;

  const scheduledCount = vouchers.filter(
    (voucher) => voucher.status === "SCHEDULED",
  ).length;

  const expiredCount = vouchers.filter(
    (voucher) => voucher.status === "EXPIRED",
  ).length;

  function handleSearch(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleStatusFilter(value: string | null) {
    setStatusFilter(value ?? "ALL");
    setCurrentPage(1);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Voucher Management
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Manage discount vouchers and promotional codes.
          </p>
        </div>

        <Button nativeButton={false} render={<Link href={`${basePath}/new`} />}>
          <Ticket className="size-4" />
          Add Voucher
        </Button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Total Vouchers</p>
              <Ticket className="size-4 text-muted-foreground" />
            </div>

            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {vouchers.length}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Active Vouchers</p>
              <Gift className="size-4 text-muted-foreground" />
            </div>

            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {activeCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Scheduled Vouchers
              </p>
              <CalendarDays className="size-4 text-muted-foreground" />
            </div>

            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {scheduledCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Expired Vouchers</p>
              <Clock className="size-4 text-muted-foreground" />
            </div>

            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {expiredCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Voucher List */}
      <Card className="gap-0 py-0">
        <CardHeader className="gap-4 border-b px-5 py-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle>Voucher List</CardTitle>

              <CardDescription>
                Showing {filteredVouchers.length} of {vouchers.length} vouchers.
              </CardDescription>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="relative">
                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  type="search"
                  value={search}
                  onChange={(event) => handleSearch(event.target.value)}
                  placeholder="Search vouchers..."
                  className="pl-9 sm:w-64"
                />
              </div>

              <div className="w-full space-y-1.5 sm:w-48">
                <label className="text-xs font-medium text-muted-foreground">
                  Voucher Status
                </label>

                <Select value={statusFilter} onValueChange={handleStatusFilter}>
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
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="min-w-240">
              <TableHeader>
                <TableRow>
                  <TableHead className="px-5">Voucher</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Minimum Purchase</TableHead>
                  <TableHead>Usage</TableHead>
                  <TableHead>Validity Period</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="px-5 text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {paginatedVouchers.length > 0 ? (
                  paginatedVouchers.map((voucher) => (
                    <TableRow key={voucher.id}>
                      <TableCell className="px-5">
                        <div className="space-y-1">
                          <p className="font-semibold">{voucher.code}</p>

                          <p className="text-xs text-muted-foreground">
                            {voucher.name}
                          </p>
                        </div>
                      </TableCell>

                      <TableCell className="font-medium tabular-nums">
                        {formatDiscount(voucher)}

                        {voucher.discountType === "PERCENTAGE" &&
                          voucher.maximumDiscount !== null && (
                            <p className="mt-1 text-xs font-normal text-muted-foreground">
                              Max. {formatRupiah(voucher.maximumDiscount)}
                            </p>
                          )}
                      </TableCell>

                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatRupiah(voucher.minimumPurchase)}
                      </TableCell>

                      <TableCell className="tabular-nums">
                        <p>
                          {voucher.usageCount}
                          {voucher.usageLimit !== null
                            ? ` / ${voucher.usageLimit}`
                            : " / Unlimited"}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {voucher.orderCount} orders
                        </p>
                      </TableCell>

                      <TableCell className="whitespace-nowrap">
                        <p>{formatDate(voucher.startsAt)}</p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          Until {formatDate(voucher.expiresAt)}
                        </p>
                      </TableCell>

                      <TableCell>
                        <Badge variant={statusVariants[voucher.status]}>
                          {statusLabels[voucher.status]}
                        </Badge>
                      </TableCell>

                      <TableCell className="px-5">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            nativeButton={false}
                            render={
                              <Link href={`${basePath}/${voucher.id}/edit`} />
                            }
                            variant="ghost"
                            size="icon"
                            title="Edit Voucher"
                            aria-label={`Edit ${voucher.code}`}
                          >
                            <Pencil className="size-4" />
                          </Button>

                          <VoucherRowActions
                            voucherId={voucher.id}
                            voucherCode={voucher.code}
                            isActive={voucher.isActive}
                            canDelete={canDelete}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-48 text-center">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <div className="rounded-full bg-muted p-3">
                          <Ticket className="size-5 text-muted-foreground" />
                        </div>

                        <p className="font-medium">No Vouchers Found</p>

                        <p className="text-sm text-muted-foreground">
                          {vouchers.length === 0
                            ? "Create your first voucher to get started."
                            : "Try changing your search keyword or filters."}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {filteredVouchers.length > 0 && (
            <div className="flex flex-col gap-4 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {(safeCurrentPage - 1) * ITEMS_PER_PAGE + 1}
                {"–"}
                {Math.min(
                  safeCurrentPage * ITEMS_PER_PAGE,
                  filteredVouchers.length,
                )}{" "}
                of {filteredVouchers.length} vouchers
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
    </div>
  );
}
