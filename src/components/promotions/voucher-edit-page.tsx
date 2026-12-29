import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { VoucherEditForm } from "./voucher-edit-form";

type VoucherEditPageProps = {
  basePath: "/owner/promotions" | "/admin/promotions";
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

export function VoucherEditPage({
  basePath,
  voucher,
}: VoucherEditPageProps) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <Button
          nativeButton={false}
          render={<Link href={basePath} />}
          variant="ghost"
          size="sm"
          className="-ml-2 mb-4 text-muted-foreground"
        >
          <ChevronLeft className="size-4" />
          Back to Vouchers
        </Button>

        <h1 className="text-2xl font-semibold tracking-tight">
          Edit Voucher
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Update voucher details, discount configuration, usage limits, and
          validity period.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Voucher Information</CardTitle>
          <CardDescription>
            Modify the voucher information and save your changes.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <VoucherEditForm voucher={voucher} />
        </CardContent>
      </Card>
    </div>
  );
}
