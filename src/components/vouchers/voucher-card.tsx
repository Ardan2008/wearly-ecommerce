"use client";

import { useState } from "react";
import { CalendarDays, Check, Copy, Ticket } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CustomerVoucher } from "@/lib/customer-voucher-types";

type VoucherCardProps = {
  voucher: CustomerVoucher;
  compact?: boolean;
  showCopy?: boolean;
  onSelect?: (code: string) => void;
  isSelected?: boolean;
  isSelecting?: boolean;
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDiscount(voucher: CustomerVoucher) {
  if (voucher.discountType === "PERCENTAGE") {
    return `${voucher.discountValue}% OFF`;
  }

  return `${formatRupiah(voucher.discountValue)} OFF`;
}

export function VoucherCard({
  voucher,
  compact = false,
  showCopy = true,
  onSelect,
  isSelected = false,
  isSelecting = false,
}: VoucherCardProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(voucher.code);
      setCopied(true);
      toast.success(`Voucher code copied: ${voucher.code}`);

      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy voucher code.");
    }
  }

  return (
    <div className="flex h-full flex-col rounded-xl border bg-background p-5 shadow-none transition-colors hover:border-foreground/30">
      <div className="flex items-start justify-between gap-3">
        <div className="flex size-10 items-center justify-center rounded-lg bg-lime-300/25">
          <Ticket className="size-5 text-neutral-900" />
        </div>

        <Badge variant="secondary" className="shrink-0 tabular-nums">
          {formatDiscount(voucher)}
        </Badge>
      </div>

      <h3 className="mt-4 text-lg font-semibold tracking-tight">
        {voucher.name}
      </h3>

      {!compact && voucher.description && (
        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
          {voucher.description}
        </p>
      )}

      <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-dashed bg-muted/40 px-3 py-2.5">
        <span className="min-w-0 truncate font-mono text-sm font-semibold tracking-wider">
          {voucher.code}
        </span>

        {showCopy && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={handleCopy}
            disabled={voucher.limitation === "USER_LIMIT_REACHED"}
            aria-label={`Copy code ${voucher.code}`}
          >
            {copied ? (
              <Check className="size-3.5" />
            ) : (
              <Copy className="size-3.5" />
            )}
            {copied ? "Copied" : "Copy Code"}
          </Button>
        )}
      </div>

      <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
        <p>
          Minimum purchase:{" "}
          <span className="font-medium text-foreground tabular-nums">
            {formatRupiah(voucher.minimumPurchase)}
          </span>
        </p>

        {voucher.maximumDiscount !== null && (
          <p>
            Maximum discount:{" "}
            <span className="font-medium text-foreground tabular-nums">
              {formatRupiah(voucher.maximumDiscount)}
            </span>
          </p>
        )}

        <p className="flex items-center gap-1.5">
          <CalendarDays className="size-3.5 shrink-0" />
          <span>
            {voucher.startsAtLabel} – {voucher.expiresAtLabel}
          </span>
        </p>

        {voucher.usageLimit !== null && (
          <p>Limited to {voucher.usageLimit} total uses</p>
        )}

        {voucher.usageLimitPerUser !== null && (
          <p>Maximum {voucher.usageLimitPerUser} use(s) per customer</p>
        )}
      </div>

      {voucher.limitation && (
        <p className="mt-3 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
          {voucher.limitation === "MINIMUM_PURCHASE"
            ? `Requires a minimum purchase of ${formatRupiah(voucher.minimumPurchase)}.`
            : "You have reached the usage limit for this voucher."}
        </p>
      )}

      {onSelect && (
        <Button
          type="button"
          size="sm"
          className="mt-4 w-full"
          onClick={() => onSelect(voucher.code)}
          disabled={!voucher.canApply || isSelecting || isSelected}
        >
          {isSelected
            ? "Applied"
            : isSelecting
              ? "Applying..."
              : "Use Voucher"}
        </Button>
      )}
    </div>
  );
}
