"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  updateVoucherAction,
  type VoucherFormState,
} from "./voucher-actions";

const initialState: VoucherFormState = {};

type VoucherEditFormProps = {
  voucher: {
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
    startsAt: string;
    expiresAt: string;
  };
};

function toDateTimeLocal(value: string) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;

  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function VoucherEditForm({ voucher }: VoucherEditFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateVoucherAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="id" value={voucher.id} />

      {state.error && (
        <Card className="border-destructive/30 bg-destructive/5 py-0">
          <CardContent className="p-4">
            <p className="text-sm font-medium text-destructive">
              {state.error}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="code">
            Voucher Code <span className="text-destructive">*</span>
          </Label>

          <Input
            id="code"
            name="code"
            defaultValue={voucher.code}
            maxLength={50}
            required
            autoComplete="off"
          />

          <p className="text-xs text-muted-foreground">
            Letters, numbers, hyphens, and underscores only.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="name">
            Voucher Name <span className="text-destructive">*</span>
          </Label>

          <Input
            id="name"
            name="name"
            defaultValue={voucher.name}
            maxLength={100}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>

          <textarea
            id="description"
            name="description"
            rows={3}
            maxLength={5000}
            defaultValue={voucher.description ?? ""}
            className="flex min-h-20 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>
      </div>

      <div className="space-y-5 border-t pt-6">
        <h3 className="text-sm font-semibold">Discount Configuration</h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="discountType">Discount Type</Label>

            <Select
              name="discountType"
              defaultValue={voucher.discountType}
              required
            >
              <SelectTrigger id="discountType" className="w-full">
                <SelectValue placeholder="Select discount type" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="PERCENTAGE">
                  Percentage (%)
                </SelectItem>
                <SelectItem value="FIXED">
                  Fixed Amount (IDR)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="discountValue">Discount Value</Label>

            <Input
              id="discountValue"
              name="discountValue"
              type="number"
              min="0.01"
              step="0.01"
              defaultValue={voucher.discountValue}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="minimumPurchase">Minimum Purchase (IDR)</Label>

            <Input
              id="minimumPurchase"
              name="minimumPurchase"
              type="number"
              min="0"
              step="0.01"
              defaultValue={voucher.minimumPurchase}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="maximumDiscount">
              Maximum Discount (IDR)
            </Label>

            <Input
              id="maximumDiscount"
              name="maximumDiscount"
              type="number"
              min="0.01"
              step="0.01"
              defaultValue={voucher.maximumDiscount ?? ""}
            />
          </div>
        </div>
      </div>

      <div className="space-y-5 border-t pt-6">
        <h3 className="text-sm font-semibold">Usage Limits</h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="usageLimit">Total Usage Limit</Label>

            <Input
              id="usageLimit"
              name="usageLimit"
              type="number"
              min="1"
              step="1"
              defaultValue={voucher.usageLimit ?? ""}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="usageLimitPerUser">
              Usage Limit Per User
            </Label>

            <Input
              id="usageLimitPerUser"
              name="usageLimitPerUser"
              type="number"
              min="1"
              step="1"
              defaultValue={voucher.usageLimitPerUser ?? ""}
            />
          </div>
        </div>
      </div>

      <div className="space-y-5 border-t pt-6">
        <h3 className="text-sm font-semibold">Validity Period</h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="startsAt">Start Date</Label>

            <Input
              id="startsAt"
              name="startsAt"
              type="datetime-local"
              defaultValue={toDateTimeLocal(voucher.startsAt)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="expiresAt">Expiration Date</Label>

            <Input
              id="expiresAt"
              name="expiresAt"
              type="datetime-local"
              defaultValue={toDateTimeLocal(voucher.expiresAt)}
              required
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end border-t pt-5">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
