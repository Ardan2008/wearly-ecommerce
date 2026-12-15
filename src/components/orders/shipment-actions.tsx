"use client";

import { useState, useTransition } from "react";
import {
  CheckCircle2,
  Loader2,
  PackageCheck,
  Truck,
} from "lucide-react";

import {
  markShipmentDeliveredAction,
  markShipmentInTransitAction,
  startShipmentAction,
} from "./order-actions";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type ShipmentActionsProps = {
  orderId: string;
  orderStatus: string;
  paymentStatus: string | undefined;
  shipmentStatus: string;
  trackingNumber: string | null;
};

type ConfirmationAction = "transit" | "delivered" | null;

export function ShipmentActions({
  orderId,
  orderStatus,
  paymentStatus,
  shipmentStatus,
  trackingNumber,
}: ShipmentActionsProps) {
  const [isPending, startTransition] = useTransition();

  const [isShipmentDialogOpen, setIsShipmentDialogOpen] =
    useState(false);

  const [confirmationAction, setConfirmationAction] =
    useState<ConfirmationAction>(null);

  const [trackingNumberInput, setTrackingNumberInput] =
    useState("");

  const [feedback, setFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const canStartShipment =
    orderStatus === "PROCESSING" &&
    paymentStatus === "PAID" &&
    shipmentStatus === "PENDING" &&
    trackingNumber === null;

  const canMarkInTransit =
    orderStatus === "SHIPPED" &&
    shipmentStatus === "SHIPPED";

  const canMarkDelivered =
    orderStatus === "SHIPPED" &&
    (shipmentStatus === "SHIPPED" ||
      shipmentStatus === "IN_TRANSIT");

  function handleStartShipment(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setFeedback(null);

    startTransition(async () => {
      const result = await startShipmentAction(
        orderId,
        trackingNumberInput,
      );

      setFeedback(result);

      if (result.success) {
        setIsShipmentDialogOpen(false);
        setTrackingNumberInput("");
      }
    });
  }

  function handleConfirmAction() {
    if (!confirmationAction) return;

    setFeedback(null);

    startTransition(async () => {
      const result =
        confirmationAction === "transit"
          ? await markShipmentInTransitAction(orderId)
          : await markShipmentDeliveredAction(orderId);

      setFeedback(result);

      if (result.success) {
        setConfirmationAction(null);
      }
    });
  }

  const confirmationTitle =
    confirmationAction === "transit"
      ? "Mark Shipment as In Transit?"
      : "Mark Order as Delivered?";

  const confirmationDescription =
    confirmationAction === "transit"
      ? "Confirm that this package has entered the delivery process."
      : "Confirm that this package has been successfully delivered to the customer.";

  return (
    <div className="space-y-3">
      {canStartShipment && (
        <Button
          type="button"
          onClick={() => {
            setFeedback(null);
            setIsShipmentDialogOpen(true);
          }}
          disabled={isPending}
        >
          <Truck className="size-4" />
          Start Shipment
        </Button>
      )}

      {canMarkInTransit && (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setFeedback(null);
            setConfirmationAction("transit");
          }}
          disabled={isPending}
        >
          <Truck className="size-4" />
          Mark In Transit
        </Button>
      )}

      {canMarkDelivered && (
        <Button
          type="button"
          onClick={() => {
            setFeedback(null);
            setConfirmationAction("delivered");
          }}
          disabled={isPending}
        >
          <PackageCheck className="size-4" />
          Mark Delivered
        </Button>
      )}

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
            feedback.success
              ? "border-green-600/20 bg-green-600/5 text-green-700 dark:text-green-400"
              : "border-destructive/30 bg-destructive/5 text-destructive"
          }`}
        >
          {feedback.success && (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          )}
          <p>{feedback.message}</p>
        </div>
      )}

      <Dialog
        open={isShipmentDialogOpen}
        onOpenChange={setIsShipmentDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start Shipment</DialogTitle>
            <DialogDescription>
              Enter the tracking number to start shipping this order.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleStartShipment}>
            <div className="space-y-2">
              <Label htmlFor="tracking-number">
                Tracking Number
              </Label>

              <Input
                id="tracking-number"
                name="trackingNumber"
                placeholder="Enter tracking number"
                value={trackingNumberInput}
                onChange={(event) =>
                  setTrackingNumberInput(event.target.value)
                }
                maxLength={100}
                required
                disabled={isPending}
              />

              <p className="text-xs text-muted-foreground">
                Maximum 100 characters.
              </p>
            </div>

            <DialogFooter className="mt-5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsShipmentDialogOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={isPending}>
                {isPending && (
                  <Loader2 className="size-4 animate-spin" />
                )}
                Confirm Shipment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={confirmationAction !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) {
            setConfirmationAction(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmationTitle}
            </AlertDialogTitle>

            <AlertDialogDescription>
              {confirmationDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={handleConfirmAction}
              disabled={isPending}
            >
              {isPending && (
                <Loader2 className="size-4 animate-spin" />
              )}
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
