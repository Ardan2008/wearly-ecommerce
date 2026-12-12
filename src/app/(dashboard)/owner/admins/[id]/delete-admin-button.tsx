"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteAdminAction } from "../actions";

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
import { Button } from "@/components/ui/button";

type DeleteAdminButtonProps = {
  adminId: string;
  adminName: string;
};

export function DeleteAdminButton({
  adminId,
  adminName,
}: DeleteAdminButtonProps) {
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const router = useRouter();

  function handleDelete() {
    startTransition(async () => {
      try {
        const result = await deleteAdminAction(adminId);

        if (!result.success) {
          toast.error(result.message);
          return;
        }

        toast.success(result.message);
        setOpen(false);
        router.push("/owner/admins");
        router.refresh();
      } catch {
        toast.error("Terjadi kesalahan saat menghapus Admin.");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
          />
        }
      >
        <Trash2 className="size-4" />
        Hapus Admin
      </AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Hapus akun Admin?
          </AlertDialogTitle>

          <AlertDialogDescription>
            Apakah kamu yakin ingin menghapus akun Admin{" "}
            <span className="font-semibold text-foreground">
              {adminName}
            </span>
            ? Tindakan ini tidak dapat dibatalkan.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>
            Batal
          </AlertDialogCancel>

          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={(event) => {
              event.preventDefault();
              handleDelete();
            }}
          >
            {pending ? "Menghapus..." : "Ya, Hapus Admin"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
