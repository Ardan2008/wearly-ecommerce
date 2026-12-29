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

import { VoucherCreateForm } from "./voucher-create-form";

type VoucherCreatePageProps = {
  basePath: "/owner/promotions" | "/admin/promotions";
};

export function VoucherCreatePage({
  basePath,
}: VoucherCreatePageProps) {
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
          Create Voucher
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Create a discount voucher for WEARLY customers.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Voucher Information</CardTitle>
          <CardDescription>
            Configure the voucher details, discount, usage limits, and validity
            period.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <VoucherCreateForm />
        </CardContent>
      </Card>
    </div>
  );
}
