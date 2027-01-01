"use client";

import { useMemo, useState } from "react";
import {
  Eye,
  EyeOff,
  MessageSquare,
  Search,
  Star,
} from "lucide-react";

import { ReviewRowActions } from "./review-row-actions";

import { Badge } from "@/components/ui/badge";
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

type ReviewStatus = "PUBLISHED" | "HIDDEN" | "REPORTED";

type Review = {
  id: string;
  rating: number;
  comment: string | null;
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
  productName: string;
  productSlug: string;
  customerName: string;
  customerEmail: string;
};

type ReviewListProps = {
  reviews: Review[];
  basePath: "/owner/reviews" | "/admin/reviews";
};

const ITEMS_PER_PAGE = 10;

const statusOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "PUBLISHED", label: "Dipublikasikan" },
  { value: "HIDDEN", label: "Disembunyikan" },
  { value: "REPORTED", label: "Dilaporkan" },
];

const ratingOptions = [
  { value: "ALL", label: "Semua Rating" },
  { value: "5", label: "5 Bintang" },
  { value: "4", label: "4 Bintang" },
  { value: "3", label: "3 Bintang" },
  { value: "2", label: "2 Bintang" },
  { value: "1", label: "1 Bintang" },
];

const statusLabels: Record<ReviewStatus, string> = {
  PUBLISHED: "Dipublikasikan",
  HIDDEN: "Disembunyikan",
  REPORTED: "Dilaporkan",
};

const statusVariants: Record<
  ReviewStatus,
  "default" | "secondary" | "destructive"
> = {
  PUBLISHED: "default",
  HIDDEN: "secondary",
  REPORTED: "destructive",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1 whitespace-nowrap">
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          className={`size-3.5 ${
            index < rating
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/30"
          }`}
        />
      ))}

      <span className="ml-1 text-xs font-medium tabular-nums">
        {rating}/5
      </span>
    </div>
  );
}

export function ReviewList({ reviews, basePath }: ReviewListProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [ratingFilter, setRatingFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredReviews = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return reviews.filter((review) => {
      const matchesSearch =
        review.productName.toLowerCase().includes(keyword) ||
        review.customerName.toLowerCase().includes(keyword) ||
        review.customerEmail.toLowerCase().includes(keyword) ||
        (review.comment ?? "").toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "ALL" || review.status === statusFilter;

      const matchesRating =
        ratingFilter === "ALL" ||
        review.rating === Number(ratingFilter);

      return matchesSearch && matchesStatus && matchesRating;
    });
  }, [reviews, search, statusFilter, ratingFilter]);

  const totalPages = Math.ceil(
    filteredReviews.length / ITEMS_PER_PAGE,
  );

  const safeCurrentPage = Math.min(
    currentPage,
    Math.max(totalPages, 1),
  );

  const paginatedReviews = filteredReviews.slice(
    (safeCurrentPage - 1) * ITEMS_PER_PAGE,
    safeCurrentPage * ITEMS_PER_PAGE,
  );

  const publishedCount = reviews.filter(
    (review) => review.status === "PUBLISHED",
  ).length;

  const hiddenCount = reviews.filter(
    (review) => review.status === "HIDDEN",
  ).length;

  const reportedCount = reviews.filter(
    (review) => review.status === "REPORTED",
  ).length;

  function handleSearch(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleStatusFilter(value: string | null) {
    setStatusFilter(value ?? "ALL");
    setCurrentPage(1);
  }

  function handleRatingFilter(value: string | null) {
    setRatingFilter(value ?? "ALL");
    setCurrentPage(1);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Review Management
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Kelola dan moderasi ulasan produk dari pelanggan WEARLY.
        </p>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Total Ulasan
              </p>
              <MessageSquare className="size-4 text-muted-foreground" />
            </div>

            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {reviews.length}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Dipublikasikan
              </p>
              <Eye className="size-4 text-muted-foreground" />
            </div>

            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {publishedCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Disembunyikan
              </p>
              <EyeOff className="size-4 text-muted-foreground" />
            </div>

            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {hiddenCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Dilaporkan
              </p>
              <MessageSquare className="size-4 text-muted-foreground" />
            </div>

            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {reportedCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Review List */}
      <Card className="gap-0 py-0">
        <CardHeader className="gap-4 border-b px-5 py-4">
          <div className="flex flex-col gap-4">
            <div className="space-y-1">
              <CardTitle>Daftar Ulasan</CardTitle>

              <CardDescription>
                Menampilkan {filteredReviews.length} dari {reviews.length} ulasan.
              </CardDescription>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="relative">
                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  type="search"
                  value={search}
                  onChange={(event) => handleSearch(event.target.value)}
                  placeholder="Cari ulasan..."
                  className="pl-9 sm:w-64"
                />
              </div>

              <div className="w-full space-y-1.5 sm:w-44">
                <label className="text-xs font-medium text-muted-foreground">
                  Status Ulasan
                </label>

                <Select
                  value={statusFilter}
                  onValueChange={handleStatusFilter}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Semua Status" />
                  </SelectTrigger>

                  <SelectContent>
                    {statusOptions.map((option) => (
                      <SelectItem
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-full space-y-1.5 sm:w-40">
                <label className="text-xs font-medium text-muted-foreground">
                  Rating
                </label>

                <Select
                  value={ratingFilter}
                  onValueChange={handleRatingFilter}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Semua Rating" />
                  </SelectTrigger>

                  <SelectContent>
                    {ratingOptions.map((option) => (
                      <SelectItem
                        key={option.value}
                        value={option.value}
                      >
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
            <Table className="min-w-260">
              <TableHeader>
                <TableRow>
                  <TableHead className="px-5">Produk</TableHead>
                  <TableHead>Pelanggan</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Ulasan</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="px-5 text-center">
                    Aksi
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {paginatedReviews.length > 0 ? (
                  paginatedReviews.map((review) => (
                    <TableRow key={review.id}>
                      <TableCell className="max-w-52 px-5">
                        <p className="line-clamp-2 font-medium">
                          {review.productName}
                        </p>
                      </TableCell>

                      <TableCell className="max-w-48">
                        <p className="truncate font-medium">
                          {review.customerName}
                        </p>

                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {review.customerEmail}
                        </p>
                      </TableCell>

                      <TableCell>
                        <RatingStars rating={review.rating} />
                      </TableCell>

                      <TableCell className="max-w-80">
                        <p className="line-clamp-3 whitespace-pre-line text-sm">
                          {review.comment || (
                            <span className="text-muted-foreground">
                              Tanpa komentar
                            </span>
                          )}
                        </p>
                      </TableCell>

                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatDate(review.createdAt)}
                      </TableCell>

                      <TableCell>
                        <Badge variant={statusVariants[review.status]}>
                          {statusLabels[review.status]}
                        </Badge>
                      </TableCell>

                      <TableCell className="px-5">
                        <div className="flex items-center justify-center">
                          <ReviewRowActions
                            reviewId={review.id}
                            status={review.status}
                            productName={review.productName}
                            basePath={basePath}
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
                          <MessageSquare className="size-5 text-muted-foreground" />
                        </div>

                        <p className="font-medium">
                          Tidak Ada Ulasan
                        </p>

                        <p className="text-sm text-muted-foreground">
                          {reviews.length === 0
                            ? "Belum ada ulasan dari pelanggan."
                            : "Coba ubah kata kunci pencarian atau filter."}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {filteredReviews.length > 0 && (
            <div className="flex flex-col gap-4 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Menampilkan {(safeCurrentPage - 1) * ITEMS_PER_PAGE + 1}
                {"–"}
                {Math.min(
                  safeCurrentPage * ITEMS_PER_PAGE,
                  filteredReviews.length,
                )}{" "}
                dari {filteredReviews.length} ulasan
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
                          setCurrentPage((page) =>
                            Math.max(1, page - 1),
                          );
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
