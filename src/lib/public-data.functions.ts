import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { publicClient } from "./public-data.server";
import type { Plan } from "./config";

export const getPublicPlans = createServerFn({ method: "GET" }).handler(async (): Promise<Plan[]> => {
  const { data, error } = await publicClient()
    .from("membership_plans")
    .select("id,name,duration_days,price_paise,features,is_popular")
    .eq("is_active", true)
    .order("sort_order");
  if (error) {
    console.error(error);
    throw new Error("Could not load membership plans");
  }
  return data.map((p) => ({ id: p.id, name: p.name, days: p.duration_days, price: p.price_paise / 100, popular: p.is_popular, features: p.features }));
});

export const plansQuery = queryOptions({ queryKey: ["public-plans"], queryFn: () => getPublicPlans(), staleTime: 60_000 });
