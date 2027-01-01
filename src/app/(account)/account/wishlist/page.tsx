import { requireRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { Heart } from "lucide-react";

import { WishlistList } from "@/components/store/wishlist-list";

export default async function WishlistPage() {
  const session = await requireRole("CUSTOMER");
  const userId = BigInt(session.user.id);

  const wishlist = await prisma.wishlist.findUnique({
    where: { userId },
    include: {
      items: {
        orderBy: {
          createdAt: "desc",
        },
        include: {
          product: {
            include: {
              category: {
                select: {
                  isActive: true,
                },
              },
              images: {
                orderBy: [
                  { isPrimary: "desc" },
                  { sortOrder: "asc" },
                ],
                take: 1,
                select: {
                  imageUrl: true,
                },
              },
              variants: {
                where: {
                  isActive: true,
                },
                orderBy: {
                  price: "asc",
                },
                take: 1,
                select: {
                  price: true,
                },
              },
            },
          },
        },
      },
    },
  });

  const items = (wishlist?.items ?? []).map((item) => {
    const product = item.product;
    const available =
      product.status === "ACTIVE" &&
      product.category.isActive &&
      product.variants.length > 0;

    return {
      productId: product.id.toString(),
      name: product.name,
      slug: product.slug,
      imageUrl: product.images[0]?.imageUrl ?? null,
      price:
        product.variants.length > 0
          ? Number(product.variants[0].price)
          : null,
      available,
    };
  });

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="mb-8">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-muted">
            <Heart className="size-5" />
          </div>

          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">
              CUSTOMER ACCOUNT
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Wishlist Saya
            </h1>
          </div>
        </div>

        <p className="mt-3 text-sm text-muted-foreground">
          Simpan produk favoritmu agar mudah ditemukan kembali.
        </p>
      </section>

      <WishlistList items={items} />
    </main>
  );
}
