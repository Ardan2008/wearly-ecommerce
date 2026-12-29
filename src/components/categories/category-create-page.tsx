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

import { CategoryCreateForm } from "./category-create-form";

type CategoryCreatePageProps = {
  basePath: string;
};

export function CategoryCreatePage({
  basePath,
}: CategoryCreatePageProps) {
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
          Tambah Kategori
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Tambahkan kategori baru untuk mengelompokkan produk WEARLY.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informasi Kategori</CardTitle>
          <CardDescription>
            Masukkan nama kategori yang ingin ditambahkan.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <CategoryCreateForm />
        </CardContent>
      </Card>
    </div>
  );
}
