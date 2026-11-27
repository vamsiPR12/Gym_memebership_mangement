// Central, editable gym details. Moves to the gym_settings table in Phase 3.
// Contact details below are placeholders — replace with the gym's real information.
export const gymConfig = {
  name: "IronFit Gym",
  tagline: "Build a stronger you",
  timezone: "Asia/Kolkata",
  currency: "INR",
  address: "Your street address, City, State – PIN",
  mapUrl: "https://maps.google.com",
  phone: "+91 00000 00000",
  email: "hello@example.com",
  hours: [
    { days: "Mon – Sat", time: "6:00 AM – 10:00 PM" },
    { days: "Sunday", time: "7:00 AM – 8:00 PM" },
  ],
  socials: { instagram: "https://instagram.com", facebook: "https://facebook.com", youtube: "https://youtube.com" },
  stats: [
    { value: "500+", label: "Members" },
    { value: "5+", label: "Expert trainers" },
    { value: "3,000", label: "Sq.ft gym area" },
    { value: "7", label: "Days a week" },
  ],
} as const;

export type Plan = { id: string; name: string; days: number; price: number; popular?: boolean; features: string[] };

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
