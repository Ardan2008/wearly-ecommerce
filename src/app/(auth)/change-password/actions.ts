"use server";

import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi."),
    newPassword: z
      .string()
      .min(8, "Password baru minimal 8 karakter."),
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "Password baru harus berbeda dari password saat ini.",
    path: ["newPassword"],
  });

export type ChangePasswordState = {
  error?: string;
  success?: string;
};

export async function changePasswordAction(
  _prevState: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const session = await auth();

  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return {
      error: "Sesi tidak valid. Silakan login kembali.",
    };
  }

  if (!session.user.mustChangePassword) {
    redirect("/admin/dashboard");
  }

  const validated = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!validated.success) {
    return {
      error: validated.error.issues[0]?.message ?? "Data tidak valid.",
    };
  }

  const { currentPassword, newPassword } = validated.data;

  const user = await prisma.user.findUnique({
    where: {
      id: BigInt(session.user.id),
    },
    select: {
      passwordHash: true,
      mustChangePassword: true,
      role: {
        select: {
          name: true,
        },
      },
    },
  });

  if (
    !user ||
    user.role.name !== "ADMIN" ||
    !user.mustChangePassword
  ) {
    return {
      error: "Akun tidak dapat melakukan perubahan password.",
    };
  }

  const isCurrentPasswordValid = await bcrypt.compare(
    currentPassword,
    user.passwordHash,
  );

  if (!isCurrentPasswordValid) {
    return {
      error: "Password saat ini tidak benar.",
    };
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: {
      id: BigInt(session.user.id),
    },
    data: {
      passwordHash,
      mustChangePassword: false,
    },
  });

  await signOut({
    redirectTo: "/login",
  });

  return {};
}
