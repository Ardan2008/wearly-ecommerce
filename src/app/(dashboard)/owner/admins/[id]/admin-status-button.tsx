"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { toggleAdminStatusAction } from "../actions";

type AdminStatusButtonProps = {
  adminId: string;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
};

export function AdminStatusButton({
  adminId,
  status,
}: AdminStatusButtonProps) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const isActive = status === "ACTIVE";

  function handleToggle() {
    const action = isActive ? "menonaktifkan" : "mengaktifkan";

    const confirmed = window.confirm(
      `Apakah kamu yakin ingin ${action} akun Admin ini?`,
    );

    if (!confirmed) return;

    startTransition(async () => {
      try {
        const result = await toggleAdminStatusAction(adminId);

        if (!result.success) {
          toast.error(result.message || "Gagal mengubah status Admin.");
          return;
        }

        toast.success(result.message || "Status Admin berhasil diperbarui.");
        router.refresh();
      } catch {
        toast.error("Terjadi kesalahan saat mengubah status Admin.");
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
    <Button
      type="button"
      variant={isActive ? "outline" : "default"}
      onClick={handleToggle}
      disabled={pending}
      className={
        isActive
          ? "border-destructive/30 text-destructive hover:border-destructive hover:bg-destructive hover:text-white"
          : ""
      }
    >
      {pending
        ? "Memproses..."
        : isActive
          ? "Nonaktifkan Admin"
          : "Aktifkan Admin"}
    </Button>
  );
}
