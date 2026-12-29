"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  QrCode,
  Wallet,
  Building2,
  LoaderCircle,
  CheckCircle2,
  Info,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import {
  selectPaymentMethodAction,
  simulatePaymentAction,
  cancelOrderAction,
} from "./payment-actions";

type PaymentProofUploadProps = {
  orderId: string;
  initialPaymentMethod?: string;
};

const PAYMENT_METHODS = [
  {
    value: "QRIS_SIMULATION",
    label: "QRIS (Simulasi)",
    description: "Pembayaran QRIS untuk demonstrasi.",
    icon: QrCode,
  },
  {
    value: "BANK_TRANSFER_SIMULATION",
    label: "Transfer Bank (Simulasi)",
    description: "Pembayaran transfer bank untuk demonstrasi.",
    icon: Building2,
  },
  {
    value: "E_WALLET_SIMULATION",
    label: "E-Wallet (Simulasi)",
    description: "Pembayaran dompet digital untuk demonstrasi.",
    icon: Wallet,
  },
] as const;

type PaymentMethod = (typeof PAYMENT_METHODS)[number]["value"];

function normalizePaymentMethod(value?: string): PaymentMethod {
  if (
    value === "QRIS_SIMULATION" ||
    value === "BANK_TRANSFER_SIMULATION" ||
    value === "E_WALLET_SIMULATION"
  ) {
    return value;
  }

  return "BANK_TRANSFER_SIMULATION";
}

export function PaymentProofUpload({
  orderId,
  initialPaymentMethod,
}: PaymentProofUploadProps) {
  const router = useRouter();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(() =>
    normalizePaymentMethod(initialPaymentMethod),
  );

  const [isPending, startTransition] = useTransition();
  const [isSelectingMethod, startSelectMethodTransition] = useTransition();

  function handleSelectMethod(method: PaymentMethod) {
    if (isPending || isSelectingMethod || method === paymentMethod) {
      return;
    }

    const previousMethod = paymentMethod;
    setPaymentMethod(method);

    startSelectMethodTransition(async () => {
      try {
        const result = await selectPaymentMethodAction({
          orderId,
          paymentMethod: method,
        });

        if (!result.success) {
          setPaymentMethod(previousMethod);
          toast.error(result.message);
          return;
        }

        router.refresh();
      } catch {
        setPaymentMethod(previousMethod);
        toast.error("Terjadi kesalahan saat memilih metode pembayaran.");
      }
    });
  }

  function handlePayment() {
    startTransition(async () => {
      try {
        const result = await simulatePaymentAction({
          orderId,
          paymentMethod,
        });

        if (!result.success) {
          toast.error(result.message);
          return;
        }

        toast.success(result.message);
        router.refresh();
      } catch {
        toast.error("Terjadi kesalahan saat memproses pembayaran.");
      }
    });
  }

  function handleCancelOrder() {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin membatalkan pesanan ini? Stok akan dikembalikan dan pesanan tidak dapat diproses kembali.",
    );

    if (!confirmed) return;

    startTransition(async () => {
      try {
        const result = await cancelOrderAction(orderId);

        if (!result.success) {
          toast.error(result.message);
          router.refresh();
          return;
        }

        toast.success(result.message);
        router.refresh();
      } catch {
        toast.error("Terjadi kesalahan saat membatalkan pesanan.");
      }
    });
  }

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <div>
        <p className="text-sm font-semibold">
          Pembayaran Simulasi
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Pilih metode pembayaran untuk melanjutkan demonstrasi
          transaksi WEARLY.
        </p>
      </div>

      <div className="space-y-2">
        {PAYMENT_METHODS.map((method) => {
          const Icon = method.icon;
          const isSelected = paymentMethod === method.value;

          return (
            <button
              key={method.value}
              type="button"
              disabled={isPending || isSelectingMethod}
              onClick={() => handleSelectMethod(method.value)}
              className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-border hover:bg-muted/50"
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              <Icon className="size-5 shrink-0 text-muted-foreground" />

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">
                  {method.label}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {method.description}
                </span>
              </span>

              {isSelected && (
                <CheckCircle2 className="size-5 shrink-0 text-primary" />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex gap-2 rounded-md bg-muted/60 p-3">
        <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Ini merupakan simulasi pembayaran untuk demonstrasi.
          Tidak ada transaksi uang sungguhan dan tidak terhubung
          dengan bank, QRIS, maupun penyedia e-wallet.
        </p>
      </div>

      <button
        type="button"
        disabled={isPending || isSelectingMethod}
        onClick={handlePayment}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? (
          <>
            <LoaderCircle className="size-4 animate-spin" />
            Memproses Pembayaran...
          </>
        ) : (
          <>
            <CheckCircle2 className="size-4" />
            Simulasikan Pembayaran Berhasil
          </>
        )}
      </button>

      <div className="border-t pt-4">
        <button
          type="button"
          disabled={isPending || isSelectingMethod}
          onClick={handleCancelOrder}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-destructive/30 px-4 py-2.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/5 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? (
            <>
              <LoaderCircle className="size-4 animate-spin" />
              Memproses...
            </>
          ) : (
            <>
              <XCircle className="size-4" />
              Batalkan Pesanan
            </>
          )}
        </button>

        <p className="mt-2 text-center text-xs text-muted-foreground">
          Pembatalan hanya tersedia sebelum batas pembayaran berakhir.
        </p>
      </div>
    </div>
  );
}
