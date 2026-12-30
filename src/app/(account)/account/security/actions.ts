"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";

const changeCustomerPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi."),
    newPassword: z
      .string()
      .min(8, "Password baru minimal 8 karakter.")
      .max(128, "Password baru maksimal 128 karakter."),
    confirmPassword: z
      .string()
      .min(1, "Konfirmasi password wajib diisi."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "Password baru harus berbeda dari password saat ini.",
    path: ["newPassword"],
  });

export type ChangeCustomerPasswordResult = {
  success: boolean;
  message: string;
};

export async function changeCustomerPasswordAction(
  formData: FormData,
): Promise<ChangeCustomerPasswordResult> {
  const session = await auth();

  if (
    !session?.user?.id ||
    session.user.role !== "CUSTOMER" ||
    !/^[1-9]\d*$/.test(session.user.id)
  ) {
    return {
      success: false,
      message: "Sesi tidak valid. Silakan login kembali.",
    };
  }

  const validated = changeCustomerPasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!validated.success) {
    return {
      success: false,
      message:
        validated.error.issues[0]?.message ?? "Data password tidak valid.",
    };
  }

  const userId = BigInt(session.user.id);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      passwordHash: true,
      status: true,
      role: {
        select: {
          name: true,
        },
      },
    },
  });

  if (
    !user ||
    user.role.name !== "CUSTOMER" ||
    user.status !== "ACTIVE"
  ) {
    return {
      success: false,
      message: "Akun tidak dapat melakukan perubahan password.",
    };
  }

  const { currentPassword, newPassword } = validated.data;

  const isCurrentPasswordValid = await bcrypt.compare(
    currentPassword,
    user.passwordHash,
  );

  if (!isCurrentPasswordValid) {
    return {
      success: false,
      message: "Password saat ini tidak benar.",
    };
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  return {
    success: true,
    message: "Password berhasil diperbarui.",
  };
}
