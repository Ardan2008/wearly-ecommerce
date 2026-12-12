"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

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
      try {
        const result = await deleteProductAction(productId);

        if (!result.success) {
          setErrorMessage(result.message);
          return;
        }

        setIsOpen(false);
        router.push(basePath);
        router.refresh();
      } catch {
        setErrorMessage("Terjadi kesalahan saat menghapus produk.");
      }
    });
  }

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!isPending) {
          setIsOpen(open);

          if (open) {
            setErrorMessage("");
          }
        }
      }}
    >
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`Hapus ${productName}`}
            title="Hapus produk"
            className="size-9 text-neutral-600 hover:border-destructive hover:bg-destructive hover:text-white"
          />
        }
      >
        <Trash2 className="size-4" />
      </AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Trash2 className="size-5" />
          </div>

          <AlertDialogTitle>Hapus Produk?</AlertDialogTitle>

          <AlertDialogDescription>
            Apakah kamu yakin ingin menghapus produk{" "}
            <span className="font-medium text-foreground">
              {productName}
            </span>
            ? Tindakan ini tidak dapat dibatalkan.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          >
            {errorMessage}
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            Batal
          </AlertDialogCancel>

          <AlertDialogAction
            onClick={(event) => {
              event.preventDefault();
              handleDelete();
            }}
            disabled={isPending}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            <Trash2 className="mr-2 size-4" />
            {isPending ? "Menghapus..." : "Ya, Hapus"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
