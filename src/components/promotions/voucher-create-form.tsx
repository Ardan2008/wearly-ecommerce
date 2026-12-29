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
  createVoucherAction,
  type VoucherFormState,
} from "./voucher-actions";

const initialState: VoucherFormState = {};

export function VoucherCreateForm() {
  const [state, formAction, isPending] = useActionState(
    createVoucherAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-6">
      {state.error && (
        <Card className="border-destructive/30 bg-destructive/5 py-0">
          <CardContent className="p-4">
            <p className="text-sm font-medium text-destructive">
              {state.error}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Voucher Information */}
      <div className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="code">
            Voucher Code <span className="text-destructive">*</span>
          </Label>

          <Input
            id="code"
            name="code"
            type="text"
            placeholder="Example: WELCOME20"
            maxLength={50}
            required
            autoComplete="off"
          />

          <p className="text-xs text-muted-foreground">
            Letters, numbers, hyphens, and underscores only. Automatically
            converted to uppercase.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="name">
            Voucher Name <span className="text-destructive">*</span>
          </Label>

          <Input
            id="name"
            name="name"
            type="text"
            placeholder="Example: Welcome Discount"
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
            placeholder="Describe this voucher..."
            className="flex min-h-20 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
      </div>

      {/* Discount Configuration */}
      <div className="space-y-5 border-t pt-6">
        <h3 className="text-sm font-semibold">Discount Configuration</h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="discountType">
              Discount Type <span className="text-destructive">*</span>
            </Label>

            <Select
              name="discountType"
              defaultValue="PERCENTAGE"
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
            <Label htmlFor="discountValue">
              Discount Value <span className="text-destructive">*</span>
            </Label>

            <Input
              id="discountValue"
              name="discountValue"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Example: 20"
              required
            />

            <p className="text-xs text-muted-foreground">
              Percentage uses 1–100. Fixed uses IDR.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="minimumPurchase">Minimum Purchase (IDR)</Label>

            <Input
              id="minimumPurchase"
              name="minimumPurchase"
              type="number"
              min="0"
              step="0.01"
              defaultValue="0"
              placeholder="0"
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
              placeholder="Leave empty for no limit"
            />

            <p className="text-xs text-muted-foreground">
              Only applicable to percentage discounts.
            </p>
          </div>
        </div>
      </div>

      {/* Usage Limits */}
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
              placeholder="Unlimited"
            />

            <p className="text-xs text-muted-foreground">
              Leave empty for unlimited usage.
            </p>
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
              placeholder="Unlimited"
            />

            <p className="text-xs text-muted-foreground">
              Leave empty for unlimited usage per customer.
            </p>
          </div>
        </div>
      </div>

      {/* Validity Period */}
      <div className="space-y-5 border-t pt-6">
        <h3 className="text-sm font-semibold">Validity Period</h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="startsAt">
              Start Date <span className="text-destructive">*</span>
            </Label>

            <Input
              id="startsAt"
              name="startsAt"
              type="datetime-local"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="expiresAt">
              Expiration Date <span className="text-destructive">*</span>
            </Label>

            <Input
              id="expiresAt"
              name="expiresAt"
              type="datetime-local"
              required
            />
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          The voucher will automatically be considered expired after its
          expiration date.
        </p>
      </div>

      {/* Submit */}
      <div className="flex justify-end border-t pt-5">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Creating..." : "Create Voucher"}
        </Button>
      </div>
    </form>
  );
}
