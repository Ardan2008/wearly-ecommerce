"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAnyRole } from "@/lib/auth-guard";
import { revalidatePath } from "next/cache";

const MAX_STOCK = 2_147_483_647;

const inventoryActionSchema = z.discriminatedUnion("movementType", [
  z.object({
    variantId: z.string().regex(/^[1-9]\d*$/),
    movementType: z.literal("IN"),
    quantity: z.string().regex(/^[1-9]\d*$/),
    notes: z.string().trim().max(500).optional(),
  }),
  z.object({
    variantId: z.string().regex(/^[1-9]\d*$/),
    movementType: z.literal("OUT"),
    quantity: z.string().regex(/^[1-9]\d*$/),
    notes: z.string().trim().max(500).optional(),
  }),
  z.object({
    variantId: z.string().regex(/^[1-9]\d*$/),
    movementType: z.literal("ADJUSTMENT"),
    targetStock: z.string().regex(/^\d+$/),
    notes: z.string().trim().max(500).optional(),
  }),
]);

export async function updateInventoryStockAction(input: unknown) {
  const { session } = await requireAnyRole(["OWNER", "ADMIN"]);

  const parsed = inventoryActionSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Data perubahan stok tidak valid.",
    };
  }

  const data = parsed.data;
  const variantId = BigInt(data.variantId);
  const userId = BigInt(session.user.id);

  let quantity = 0;

  if (data.movementType === "ADJUSTMENT") {
    const targetStock = Number(data.targetStock);

    if (!Number.isSafeInteger(targetStock) || targetStock > MAX_STOCK) {
      return {
        success: false,
        message: "Jumlah stok melebihi batas yang diperbolehkan.",
      };
    }

    quantity = targetStock;
  } else {
    quantity = Number(data.quantity);

    if (!Number.isSafeInteger(quantity) || quantity > MAX_STOCK) {
      return {
        success: false,
        message: "Jumlah stok melebihi batas yang diperbolehkan.",
      };
    }
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.findUnique({
        where: { id: variantId },
        select: {
          id: true,
          stockQuantity: true,
        },
      });

      if (!variant) {
        throw new Error("VARIANT_NOT_FOUND");
      }

      const stockBefore = variant.stockQuantity;
      let stockAfter = stockBefore;

      if (data.movementType === "IN") {
        stockAfter = stockBefore + quantity;

        if (stockAfter > MAX_STOCK) {
          throw new Error("STOCK_LIMIT_EXCEEDED");
        }
      } else if (data.movementType === "OUT") {
        if (quantity > stockBefore) {
          throw new Error("INSUFFICIENT_STOCK");
        }

        stockAfter = stockBefore - quantity;
      } else {
        stockAfter = quantity;

        if (stockAfter === stockBefore) {
          throw new Error("STOCK_UNCHANGED");
        }
      }

      const updated = await tx.productVariant.updateMany({
        where: {
          id: variantId,
          stockQuantity: stockBefore,
        },
        data: {
          stockQuantity: stockAfter,
        },
      });

      if (updated.count !== 1) {
        throw new Error("STOCK_UPDATE_CONFLICT");
      }

      await tx.inventoryMovement.create({
        data: {
          variantId,
          movementType: data.movementType,
          quantity: Math.abs(stockAfter - stockBefore),
          stockBefore,
          stockAfter,
          referenceType: "MANUAL",
          notes: data.notes?.trim() || null,
          createdBy: userId,
        },
      });

      return { stockAfter };
    });

    revalidatePath("/owner/inventory");
    revalidatePath("/admin/inventory");

    return {
      success: true,
      message: `Stok berhasil diperbarui menjadi ${result.stockAfter.toLocaleString("id-ID")} unit.`,
    };
  } catch (error) {
    if (error instanceof Error) {
      switch (error.message) {
        case "VARIANT_NOT_FOUND":
          return {
            success: false,
            message: "Varian produk tidak ditemukan.",
          };

        case "STOCK_LIMIT_EXCEEDED":
          return {
            success: false,
            message: "Jumlah stok akan melebihi batas yang diperbolehkan.",
          };

        case "INSUFFICIENT_STOCK":
          return {
            success: false,
            message: "Stok tidak mencukupi untuk pengurangan tersebut.",
          };

        case "STOCK_UNCHANGED":
          return {
            success: false,
            message: "Jumlah stok tidak mengalami perubahan.",
          };

        case "STOCK_UPDATE_CONFLICT":
          return {
            success: false,
            message: "Stok baru saja berubah. Silakan muat ulang dan coba kembali.",
          };
      }
    }

    console.error("Update inventory stock error:", error);

    return {
      success: false,
      message: "Terjadi kesalahan saat memperbarui stok.",
    };
  }
}
