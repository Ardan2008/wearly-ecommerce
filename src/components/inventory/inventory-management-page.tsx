import { prisma } from "@/lib/prisma";
import { Boxes, AlertTriangle, PackageX, Package } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
} from "@/components/ui/card";

import { InventoryList } from "./inventory-list";
import {
  InventoryHistory,
  type InventoryHistoryItem,
} from "./inventory-history";

const LOW_STOCK_THRESHOLD = 5;

export async function InventoryManagementPage() {
  const [variants, movements] = await Promise.all([
    prisma.productVariant.findMany({
      orderBy: [
        {
          product: {
            name: "asc",
          },
        },
        {
          sku: "asc",
        },
      ],
      include: {
        product: {
          select: {
            name: true,
          },
        },
        size: {
          select: {
            name: true,
          },
        },
        color: {
          select: {
            name: true,
            hexCode: true,
          },
        },
      },
    }),

    prisma.inventoryMovement.findMany({
      take: 100,
      orderBy: [
        {
          createdAt: "desc",
        },
        {
          id: "desc",
        },
      ],
      include: {
        variant: {
          select: {
            sku: true,
            product: {
              select: {
                name: true,
              },
            },
            size: {
              select: {
                name: true,
              },
            },
            color: {
              select: {
                name: true,
                hexCode: true,
              },
            },
          },
        },
        creator: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
  ]);

  const inventoryItems = variants.map((variant) => ({
    id: variant.id.toString(),
    productName: variant.product.name,
    sku: variant.sku,
    size: variant.size.name,
    color: variant.color.name,
    colorHex: variant.color.hexCode,
    stockQuantity: variant.stockQuantity,
    isActive: variant.isActive,
  }));

  const historyItems: InventoryHistoryItem[] = movements.map(
    (movement) => ({
      id: movement.id.toString(),
      productName: movement.variant.product.name,
      sku: movement.variant.sku,
      size: movement.variant.size.name,
      color: movement.variant.color.name,
      colorHex: movement.variant.color.hexCode,
      movementType: movement.movementType,
      quantity: movement.quantity,
      stockBefore: movement.stockBefore,
      stockAfter: movement.stockAfter,
      referenceType: movement.referenceType,
      notes: movement.notes,
      actor:
        movement.creator?.name ??
        movement.creator?.email ??
        "Sistem",
      createdAt: movement.createdAt.toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Jakarta",
      }),
    }),
  );

  const totalStock = inventoryItems.reduce(
    (total, item) => total + item.stockQuantity,
    0,
  );

  const totalVariants = inventoryItems.length;

  const lowStockCount = inventoryItems.filter(
    (item) =>
      item.stockQuantity > 0 &&
      item.stockQuantity <= LOW_STOCK_THRESHOLD,
  ).length;

  const outOfStockCount = inventoryItems.filter(
    (item) => item.stockQuantity === 0,
  ).length;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Manajemen Inventory
        </h1>

        <p className="text-sm text-muted-foreground">
          Pantau jumlah stok dan kondisi persediaan seluruh varian produk WEARLY.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Total Stok"
          value={totalStock}
          description="Seluruh unit persediaan"
          icon={<Boxes className="size-4 text-muted-foreground" />}
        />

        <StatCard
          label="Total Varian"
          value={totalVariants}
          description="Varian produk terdaftar"
          icon={<Package className="size-4 text-muted-foreground" />}
        />

        <StatCard
          label="Stok Menipis"
          value={lowStockCount}
          description={`Stok 1Ã¢â‚¬â€œ${LOW_STOCK_THRESHOLD} unit`}
          icon={<AlertTriangle className="size-4 text-amber-600" />}
        />

        <StatCard
          label="Stok Habis"
          value={outOfStockCount}
          description="Varian tanpa persediaan"
          icon={<PackageX className="size-4 text-destructive" />}
        />
      </div>

      <InventoryList items={inventoryItems} />

      <InventoryHistory items={historyItems} />
    </div>
  );
}

function StatCard({
  label,
  value,
  description,
  icon,
}: {
  label: string;
  value: number;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <CardDescription>{label}</CardDescription>
          {icon}
        </div>

        <div>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">
            {value.toLocaleString("id-ID")}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            {description}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
