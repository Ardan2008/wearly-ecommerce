"use server";

import { prisma } from "@/lib/prisma";
import { hash } from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";

type RegisterState = {
  error: string;
};

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nama minimal 2 karakter.")
      .max(100, "Nama maksimal 100 karakter."),
    email: z
      .string()
      .trim()
      .email("Format email tidak valid.")
      .max(150, "Email maksimal 150 karakter."),
    phone: z
      .string()
      .trim()
      .max(20, "Nomor HP maksimal 20 karakter.")
      .refine(
        (value) => !value || /^[+0-9\s()-]+$/.test(value),
        "Format nomor HP tidak valid."
      ),
    password: z
      .string()
      .min(8, "Password minimal 8 karakter.")
      .max(72, "Password terlalu panjang."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok.",
    path: ["confirmPassword"],
  });

export async function registerAction(
  _prevState: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? "",
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid.",
    };
  }

  const { name, email, phone, password } = parsed.data;
  const normalizedEmail = email.toLowerCase();

  try {
    const existingUser = await prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
      select: {
        id: true,
      },
    });

    if (existingUser) {
      return {
        error: "Email sudah terdaftar. Silakan gunakan email lain.",
      };
    }

    const customerRole = await prisma.role.findUnique({
      where: {
        name: "CUSTOMER",
      },
      select: {
        id: true,
      },
    });

    if (!customerRole) {
      return {
        error: "Role CUSTOMER belum tersedia. Hubungi administrator.",
      };
    }

    const passwordHash = await hash(password, 12);

    await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        phone: phone || null,
        passwordHash,
        roleId: customerRole.id,
        status: "ACTIVE",
        mustChangePassword: false,
        customerProfile: {
          create: {},
        },
      },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return {
        error: "Email sudah terdaftar. Silakan gunakan email lain.",
      };
    }

    console.error("Register error:", error);

    return {
      error: "Terjadi kesalahan saat membuat akun. Silakan coba lagi.",
    };
  }

  redirect("/login?registered=1");
}
