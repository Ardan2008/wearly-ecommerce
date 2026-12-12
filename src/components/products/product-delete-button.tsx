"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { deleteProductAction } from "./product-actions";

type ProductDeleteButtonProps = {
  productId: string;
  productName: string;
  basePath: string;
};

export function ProductDeleteButton({
  productId,
  productName,
  basePath,
}: ProductDeleteButtonProps) {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  function handleDelete() {
    setErrorMessage("");

    startTransition(async () => {
      const result = await deleteProductAction(productId);

      if (!result.success) {
        setErrorMessage(result.message);
        return;
      }

      router.push(basePath);
      router.refresh();
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={`Hapus ${productName}`}
        title="Hapus produk"
        className="size-9 text-neutral-600 hover:border-destructive hover:bg-destructive hover:text-white"
        onClick={() => {
          setErrorMessage("");
          setIsOpen(true);
        }}
      >
        <Trash2 className="size-4" />
      </Button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isPending) {
              setIsOpen(false);
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-product-title"
            aria-describedby="delete-product-description"
            className="w-full max-w-md rounded-xl border bg-background p-6 shadow-xl"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Trash2 className="h-5 w-5" />
            </div>

            <h2 id="delete-product-title" className="text-lg font-semibold">
              Hapus Produk?
            </h2>

            <p
              id="delete-product-description"
              className="mt-2 text-sm leading-relaxed text-muted-foreground"
            >
              Apakah kamu yakin ingin menghapus produk{" "}
              <span className="font-medium text-foreground">{productName}</span>
              ? Tindakan ini tidak dapat dibatalkan.
            </p>

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              >
                {errorMessage}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => setIsOpen(false)}
              >
                Batal
              </Button>

              <Button
                type="button"
                variant="destructive"
                disabled={isPending}
                onClick={handleDelete}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {isPending ? "Menghapus..." : "Ya, Hapus"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
