import { inputCls } from "@/components/site/AuthCard";

export type ProfileDefaults = { fullName?: string; phone?: string | null; dateOfBirth?: string | null; gender?: string | null; address?: string | null; emergencyContact?: string | null };

const label = "mb-1 block text-xs font-medium text-muted-foreground";

export function ProfileFields({ d = {} }: { d?: ProfileDefaults }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="sm:col-span-2"><span className={label}>Full name *</span><input name="fullName" defaultValue={d.fullName ?? ""} maxLength={100} className={inputCls} /></label>
      <label><span className={label}>Phone</span><input name="phone" type="tel" defaultValue={d.phone ?? ""} maxLength={20} className={inputCls} /></label>
      <label><span className={label}>Date of birth</span><input name="dateOfBirth" type="date" defaultValue={d.dateOfBirth ?? ""} className={inputCls} /></label>
      <label><span className={label}>Gender</span>
        <select name="gender" defaultValue={d.gender ?? ""} className={inputCls}>
          <option value="">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
        </select>
      </label>
      <label><span className={label}>Emergency contact</span><input name="emergencyContact" defaultValue={d.emergencyContact ?? ""} maxLength={150} placeholder="Name & phone" className={inputCls} /></label>
      <label className="sm:col-span-2"><span className={label}>Address</span><textarea name="address" defaultValue={d.address ?? ""} maxLength={300} rows={2} className={inputCls} /></label>
    </div>
  );
}

export const fieldLabel = label;
