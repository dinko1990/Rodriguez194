# Rodriguez 194: Building Task Manager and Issue Center

Static site (HTML, CSS, vanilla JS) on Supabase. English by default, Portuguese optional (EN | PT button).

## Roles
| Role | Can do |
|---|---|
| **Owner** (the "God admin") | Everything. Appoints admins, deletes tasks. |
| **Admin** | Opens issues directly (auto-approved), approves or dismisses client reports, edits tasks, adds **viewers**. |
| **Viewer** | Read-only access to the dashboard, board and tasks. |
| **Client** (anyone who signs in with an e-mail code) | Reports issues with photos, sees only their own reports and comments on them. |

## Pipeline (the "waterfall")
`0 To approve → 1 Approved → 2 In process → 3 Done → 4 Wishlist → 5 Irrelevant`

A client report always starts at **0 To approve** (enforced in the database, not only in the browser). The admin who moves it out of
"To approve" is stamped on the task (name and time) and every status change is kept in the task history.

**Priority score** = urgent ×3 + important ×2 + profit + ease (max 21). P1 ≥ 17, P2 ≥ 13, P3 ≥ 9, otherwise P4.
Ease: 3 = easy, 1 = very complex (this matches your sheet, where the complexity column was added up).

## Setup (about 15 minutes)
1. **Supabase → SQL Editor.** Run in order:
   1. `sql/00_drop_crm.sql` (removes the old CRM)
   2. `sql/01_schema.sql`, after replacing `CHANGE_ME@example.com` with **your e-mail**. You become the Owner when you first sign in with it.
   3. `sql/02_seed_tasks.sql` (the 76 tasks from your Excel)
2. **Auth → Providers → Email:** enable it. Under **Auth → Email Templates**, edit **both** "Confirm signup" and "Magic Link" so the body contains the code: `Your code: {{ .Token }}`
3. **Auth → URL Configuration:** set Site URL to your site address.
4. **js/config.js:** paste the Project URL and anon key (Project Settings → API).
5. *(Optional but recommended)* **E-mail to admins on a new report:**
   - Create a free [Resend](https://resend.com) account and verify a sender.
   - `supabase functions deploy notify-admins --no-verify-jwt`
   - `supabase secrets set RESEND_API_KEY=... MAIL_FROM="Rodriguez 194 <no-reply@yourdomain>" SITE_URL=https://your-site WEBHOOK_SECRET=pick-a-long-random-string`
   - **Database → Webhooks → Create:** table `tasks`, event `Insert`, type *Supabase Edge Functions*, function `notify-admins`, add HTTP header `x-webhook-secret` with the same secret.
6. **Host:** upload the folder to GitHub Pages, Netlify or Cloudflare Pages. No build step.

Supabase's built-in e-mail sender is rate-limited. For real use, add your own SMTP under Auth → SMTP Settings (Resend works).

## Structure
```
index.html        single page app (hash routes)
css/style.css     azulejo-blue / granite palette
js/config.js      Supabase keys, building name, places, categories
js/core.js        client, state, auth (e-mail OTP), data
js/i18n.js        EN and PT texts
js/app.js         pages: home, report, my reports, dashboard, board, tasks, team
assets/           photo of the building
sql/              00 drop CRM, 01 schema + security, 02 seed
supabase/functions/notify-admins   e-mail to admins
```
Routes: `#/` home · `#/report` · `#/my` · `#/dashboard` · `#/board` · `#/tasks` · `#/task/<id>` · `#/team`

## Notes
- Photos are stored in a **private** bucket (`evidence`) and shown through short-lived signed links.
- Places (Flat 1, 3F, ...) and categories are edited in `js/config.js`.
- To make the owner someone else later: `update role_grants` and `profiles` in SQL.
