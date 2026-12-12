"use client";

import { useActionState } from "react";
import Link from "next/link";

import {
  createAdminAction,
  type CreateAdminState,
} from "./actions";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

const initialState: CreateAdminState = {
  success: false,
  message: "",
};

export default function CreateAdminForm() {
  const [state, formAction, isPending] = useActionState(
    createAdminAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-6">
      {state.message && (
        <div
          role="alert"
          className={`rounded-lg border px-4 py-3 text-sm ${
            state.success
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-destructive/30 bg-destructive/5 text-destructive"
          }`}
        >
          {state.message}
        </div>
      )}

      <Card>
        <CardContent className="space-y-5 p-5">
          <div className="space-y-2">
            <Label htmlFor="name">Nama lengkap</Label>
            <Input
              id="name"
              name="name"
              type="text"
              required
              maxLength={100}
              placeholder="Masukkan nama Admin"
              aria-invalid={!!state.fieldErrors?.name?.[0]}
            />

            {state.fieldErrors?.name?.[0] && (
              <p className="text-sm text-destructive">
                {state.fieldErrors.name[0]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              maxLength={150}
              placeholder="admin@wearly.com"
              aria-invalid={!!state.fieldErrors?.email?.[0]}
            />

            {state.fieldErrors?.email?.[0] && (
              <p className="text-sm text-destructive">
                {state.fieldErrors.email[0]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">
              Nomor telepon
              <span className="ml-1 font-normal text-muted-foreground">
                (Opsional)
              </span>
            </Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              maxLength={20}
              placeholder="08xxxxxxxxxx"
              aria-invalid={!!state.fieldErrors?.phone?.[0]}
            />

            {state.fieldErrors?.phone?.[0] && (
              <p className="text-sm text-destructive">
                {state.fieldErrors.phone[0]}
              </p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                minLength={12}
                maxLength={72}
                placeholder="Minimal 12 karakter"
                aria-invalid={!!state.fieldErrors?.password?.[0]}
              />

              {state.fieldErrors?.password?.[0] && (
                <p className="text-sm text-destructive">
                  {state.fieldErrors.password[0]}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">
                Konfirmasi password
              </Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                minLength={12}
                maxLength={72}
                placeholder="Ulangi password"
                aria-invalid={!!state.fieldErrors?.confirmPassword?.[0]}
              />

              {state.fieldErrors?.confirmPassword?.[0] && (
                <p className="text-sm text-destructive">
                  {state.fieldErrors.confirmPassword[0]}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          nativeButton={false}
          render={<Link href="/owner/admins" />}
        >
          Batal
        </Button>

        <Button type="submit" disabled={isPending}>
          {isPending ? "Menyimpan..." : "Simpan Admin"}
        </Button>
      </div>
    </form>
  );
}
