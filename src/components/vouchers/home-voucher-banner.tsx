import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { auth } from "@/auth";
import { getAvailableVouchers } from "@/lib/customer-vouchers";

import { Button } from "@/components/ui/button";
import { VoucherCard } from "./voucher-card";

export async function HomeVoucherBanner() {
  const session = await auth();
  const customerId =
    session?.user?.id && /^[1-9]\d*$/.test(session.user.id)
      ? BigInt(session.user.id)
      : null;

  const vouchers = await getAvailableVouchers({
    customerId,
    onlyApplicable: true,
    limit: 3,
  });

  if (vouchers.length === 0) {
    return null;
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] text-muted-foreground">
            WEARLY PROMOTIONS
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight">
            Save with a voucher.
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            Use a promo code at checkout for an instant discount.
          </p>
        </div>

        <Button
          nativeButton={false}
          render={<Link href="/vouchers" />}
          variant="outline"
          className="w-fit"
        >
          View All Vouchers
          <ArrowRight className="size-4" />
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {vouchers.map((voucher) => (
          <VoucherCard
            key={voucher.code}
            voucher={voucher}
            compact
            showCopy={false}
          />
        ))}
      </div>
    </section>
  );
}
