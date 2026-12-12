"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

import {
  updateCategoryAction,
  type CategoryFormState,
} from "./category-actions";

const initialState: CategoryFormState = {};

type CategoryEditFormProps = {
  categoryId: string;
  categoryName: string;
};

export function CategoryEditForm({
  categoryId,
  categoryName,
}: CategoryEditFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateCategoryAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="id" value={categoryId} />

      {state.error && (
        <Card className="border-destructive/30 bg-destructive/5 py-0">
          <CardContent className="p-4">
            <p className="text-sm font-medium text-destructive">
              {state.error}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        <Label htmlFor="name">
          Nama Kategori <span className="text-destructive">*</span>
        </Label>

        <Input
          id="name"
          name="name"
          type="text"
          defaultValue={categoryName}
          placeholder="Contoh: T-Shirts"
          maxLength={100}
          required
          autoComplete="off"
        />

        <p className="text-xs text-muted-foreground">
          Periksa kembali nama kategori sebelum menyimpan perubahan.
        </p>
      </div>

      <div className="flex justify-end border-t pt-5">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Menyimpan..." : "Simpan Perubahan"}
        </Button>
      </div>
    </form>
  );
}
