import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { CategoryEditForm } from "./category-edit-form";

type CategoryEditPageProps = {
  basePath: string;
  categoryId: string;
  categoryName: string;
};

export function CategoryEditPage({
  basePath,
  categoryId,
  categoryName,
}: CategoryEditPageProps) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <Button
          nativeButton={false}
          render={<Link href={basePath} />}
          variant="ghost"
          size="sm"
          className="-ml-2 mb-4 text-muted-foreground"
        >
          <ChevronLeft className="size-4" />
          Kembali ke daftar Kategori
        </Button>

        <h1 className="text-2xl font-semibold tracking-tight">
          Edit Kategori
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Perbarui nama kategori produk WEARLY.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informasi Kategori</CardTitle>
          <CardDescription>
            Ubah nama kategori sesuai kebutuhan.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <CategoryEditForm
            categoryId={categoryId}
            categoryName={categoryName}
          />
        </CardContent>
      </Card>
    </div>
  );
}
