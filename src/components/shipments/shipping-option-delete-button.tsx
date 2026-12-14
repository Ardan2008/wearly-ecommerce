"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";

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

import { deleteShippingOptionAction } from "./shipping-option-actions";

type ShippingOptionDeleteButtonProps = {
  shippingOptionId: string;
  shippingOptionName: string;
};

export function ShippingOptionDeleteButton({
  shippingOptionId,
  shippingOptionName,
}: ShippingOptionDeleteButtonProps) {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);

  function handleDelete() {
    startTransition(async () => {
      try {
        const result = await deleteShippingOptionAction(shippingOptionId);

        if (!result.success) {
          toast.error(result.error ?? "Gagal menghapus layanan pengiriman.");
          return;
        }

        setIsOpen(false);
        toast.success("Layanan pengiriman berhasil dihapus.");
        router.refresh();
      } catch {
        toast.error("Terjadi kesalahan saat menghapus layanan pengiriman.");
      }
    });
  }

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!isPending) {
          setIsOpen(open);
        }
      }}
    >
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            title="Hapus layanan pengiriman"
            aria-label={`Hapus ${shippingOptionName}`}
            className="size-8 text-destructive hover:border-destructive hover:bg-destructive hover:text-white"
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

          <AlertDialogTitle>Hapus Layanan Pengiriman?</AlertDialogTitle>

          <AlertDialogDescription>
            Apakah kamu yakin ingin menghapus layanan pengiriman{" "}
            <span className="font-medium text-foreground">
              {shippingOptionName}
            </span>
            ? Tindakan ini tidak dapat dibatalkan. Data pengiriman pada pesanan
            sebelumnya tetap tersimpan.
          </AlertDialogDescription>
        </AlertDialogHeader>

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
            {isPending ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Menghapus...
              </>
            ) : (
              <>
                <Trash2 className="mr-2 size-4" />
                Ya, Hapus
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
