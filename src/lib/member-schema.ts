import { z } from "zod";

const optText = (max: number, label: string) =>
  z.string().trim().max(max, `${label} is too long`).transform((v) => v || null);

export const profileFields = z.object({
  fullName: z.string().trim().min(2, "Name needs at least 2 characters").max(100, "Name is too long"),
  phone: z.string().trim().max(20, "Phone is too long").regex(/^[0-9+\-\s]*$/, "Phone can contain only digits, spaces, + and -").transform((v) => v || null),
  dateOfBirth: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Enter a valid date").transform((v) => v || null),
  gender: z.enum(["", "male", "female", "other"]).transform((v) => v || null),
  address: optText(300, "Address"),
  emergencyContact: optText(150, "Emergency contact"),
});

export const newMemberSchema = profileFields.extend({
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(255),
  password: z.string().min(8, "Temporary password needs 8+ characters").max(72),
  role: z.enum(["member", "trainer"]),
  specialization: optText(100, "Specialization"),
});

export const updateMemberSchema = profileFields.extend({
  id: z.string().uuid(),
  isActive: z.boolean(),
});

export type NewMemberInput = z.input<typeof newMemberSchema>;
export type UpdateMemberInput = z.input<typeof updateMemberSchema>;
