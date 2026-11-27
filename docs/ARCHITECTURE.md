# IronFit Gym — Phase 1 Architecture

## Stack mapping (requested → this platform)
| Requested | Used here | Why |
|---|---|---|
| React + Vite + TS + Tailwind | Same (React 19, Vite, Tailwind v4) | — |
| React Router | TanStack Router (file routes) | Fixed by the platform; same capabilities, typed |
| Express REST API | TanStack Start server functions + `/api/*` server routes | Runs on the same deployment; typed RPC, Zod validated |
| PostgreSQL + Prisma | Lovable Cloud Postgres + SQL migrations + generated types | Managed DB; RLS enforces per-row access in the database itself |
| JWT in HTTP-only cookie + bcrypt | Cloud Auth (bcrypt-hashed, rotating refresh tokens) | Battle-tested; no hand-rolled crypto |
| Vercel + Render | Lovable publish (Cloudflare Workers) + Cloud | One-click deploy, custom domains |
| Cron jobs | Scheduled server route (`/api/public/cron/*`, secret-verified) | Daily expiry status updates |

## Folder structure
```text
src/
  routes/                  # pages (file-based)
    index.tsx about.tsx facilities.tsx plans.tsx gallery.tsx contact.tsx
    login.tsx forgot-password.tsx reset-password.tsx
    _member/               # MEMBER-only layout (guarded)
      portal.tsx portal.membership.tsx portal.workouts.tsx ...
    _staff/                # ADMIN + TRAINER layout (guarded)
      admin.tsx admin.members.tsx admin.payments.tsx ...
    api/public/cron/       # scheduled jobs
  components/
    ui/                    # shadcn primitives
    site/                  # public site sections (Navbar, Hero, Footer...)
    dashboard/             # Sidebar, StatCard, DataTable, charts
  lib/
    config.ts              # gym name/address/hours/timezone (configurable)
    *.functions.ts         # server functions per module (members, payments...)
    *.server.ts            # server-only services (business logic)
    schemas/               # shared Zod schemas
  test/                    # vitest: business rules + authorization
supabase/migrations/       # managed by Lovable
```

## Roles & security
- `user_roles` table (`admin | trainer | member`) + `has_role()` security-definer function. Roles never stored on profiles.
- Every table has RLS: members read only their rows; trainers read assigned members; admins all.
- Server functions re-check the session and role before writes (defense in depth).
- No public signup: admin creates members via a privileged server function.
- Payments are insert-only; corrections create a new row + audit log entry.

## Database schema (planned, Phase 3)
```text
profiles(id→auth.users, full_name, phone, dob?, gender?, address?, emergency_contact?, avatar_url?, member_code UNIQUE, joined_on, is_active)
user_roles(id, user_id→auth.users, role, UNIQUE(user_id, role))
trainers(id, user_id→auth.users UNIQUE, specialization, bio, photo_url)
trainer_assignments(member_id→profiles, trainer_id→trainers, UNIQUE(member_id))
membership_plans(id, name, duration_days, price_paise, features text[], is_popular, is_active, sort_order)
memberships(id, member_id, plan_id, start_date, end_date, status[active|expired|pending|cancelled], created_by)  IDX(member_id), IDX(end_date)
payments(id, member_id, membership_id?, plan_id?, amount_paise, paid_on, method[cash|upi|card|bank_transfer], reference UNIQUE, notes, recorded_by, status[confirmed|voided], corrects_payment_id?)
workout_templates(id, name, description, created_by)
workout_plans(id, member_id?, template_id?, trainer_id?, name, is_template, active)
workout_days(id, plan_id, day_label, sort_order)
exercises(id, day_id, name, sets, reps, rest_seconds, instructions, image_url?, sort_order)
workout_completions(id, member_id, exercise_id?, day_id, completed_on, UNIQUE(member_id, exercise_id, completed_on))
announcements(id, title, body, status[draft|published|archived], published_at, created_by)
announcement_reads(announcement_id, member_id, read_at, PK(both))
audit_logs(id, actor_id, action, entity, entity_id, before jsonb, after jsonb, created_at)
gym_settings(single row: name, address, phone, email, map_url, hours, timezone, socials)
```
Money is stored as integer paise. Dates in the gym timezone (default `Asia/Kolkata`).
Membership assignment + payment use a single Postgres function (transaction).

## Environment variables
Managed automatically by Lovable Cloud: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, service key (server only).
Added by us: `CRON_SECRET` (verifies scheduled job calls). No secrets in the repo.

## Phases
1 Setup & architecture ✅ · 2 Design system + public site ✅ · 3 Database ✅ · 4 Auth & roles ✅ · 5 Admin + members ✅ · 6 Memberships & payments · 7 Workouts · 8 Announcements · 9 Reports & automation · 10 Tests, security, deploy

## Status
All 10 phases built. Remaining placeholders: gym address/contact/socials, testimonials and trainer bios in config/settings.
