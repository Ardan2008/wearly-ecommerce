"use server";

import { prisma } from "@/lib/prisma";
import { requireAnyRole } from "@/lib/auth-guard";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DiscountType } from "../../../generated/prisma/enums";

export type VoucherFormState = {
  error?: string;
};

export async function createVoucherAction(
  _prevState: VoucherFormState,
  formData: FormData,
): Promise<VoucherFormState> {
  const { role } = await requireAnyRole(["OWNER", "ADMIN"]);

  const code = String(formData.get("code") ?? "")
    .trim()
    .toUpperCase();

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  const discountTypeValue = String(formData.get("discountType") ?? "");

  if (
    discountTypeValue !== DiscountType.PERCENTAGE &&
    discountTypeValue !== DiscountType.FIXED
  ) {
    return { error: "Invalid discount type." };
  }

  const discountType: DiscountType = discountTypeValue;
  const discountValueValue = String(formData.get("discountValue") ?? "").trim();

  const minimumPurchaseValue = String(
    formData.get("minimumPurchase") ?? "0",
  ).trim();

  if (!discountValueValue) {
    return { error: "Discount value is required." };
  }

  const discountValue = Number(discountValueValue);
  const minimumPurchase = Number(minimumPurchaseValue);

  const maximumDiscountValue = String(
    formData.get("maximumDiscount") ?? "",
  ).trim();

  const usageLimitValue = String(formData.get("usageLimit") ?? "").trim();

  const usageLimitPerUserValue = String(
    formData.get("usageLimitPerUser") ?? "",
  ).trim();

  const startsAtValue = String(formData.get("startsAt") ?? "");
  const expiresAtValue = String(formData.get("expiresAt") ?? "");

  // Basic validation
  if (!code || !name) {
    return { error: "Voucher code and name are required." };
  }

  if (code.length > 50 || !/^[A-Z0-9_-]+$/.test(code)) {
    return {
      error:
        "Voucher code must contain only letters, numbers, hyphens, or underscores (maximum 50 characters).",
    };
  }

  if (name.length > 100) {
    return { error: "Voucher name must not exceed 100 characters." };
  }

  if (description.length > 5000) {
    return { error: "Description is too long." };
  }

  if (!Number.isFinite(discountValue) || discountValue <= 0) {
    return { error: "Discount value must be greater than zero." };
  }

  if (discountType === "PERCENTAGE" && discountValue > 100) {
    return { error: "Percentage discount cannot exceed 100%." };
  }

  if (!Number.isFinite(minimumPurchase) || minimumPurchase < 0) {
    return { error: "Minimum purchase must be zero or greater." };
  }

  const maximumDiscount =
    maximumDiscountValue === "" ? null : Number(maximumDiscountValue);

  if (
    maximumDiscount !== null &&
    (!Number.isFinite(maximumDiscount) || maximumDiscount <= 0)
  ) {
    return { error: "Maximum discount must be greater than zero." };
  }

  if (maximumDiscount !== null && discountType !== "PERCENTAGE") {
    return {
      error: "Maximum discount can only be used with percentage discounts.",
    };
  }

  const usageLimit = usageLimitValue === "" ? null : Number(usageLimitValue);

  const usageLimitPerUser =
    usageLimitPerUserValue === "" ? null : Number(usageLimitPerUserValue);

  if (
    usageLimit !== null &&
    (!Number.isSafeInteger(usageLimit) || usageLimit <= 0)
  ) {
    return { error: "Usage limit must be a positive whole number." };
  }

  if (
    usageLimitPerUser !== null &&
    (!Number.isSafeInteger(usageLimitPerUser) || usageLimitPerUser <= 0)
  ) {
    return {
      error: "Usage limit per user must be a positive whole number.",
    };
  }

  if (usageLimit !== null && usageLimit > 4_294_967_295) {
    return { error: "Usage limit is too large." };
  }

  if (usageLimitPerUser !== null && usageLimitPerUser > 4_294_967_295) {
    return { error: "Usage limit per user is too large." };
  }

  const startsAt = new Date(startsAtValue);
  const expiresAt = new Date(expiresAtValue);

  if (
    !startsAtValue ||
    !expiresAtValue ||
    Number.isNaN(startsAt.getTime()) ||
    Number.isNaN(expiresAt.getTime())
  ) {
    return { error: "Please enter valid voucher dates." };
  }

  if (expiresAt <= startsAt) {
    return {
      error: "Expiration date must be later than the start date.",
    };
  }

  // Check duplicate voucher code
  const existingVoucher = await prisma.voucher.findUnique({
    where: { code },
    select: { id: true },
  });

  if (existingVoucher) {
    return { error: "This voucher code is already in use." };
  }

  try {
    await prisma.voucher.create({
      data: {
        code,
        name,
        description: description || null,
        discountType,
        discountValue,
        minimumPurchase,
        maximumDiscount,
        usageLimit,
        usageLimitPerUser,
        startsAt,
        expiresAt,
        isActive: true,
      },
    });
  } catch (error) {
    console.error("Failed to create voucher:", error);

    return {
      error: "Failed to create voucher. Please try again.",
    };
  }

  const basePath = role === "OWNER" ? "/owner/promotions" : "/admin/promotions";

  revalidatePath("/owner/promotions");
  revalidatePath("/admin/promotions");

  redirect(basePath);
}

export async function toggleVoucherStatusAction(
  voucherId: string,
): Promise<{ success: boolean; error?: string; isActive?: boolean }> {
  await requireAnyRole(["OWNER", "ADMIN"]);

  if (!/^[1-9]\d*$/.test(voucherId)) {
    return {
      success: false,
      error: "Invalid voucher ID.",
    };
  }

  try {
    const id = BigInt(voucherId);

    const voucher = await prisma.voucher.findUnique({
      where: { id },
      select: {
        id: true,
        isActive: true,
      },
    });

    if (!voucher) {
      return {
        success: false,
        error: "Voucher not found.",
      };
    }

    const updatedVoucher = await prisma.voucher.update({
      where: { id },
      data: {
        isActive: !voucher.isActive,
      },
      select: {
        isActive: true,
      },
    });

    revalidatePath("/owner/promotions");
    revalidatePath("/admin/promotions");

    return {
      success: true,
      isActive: updatedVoucher.isActive,
    };
  } catch (error) {
    console.error("Failed to toggle voucher status:", error);

    return {
      success: false,
      error: "Failed to update voucher status.",
    };
  }
}

export async function deleteVoucherAction(
  voucherId: string,
): Promise<{ success: boolean; error?: string }> {
  await requireAnyRole(["OWNER"]);

  if (!/^[1-9]\d*$/.test(voucherId)) {
    return {
      success: false,
      error: "Invalid voucher ID.",
    };
  }

  try {
    const id = BigInt(voucherId);

    const voucher = await prisma.voucher.findUnique({
      where: { id },
      select: {
        id: true,
        _count: {
          select: {
            orders: true,
            usages: true,
          },
        },
      },
    });

    if (!voucher) {
      return {
        success: false,
        error: "Voucher not found.",
      };
    }

    if (voucher._count.orders > 0 || voucher._count.usages > 0) {
      return {
        success: false,
        error:
          "This voucher cannot be deleted because it is linked to orders or usage history. Deactivate it instead.",
      };
    }

    await prisma.voucher.delete({
      where: { id },
    });

    revalidatePath("/owner/promotions");
    revalidatePath("/admin/promotions");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete voucher:", error);

    return {
      success: false,
      error: "Failed to delete voucher. Please try again.",
    };
  }
}

export async function updateVoucherAction(
  _prevState: VoucherFormState,
  formData: FormData,
): Promise<VoucherFormState> {
  const { role } = await requireAnyRole(["OWNER", "ADMIN"]);

  const id = String(formData.get("id") ?? "");
  const code = String(formData.get("code") ?? "")
    .trim()
    .toUpperCase();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!/^[1-9]\d*$/.test(id)) {
    return { error: "Invalid voucher ID." };
  }

  const discountTypeValue = String(formData.get("discountType") ?? "");

  if (
    discountTypeValue !== DiscountType.PERCENTAGE &&
    discountTypeValue !== DiscountType.FIXED
  ) {
    return { error: "Invalid discount type." };
  }

  const discountType: DiscountType = discountTypeValue;

  const discountValueValue = String(formData.get("discountValue") ?? "").trim();
  const minimumPurchaseValue = String(
    formData.get("minimumPurchase") ?? "0",
  ).trim();

  if (!code || !name || !discountValueValue) {
    return { error: "Voucher code, name, and discount value are required." };
  }

  if (code.length > 50 || !/^[A-Z0-9_-]+$/.test(code)) {
    return { error: "Invalid voucher code format." };
  }

  if (name.length > 100 || description.length > 5000) {
    return { error: "Voucher name or description is too long." };
  }

  const discountValue = Number(discountValueValue);
  const minimumPurchase = Number(minimumPurchaseValue);

  if (!Number.isFinite(discountValue) || discountValue <= 0) {
    return { error: "Discount value must be greater than zero." };
  }

  if (discountType === DiscountType.PERCENTAGE && discountValue > 100) {
    return { error: "Percentage discount cannot exceed 100%." };
  }

  if (!Number.isFinite(minimumPurchase) || minimumPurchase < 0) {
    return { error: "Minimum purchase must be zero or greater." };
  }

  const maximumDiscountValue = String(
    formData.get("maximumDiscount") ?? "",
  ).trim();

  const maximumDiscount =
    maximumDiscountValue === "" ? null : Number(maximumDiscountValue);

  if (
    maximumDiscount !== null &&
    (!Number.isFinite(maximumDiscount) || maximumDiscount <= 0)
  ) {
    return { error: "Maximum discount must be greater than zero." };
  }

  if (maximumDiscount !== null && discountType !== DiscountType.PERCENTAGE) {
    return {
      error: "Maximum discount can only be used with percentage discounts.",
    };
  }

  const usageLimitValue = String(formData.get("usageLimit") ?? "").trim();
  const usageLimitPerUserValue = String(
    formData.get("usageLimitPerUser") ?? "",
  ).trim();

  const usageLimit = usageLimitValue === "" ? null : Number(usageLimitValue);

  const usageLimitPerUser =
    usageLimitPerUserValue === "" ? null : Number(usageLimitPerUserValue);

  if (
    usageLimit !== null &&
    (!Number.isSafeInteger(usageLimit) ||
      usageLimit <= 0 ||
      usageLimit > 4_294_967_295)
  ) {
    return { error: "Invalid total usage limit." };
  }

  if (
    usageLimitPerUser !== null &&
    (!Number.isSafeInteger(usageLimitPerUser) ||
      usageLimitPerUser <= 0 ||
      usageLimitPerUser > 4_294_967_295)
  ) {
    return { error: "Invalid usage limit per user." };
  }

  const startsAtValue = String(formData.get("startsAt") ?? "");
  const expiresAtValue = String(formData.get("expiresAt") ?? "");

  const startsAt = new Date(startsAtValue);
  const expiresAt = new Date(expiresAtValue);

  if (
    !startsAtValue ||
    !expiresAtValue ||
    Number.isNaN(startsAt.getTime()) ||
    Number.isNaN(expiresAt.getTime())
  ) {
    return { error: "Please enter valid voucher dates." };
  }

  if (expiresAt <= startsAt) {
    return {
      error: "Expiration date must be later than the start date.",
    };
  }

  const voucherId = BigInt(id);

  const existingVoucher = await prisma.voucher.findUnique({
    where: { id: voucherId },
    select: { id: true },
  });

  if (!existingVoucher) {
    return { error: "Voucher not found." };
  }

  const duplicateCode = await prisma.voucher.findFirst({
    where: {
      code,
      id: { not: voucherId },
    },
    select: { id: true },
  });

  if (duplicateCode) {
    return { error: "This voucher code is already in use." };
  }

  try {
    await prisma.voucher.update({
      where: { id: voucherId },
      data: {
        code,
        name,
        description: description || null,
        discountType,
        discountValue,
        minimumPurchase,
        maximumDiscount,
        usageLimit,
        usageLimitPerUser,
        startsAt,
        expiresAt,
      },
    });
  } catch (error) {
    console.error("Failed to update voucher:", error);

    return {
      error: "Failed to update voucher. Please try again.",
    };
  }

  const basePath = role === "OWNER" ? "/owner/promotions" : "/admin/promotions";

  revalidatePath("/owner/promotions");
  revalidatePath("/admin/promotions");

  redirect(basePath);
}
