"use server";

import { prisma } from "@/lib/prisma";
import { requireAnyRole } from "@/lib/auth-guard";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type ShippingOptionFormState = {
  error?: string;
};

const OWNER_PATH = "/owner/shipments";
const ADMIN_PATH = "/admin/shipments";

function getBasePath(role: string) {
  return role === "OWNER" ? OWNER_PATH : ADMIN_PATH;
}

function revalidateShippingPaths() {
  revalidatePath(OWNER_PATH);
  revalidatePath(ADMIN_PATH);
  revalidatePath("/checkout");
}

function validateShippingOption(formData: FormData) {
  const courierName = String(
    formData.get("courierName") ?? ""
  ).trim();

  const serviceName = String(
    formData.get("serviceName") ?? ""
  ).trim();

  const shippingCost = String(
    formData.get("shippingCost") ?? ""
  ).trim();

  const estimatedDelivery = String(
    formData.get("estimatedDelivery") ?? ""
  ).trim();

  if (!courierName) {
    return { error: "Nama kurir wajib diisi." };
  }

  if (courierName.length > 100) {
    return { error: "Nama kurir maksimal 100 karakter." };
  }

  if (!serviceName) {
    return { error: "Nama layanan wajib diisi." };
  }

  if (serviceName.length > 100) {
    return { error: "Nama layanan maksimal 100 karakter." };
  }

  if (!shippingCost) {
    return { error: "Biaya pengiriman wajib diisi." };
  }

  // Decimal(12, 2): maksimal 10 digit sebelum koma
  // dan 2 digit setelah koma.
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(shippingCost)) {
    return {
      error:
        "Biaya pengiriman tidak valid. Gunakan angka dengan maksimal 2 angka desimal.",
    };
  }

  if (estimatedDelivery.length > 100) {
    return {
      error: "Estimasi pengiriman maksimal 100 karakter.",
    };
  }

  return {
    data: {
      courierName,
      serviceName,
      shippingCost,
      estimatedDelivery: estimatedDelivery || null,
    },
  };
}

async function isDuplicateShippingOption(
  courierName: string,
  serviceName: string,
  excludeId?: bigint
) {
  const existing = await prisma.shippingOption.findFirst({
    where: {
      courierName,
      serviceName,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });

  return Boolean(existing);
}

export async function createShippingOptionAction(
  _prevState: ShippingOptionFormState,
  formData: FormData
): Promise<ShippingOptionFormState> {
  const { role } = await requireAnyRole(["OWNER", "ADMIN"]);

  const validation = validateShippingOption(formData);

  if (validation.error || !validation.data) {
    return { error: validation.error };
  }

  const {
    courierName,
    serviceName,
    shippingCost,
    estimatedDelivery,
  } = validation.data;

  try {
    const isDuplicate = await isDuplicateShippingOption(
      courierName,
      serviceName
    );

    if (isDuplicate) {
      return {
        error: "Layanan pengiriman tersebut sudah tersedia.",
      };
    }

    await prisma.shippingOption.create({
      data: {
        courierName,
        serviceName,
        shippingCost,
        estimatedDelivery,
        isActive: true,
      },
    });
  } catch (error) {
    console.error("Gagal menambahkan layanan pengiriman:", error);

    return {
      error:
        "Layanan pengiriman gagal ditambahkan. Silakan coba kembali.",
    };
  }

  const basePath = getBasePath(role);

  revalidateShippingPaths();

  redirect(basePath);
}

export async function updateShippingOptionAction(
  _prevState: ShippingOptionFormState,
  formData: FormData
): Promise<ShippingOptionFormState> {
  const { role } = await requireAnyRole(["OWNER", "ADMIN"]);

  const id = String(formData.get("id") ?? "");

  if (!/^[1-9]\d*$/.test(id)) {
    return { error: "ID layanan pengiriman tidak valid." };
  }

  const validation = validateShippingOption(formData);

  if (validation.error || !validation.data) {
    return { error: validation.error };
  }

  const shippingOptionId = BigInt(id);

  const {
    courierName,
    serviceName,
    shippingCost,
    estimatedDelivery,
  } = validation.data;

  try {
    const existing = await prisma.shippingOption.findUnique({
      where: { id: shippingOptionId },
      select: { id: true },
    });

    if (!existing) {
      return {
        error: "Layanan pengiriman tidak ditemukan.",
      };
    }

    const isDuplicate = await isDuplicateShippingOption(
      courierName,
      serviceName,
      shippingOptionId
    );

    if (isDuplicate) {
      return {
        error: "Layanan pengiriman tersebut sudah tersedia.",
      };
    }

    await prisma.shippingOption.update({
      where: { id: shippingOptionId },
      data: {
        courierName,
        serviceName,
        shippingCost,
        estimatedDelivery,
      },
    });
  } catch (error) {
    console.error("Gagal memperbarui layanan pengiriman:", error);

    return {
      error:
        "Layanan pengiriman gagal diperbarui. Silakan coba kembali.",
    };
  }

  const basePath = getBasePath(role);

  revalidateShippingPaths();

  redirect(basePath);
}

export async function toggleShippingOptionStatusAction(
  shippingOptionId: string
): Promise<{
  success: boolean;
  error?: string;
  isActive?: boolean;
}> {
  await requireAnyRole(["OWNER", "ADMIN"]);

  if (!/^[1-9]\d*$/.test(shippingOptionId)) {
    return {
      success: false,
      error: "ID layanan pengiriman tidak valid.",
    };
  }

  try {
    const id = BigInt(shippingOptionId);

    const shippingOption = await prisma.shippingOption.findUnique({
      where: { id },
      select: {
        id: true,
        isActive: true,
      },
    });

    if (!shippingOption) {
      return {
        success: false,
        error: "Layanan pengiriman tidak ditemukan.",
      };
    }

    const updatedShippingOption =
      await prisma.shippingOption.update({
        where: { id },
        data: {
          isActive: !shippingOption.isActive,
        },
        select: {
          isActive: true,
        },
      });

    revalidateShippingPaths();

    return {
      success: true,
      isActive: updatedShippingOption.isActive,
    };
  } catch (error) {
    console.error("Gagal mengubah status layanan pengiriman:", error);

    return {
      success: false,
      error: "Status layanan pengiriman gagal diperbarui.",
    };
  }
}

export async function deleteShippingOptionAction(
  shippingOptionId: string
): Promise<{
  success: boolean;
  error?: string;
}> {
  await requireAnyRole(["OWNER"]);

  if (!/^[1-9]\d*$/.test(shippingOptionId)) {
    return {
      success: false,
      error: "ID layanan pengiriman tidak valid.",
    };
  }

  try {
    const id = BigInt(shippingOptionId);

    const shippingOption = await prisma.shippingOption.findUnique({
      where: { id },
      select: {
        id: true,
      },
    });

    if (!shippingOption) {
      return {
        success: false,
        error: "Layanan pengiriman tidak ditemukan.",
      };
    }

    await prisma.shippingOption.delete({
      where: { id },
    });

    revalidateShippingPaths();

    return { success: true };
  } catch (error) {
    console.error("Gagal menghapus layanan pengiriman:", error);

    return {
      success: false,
      error:
        "Layanan pengiriman gagal dihapus. Silakan coba kembali.",
    };
  }
}
