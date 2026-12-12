"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export type AddressActionResult = {
  success: boolean;
  message: string;
};

type AddressInput = {
  recipientName: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  village: string;
  postalCode: string;
  addressDetail: string;
  isDefault: boolean;
};

async function getCustomerId(): Promise<bigint | null> {
  const session = await auth();

  if (!session?.user?.id || !/^[1-9]\d*$/.test(session.user.id)) {
    return null;
  }

  const userId = BigInt(session.user.id);

  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      status: "ACTIVE",
      role: {
        name: "CUSTOMER",
      },
    },
    select: {
      id: true,
    },
  });

  return user?.id ?? null;
}

function validateAddress(formData: FormData): AddressInput | string {
  const data: AddressInput = {
    recipientName: String(formData.get("recipientName") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    province: String(formData.get("province") ?? "").trim(),
    city: String(formData.get("city") ?? "").trim(),
    district: String(formData.get("district") ?? "").trim(),
    village: String(formData.get("village") ?? "").trim(),
    postalCode: String(formData.get("postalCode") ?? "").trim(),
    addressDetail: String(formData.get("addressDetail") ?? "").trim(),
    isDefault: formData.get("isDefault") === "true",
  };

  const requiredFields = [
    data.recipientName,
    data.phone,
    data.province,
    data.city,
    data.district,
    data.village,
    data.postalCode,
    data.addressDetail,
  ];

  if (requiredFields.some((value) => !value)) {
    return "Semua informasi alamat wajib diisi.";
  }

  if (data.recipientName.length > 100) {
    return "Nama penerima maksimal 100 karakter.";
  }

  if (data.phone.length > 20 || !/^[0-9+\-\s()]+$/.test(data.phone)) {
    return "Format nomor telepon tidak valid.";
  }

  if (data.postalCode.length > 10 || !/^[0-9]+$/.test(data.postalCode)) {
    return "Kode pos harus berupa angka dan maksimal 10 digit.";
  }

  if (
    data.province.length > 100 ||
    data.city.length > 100 ||
    data.district.length > 100 ||
    data.village.length > 100
  ) {
    return "Nama wilayah terlalu panjang.";
  }

  if (data.addressDetail.length > 5000) {
    return "Detail alamat terlalu panjang.";
  }

  return data;
}

export async function createAddressAction(
  formData: FormData
): Promise<AddressActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Silakan login sebagai customer terlebih dahulu.",
    };
  }

  const validated = validateAddress(formData);

  if (typeof validated === "string") {
    return {
      success: false,
      message: validated,
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const addressCount = await tx.address.count({
        where: { userId },
      });

      const makeDefault = validated.isDefault || addressCount === 0;

      if (makeDefault) {
        await tx.address.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      }

      await tx.address.create({
        data: {
          userId,
          ...validated,
          isDefault: makeDefault,
        },
      });
    });

    revalidatePath("/account");
    revalidatePath("/account/addresses");

    return {
      success: true,
      message: "Alamat berhasil ditambahkan.",
    };
  } catch {
    return {
      success: false,
      message: "Terjadi kesalahan saat menambahkan alamat.",
    };
  }
}

export async function updateAddressAction(
  addressIdInput: string,
  formData: FormData
): Promise<AddressActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Silakan login sebagai customer terlebih dahulu.",
    };
  }

  if (!/^[1-9]\d*$/.test(addressIdInput)) {
    return {
      success: false,
      message: "Alamat tidak valid.",
    };
  }

  const validated = validateAddress(formData);

  if (typeof validated === "string") {
    return {
      success: false,
      message: validated,
    };
  }

  const addressId = BigInt(addressIdInput);

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.address.findFirst({
        where: {
          id: addressId,
          userId,
        },
        select: {
          id: true,
          isDefault: true,
        },
      });

      if (!existing) {
        return false;
      }

      if (validated.isDefault) {
        await tx.address.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      }

      await tx.address.update({
        where: { id: addressId },
        data: {
          ...validated,
          isDefault: validated.isDefault || existing.isDefault,
        },
      });

      return true;
    });

    if (!updated) {
      return {
        success: false,
        message: "Alamat tidak ditemukan.",
      };
    }

    revalidatePath("/account");
    revalidatePath("/account/addresses");

    return {
      success: true,
      message: "Alamat berhasil diperbarui.",
    };
  } catch {
    return {
      success: false,
      message: "Terjadi kesalahan saat memperbarui alamat.",
    };
  }
}

export async function setDefaultAddressAction(
  addressIdInput: string
): Promise<AddressActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Silakan login sebagai customer terlebih dahulu.",
    };
  }

  if (!/^[1-9]\d*$/.test(addressIdInput)) {
    return {
      success: false,
      message: "Alamat tidak valid.",
    };
  }

  const addressId = BigInt(addressIdInput);

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const address = await tx.address.findFirst({
        where: {
          id: addressId,
          userId,
        },
        select: {
          id: true,
        },
      });

      if (!address) {
        return false;
      }

      await tx.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });

      await tx.address.update({
        where: { id: addressId },
        data: { isDefault: true },
      });

      return true;
    });

    if (!updated) {
      return {
        success: false,
        message: "Alamat tidak ditemukan.",
      };
    }

    revalidatePath("/account");
    revalidatePath("/account/addresses");

    return {
      success: true,
      message: "Alamat utama berhasil diubah.",
    };
  } catch {
    return {
      success: false,
      message: "Terjadi kesalahan saat mengubah alamat utama.",
    };
  }
}

export async function deleteAddressAction(
  addressIdInput: string
): Promise<AddressActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Silakan login sebagai customer terlebih dahulu.",
    };
  }

  if (!/^[1-9]\d*$/.test(addressIdInput)) {
    return {
      success: false,
      message: "Alamat tidak valid.",
    };
  }

  const addressId = BigInt(addressIdInput);

  try {
    const deleted = await prisma.$transaction(async (tx) => {
      const existing = await tx.address.findFirst({
        where: {
          id: addressId,
          userId,
        },
        select: {
          id: true,
          isDefault: true,
        },
      });

      if (!existing) {
        return false;
      }

      await tx.address.delete({
        where: { id: addressId },
      });

      if (existing.isDefault) {
        const nextAddress = await tx.address.findFirst({
          where: { userId },
          orderBy: { createdAt: "asc" },
          select: { id: true },
        });

        if (nextAddress) {
          await tx.address.update({
            where: { id: nextAddress.id },
            data: { isDefault: true },
          });
        }
      }

      return true;
    });

    if (!deleted) {
      return {
        success: false,
        message: "Alamat tidak ditemukan.",
      };
    }

    revalidatePath("/account");
    revalidatePath("/account/addresses");

    return {
      success: true,
      message: "Alamat berhasil dihapus.",
    };
  } catch {
    return {
      success: false,
      message: "Alamat tidak dapat dihapus saat ini.",
    };
  }
}
