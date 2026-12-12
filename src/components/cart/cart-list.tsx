"use client";

import Image from "next/image";
import Link from "next/link";
import { useTransition } from "react";
import {
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  removeCartItemAction,
  updateCartItemQuantityAction,
} from "@/components/cart/cart-actions";

type CartListItem = {
  id: string;
  variantId: string;
  quantity: number;
  price: number;
  stockQuantity: number;
  isAvailable: boolean;
  product: {
    name: string;
    slug: string;
    imageUrl: string;
  };
  size: string;
  color: string;
};

type CartListProps = {
  items: CartListItem[];
  subtotal: number;
};

const formatPrice = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

export function CartList({ items, subtotal }: CartListProps) {
  const [isPending, startTransition] = useTransition();

  const totalQuantity = items.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const hasUnavailableItem = items.some(
    (item) => !item.isAvailable || item.quantity > item.stockQuantity,
  );

  function handleQuantityChange(item: CartListItem, quantity: number) {
    if (quantity < 1 || quantity > item.stockQuantity) {
      return;
    }

    startTransition(async () => {
      const result = await updateCartItemQuantityAction(
        item.id,
        quantity,
      );

      if (result.success) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    });
  }

  function handleRemove(itemId: string) {
    startTransition(async () => {
      const result = await removeCartItemAction(itemId);

      if (result.success) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    });
  }

  if (items.length === 0) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center px-4 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-neutral-100">
          <ShoppingBag className="h-9 w-9 text-neutral-400" />
        </div>

        <h2 className="mt-6 text-xl font-bold text-neutral-900">
          Keranjang Belanja Kosong
        </h2>

        <p className="mt-2 max-w-sm text-sm leading-6 text-neutral-500">
          Kamu belum menambahkan produk ke keranjang. Temukan
          produk favoritmu di WEARLY.
        </p>

        <Button
          nativeButton={false}
          render={<Link href="/products" />}
          className="mt-6 rounded-xl bg-black text-white hover:bg-neutral-800"
        >
          Mulai Belanja
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <section className="space-y-4">
        {items.map((item) => {
          const isUnavailable =
            !item.isAvailable || item.quantity > item.stockQuantity;

          return (
            <article
              key={item.id}
              className="flex gap-4 rounded-2xl border border-neutral-200 p-4 sm:gap-6"
            >
              <Link
                href={`/products/${item.product.slug}`}
                className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-neutral-100 sm:h-36 sm:w-32"
              >
                {item.product.imageUrl ? (
                  <Image
                    src={item.product.imageUrl}
                    alt={item.product.name}
                    fill
                    unoptimized
                    sizes="128px"
                    className="object-cover transition-transform hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                    Tanpa foto
                  </div>
                )}
              </Link>

              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="line-clamp-2 text-sm font-semibold text-neutral-900 hover:underline sm:text-base"
                    >
                      {item.product.name}
                    </Link>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isPending}
                      onClick={() => handleRemove(item.id)}
                      aria-label={`Hapus ${item.product.name} dari keranjang`}
                      className="h-8 w-8 shrink-0 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-500">
                    <span>Ukuran: {item.size}</span>
                    <span>Warna: {item.color}</span>
                  </div>

                  <p className="mt-2 text-sm font-semibold text-neutral-900">
                    {formatPrice(item.price)}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center rounded-lg border border-neutral-200">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isPending || item.quantity <= 1}
                      onClick={() =>
                        handleQuantityChange(item, item.quantity - 1)
                      }
                      aria-label="Kurangi jumlah"
                      className="h-9 w-9 rounded-r-none"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>

                    <span className="min-w-9 text-center text-sm font-semibold tabular-nums">
                      {item.quantity}
                    </span>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={
                        isPending ||
                        item.quantity >= item.stockQuantity ||
                        isUnavailable
                      }
                      onClick={() =>
                        handleQuantityChange(item, item.quantity + 1)
                      }
                      aria-label="Tambah jumlah"
                      className="h-9 w-9 rounded-l-none"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  {isUnavailable ? (
                    <span className="text-xs font-medium text-red-600">
                      Produk atau stok tidak tersedia
                    </span>
                  ) : (
                    <span className="text-xs text-green-700">
                      Stok {item.stockQuantity} tersedia
                    </span>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <aside className="h-fit rounded-2xl border border-neutral-200 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-neutral-900">
          Ringkasan Belanja
        </h2>

        <div className="mt-6 space-y-4 text-sm">
          <div className="flex justify-between text-neutral-600">
            <span>Total jenis produk</span>
            <span>{items.length}</span>
          </div>

          <div className="flex justify-between text-neutral-600">
            <span>Total kuantitas</span>
            <span>{totalQuantity}</span>
          </div>

          <div className="border-t border-neutral-200 pt-4">
            <div className="flex justify-between gap-4">
              <span className="font-semibold text-neutral-900">
                Subtotal
              </span>
              <span className="text-right font-bold text-neutral-900">
                {formatPrice(subtotal)}
              </span>
            </div>
          </div>
        </div>

        {hasUnavailableItem && (
          <p className="mt-5 rounded-xl bg-red-50 p-3 text-xs leading-5 text-red-600">
            Ada produk yang tidak tersedia atau jumlahnya melebihi
            stok. Periksa kembali keranjangmu.
          </p>
        )}

        <Button
          type="button"
          disabled
          className="mt-6 h-11 w-full rounded-xl"
        >
          Lanjut ke Pembayaran
        </Button>

        <p className="mt-3 text-center text-xs text-neutral-400">
          Fitur checkout akan tersedia pada tahap berikutnya.
        </p>

        <Button
          nativeButton={false}
          render={<Link href="/products" />}
          variant="outline"
          className="mt-3 h-11 w-full rounded-xl"
        >
          Lanjut Belanja
        </Button>
      </aside>
    </div>
  );
}
