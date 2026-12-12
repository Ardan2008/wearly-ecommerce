"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  updateAdminAction,
  type UpdateAdminState,
} from "../../actions";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

type EditAdminFormProps = {
  admin: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  };
};

const initialState: UpdateAdminState = {
  success: false,
  message: "",
};

export function EditAdminForm({ admin }: EditAdminFormProps) {
  const [state, formAction, pending] = useActionState(
    updateAdminAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="id" value={admin.id} />

      <Card>
        <CardContent className="space-y-5 p-5">
          <div className="space-y-2">
            <Label htmlFor="name">Nama Lengkap</Label>
            <Input
              id="name"
              name="name"
              type="text"
              defaultValue={admin.name}
              required
              maxLength={100}
              placeholder="Masukkan nama Admin"
              aria-invalid={!!state.fieldErrors?.name?.length}
            />

            {state.fieldErrors?.name?.map((error, index) => (
              <p key={`${error}-${index}`} className="text-sm text-destructive">
                {error}
              </p>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={admin.email}
              required
              maxLength={150}
              placeholder="admin@wearly.com"
              aria-invalid={!!state.fieldErrors?.email?.length}
            />

            {state.fieldErrors?.email?.map((error, index) => (
              <p key={`${error}-${index}`} className="text-sm text-destructive">
                {error}
              </p>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">
              Nomor Telepon
              <span className="ml-1 font-normal text-muted-foreground">
                (Opsional)
              </span>
            </Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              defaultValue={admin.phone ?? ""}
              maxLength={20}
              placeholder="08xxxxxxxxxx"
              aria-invalid={!!state.fieldErrors?.phone?.length}
            />

            {state.fieldErrors?.phone?.map((error, index) => (
              <p key={`${error}-${index}`} className="text-sm text-destructive">
                {error}
              </p>
            ))}
          </div>
        </CardContent>
      </Card>

      {state.message && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {state.message}
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          nativeButton={false}
          render={<Link href={`/owner/admins/${admin.id}`} />}
        >
          Batal
        </Button>

        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan Perubahan"}
        </Button>
      </div>
    </form>
  );
}
