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

import { ShippingOptionEditForm } from "./shipping-option-edit-form";

type ShippingOptionEditPageProps = {
  basePath: string;
  shippingOptionId: string;
  courierName: string;
  serviceName: string;
  shippingCost: string;
  estimatedDelivery: string | null;
};

export function ShippingOptionEditPage({
  basePath,
  shippingOptionId,
  courierName,
  serviceName,
  shippingCost,
  estimatedDelivery,
}: ShippingOptionEditPageProps) {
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
          Edit Layanan Pengiriman
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Perbarui informasi layanan pengiriman WEARLY.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informasi Pengiriman</CardTitle>
          <CardDescription>
            Ubah informasi kurir, layanan, biaya, dan estimasi pengiriman.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <ShippingOptionEditForm
            shippingOptionId={shippingOptionId}
            courierName={courierName}
            serviceName={serviceName}
            shippingCost={shippingCost}
            estimatedDelivery={estimatedDelivery}
          />
        </CardContent>
      </Card>
    </div>
  );
}
