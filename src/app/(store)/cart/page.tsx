
import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { CartList } from "@/components/cart/cart-list";

export default async function CartPage() {
  const session = await requireRole("CUSTOMER");

  if (!session.user.id || !/^[1-9]\d*$/.test(session.user.id)) {
    redirect("/login");
  }

  const userId = BigInt(session.user.id);

  const cart = await prisma.cart.findUnique({
    where: {
      userId,
    },
    include: {
      items: {
        orderBy: {
          createdAt: "desc",
        },
        include: {
          variant: {
            include: {
              size: true,
              color: true,
              product: {
                include: {
                  category: true,
                  images: {
                    orderBy: [
                      { isPrimary: "desc" },
                      { sortOrder: "asc" },
                    ],
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  const items =
    cart?.items.map((item) => {
      const variant = item.variant;
      const product = variant.product;

      const isAvailable =
        variant.isActive &&
        variant.stockQuantity > 0 &&
        product.status === "ACTIVE" &&
        product.category.isActive;

      return {
        id: item.id.toString(),
        variantId: variant.id.toString(),
        quantity: item.quantity,
        price: Number(variant.price),
        stockQuantity: variant.stockQuantity,
        isAvailable,
        product: {
          name: product.name,
          slug: product.slug,
          imageUrl: product.images[0]?.imageUrl ?? "",
        },
        size: variant.size.name,
        color: variant.color.name,
      };
    }) ?? [];

  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  return <CartList items={items} subtotal={subtotal} />;
}
