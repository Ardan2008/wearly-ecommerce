import { MapPin } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";

import { AddressManagement } from "./address-management";

export default async function AddressesPage() {
  const session = await requireRole("CUSTOMER");
  const userId = BigInt(session.user.id);

  const addresses = await prisma.address.findMany({
    where: {
      userId,
    },
    orderBy: [
      { isDefault: "desc" },
      { createdAt: "desc" },
    ],
    select: {
      id: true,
      recipientName: true,
      phone: true,
      province: true,
      city: true,
      district: true,
      village: true,
      postalCode: true,
      addressDetail: true,
      isDefault: true,
    },
  });

  const formattedAddresses = addresses.map((address) => ({
    ...address,
    id: address.id.toString(),
  }));

  return (
    <main className="mx-auto min-h-[70vh] max-w-5xl px-6 py-10 sm:py-12">
      <div className="mb-8">
        <div className="mb-3 flex size-11 items-center justify-center rounded-xl bg-muted">
          <MapPin className="size-5 text-muted-foreground" />
        </div>

        <h1 className="text-2xl font-semibold tracking-tight">
          Alamat Saya
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Kelola alamat pengiriman untuk memudahkan proses pemesanan di WEARLY.
        </p>
      </div>

      <AddressManagement addresses={formattedAddresses} />
    </main>
  );
}
