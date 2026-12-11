export type BillingCadence = "monthly" | "yearly";

export const proposedPlans = [
  { name: "Free", monthlyPrice: 0, note: "For your first few clips" },
  { name: "Creator", monthlyPrice: 19, note: "For creators building a rhythm" },
  { name: "Pro", monthlyPrice: 49, note: "For teams creating at scale" },
] as const;

export function getPlanPrice(monthlyPrice: number, cadence: BillingCadence): number {
  return cadence === "yearly" ? monthlyPrice * 12 : monthlyPrice;
}