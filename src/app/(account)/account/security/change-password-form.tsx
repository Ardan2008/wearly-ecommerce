"use client";

import { useState, useTransition, type FormEvent } from "react";
import { signOut } from "next-auth/react";
import { Eye, EyeOff, LoaderCircle, Save } from "lucide-react";
import { toast } from "sonner";

import { changeCustomerPasswordAction } from "./actions";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type PasswordField = "currentPassword" | "newPassword" | "confirmPassword";

const fields: {
  name: PasswordField;
  label: string;
  placeholder: string;
  autoComplete: string;
}[] = [
  {
    name: "currentPassword",
    label: "Password Saat Ini",
    placeholder: "Masukkan password saat ini",
    autoComplete: "current-password",
  },
  {
    name: "newPassword",
    label: "Password Baru",
    placeholder: "Minimal 8 karakter",
    autoComplete: "new-password",
  },
  {
    name: "confirmPassword",
    label: "Konfirmasi Password Baru",
    placeholder: "Masukkan ulang password baru",
    autoComplete: "new-password",
  },
];

export function ChangePasswordForm() {
  const [isPending, startTransition] = useTransition();

  const [showPassword, setShowPassword] = useState<
    Record<PasswordField, boolean>
  >({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  function togglePassword(field: PasswordField) {
    setShowPassword((previous) => ({
      ...previous,
      [field]: !previous[field],
    }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) return;

    const form = event.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      try {
        const result = await changeCustomerPasswordAction(formData);

        if (!result.success) {
          toast.error(result.message);
          return;
        }

        form.reset();

        toast.success(
          "Password berhasil diperbarui. Silakan login kembali.",
        );

        await signOut({
          redirectTo: "/login",
        });
      } catch {
        toast.error(
          "Terjadi kesalahan saat memperbarui password.",
        );
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {fields.map((field) => (
        <div key={field.name} className="space-y-2">
          <Label htmlFor={field.name}>{field.label}</Label>

          <div className="relative">
            <Input
              id={field.name}
              name={field.name}
              type={showPassword[field.name] ? "text" : "password"}
              placeholder={field.placeholder}
              autoComplete={field.autoComplete}
              minLength={field.name === "newPassword" ? 8 : undefined}
              maxLength={field.name === "newPassword" ? 128 : undefined}
              required
              disabled={isPending}
              className="pr-11"
            />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-0 top-0"
              aria-label={
                showPassword[field.name]
                  ? "Sembunyikan password"
                  : "Tampilkan password"
              }
              onClick={() => togglePassword(field.name)}
              disabled={isPending}
            >
              {showPassword[field.name] ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </Button>
          </div>
        </div>
      ))}

      <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
        Gunakan password baru minimal 8 karakter dan jangan gunakan password
        yang sama dengan password saat ini.
      </div>

      <div className="flex justify-end border-t pt-5">
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          {isPending ? "Menyimpan..." : "Perbarui Password"}
        </Button>
      </div>
    </form>
  );
}
