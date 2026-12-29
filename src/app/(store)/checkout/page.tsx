import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { getAvailableVouchers } from "@/lib/customer-vouchers";
import { CheckoutForm } from "@/components/checkout/checkout-form";

export default async function CheckoutPage() {
  const session = await requireRole("CUSTOMER");

  const customerId = session.user.id;

  if (!customerId || !/^[1-9]\d*$/.test(customerId)) {
    redirect("/login");
  }

  const userId = BigInt(customerId);

  const [addresses, shippingOptions, cart] = await Promise.all([
    prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    }),

    prisma.shippingOption.findMany({
      where: { isActive: true },
      orderBy: [{ courierName: "asc" }, { serviceName: "asc" }],
    }),

    prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          orderBy: { createdAt: "desc" },
          include: {
            variant: {
              include: {
                size: true,
                color: true,
                product: {
                  include: {
                    category: true,
                    images: {
                      orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
                    },
                  },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  if (!cart || cart.items.length === 0) {
    redirect("/cart");
  }

  const checkoutItems = cart.items.map((item) => {
    const variant = item.variant;
    const product = variant.product;

    const isAvailable =
      variant.isActive &&
      variant.stockQuantity >= item.quantity &&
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
  });

  const checkoutAddresses = addresses.map((address) => ({
    id: address.id.toString(),
    recipientName: address.recipientName,
    phone: address.phone,
    province: address.province,
    city: address.city,
    district: address.district,
    village: address.village,
    postalCode: address.postalCode,
    addressDetail: address.addressDetail,
    isDefault: address.isDefault,
  }));

  const checkoutShippingOptions = shippingOptions.map((option) => ({
    id: option.id.toString(),
    courierName: option.courierName,
    serviceName: option.serviceName,
    shippingCost: Number(option.shippingCost),
    estimatedDelivery: option.estimatedDelivery,
  }));

  const subtotal = checkoutItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  const availableVouchers = await getAvailableVouchers({
    customerId: userId,
    subtotal,
  });

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-10 sm:py-12">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Checkout</h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Periksa alamat pengiriman dan pesananmu sebelum melanjutkan.
        </p>
      </div>

      <CheckoutForm
        addresses={checkoutAddresses}
        shippingOptions={checkoutShippingOptions}
        items={checkoutItems}
        availableVouchers={availableVouchers}
      />
    </main>
  );
}
