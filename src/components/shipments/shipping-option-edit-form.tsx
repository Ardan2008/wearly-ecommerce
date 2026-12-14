"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

import {
  updateShippingOptionAction,
  type ShippingOptionFormState,
} from "./shipping-option-actions";

const initialState: ShippingOptionFormState = {};

function formatRupiah(value: string | number) {
  const numericValue = String(value).replace(/\D/g, "");

  if (!numericValue) return "";

  return new Intl.NumberFormat("id-ID").format(
    Number(numericValue),
  );
}

type ShippingOptionEditFormProps = {
  shippingOptionId: string;
  courierName: string;
  serviceName: string;
  shippingCost: string;
  estimatedDelivery: string | null;
};

export function ShippingOptionEditForm({
  shippingOptionId,
  courierName,
  serviceName,
  shippingCost: initialShippingCost,
  estimatedDelivery,
}: ShippingOptionEditFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateShippingOptionAction,
    initialState,
  );

  const [shippingCost, setShippingCost] = useState(
    initialShippingCost.replace(/\.\d+$/, "").replace(/\D/g, ""),
  );

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="id" value={shippingOptionId} />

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
        <Label htmlFor="courierName">
          Nama Kurir <span className="text-destructive">*</span>
        </Label>

        <Input
          id="courierName"
          name="courierName"
          type="text"
          defaultValue={courierName}
          placeholder="Contoh: JNE"
          maxLength={100}
          required
          autoComplete="off"
        />

        <p className="text-xs text-muted-foreground">
          Masukkan nama perusahaan kurir pengiriman.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="serviceName">
          Nama Layanan <span className="text-destructive">*</span>
        </Label>

        <Input
          id="serviceName"
          name="serviceName"
          type="text"
          defaultValue={serviceName}
          placeholder="Contoh: REG"
          maxLength={100}
          required
          autoComplete="off"
        />

        <p className="text-xs text-muted-foreground">
          Masukkan jenis layanan dari kurir tersebut.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="shippingCost">
          Biaya Pengiriman (Rp){" "}
          <span className="text-destructive">*</span>
        </Label>

        <div className="flex overflow-hidden rounded-lg border border-input focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
          <span className="flex items-center border-r bg-muted px-3 text-sm text-muted-foreground">
            Rp
          </span>

          <Input
            id="shippingCost"
            type="text"
            inputMode="numeric"
            value={formatRupiah(shippingCost)}
            onChange={(event) => {
              setShippingCost(event.target.value.replace(/\D/g, ""));
            }}
            placeholder="15.000"
            className="rounded-none border-0 shadow-none focus-visible:ring-0"
            required
          />
        </div>

        <input
          type="hidden"
          name="shippingCost"
          value={shippingCost}
        />

        <p className="text-xs text-muted-foreground">
          Masukkan biaya pengiriman dalam rupiah.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="estimatedDelivery">
          Estimasi Pengiriman
        </Label>

        <Input
          id="estimatedDelivery"
          name="estimatedDelivery"
          type="text"
          defaultValue={estimatedDelivery ?? ""}
          placeholder="Contoh: 2–3 hari"
          maxLength={100}
          autoComplete="off"
        />

        <p className="text-xs text-muted-foreground">
          Boleh dikosongkan jika estimasi belum tersedia.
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
