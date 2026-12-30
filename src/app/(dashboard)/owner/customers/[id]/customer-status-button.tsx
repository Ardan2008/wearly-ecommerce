"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { toggleCustomerStatusAction } from "../actions";

type CustomerStatusButtonProps = {
  customerId: string;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
};

export function CustomerStatusButton({
  customerId,
  status,
}: CustomerStatusButtonProps) {
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const isActive = status === "ACTIVE";

  function handleConfirm() {
    startTransition(async () => {
      try {
        const result = await toggleCustomerStatusAction(customerId);

        if (!result.success) {
          toast.error(result.message || "Gagal mengubah status pelanggan.");
          return;
        }

        setOpen(false);
        toast.success(result.message || "Status pelanggan berhasil diperbarui.");
        router.refresh();
      } catch {
        toast.error("Terjadi kesalahan saat mengubah status pelanggan.");
      }
    });
  }

  if (status === "SUSPENDED") {
    return (
      <p className="text-sm text-muted-foreground">
        Akun ditangguhkan. Status tidak dapat diubah melalui tombol ini.
      </p>
    );
  }

  return (
    <>
      <Button
        type="button"
        variant={isActive ? "outline" : "default"}
        onClick={() => setOpen(true)}
        disabled={pending}
        className={
          isActive
            ? "border-destructive/30 text-destructive hover:border-destructive hover:bg-destructive hover:text-white"
            : ""
        }
      >
        {isActive ? "Nonaktifkan Pelanggan" : "Aktifkan Pelanggan"}
      </Button>

      <AlertDialog open={open} onOpenChange={pending ? undefined : setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia>
              <AlertTriangle
                className={isActive ? "text-destructive" : "text-primary"}
              />
            </AlertDialogMedia>

            <AlertDialogTitle>
              {isActive ? "Nonaktifkan Pelanggan?" : "Aktifkan Pelanggan?"}
            </AlertDialogTitle>

            <AlertDialogDescription>
              {isActive
                ? "Pelanggan ini tidak akan dapat menggunakan akunnya untuk berbelanja selama status akun nonaktif. Kamu dapat mengaktifkannya kembali nanti."
                : "Pelanggan ini akan dapat menggunakan akunnya kembali untuk berbelanja setelah status akun diaktifkan."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>
              Batal
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={handleConfirm}
              disabled={pending}
              className={
                isActive
                  ? "bg-destructive text-white hover:bg-destructive/90"
                  : ""
              }
            >
              {pending
                ? "Memproses..."
                : isActive
                  ? "Ya, Nonaktifkan"
                  : "Ya, Aktifkan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}