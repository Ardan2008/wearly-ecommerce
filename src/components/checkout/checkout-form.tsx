"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { MapPin, Truck, Package, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

import { createOrderAction } from "./checkout-actions";

type CheckoutAddress = {
  id: string;
  recipientName: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  village: string;
  postalCode: string;
  addressDetail: string;
  isDefault: boolean;
};

type CheckoutShippingOption = {
  id: string;
  courierName: string;
  serviceName: string;
  shippingCost: number;
  estimatedDelivery: string | null;
};

type CheckoutItem = {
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

type CheckoutFormProps = {
  addresses: CheckoutAddress[];
  shippingOptions: CheckoutShippingOption[];
  items: CheckoutItem[];
};

const formatRupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export function CheckoutForm({
  addresses,
  shippingOptions,
  items,
}: CheckoutFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [selectedAddressId, setSelectedAddressId] = useState(
    () =>
      addresses.find((address) => address.isDefault)?.id ??
      addresses[0]?.id ??
      "",
  );

  const [selectedShippingId, setSelectedShippingId] = useState(
    () => shippingOptions[0]?.id ?? "",
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (total, item) => total + item.price * item.quantity,
        0,
      ),
    [items],
  );

  const selectedShipping = shippingOptions.find(
    (option) => option.id === selectedShippingId,
  );

  const shippingCost = selectedShipping?.shippingCost ?? 0;
  const grandTotal = subtotal + shippingCost;

  const selectedAddress = addresses.find(
    (address) => address.id === selectedAddressId,
  );

  const hasUnavailableItems = items.some(
    (item) =>
      !item.isAvailable || item.quantity > item.stockQuantity,
  );

  const canCheckout =
    addresses.length > 0 &&
    shippingOptions.length > 0 &&
    items.length > 0 &&
    Boolean(selectedAddressId) &&
    Boolean(selectedShippingId) &&
    !hasUnavailableItems;

  function handleCheckout() {
    if (!selectedAddressId) {
      toast.error("Silakan pilih alamat pengiriman.");
      return;
    }

    if (!selectedShippingId) {
      toast.error("Silakan pilih layanan pengiriman.");
      return;
    }

    if (!canCheckout || isPending) {
      return;
    }

    startTransition(async () => {
      try {
        const result = await createOrderAction({
          addressId: selectedAddressId,
          shippingOptionId: selectedShippingId,
        });

        if (!result.success) {
          toast.error(result.message);
          return;
        }

        toast.success("Pesanan berhasil dibuat.");

        router.push(`/account/orders/${result.orderId}`);
        router.refresh();
      } catch {
        toast.error("Terjadi kesalahan saat membuat pesanan.");
      }
    });
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-8">
        {/* Alamat Pengiriman */}
        <section className="rounded-xl border bg-card p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <MapPin className="size-5 text-muted-foreground" />

            <div>
              <h2 className="font-semibold">Alamat Pengiriman</h2>
              <p className="text-sm text-muted-foreground">
                Pilih alamat tujuan pesanan.
              </p>
            </div>
          </div>

          {addresses.length === 0 ? (
            <div className="rounded-lg border border-dashed p-5 text-center">
              <p className="text-sm text-muted-foreground">
                Kamu belum memiliki alamat pengiriman.
              </p>

              <a
                href="/account/addresses"
                className="mt-3 inline-block text-sm font-medium underline underline-offset-4"
              >
                Tambahkan alamat
              </a>
            </div>
          ) : (
            <div className="space-y-3">
              {addresses.map((address) => (
                <label
                  key={address.id}
                  className={`flex cursor-pointer gap-3 rounded-lg border p-4 transition-colors ${
                    selectedAddressId === address.id
                      ? "border-primary bg-muted/50"
                      : "hover:bg-muted/30"
                  }`}
                >
                  <input
                    type="radio"
                    name="address"
                    value={address.id}
                    checked={selectedAddressId === address.id}
                    onChange={() =>
                      setSelectedAddressId(address.id)
                    }
                    className="mt-1 accent-primary"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">
                        {address.recipientName}
                      </span>

                      {address.isDefault && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          Utama
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-sm text-muted-foreground">
                      {address.phone}
                    </p>

                    <p className="mt-2 text-sm leading-relaxed">
                      {address.addressDetail}, {address.village},{" "}
                      {address.district}, {address.city},{" "}
                      {address.province}, {address.postalCode}
                    </p>
                  </div>
                </label>
              ))}

              <a
                href="/account/addresses"
                className="inline-block text-sm font-medium underline underline-offset-4"
              >
                Kelola alamat
              </a>
            </div>
          )}
        </section>

        {/* Pilihan Pengiriman */}
        <section className="rounded-xl border bg-card p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <Truck className="size-5 text-muted-foreground" />

            <div>
              <h2 className="font-semibold">Pilihan Pengiriman</h2>
              <p className="text-sm text-muted-foreground">
                Pilih layanan pengiriman pesananmu.
              </p>
            </div>
          </div>

          {shippingOptions.length === 0 ? (
            <div className="rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">
              Belum ada layanan pengiriman yang tersedia.
            </div>
          ) : (
            <div className="space-y-3">
              {shippingOptions.map((option) => (
                <label
                  key={option.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${
                    selectedShippingId === option.id
                      ? "border-primary bg-muted/50"
                      : "hover:bg-muted/30"
                  }`}
                >
                  <input
                    type="radio"
                    name="shipping"
                    value={option.id}
                    checked={selectedShippingId === option.id}
                    onChange={() =>
                      setSelectedShippingId(option.id)
                    }
                    className="mt-1 accent-primary"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {option.courierName} - {option.serviceName}
                    </p>

                    {option.estimatedDelivery && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        Estimasi {option.estimatedDelivery}
                      </p>
                    )}
                  </div>

                  <span className="shrink-0 text-sm font-medium">
                    {formatRupiah(option.shippingCost)}
                  </span>
                </label>
              ))}
            </div>
          )}
        </section>

        {/* Daftar Produk */}
        <section className="rounded-xl border bg-card p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <Package className="size-5 text-muted-foreground" />

            <div>
              <h2 className="font-semibold">Produk yang Dipesan</h2>
              <p className="text-sm text-muted-foreground">
                {items.length} produk dalam pesanan.
              </p>
            </div>
          </div>

          <div className="divide-y">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex gap-4 py-4 first:pt-0 last:pb-0"
              >
                <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {item.product.imageUrl ? (
                    <Image
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center">
                      <ShoppingBag className="size-6 text-muted-foreground" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-medium">
                    {item.product.name}
                  </p>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {item.color} / {item.size} · {item.quantity} pcs
                  </p>

                  <p className="mt-2 text-sm font-semibold">
                    {formatRupiah(item.price * item.quantity)}
                  </p>

                  {!item.isAvailable ||
                  item.quantity > item.stockQuantity ? (
                    <p className="mt-1 text-xs text-destructive">
                      Stok atau ketersediaan produk perlu diperiksa.
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Ringkasan Pembayaran */}
      <aside className="h-fit rounded-xl border bg-card p-5 sm:p-6 lg:sticky lg:top-24">
        <h2 className="text-lg font-semibold">
          Ringkasan Pembayaran
        </h2>

        <div className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">
              Subtotal produk
            </span>

            <span className="font-medium">
              {formatRupiah(subtotal)}
            </span>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">
              Ongkos kirim
            </span>

            <span className="font-medium">
              {formatRupiah(shippingCost)}
            </span>
          </div>
        </div>

        <div className="my-5 border-t" />

        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold">
            Total Pembayaran
          </span>

          <span className="text-lg font-bold">
            {formatRupiah(grandTotal)}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCheckout}
          disabled={!canCheckout || isPending}
          className="mt-6 w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending
            ? "Memproses Pesanan..."
            : "Lanjutkan Checkout"}
        </button>

        <p className="mt-3 text-center text-xs text-muted-foreground">
          Pastikan alamat dan pilihan pengiriman sudah benar.
        </p>

        {!selectedAddress && addresses.length > 0 && (
          <p className="mt-2 text-center text-xs text-destructive">
            Pilih alamat pengiriman terlebih dahulu.
          </p>
        )}

        {hasUnavailableItems && (
          <p className="mt-2 text-center text-xs text-destructive">
            Ada produk yang stoknya tidak mencukupi atau tidak tersedia.
          </p>
        )}
      </aside>
    </div>
  );
}
