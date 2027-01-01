"use client";

import Image from "next/image";
import { useState } from "react";
import { Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { addToCartAction } from "@/components/cart/cart-actions";
import { toggleWishlistAction } from "@/app/(account)/account/wishlist/actions";

type ProductDetailProps = {
  isWishlisted: boolean;
  product: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    brand: string | null;
    category: string;
    audiences: string[];
    images: {
      id: string;
      imageUrl: string;
      isPrimary: boolean;
    }[];
    variants: {
      id: string;
      sku: string;
      price: number;
      stockQuantity: number;
      size: {
        id: string;
        name: string;
      };
      color: {
        id: string;
        name: string;
        hexCode: string | null;
      };
    }[];
  };
};

const formatPrice = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

export function ProductDetail({ product, isWishlisted: initialIsWishlisted }: ProductDetailProps) {
  const initialVariant = product.variants[0];

  const [selectedImage, setSelectedImage] = useState(
    product.images.find((image) => image.isPrimary)?.imageUrl ??
      product.images[0]?.imageUrl ??
      "",
  );

  const [selectedSizeId, setSelectedSizeId] = useState(
    initialVariant?.size.id ?? "",
  );

  const [selectedColorId, setSelectedColorId] = useState(
    initialVariant?.color.id ?? "",
  );

  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(initialIsWishlisted);
  const [isWishlistPending, setIsWishlistPending] = useState(false);

  const selectedVariant = product.variants.find(
    (variant) =>
      variant.size.id === selectedSizeId &&
      variant.color.id === selectedColorId,
  );

  const sizes = Array.from(
    new Map(
      product.variants.map((variant) => [
        variant.size.id,
        variant.size,
      ]),
    ).values(),
  );

  const colors = Array.from(
    new Map(
      product.variants.map((variant) => [
        variant.color.id,
        variant.color,
      ]),
    ).values(),
  );

  const availableStock = selectedVariant?.stockQuantity ?? 0;

  const lowestPrice = Math.min(
    ...product.variants.map((variant) => variant.price),
  );

  function handleSizeChange(sizeId: string) {
    const matchingVariants = product.variants.filter(
      (variant) => variant.size.id === sizeId,
    );

    setSelectedSizeId(sizeId);

    const currentColorAvailable = matchingVariants.some(
      (variant) => variant.color.id === selectedColorId,
    );

    if (!currentColorAvailable) {
      setSelectedColorId(matchingVariants[0].color.id);
    }

    setQuantity(1);
  }

  function handleColorChange(colorId: string) {
    const matchingVariants = product.variants.filter(
      (variant) => variant.color.id === colorId,
    );

    setSelectedColorId(colorId);

    const currentSizeAvailable = matchingVariants.some(
      (variant) => variant.size.id === selectedSizeId,
    );

    if (!currentSizeAvailable) {
      setSelectedSizeId(matchingVariants[0].size.id);
    }

    setQuantity(1);
  }

  async function handleToggleWishlist() {
    if (isWishlistPending) return;

    setIsWishlistPending(true);

    try {
      const result = await toggleWishlistAction(product.id);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      setIsWishlisted(result.isWishlisted ?? false);
      toast.success(result.message);
    } catch {
      toast.error("Terjadi kesalahan. Silakan coba kembali.");
    } finally {
      setIsWishlistPending(false);
    }
  }

  async function handleAddToCart() {
    if (!selectedVariant) {
      toast.error("Silakan pilih ukuran dan warna produk.");
      return;
    }

    if (availableStock < 1) {
      toast.error("Varian produk sedang kehabisan stok.");
      return;
    }

    if (quantity > availableStock) {
      toast.error("Jumlah pembelian melebihi stok yang tersedia.");
      return;
    }

    setIsAdding(true);

    try {
      const result = await addToCartAction(
        selectedVariant.id,
        quantity,
      );

      if (result.success) {
        toast.success(result.message);
        setQuantity(1);
      } else {
        toast.error(result.message);
      }
    } catch {
      toast.error("Terjadi kesalahan. Silakan coba kembali.");
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <section className="space-y-4">
          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-neutral-100">
            {selectedImage ? (
              <Image
                src={selectedImage}
                alt={product.name}
                fill
                priority
                unoptimized
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            ) : (
              <div className="text-sm text-neutral-400">
                Foto produk tidak tersedia
              </div>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {product.images.map((image) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setSelectedImage(image.imageUrl)}
                  className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    selectedImage === image.imageUrl
                      ? "border-black"
                      : "border-transparent hover:border-neutral-300"
                  }`}
                  aria-label={`Lihat foto ${product.name}`}
                >
                  <Image
                    src={image.imageUrl}
                    alt={product.name}
                    fill
                    unoptimized
                    sizes="80px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col">
          <div className="mb-5">
            <p className="text-sm font-medium text-neutral-500">
              {product.category}
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              {product.name}
            </h1>

            {product.brand && (
              <p className="mt-2 text-sm text-neutral-500">
                {product.brand}
              </p>
            )}

            <p className="mt-5 text-2xl font-bold text-neutral-900">
              {selectedVariant
                ? formatPrice(selectedVariant.price)
                : `Mulai ${formatPrice(lowestPrice)}`}
            </p>
          </div>

          {product.audiences.length > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {product.audiences.map((audience) => (
                <span
                  key={audience}
                  className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600"
                >
                  {audience}
                </span>
              ))}
            </div>
          )}

          <div className="border-t border-neutral-200 py-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-neutral-900">
                Ukuran
              </h2>
              <span className="text-xs text-neutral-500">
                {selectedVariant?.size.name ?? "Pilih ukuran"}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => {
                const isAvailable = product.variants.some(
                  (variant) =>
                    variant.size.id === size.id &&
                    variant.stockQuantity > 0,
                );

                return (
                  <button
                    key={size.id}
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => handleSizeChange(size.id)}
                    className={`min-w-12 rounded-lg border px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-30 ${
                      selectedSizeId === size.id
                        ? "border-black bg-black text-white"
                        : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-500"
                    }`}
                  >
                    {size.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-neutral-200 py-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-neutral-900">
                Warna
              </h2>
              <span className="text-xs text-neutral-500">
                {selectedVariant?.color.name ?? "Pilih warna"}
              </span>
            </div>

            <div className="flex flex-wrap gap-3">
              {colors.map((color) => {
                const isAvailable = product.variants.some(
                  (variant) =>
                    variant.color.id === color.id &&
                    variant.stockQuantity > 0,
                );

                return (
                  <button
                    key={color.id}
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => handleColorChange(color.id)}
                    className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-30 ${
                      selectedColorId === color.id
                        ? "border-black"
                        : "border-neutral-200 hover:border-neutral-500"
                    }`}
                  >
                    <span
                      className="h-5 w-5 rounded-full border border-black/10"
                      style={{
                        backgroundColor: color.hexCode ?? "#e5e5e5",
                      }}
                    />
                    {color.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-neutral-200 py-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-neutral-900">
                Ketersediaan
              </h2>

              <span
                className={`text-sm font-medium ${
                  availableStock > 0
                    ? "text-green-700"
                    : "text-red-600"
                }`}
              >
                {availableStock > 0
                  ? `Stok ${availableStock} tersedia`
                  : "Stok habis"}
              </span>
            </div>
          </div>

          <div className="border-t border-neutral-200 py-6">
            <h2 className="mb-3 text-sm font-semibold text-neutral-900">
              Jumlah
            </h2>

            <div className="flex w-fit items-center rounded-lg border border-neutral-200">
              <button
                type="button"
                onClick={() =>
                  setQuantity((current) => Math.max(1, current - 1))
                }
                disabled={quantity <= 1}
                className="p-3 text-neutral-600 transition hover:text-black disabled:opacity-30"
                aria-label="Kurangi jumlah"
              >
                <Minus className="h-4 w-4" />
              </button>

              <span className="min-w-10 text-center text-sm font-semibold tabular-nums">
                {quantity}
              </span>

              <button
                type="button"
                onClick={() =>
                  setQuantity((current) =>
                    Math.min(availableStock, current + 1),
                  )
                }
                disabled={quantity >= availableStock}
                className="p-3 text-neutral-600 transition hover:text-black disabled:opacity-30"
                aria-label="Tambah jumlah"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-2 flex gap-2">
            <Button
              type="button"
              onClick={handleAddToCart}
              disabled={!selectedVariant || availableStock < 1 || isAdding}
              className="h-12 flex-1 rounded-xl bg-black text-sm font-semibold text-white hover:bg-neutral-800"
            >
              <ShoppingBag className="mr-2 h-4 w-4" />
              {isAdding ? "Menambahkan..." : "Tambah ke Keranjang"}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleToggleWishlist}
              disabled={isWishlistPending}
              aria-label={
                isWishlisted
                  ? "Hapus dari wishlist"
                  : "Tambah ke wishlist"
              }
              title={
                isWishlisted
                  ? "Hapus dari wishlist"
                  : "Tambah ke wishlist"
              }
              className="size-12 shrink-0 rounded-xl"
            >
              <Heart
                className={`size-5 ${
                  isWishlisted ? "fill-current text-red-600" : ""
                }`}
              />
            </Button>
          </div>

          {product.description && (
            <div className="mt-8 border-t border-neutral-200 pt-6">
              <h2 className="mb-3 text-base font-semibold text-neutral-900">
                Deskripsi Produk
              </h2>

              <p className="whitespace-pre-line text-sm leading-7 text-neutral-600">
                {product.description}
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
