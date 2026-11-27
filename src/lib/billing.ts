import { z } from "zod";
import { addDays } from "./dates";

/** A plan of N days starting on `start` covers start..start+N-1 inclusive. */
export const membershipEndDate = (start: string, durationDays: number) => addDays(start, durationDays - 1);

/** Renewals start the day after the latest membership ends, or today if that has passed. */
export const renewalStartDate = (today: string, latestEnd: string | null) => {
  if (!latestEnd) return today;
  const next = addDays(latestEnd, 1);
  return next > today ? next : today;
};

/** Rupees typed by staff → integer paise; rejects zero, negatives and fractions of a paisa. */
export const rupeesToPaise = (rupees: number) => {
  const p = Math.round(rupees * 100);
  if (!Number.isFinite(p) || p <= 0 || Math.abs(p - rupees * 100) > 1e-6) return null;
  return p;
};

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date");
export const paymentMethods = ["cash", "upi", "card", "bank_transfer"] as const;

export const paymentFields = z.object({
  amountRupees: z.coerce.number({ message: "Enter an amount" }).refine((n) => rupeesToPaise(n) !== null, "Enter an amount above ₹0 (max 2 decimals)"),
  paidOn: isoDate,
  method: z.enum(paymentMethods, { message: "Choose a payment method" }),
  reference: z.string().trim().max(60, "Reference is too long"),
  notes: z.string().trim().max(300, "Notes are too long"),
});

export const assignMembershipSchema = z.object({
  memberId: z.string().uuid(),
  planId: z.string().uuid("Choose a plan"),
  startDate: isoDate,
  recordPayment: z.boolean(),
  payment: paymentFields.optional(),
}).refine((d) => !d.recordPayment || d.payment, { message: "Enter the payment details", path: ["payment"] });

export const recordPaymentSchema = paymentFields.extend({ membershipId: z.string().uuid() });
export const voidPaymentSchema = z.object({
  paymentId: z.string().uuid(),
  reason: z.string().trim().min(3, "Give a short reason").max(200, "Reason is too long"),
});
