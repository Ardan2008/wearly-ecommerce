"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { removeWishlistItemAction } from "@/app/(account)/account/wishlist/actions";

type WishlistItem = {
  productId: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  price: number | null;
  available: boolean;
};

type WishlistListProps = {
  items: WishlistItem[];
};

const formatPrice = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

export function WishlistList({ items }: WishlistListProps) {
  const [wishlistItems, setWishlistItems] = useState(items);
  const [isPending, startTransition] = useTransition();
  const [removingId, setRemovingId] = useState<string | null>(null);

  function handleRemove(productId: string) {
    setRemovingId(productId);

    startTransition(async () => {
      try {
        const result = await removeWishlistItemAction(productId);

        if (!result.success) {
          toast.error(result.message);
          return;
        }

        setWishlistItems((current) =>
          current.filter((item) => item.productId !== productId),
        );

        toast.success(result.message);
      } catch {
        toast.error("Terjadi kesalahan. Silakan coba kembali.");
      } finally {
        setRemovingId(null);
      }
    });
  }

  if (wishlistItems.length === 0) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-12 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-muted">
          <Heart className="size-7 text-muted-foreground" />
        </div>

        <h2 className="mt-5 text-lg font-semibold">
          Wishlist masih kosong
        </h2>

        <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
          Simpan produk yang kamu sukai agar lebih mudah ditemukan
          saat ingin berbelanja.
        </p>

        <Button
          nativeButton={false}
          render={<Link href="/products" />}
          className="mt-6"
        >
          <ShoppingBag className="mr-2 size-4" />
          Mulai Belanja
        </Button>
      </div>
    );
  }

  return (
    <section>
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {wishlistItems.length} produk tersimpan
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {wishlistItems.map((item) => {
          const isRemoving = isPending && removingId === item.productId;

          return (
            <article
              key={item.productId}
              className="group min-w-0 overflow-hidden rounded-xl border bg-background"
            >
              <div className="relative aspect-[3/4] overflow-hidden bg-muted">
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                    Foto tidak tersedia
                  </div>
                )}

                {!item.available && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/45 p-3">
                    <span className="rounded-full bg-background px-3 py-1.5 text-center text-xs font-semibold text-foreground">
                      Produk tidak tersedia
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-3 p-3 sm:p-4">
                <div className="min-w-0">
                  <h2 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5">
                    {item.name}
                  </h2>

                  <p className="mt-2 text-sm font-bold tabular-nums">
                    {item.price !== null
                      ? formatPrice(item.price)
                      : "Harga tidak tersedia"}
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  {item.available ? (
                    <Button
                      nativeButton={false}
                      render={<Link href={`/products/${item.slug}`} />}
                      size="sm"
                      className="w-full"
                    >
                      Lihat Produk
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled
                      className="w-full"
                    >
                      Tidak Tersedia
                    </Button>
                  )}

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => handleRemove(item.productId)}
                    className="w-full"
                  >
                    <Trash2 className="mr-2 size-3.5" />
                    {isRemoving ? "Menghapus..." : "Hapus"}
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
