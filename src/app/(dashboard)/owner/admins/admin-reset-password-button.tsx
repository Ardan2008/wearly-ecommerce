"use client";

import { useState, useTransition } from "react";
import { KeyRound, Copy, Check } from "lucide-react";
import { toast } from "sonner";

import { resetAdminPasswordAction } from "./actions";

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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type AdminResetPasswordButtonProps = {
  adminId: string;
  adminName: string;
  variant?: "icon" | "full";
};

export default function AdminResetPasswordButton({
  adminId,
  adminName,
  variant = "icon",
}: AdminResetPasswordButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [copied, setCopied] = useState(false);

  function handleReset() {
    startTransition(async () => {
      try {
        const result = await resetAdminPasswordAction(adminId);

        if (!result.success || !result.temporaryPassword) {
          toast.error(result.message || "Gagal mereset password Admin.");
          return;
        }

        setTemporaryPassword(result.temporaryPassword);
        setCopied(false);
        setIsConfirmOpen(false);
        toast.success("Password Admin berhasil direset.");
      } catch {
        toast.error("Terjadi kesalahan saat mereset password Admin.");
      }
    });
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setCopied(true);
      toast.success("Password berhasil disalin.");
    } catch {
      toast.error("Gagal menyalin password. Silakan salin secara manual.");
    }
  }

  function handleClose() {
    setTemporaryPassword("");
    setCopied(false);
  }

  return (
    <>
      <AlertDialog
        open={isConfirmOpen}
        onOpenChange={(open) => {
          if (!isPending) {
            setIsConfirmOpen(open);
          }
        }}
      >
        <AlertDialogTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size={variant === "full" ? "default" : "icon"}
              disabled={isPending}
              title="Reset Password"
              aria-label={`Reset password ${adminName}`}
              className={variant === "icon" ? "size-9" : ""}
            />
          }
        >
          <KeyRound className="size-4" />
          {variant === "full" && "Reset Password"}
        </AlertDialogTrigger>

        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-muted">
              <KeyRound className="size-5 text-muted-foreground" />
            </div>

            <AlertDialogTitle>Reset Password Admin?</AlertDialogTitle>

            <AlertDialogDescription>
              Apakah kamu yakin ingin mereset password Admin{" "}
              <span className="font-medium text-foreground">
                {adminName}
              </span>
              ? Password lama tidak akan bisa digunakan lagi dan sistem akan
              membuat password sementara yang baru.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>
              Batal
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleReset();
              }}
              disabled={isPending}
            >
              {isPending ? "Memproses..." : "Ya, Reset Password"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={!!temporaryPassword}
        onOpenChange={(open) => {
          if (!open) {
            handleClose();
          }
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-muted">
              <KeyRound className="size-5 text-muted-foreground" />
            </div>

            <DialogTitle>Password Berhasil Direset</DialogTitle>

            <DialogDescription>
              Password sementara untuk {adminName}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-lg border bg-muted/50 p-4">
              <p className="break-all font-mono text-sm text-foreground">
                {temporaryPassword}
              </p>
            </div>

            <Button
              type="button"
              onClick={handleCopy}
              className="w-full"
            >
              {copied ? (
                <Check className="size-4" />
              ) : (
                <Copy className="size-4" />
              )}
              {copied ? "Berhasil Disalin" : "Salin Password"}
            </Button>

            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
              <p className="text-sm leading-relaxed text-amber-700 dark:text-amber-400">
                Simpan dan berikan password ini kepada Admin secara aman.
                Password sementara hanya ditampilkan sekali. Admin wajib
                menggantinya setelah berhasil login.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleClose}
            >
              Tutup
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
