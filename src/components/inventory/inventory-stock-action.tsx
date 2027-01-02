"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  RefreshCw,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { updateInventoryStockAction } from "./inventory-actions";

type MovementType = "IN" | "OUT" | "ADJUSTMENT";

type InventoryStockActionProps = {
  variantId: string;
  productName: string;
  sku: string;
  currentStock: number;
};

const movementOptions = [
  {
    value: "IN" as const,
    label: "Stock In",
    description: "Tambahkan persediaan produk.",
    icon: ArrowDownToLine,
    buttonVariant: "default" as const,
  },
  {
    value: "OUT" as const,
    label: "Stock Out",
    description: "Kurangi persediaan produk.",
    icon: ArrowUpFromLine,
    buttonVariant: "outline" as const,
  },
  {
    value: "ADJUSTMENT" as const,
    label: "Adjustment",
    description: "Sesuaikan jumlah stok aktual.",
    icon: RefreshCw,
    buttonVariant: "outline" as const,
  },
];

export function InventoryStockAction({
  variantId,
  productName,
  sku,
  currentStock,
}: InventoryStockActionProps) {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [movementType, setMovementType] = useState<MovementType | null>(null);
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");

  const selectedOption = movementOptions.find(
    (option) => option.value === movementType,
  );

  function openDialog(type: MovementType) {
    setMovementType(type);
    setQuantity(type === "ADJUSTMENT" ? String(currentStock) : "");
    setNotes("");
  }

  function closeDialog() {
    if (isPending) return;

    setMovementType(null);
    setQuantity("");
    setNotes("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!movementType) return;

    const parsedQuantity = Number(quantity);

    if (
      !Number.isSafeInteger(parsedQuantity) ||
      parsedQuantity < (movementType === "ADJUSTMENT" ? 0 : 1) ||
      parsedQuantity > 2_147_483_647
    ) {
      toast.error("Masukkan jumlah stok yang valid.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await updateInventoryStockAction({
          variantId,
          movementType,
          ...(movementType === "ADJUSTMENT"
            ? { targetStock: quantity }
            : { quantity }),
          notes,
        });

        if (!result.success) {
          toast.error(result.message);
          return;
        }

        toast.success(result.message);
        setMovementType(null);
        setQuantity("");
        setNotes("");
        router.refresh();
      } catch {
        toast.error("Terjadi kesalahan saat memperbarui stok.");
      }
    });
  }

  return (
    <>
      <div className="flex items-center gap-1.5">
        {movementOptions.map((option) => {
          const Icon = option.icon;

          return (
            <Button
              key={option.value}
              type="button"
              variant={option.buttonVariant}
              size="icon"
              className="size-8"
              title={option.label}
              aria-label={`${option.label} ${productName} (${sku})`}
              disabled={isPending}
              onClick={() => openDialog(option.value)}
            >
              <Icon className="size-4" />
            </Button>
          );
        })}
      </div>

      <Dialog
        open={movementType !== null}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedOption?.label ?? "Perubahan Stok"}</DialogTitle>

            <DialogDescription>
              {selectedOption?.description}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="font-medium">{productName}</p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {sku}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Stok saat ini:{" "}
                  <span className="font-semibold text-foreground">
                    {currentStock.toLocaleString("id-ID")} unit
                  </span>
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor={`inventory-quantity-${variantId}`}>
                  {movementType === "ADJUSTMENT"
                    ? "Jumlah Stok Akhir"
                    : "Jumlah Stok"}
                </Label>

                <Input
                  id={`inventory-quantity-${variantId}`}
                  type="number"
                  min={movementType === "ADJUSTMENT" ? 0 : 1}
                  max={2147483647}
                  step={1}
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  placeholder="Masukkan jumlah stok"
                  required
                  disabled={isPending}
                />

                {movementType === "ADJUSTMENT" && (
                  <p className="text-xs text-muted-foreground">
                    Masukkan jumlah stok aktual setelah pengecekan fisik.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor={`inventory-notes-${variantId}`}>
                  Catatan (Opsional)
                </Label>

                <Input
                  id={`inventory-notes-${variantId}`}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Tambahkan keterangan perubahan stok..."
                  maxLength={500}
                  disabled={isPending}
                />
              </div>
            </div>

            <DialogFooter className="mt-5">
              <Button
                type="button"
                variant="outline"
                onClick={closeDialog}
                disabled={isPending}
              >
                Batal
              </Button>

              <Button type="submit" disabled={isPending}>
                {isPending && (
                  <Loader2 className="size-4 animate-spin" />
                )}
                Simpan Perubahan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
