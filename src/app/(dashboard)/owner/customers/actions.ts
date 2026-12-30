"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";

export async function toggleCustomerStatusAction(
  customerId: string,
): Promise<{ success: boolean; message: string }> {
  await requireRole("OWNER");

  if (!/^[1-9]\d*$/.test(customerId)) {
    return {
      success: false,
      message: "ID pelanggan tidak valid.",
    };
  }

  const id = BigInt(customerId);

  const customer = await prisma.user.findFirst({
    where: {
      id,
      role: { name: "CUSTOMER" },
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!customer) {
    return {
      success: false,
      message: "Data pelanggan tidak ditemukan.",
    };
  }

  if (customer.status === "SUSPENDED") {
    return {
      success: false,
      message:
        "Pelanggan yang ditangguhkan tidak dapat diaktifkan melalui fitur ini.",
    };
  }

  const nextStatus =
    customer.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

  await prisma.user.update({
    where: { id },
    data: { status: nextStatus },
  });

  revalidatePath("/owner/customers");
  revalidatePath(`/owner/customers/${customerId}`);

  return {
    success: true,
    message:
      nextStatus === "ACTIVE"
        ? "Akun pelanggan berhasil diaktifkan."
        : "Akun pelanggan berhasil dinonaktifkan.",
  };
}
