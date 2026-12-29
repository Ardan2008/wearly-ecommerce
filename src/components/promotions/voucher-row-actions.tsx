"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Power, Trash2 } from "lucide-react";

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

import {
  deleteVoucherAction,
  toggleVoucherStatusAction,
} from "./voucher-actions";

type VoucherRowActionsProps = {
  voucherId: string;
  voucherCode: string;
  isActive: boolean;
  canDelete: boolean;
};

export function VoucherRowActions({
  voucherId,
  voucherCode,
  isActive,
  canDelete,
}: VoucherRowActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  function handleToggleStatus() {
    startTransition(async () => {
      try {
        const result = await toggleVoucherStatusAction(voucherId);

        if (!result.success) {
          toast.error(result.error ?? "Failed to update voucher status.");
          return;
        }

        toast.success(
          result.isActive
            ? "Voucher activated successfully."
            : "Voucher deactivated successfully.",
        );

        router.refresh();
      } catch {
        toast.error("An error occurred while updating voucher status.");
      }
    });
  }

  function handleDelete() {
    startTransition(async () => {
      try {
        const result = await deleteVoucherAction(voucherId);

        if (!result.success) {
          toast.error(result.error ?? "Failed to delete voucher.");
          return;
        }

        toast.success("Voucher deleted successfully.");
        setOpen(false);
        router.refresh();
      } catch {
        toast.error("An error occurred while deleting the voucher.");
      }
    });
  }

  return (
    <div className="flex items-center justify-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        title={isActive ? "Deactivate Voucher" : "Activate Voucher"}
        aria-label={
          isActive
            ? `Deactivate ${voucherCode}`
            : `Activate ${voucherCode}`
        }
        disabled={isPending}
        onClick={handleToggleStatus}
      >
        <Power
          className={`size-4 ${
            isActive ? "text-emerald-600" : "text-muted-foreground"
          }`}
        />
      </Button>

      {canDelete && (
        <AlertDialog open={open} onOpenChange={setOpen}>
          <AlertDialogTrigger
            disabled={isPending}
            className="inline-flex size-8 items-center justify-center rounded-md text-destructive transition-colors hover:bg-destructive/10 disabled:pointer-events-none disabled:opacity-50"
            aria-label={`Delete ${voucherCode}`}
            title="Delete Voucher"
          >
            <Trash2 className="size-4" />
          </AlertDialogTrigger>

          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Delete This Voucher?
              </AlertDialogTitle>

              <AlertDialogDescription>
                Are you sure you want to delete voucher{" "}
                <strong>{voucherCode}</strong>? This action cannot be undone.
                Vouchers linked to orders or usage history cannot be deleted.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>
                Go Back
              </AlertDialogCancel>

              <AlertDialogAction
                onClick={(event) => {
                  event.preventDefault();
                  handleDelete();
                }}
                disabled={isPending}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                {isPending ? "Deleting..." : "Yes, Delete Voucher"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
