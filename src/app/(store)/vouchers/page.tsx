import Link from "next/link";
import { Ticket } from "lucide-react";

import { auth } from "@/auth";
import { getAvailableVouchers } from "@/lib/customer-vouchers";

import { Button } from "@/components/ui/button";
import { VoucherCard } from "@/components/vouchers/voucher-card";

export default async function VouchersPage() {
  const session = await auth();
  const customerId =
    session?.user?.id && /^[1-9]\d*$/.test(session.user.id)
      ? BigInt(session.user.id)
      : null;

  const vouchers = await getAvailableVouchers({ customerId });

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="mb-8">
        <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">
          WEARLY PROMOTIONS
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Available Vouchers
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Copy a voucher code and apply it at checkout to save on your order.
        </p>
      </section>

      {vouchers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-20 text-center">
          <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted">
            <Ticket className="size-6 text-muted-foreground" />
          </div>

          <h2 className="font-semibold">No Vouchers Available</h2>

          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            There are no active vouchers right now. Check back soon for new
            promotions.
          </p>

          <Button
            nativeButton={false}
            render={<Link href="/products" />}
            variant="outline"
            className="mt-6"
          >
            Browse Products
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vouchers.map((voucher) => (
            <VoucherCard key={voucher.code} voucher={voucher} />
          ))}
        </div>
      )}
    </main>
  );
}
