"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export type ProfileActionResult = {
  success: boolean;
  message: string;
};

function isValidProfileImageUrl(url: string, customerId: string) {
  try {
    const parsed = new URL(url);

    const expectedFolder = `/wearly/profiles/${customerId}/`;

    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "res.cloudinary.com" &&
      parsed.pathname.includes("/image/upload/") &&
      parsed.pathname.includes(expectedFolder)
    );
  } catch {
    return false;
  }
}

export async function updateProfileAction(
  formData: FormData
): Promise<ProfileActionResult> {
  const session = await auth();

  if (!session?.user?.id || !/^[1-9]\d*$/.test(session.user.id)) {
    return {
      success: false,
      message: "Silakan login terlebih dahulu.",
    };
  }

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const gender = String(formData.get("gender") ?? "").trim();
  const birthDateInput = String(formData.get("birthDate") ?? "").trim();
  const profileImage = String(formData.get("profileImage") ?? "").trim();

  if (name.length < 2 || name.length > 100) {
    return {
      success: false,
      message: "Nama harus terdiri dari 2 sampai 100 karakter.",
    };
  }

  if (phone.length > 20 || (phone && !/^[0-9+\-\s()]+$/.test(phone))) {
    return {
      success: false,
      message: "Format nomor telepon tidak valid.",
    };
  }

  if (gender && !["MALE", "FEMALE", "OTHER"].includes(gender)) {
    return {
      success: false,
      message: "Jenis kelamin tidak valid.",
    };
  }

  let birthDate: Date | null = null;

  if (birthDateInput) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDateInput)) {
      return {
        success: false,
        message: "Format tanggal lahir tidak valid.",
      };
    }

    birthDate = new Date(`${birthDateInput}T00:00:00.000Z`);

    if (
      Number.isNaN(birthDate.getTime()) ||
      birthDate.toISOString().slice(0, 10) !== birthDateInput ||
      birthDate > new Date()
    ) {
      return {
        success: false,
        message: "Tanggal lahir tidak valid.",
      };
    }
  }

  try {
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

    if (!user) {
      return {
        success: false,
        message: "Akun customer tidak ditemukan.",
      };
    }

    if (
      profileImage &&
      !isValidProfileImageUrl(profileImage, session.user.id)
    ) {
      return {
        success: false,
        message: "URL foto profil tidak valid.",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: {
          id: userId,
        },
        data: {
          name,
          phone: phone || null,
        },
      });

      await tx.customerProfile.upsert({
        where: {
          userId,
        },
        create: {
          userId,
          gender: gender
            ? (gender as "MALE" | "FEMALE" | "OTHER")
            : null,
          birthDate,
          profileImage: profileImage || null,
        },
        update: {
          gender: gender
            ? (gender as "MALE" | "FEMALE" | "OTHER")
            : null,
          birthDate,
          profileImage: profileImage || null,
        },
      });
    });

    revalidatePath("/account");
    revalidatePath("/account/profile");

    return {
      success: true,
      message: "Profil berhasil diperbarui.",
    };
  } catch {
    return {
      success: false,
      message: "Terjadi kesalahan saat memperbarui profil.",
    };
  }
}
