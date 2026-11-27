import { describe, expect, it } from "vitest";
import { dayProgress, workoutPlanSchema } from "@/lib/workout-schema";

const ex = { name: "Squat", sets: "3", reps: "8-12", restSeconds: "90", instructions: "" };
const plan = (days: unknown[]) => ({ memberId: "00000000-0000-4000-8000-000000000000", name: "Strength", description: "", days });

describe("workout plans", () => {
  it("accepts a plan with one day and one exercise", () => expect(workoutPlanSchema.safeParse(plan([{ label: "Day 1", exercises: [ex] }])).success).toBe(true));
  it("rejects a day without exercises", () => expect(workoutPlanSchema.safeParse(plan([{ label: "Day 1", exercises: [] }])).success).toBe(false));
  it("rejects more than 7 days", () => expect(workoutPlanSchema.safeParse(plan(Array.from({ length: 8 }, () => ({ label: "D", exercises: [ex] })))).success).toBe(false));
});

describe("day progress", () => {
  it("2 of 4 exercises done is 50%", () => expect(dayProgress(["a", "b", "c", "d"], new Set(["a", "c"]))).toBe(50));
  it("an empty day is 0%", () => expect(dayProgress([], new Set())).toBe(0));
});
