<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Architecture and schema plan live in docs/ARCHITECTURE.md; keep it current. Why: the user works phase by phase.
- Backend is Lovable Cloud (Postgres + RLS + Auth) with TanStack server functions, not Express/Prisma. Why: platform stack; RLS enforces member data isolation.
- Roles live in `user_roles` with `has_role()`; never on profiles. Why: prevents privilege escalation.
- Money stored as integer paise; payments are never deleted, corrections add rows + audit log. Why: audit trail.
- Gym business details come from one config/settings source, never hardcoded in components. Why: user requires configurability.
- Permission helpers (has_role, is_trainer_of, is_staff, can_access_plan, can_edit_plan) are not executable by anon; anon-facing policies must not call them. Why: keeps role checks private; anon policies would error.
- Public read data goes through src/lib/public-data.functions.ts with the server publishable client. Why: SSR-safe, RLS-scoped.
- Membership status is refreshed by public.refresh_membership_statuses() (expires past end_date; activates pending only when a confirmed payment exists). Why: renewal must never imply payment.
- Public sign-up is disabled; accounts are created by admins via service-role server functions. The first admin comes from /setup, which refuses once any admin exists and requires the server secret SETUP_TOKEN (unset = setup closed). Why: gym approves members.
- Keep the migration-only first-admin RPC type extension in setup.server.ts and fail closed when the RPC is unavailable; never alter generated Cloud types or substitute a non-atomic role insert. Why: migration schemas can differ without weakening setup safeguards.
- Signed-in pages live under src/routes/_authenticated/ (ssr:false gate loads user + roles into context); /portal requires member, /admin requires admin or trainer. Site header/footer hide on those paths. Why: one gate, role checks per area; RLS still enforces data access.

- Admin reads use the browser client (RLS) via query options in src/lib/admin-queries.ts; account creation/updates go through src/lib/members.functions.ts (admin check, service role, audit log). Why: auth users need the service role; every change is audited.
- Deactivating a profile also bans the auth user. Why: deactivated people must not sign in.
- Membership/payment writes go through src/lib/billing.functions.ts; status changes come only from refresh_membership_statuses() (called via service role after writes), except voiding the last confirmed payment returns an active membership to pending. Why: one status rule; access never outlives payment.
- Saving a workout plan inserts a new active version and deactivates the old one (never edits days/exercises in place). Why: completions cascade from exercises, so in-place edits would erase history.
- Announcement writes go through src/lib/announcements.functions.ts (admin check + audit); members mark reads directly via RLS. Why: audited admin actions, cheap member reads.
- Daily membership status refresh runs via managed HTTP schedule "refresh-membership-statuses" (18:35 UTC = 00:05 IST) hitting /api/public/jobs/refresh-memberships (cron-auth). Why: pg_cron schema unavailable; route keeps logic in one SQL function.
- Site images live in public/images and are referenced as /images/<name>; no Lovable CDN pointers. Why: app must run independently of Lovable hosting.
- has_role/is_staff/is_trainer_of answer only for the caller (or service role) and has_role is false for inactive profiles; server admin checks call rpc has_role as the caller. Why: no role probing; deactivation takes effect at once.
- Only admins insert payments, and a DB trigger lets a membership be active only with a confirmed payment. Why: access never without payment.
