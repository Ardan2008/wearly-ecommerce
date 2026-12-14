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

import { ShippingOptionCreateForm } from "./shipping-option-create-form";

type ShippingOptionCreatePageProps = {
  basePath: string;
};

export function ShippingOptionCreatePage({
  basePath,
}: ShippingOptionCreatePageProps) {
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
          Kembali ke daftar Pengiriman
        </Button>

        <h1 className="text-2xl font-semibold tracking-tight">
          Tambah Layanan Pengiriman
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Tambahkan kurir dan layanan pengiriman baru untuk WEARLY.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informasi Pengiriman</CardTitle>
          <CardDescription>
            Masukkan informasi kurir, layanan, biaya, dan estimasi pengiriman.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <ShippingOptionCreateForm />
        </CardContent>
      </Card>
    </div>
  );
}
