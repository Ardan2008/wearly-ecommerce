export type CustomerVoucher = {
  code: string;
  name: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  minimumPurchase: number;
  maximumDiscount: number | null;
  usageLimit: number | null;
  usageLimitPerUser: number | null;
  startsAtLabel: string;
  expiresAtLabel: string;
  canApply: boolean;
  limitation: "MINIMUM_PURCHASE" | "USER_LIMIT_REACHED" | null;
};
