"use server";

import { z } from "zod";
import { Prisma } from "../../../generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAnyRole } from "@/lib/auth-guard";
import { revalidatePath } from "next/cache";

const productSchema = z.object({
  name: z.string().trim().min(1).max(150),
  categoryId: z.string().regex(/^[1-9]\d*$/),
  description: z.string().trim(),
  audiences: z.array(z.string().regex(/^[1-9]\d*$/)).min(1),
  images: z
    .array(
      z.object({
        imageUrl: z.string().url(),
        isPrimary: z.boolean(),
      }),
    )
    .min(1)
    .max(5),
  variants: z
    .array(
      z.object({
        sizeId: z.string().regex(/^[1-9]\d*$/),
        colorId: z.string().regex(/^[1-9]\d*$/),
        sku: z.string().trim().min(1).max(100),
        price: z.string().regex(/^\d+(\.\d{1,2})?$/),
        stockQuantity: z.string().regex(/^\d+$/),
      }),
    )
    .min(1),
  status: z.enum(["DRAFT", "ACTIVE"]),
});

function createSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 150);
}

function isValidCloudinaryUrl(url: string) {
  try {
    const parsed = new URL(url);

    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "res.cloudinary.com" &&
      parsed.pathname.includes("/image/upload/") &&
      parsed.pathname.includes("/wearly/products/")
    );
  } catch {
    return false;
  }
}

export async function createProductAction(input: unknown) {
  await requireAnyRole(["OWNER", "ADMIN"]);

  const parsed = productSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Data produk tidak valid. Periksa kembali formulir.",
    };
  }

  const data = parsed.data;

  if (data.images.filter((image) => image.isPrimary).length !== 1) {
    return {
      success: false,
      message: "Tentukan tepat satu gambar utama.",
    };
  }

  if (!data.images.every((image) => isValidCloudinaryUrl(image.imageUrl))) {
    return {
      success: false,
      message: "URL gambar produk tidak valid.",
    };
  }

  const normalizedSkus = data.variants.map((variant) =>
    variant.sku.trim().toUpperCase(),
  );

  if (new Set(normalizedSkus).size !== normalizedSkus.length) {
    return {
      success: false,
      message: "SKU tidak boleh duplikat dalam satu produk.",
    };
  }

  const combinations = data.variants.map(
    (variant) => `${variant.sizeId}-${variant.colorId}`,
  );

  if (new Set(combinations).size !== combinations.length) {
    return {
      success: false,
      message: "Kombinasi ukuran dan warna tidak boleh duplikat.",
    };
  }

  for (const variant of data.variants) {
    const stock = Number(variant.stockQuantity);
    const price = Number(variant.price);

    if (
      !Number.isSafeInteger(stock) ||
      stock < 0 ||
      stock > 2147483647 ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      return {
        success: false,
        message: "Harga atau jumlah stok tidak valid.",
      };
    }
  }

  try {
    const categoryId = BigInt(data.categoryId);
    const audienceIds = [...new Set(data.audiences)].map(BigInt);
    const sizeIds = [...new Set(data.variants.map((v) => v.sizeId))].map(
      BigInt,
    );
    const colorIds = [...new Set(data.variants.map((v) => v.colorId))].map(
      BigInt,
    );

    const [category, audiences, sizes, colors] = await Promise.all([
      prisma.category.findFirst({
        where: { id: categoryId, isActive: true },
        select: { id: true },
      }),
      prisma.audience.findMany({
        where: { id: { in: audienceIds } },
        select: { id: true },
      }),
      prisma.size.findMany({
        where: { id: { in: sizeIds }, isActive: true },
        select: { id: true },
      }),
      prisma.color.findMany({
        where: { id: { in: colorIds }, isActive: true },
        select: { id: true },
      }),
    ]);

    if (
      !category ||
      audiences.length !== audienceIds.length ||
      sizes.length !== sizeIds.length ||
      colors.length !== colorIds.length
    ) {
      return {
        success: false,
        message: "Kategori, audiens, ukuran, atau warna tidak valid.",
      };
    }

    const result = await prisma.$transaction(async (tx) => {
      const baseSlug = createSlug(data.name);

      if (!baseSlug) {
        throw new Error("Nama produk tidak dapat dijadikan slug.");
      }

      let slug = baseSlug;
      let suffix = 1;

      while (await tx.product.findUnique({ where: { slug } })) {
        slug = `${baseSlug}-${suffix++}`;
      }

      const product = await tx.product.create({
        data: {
          name: data.name,
          slug,
          categoryId,
          brand: "WEARLY",
          description: data.description || null,
          status: data.status,

          audiences: {
            create: audienceIds.map((audienceId) => ({
              audienceId,
            })),
          },

          images: {
            create: data.images.map((image, index) => ({
              imageUrl: image.imageUrl,
              isPrimary: image.isPrimary,
              sortOrder: index,
            })),
          },
        },
      });

      for (const variant of data.variants) {
        const stock = Number(variant.stockQuantity);

        const createdVariant = await tx.productVariant.create({
          data: {
            productId: product.id,
            sizeId: BigInt(variant.sizeId),
            colorId: BigInt(variant.colorId),
            sku: variant.sku.trim(),
            price: new Prisma.Decimal(variant.price),
            stockQuantity: stock,
          },
        });

        if (stock > 0) {
          await tx.inventoryMovement.create({
            data: {
              variantId: createdVariant.id,
              movementType: "IN",
              quantity: stock,
              stockBefore: 0,
              stockAfter: stock,
              referenceType: "PRODUCT_CREATION",
              referenceId: product.id,
              notes: "Stok awal saat produk dibuat.",
            },
          });
        }
      }

      return product;
    });

    revalidatePath("/owner/products");
    revalidatePath("/admin/products");

    return {
      success: true,
      message: `Produk "${result.name}" berhasil dibuat.`,
    };
  } catch (error) {
    console.error("Create product error:", error);

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        message: "SKU atau data unik lainnya sudah digunakan.",
      };
    }

    return {
      success: false,
      message: "Gagal menyimpan produk. Silakan coba kembali.",
    };
  }
}

const updateProductSchema = z.object({
  productId: z.string().regex(/^[1-9]\d*$/),
  name: z.string().trim().min(1).max(150),
  categoryId: z.string().regex(/^[1-9]\d*$/),
  description: z.string().trim(),
  audiences: z.array(z.string().regex(/^[1-9]\d*$/)).min(1),
  images: z
    .array(
      z.object({
        imageUrl: z.string().url(),
        isPrimary: z.boolean(),
      }),
    )
    .min(1)
    .max(5),
  variants: z
    .array(
      z.object({
        id: z
          .string()
          .regex(/^[1-9]\d*$/)
          .optional(),
        sizeId: z.string().regex(/^[1-9]\d*$/),
        colorId: z.string().regex(/^[1-9]\d*$/),
        sku: z.string().trim().min(1).max(100),
        price: z.string().regex(/^\d+(\.\d{1,2})?$/),
        stockQuantity: z.string().regex(/^\d+$/),
      }),
    )
    .min(1),
  status: z.enum(["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"]),
});

export async function updateProductAction(input: unknown) {
  const { session, role } = await requireAnyRole(["OWNER", "ADMIN"]);

  const parsed = updateProductSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Data produk tidak valid. Periksa kembali formulir.",
    };
  }

  const data = parsed.data;

  if (role === "ADMIN" && data.status === "ARCHIVED") {
    return {
      success: false,
      message: "Hanya OWNER yang dapat mengarsipkan produk.",
    };
  }

  if (data.images.filter((image) => image.isPrimary).length !== 1) {
    return {
      success: false,
      message: "Tentukan tepat satu gambar utama.",
    };
  }

  if (!data.images.every((image) => isValidCloudinaryUrl(image.imageUrl))) {
    return {
      success: false,
      message: "URL gambar produk tidak valid.",
    };
  }

  const audienceIds = [...new Set(data.audiences)];

  if (audienceIds.length !== data.audiences.length) {
    return {
      success: false,
      message: "Data audiens tidak boleh duplikat.",
    };
  }

  const normalizedSkus = data.variants.map((variant) =>
    variant.sku.trim().toUpperCase(),
  );

  if (new Set(normalizedSkus).size !== normalizedSkus.length) {
    return {
      success: false,
      message: "SKU tidak boleh duplikat dalam satu produk.",
    };
  }

  const combinations = data.variants.map(
    (variant) => `${variant.sizeId}-${variant.colorId}`,
  );

  if (new Set(combinations).size !== combinations.length) {
    return {
      success: false,
      message: "Kombinasi ukuran dan warna tidak boleh duplikat.",
    };
  }

  for (const variant of data.variants) {
    const stock = Number(variant.stockQuantity);
    const price = Number(variant.price);

    if (
      !Number.isSafeInteger(stock) ||
      stock < 0 ||
      stock > 2147483647 ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      return {
        success: false,
        message: "Harga atau jumlah stok tidak valid.",
      };
    }
  }

  try {
    const productId = BigInt(data.productId);
    const userId = BigInt(session.user.id);

    await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId },
        include: {
          variants: true,
        },
      });

      if (!product) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      if (
        role === "ADMIN" &&
        data.status === "ARCHIVED" &&
        product.status !== "ARCHIVED"
      ) {
        throw new Error("FORBIDDEN_ARCHIVE");
      }

      // Validasi kategori.
      const category = await tx.category.findFirst({
        where: {
          id: BigInt(data.categoryId),
          OR: [{ isActive: true }, { id: product.categoryId }],
        },
        select: { id: true },
      });

      if (!category) {
        throw new Error("INVALID_CATEGORY");
      }

      // Validasi audiens.
      const audienceBigIntIds = audienceIds.map(BigInt);

      const existingAudiences = await tx.audience.findMany({
        where: {
          id: { in: audienceBigIntIds },
        },
        select: { id: true },
      });

      if (existingAudiences.length !== audienceBigIntIds.length) {
        throw new Error("INVALID_AUDIENCE");
      }

      const existingSizeIds = product.variants.map((variant) => variant.sizeId);

      const existingColorIds = product.variants.map(
        (variant) => variant.colorId,
      );

      const requestedSizeIds = [
        ...new Set(data.variants.map((variant) => variant.sizeId)),
      ].map(BigInt);

      const requestedColorIds = [
        ...new Set(data.variants.map((variant) => variant.colorId)),
      ].map(BigInt);

      // Ukuran dan warna aktif dapat digunakan untuk varian baru.
      // Data nonaktif tetap diperbolehkan untuk varian lama.
      const [sizes, colors] = await Promise.all([
        tx.size.findMany({
          where: {
            id: { in: requestedSizeIds },
            OR: [{ isActive: true }, { id: { in: existingSizeIds } }],
          },
          select: { id: true },
        }),
        tx.color.findMany({
          where: {
            id: { in: requestedColorIds },
            OR: [{ isActive: true }, { id: { in: existingColorIds } }],
          },
          select: { id: true },
        }),
      ]);

      if (
        sizes.length !== requestedSizeIds.length ||
        colors.length !== requestedColorIds.length
      ) {
        throw new Error("INVALID_VARIANT_REFERENCE");
      }

      const existingVariantsById = new Map(
        product.variants.map((variant) => [variant.id.toString(), variant]),
      );

      const existingVariantsByCombination = new Map(
        product.variants.map((variant) => [
          `${variant.sizeId}-${variant.colorId}`,
          variant,
        ]),
      );

      const retainedVariantIds = new Set<string>();

      // Pastikan ID varian yang dikirim memang milik produk ini.
      for (const variant of data.variants) {
        if (!variant.id) continue;

        if (!existingVariantsById.has(variant.id)) {
          throw new Error("INVALID_VARIANT_ID");
        }

        if (retainedVariantIds.has(variant.id)) {
          throw new Error("DUPLICATE_VARIANT_ID");
        }

        retainedVariantIds.add(variant.id);
      }

      // Perbarui informasi utama produk.
      await tx.product.update({
        where: { id: productId },
        data: {
          name: data.name,
          categoryId: BigInt(data.categoryId),
          description: data.description || null,
          status: data.status,
        },
      });

      // Perbarui target audiens.
      await tx.productAudience.deleteMany({
        where: { productId },
      });

      await tx.productAudience.createMany({
        data: audienceBigIntIds.map((audienceId) => ({
          productId,
          audienceId,
        })),
      });

      // Perbarui gambar produk.
      await tx.productImage.deleteMany({
        where: { productId },
      });

      await tx.productImage.createMany({
        data: data.images.map((image, index) => ({
          productId,
          imageUrl: image.imageUrl,
          isPrimary: image.isPrimary,
          sortOrder: index,
        })),
      });

      // Proses setiap varian.
      for (const variant of data.variants) {
        const sizeId = BigInt(variant.sizeId);
        const colorId = BigInt(variant.colorId);
        const newStock = Number(variant.stockQuantity);
        const price = new Prisma.Decimal(variant.price);

        const existingVariant = variant.id
          ? existingVariantsById.get(variant.id)
          : existingVariantsByCombination.get(`${sizeId}-${colorId}`);

        if (
          (existingVariant && existingVariant.sizeId !== sizeId) ||
          (existingVariant && existingVariant.colorId !== colorId)
        ) {
          const conflictingVariant = existingVariantsByCombination.get(
            `${sizeId}-${colorId}`,
          );

          if (
            conflictingVariant &&
            conflictingVariant.id !== existingVariant.id
          ) {
            throw new Error("DUPLICATE_VARIANT_COMBINATION");
          }
        }

        if (existingVariant) {
          const variantId = existingVariant.id;
          const oldStock = existingVariant.stockQuantity;
          const stockDifference = newStock - oldStock;

          await tx.productVariant.update({
            where: { id: variantId },
            data: {
              sizeId,
              colorId,
              sku: variant.sku.trim(),
              price,
              stockQuantity: newStock,

              // Varian lama yang masih digunakan tidak dihapus.
              // Varian yang dipilih kembali akan diaktifkan.
              ...(variant.id ? {} : { isActive: true }),
            },
          });

          retainedVariantIds.add(variantId.toString());

          // Catat perubahan stok.
          if (stockDifference !== 0) {
            await tx.inventoryMovement.create({
              data: {
                variantId,
                movementType: stockDifference > 0 ? "IN" : "OUT",
                quantity: Math.abs(stockDifference),
                stockBefore: oldStock,
                stockAfter: newStock,
                referenceType: "PRODUCT_UPDATE",
                referenceId: productId,
                notes:
                  stockDifference > 0
                    ? "Penambahan stok melalui pembaruan produk."
                    : "Pengurangan stok melalui pembaruan produk.",
                createdBy: userId,
              },
            });
          }
        } else {
          // Buat varian baru.
          const createdVariant = await tx.productVariant.create({
            data: {
              productId,
              sizeId,
              colorId,
              sku: variant.sku.trim(),
              price,
              stockQuantity: newStock,
              isActive: true,
            },
          });

          retainedVariantIds.add(createdVariant.id.toString());

          // Catat stok awal varian baru.
          if (newStock > 0) {
            await tx.inventoryMovement.create({
              data: {
                variantId: createdVariant.id,
                movementType: "IN",
                quantity: newStock,
                stockBefore: 0,
                stockAfter: newStock,
                referenceType: "PRODUCT_UPDATE",
                referenceId: productId,
                notes: "Stok awal varian baru.",
                createdBy: userId,
              },
            });
          }
        }
      }

      // Nonaktifkan varian yang dihapus dari formulir.
      // Tidak menghapus data karena mungkin terhubung ke
      // keranjang, pesanan, dan riwayat pergerakan stok.
      for (const variant of product.variants) {
        if (!retainedVariantIds.has(variant.id.toString())) {
          await tx.productVariant.update({
            where: { id: variant.id },
            data: { isActive: false },
          });
        }
      }

      return product;
    });

    revalidatePath("/owner/products");
    revalidatePath("/admin/products");

    revalidatePath(`/owner/products/${data.productId}`);
    revalidatePath(`/admin/products/${data.productId}`);

    revalidatePath(`/owner/products/${data.productId}/edit`);
    revalidatePath(`/admin/products/${data.productId}/edit`);

    return {
      success: true,
      message: `Produk "${data.name}" berhasil diperbarui.`,
    };
  } catch (error) {
    console.error("Update product error:", error);

    if (error instanceof Error) {
      const messages: Record<string, string> = {
        PRODUCT_NOT_FOUND: "Produk tidak ditemukan.",
        FORBIDDEN_ARCHIVE: "Hanya OWNER yang dapat mengarsipkan produk.",
        INVALID_CATEGORY: "Kategori produk tidak valid atau tidak aktif.",
        INVALID_AUDIENCE: "Target audiens tidak valid.",
        INVALID_VARIANT_REFERENCE:
          "Ukuran atau warna tidak valid atau tidak aktif.",
        INVALID_VARIANT_ID: "Data varian tidak sesuai dengan produk.",
        DUPLICATE_VARIANT_ID: "Data varian tidak boleh duplikat.",
        DUPLICATE_VARIANT_COMBINATION:
          "Kombinasi ukuran dan warna sudah digunakan oleh varian lain.",
      };

      if (messages[error.message]) {
        return {
          success: false,
          message: messages[error.message],
        };
      }
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        message: "SKU atau kombinasi varian sudah digunakan.",
      };
    }

    return {
      success: false,
      message: "Gagal memperbarui produk. Silakan coba kembali.",
    };
  }
}

export async function activateProductVariantAction(
  productIdInput: string,
  variantIdInput: string,
) {
  await requireAnyRole(["OWNER", "ADMIN"]);

  if (
    !/^[1-9]\d*$/.test(productIdInput) ||
    !/^[1-9]\d*$/.test(variantIdInput)
  ) {
    return {
      success: false,
      message: "ID produk atau varian tidak valid.",
    };
  }

  try {
    const productId = BigInt(productIdInput);
    const variantId = BigInt(variantIdInput);

    const variant = await prisma.productVariant.findFirst({
      where: {
        id: variantId,
        productId,
      },
      select: {
        id: true,
        isActive: true,
      },
    });

    if (!variant) {
      return {
        success: false,
        message: "Varian produk tidak ditemukan.",
      };
    }

    if (variant.isActive) {
      return {
        success: true,
        message: "Varian sudah dalam keadaan aktif.",
      };
    }

    await prisma.productVariant.update({
      where: {
        id: variantId,
      },
      data: {
        isActive: true,
      },
    });

    revalidatePath(`/owner/products/${productIdInput}`);
    revalidatePath(`/admin/products/${productIdInput}`);
    revalidatePath(`/owner/products/${productIdInput}/edit`);
    revalidatePath(`/admin/products/${productIdInput}/edit`);
    revalidatePath("/owner/products");
    revalidatePath("/admin/products");

    return {
      success: true,
      message: "Varian berhasil diaktifkan kembali.",
    };
  } catch (error) {
    console.error("Activate product variant error:", error);

    return {
      success: false,
      message: "Gagal mengaktifkan varian. Silakan coba kembali.",
    };
  }
}

const referenceSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("category"),
    name: z.string().trim().min(1).max(100),
  }),
  z.object({
    type: z.literal("audience"),
    name: z.string().trim().min(1).max(50),
  }),
  z.object({
    type: z.literal("size"),
    name: z.string().trim().min(1).max(30),
  }),
  z.object({
    type: z.literal("color"),
    name: z.string().trim().min(1).max(50),
    hexCode: z
      .string()
      .regex(
        /^#[0-9A-Fa-f]{6}$/,
        "Kode warna harus berformat HEX, misalnya #000000.",
      )
      .optional()
      .or(z.literal("")),
  }),
]);

export async function createProductReferenceAction(input: unknown) {
  await requireAnyRole(["OWNER", "ADMIN"]);

  const parsed = referenceSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Data yang dimasukkan tidak valid.",
    };
  }

  try {
    const data = parsed.data;
    let created: { id: bigint; name: string };

    switch (data.type) {
      case "category": {
        const baseSlug = createSlug(data.name);

        if (!baseSlug) {
          return {
            success: false,
            message: "Nama kategori tidak dapat dijadikan slug.",
          };
        }

        let slug = baseSlug;
        let suffix = 1;

        while (await prisma.category.findUnique({ where: { slug } })) {
          slug = `${baseSlug}-${suffix++}`;
        }

        created = await prisma.category.create({
          data: {
            name: data.name,
            slug,
            isActive: true,
          },
          select: {
            id: true,
            name: true,
          },
        });

        break;
      }

      case "audience": {
        created = await prisma.audience.create({
          data: {
            name: data.name,
          },
          select: {
            id: true,
            name: true,
          },
        });

        break;
      }

      case "size": {
        const lastSize = await prisma.size.findFirst({
          orderBy: { sortOrder: "desc" },
          select: { sortOrder: true },
        });

        created = await prisma.size.create({
          data: {
            name: data.name,
            sortOrder: (lastSize?.sortOrder ?? 0) + 1,
            isActive: true,
          },
          select: {
            id: true,
            name: true,
          },
        });

        break;
      }

      case "color": {
        created = await prisma.color.create({
          data: {
            name: data.name,
            hexCode: data.hexCode || null,
            isActive: true,
          },
          select: {
            id: true,
            name: true,
          },
        });

        break;
      }
    }

    revalidatePath("/owner/products/new");
    revalidatePath("/admin/products/new");

    return {
      success: true,
      message: `${data.type} berhasil ditambahkan.`,
      item: {
        id: created.id.toString(),
        name: created.name,
        ...(data.type === "color" ? { hexCode: data.hexCode || null } : {}),
      },
    };
  } catch (error) {
    console.error("Create product reference error:", error);

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        message: "Nama data tersebut sudah digunakan.",
      };
    }

    return {
      success: false,
      message: "Gagal menambahkan data. Silakan coba kembali.",
    };
  }
}

export async function deleteProductAction(productIdInput: string) {
  await requireAnyRole(["OWNER"]);

  if (!/^[1-9]\d*$/.test(productIdInput)) {
    return {
      success: false,
      message: "ID produk tidak valid.",
    };
  }

  try {
    const productId = BigInt(productIdInput);

    const deletedProduct = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId },
        select: {
          id: true,
          name: true,
          reviews: {
            select: { id: true },
            take: 1,
          },
          variants: {
            select: {
              id: true,
              _count: {
                select: {
                  inventoryMovements: true,
                  cartItems: true,
                  orderItems: true,
                },
              },
            },
          },
        },
      });

      if (!product) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      const hasReviews = product.reviews.length > 0;

      const hasVariantHistory = product.variants.some(
        (variant) =>
          variant._count.inventoryMovements > 0 ||
          variant._count.cartItems > 0 ||
          variant._count.orderItems > 0,
      );

      if (hasReviews || hasVariantHistory) {
        throw new Error("PRODUCT_HAS_HISTORY");
      }

      // Hapus varian terlebih dahulu karena relasi produk-varian
      // menggunakan kebijakan Restrict.
      await tx.productVariant.deleteMany({
        where: { productId },
      });

      // Relasi gambar, audiens, wishlist, dan kampanye
      // mengikuti konfigurasi Cascade pada schema Prisma.
      return tx.product.delete({
        where: { id: productId },
        select: {
          name: true,
        },
      });
    });

    revalidatePath("/owner/products");
    revalidatePath("/admin/products");

    revalidatePath(`/owner/products/${productIdInput}`);
    revalidatePath(`/admin/products/${productIdInput}`);

    revalidatePath(`/owner/products/${productIdInput}/edit`);
    revalidatePath(`/admin/products/${productIdInput}/edit`);

    return {
      success: true,
      message: `Produk "${deletedProduct.name}" berhasil dihapus permanen.`,
    };
  } catch (error) {
    console.error("Delete product error:", error);

    if (error instanceof Error) {
      if (error.message === "PRODUCT_NOT_FOUND") {
        return {
          success: false,
          message: "Produk tidak ditemukan.",
        };
      }

      if (error.message === "PRODUCT_HAS_HISTORY") {
        return {
          success: false,
          message:
            "Produk tidak dapat dihapus permanen karena memiliki riwayat stok, keranjang, pesanan, atau ulasan. Ubah status produk menjadi ARCHIVED.",
        };
      }
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === "P2003" || error.code === "P2014")
    ) {
      return {
        success: false,
        message:
          "Produk masih terhubung dengan data lain sehingga tidak dapat dihapus. Arsipkan produk sebagai gantinya.",
      };
    }

    return {
      success: false,
      message: "Gagal menghapus produk. Silakan coba kembali.",
    };
  }
}
