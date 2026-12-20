# CityFix: Civic Issue Reporting Platform

CityFix lets citizens report problems in their city (potholes, broken streetlights, garbage, damaged sidewalks, water leaks, traffic signals), track them until they are fixed, and support each other's reports with votes. City administrators review reports, change their status and post public notes.

**Stack:** React 18 + Vite + React Router (JavaScript), Lucide icons, Leaflet + OpenStreetMap on the frontend; Supabase (PostgreSQL, Auth, Storage, Row Level Security) on the backend.

---

## Features

| Area | What it does |
|---|---|
| Landing page | Hero, live statistics from the database, how it works, categories, recent reports |
| Auth | Register, login, logout, forgot password, password reset, persistent sessions, protected routes |
| Dashboard | Total, pending, in-progress and resolved counts; your own report count; category chart; recent reports |
| Report an issue | Validated form, map pin picker, "use my location", address lookup from the pin, photo upload with preview, priority, live duplicate warnings, transparent priority score |
| Browse issues | Search (title, address, report ID), filter by category, status and priority, sort, "load more" pagination; filters are kept in the URL |
| Issue details | Photo, description, map, reporter name, dates, status timeline, community voting, priority score breakdown |
| City map | All reports on an OpenStreetMap map of Baku, with pin colours by status, popups, and category and status filters |
| My reports | Your reports grouped by status; edit or delete while the report is still *Pending* |
| Admin dashboard | Statistics, searchable table, a side panel to change status and add notes, status history, deleting inappropriate reports |

**Smart features**
- **Duplicate detection** (`src/utils/duplicates.js`): compares category, title words, address words and pin distance (≤300 m). It only warns and never blocks a report.
- **Priority score** (`src/utils/priority.js`): selected priority (max 55) + category severity (max 20) + 3 points per vote (max 25) = a score out of 100. The full breakdown is shown on screen.
- **Voting:** one vote per user per report, enforced by a `UNIQUE` constraint. `vote_count` is kept in sync by a database trigger.
- **Status tracking:** Pending, In Progress, Resolved or Rejected. Every admin change writes an `issue_updates` record in the same transaction.

---

## Project structure

```
CityFix/
├── supabase/
│   ├── migrations/
│   │   ├── 001_schema.sql              tables, constraints, indexes, updated_at trigger
│   │   ├── 002_functions_triggers.sql  is_admin(), profile trigger, vote counter, admin RPC, stats
│   │   ├── 003_rls_policies.sql        Row Level Security + column privileges
│   │   └── 004_storage.sql             "issue-images" bucket + storage policies
│   └── seed.sql                        10 demo reports in Baku (flagged is_demo)
├── src/
│   ├── components/   reusable UI (IssueCard, IssueForm, LocationPicker, VoteButton, ...)
│   ├── context/      AuthContext (session + profile), ToastContext (notifications)
│   ├── hooks/        useAuth, useToast, useDebounce, useIssueStats
│   ├── layouts/      PublicLayout (top navbar), AppLayout (sidebar)
│   ├── lib/          supabase.js (client), mapIcons.js
│   ├── pages/        one file per page
│   ├── services/     authService, issueService, storageService, geocodeService
│   ├── styles/       global, layout, components, pages CSS
│   ├── utils/        constants, validation, formatting, duplicates, priority, errors
│   ├── App.jsx       routes
│   └── main.jsx      entry point
├── .env.example
└── package.json
```

---

## Setup (step by step)

### 1. Requirements
- Node.js 18 or newer
- A free Supabase account: https://supabase.com

### 2. Create a Supabase project
1. In the Supabase dashboard, click **New project**, choose a name, a database password and a region.
2. Wait until the project is ready.

### 3. Run the SQL files
Open **SQL Editor → New query**. Paste and **Run** each file **in this order**:

1. `supabase/migrations/001_schema.sql`
2. `supabase/migrations/002_functions_triggers.sql`
3. `supabase/migrations/003_rls_policies.sql`
4. `supabase/migrations/004_storage.sql`
5. *(optional, demo data)* `supabase/seed.sql`

All files can be run again safely. The seed removes its old demo rows before inserting new ones.

> Using the Supabase CLI instead? `supabase link` then `supabase db push` applies the migrations, and
> `supabase db reset` also runs `seed.sql` locally.

### 4. Check Storage
`004_storage.sql` creates the **`issue-images`** bucket automatically:
- **Public read**, so images can be shown on public report pages
- **5 MB** maximum file size
- Only **JPG, PNG and WEBP** files are allowed

Check it under **Storage**. Its policies:

| Action | Who |
|---|---|
| Read | anyone |
| Upload / update | signed-in users, only inside their own folder `<user_id>/...` |
| Delete | the owner of the folder, or an admin |

The frontend also checks the file type and size before uploading.

### 5. Configure Auth URLs
Go to **Authentication → URL Configuration**:
- **Site URL:** `http://localhost:5173` (your real domain in production)
- **Redirect URLs:** add `http://localhost:5173/reset-password` and `http://localhost:5173/login`

Supabase needs these for the password-reset and email-confirmation links.
Email confirmation is on by default (**Authentication → Providers → Email**). For a quick demo you can turn it off.

### 6. Environment variables
```bash
cp .env.example .env
```
Fill in the values from **Project Settings → API**:
```
VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...   # the "anon public" key
```
⚠️ **Never** put the `service_role` key in `.env` or anywhere else in this frontend. The anon key is safe to expose because every permission is enforced by RLS.

### 7. Install and run
```bash
npm install
npm run dev
```
Open http://localhost:5173. Use `npm run build` to create a production build in `dist/`.

### 8. Create an admin account
Register normally in the app. Every new account is a **citizen**. To promote a user, run this in the Supabase **SQL Editor**, which is a trusted server-side environment:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'your-admin@example.com');
```

Log out and back in, or reload the page. The **Admin dashboard** link then appears in the sidebar. To demote, set `role = 'citizen'`.

---

## Security model

Security is enforced **in PostgreSQL**, not by hiding buttons in React. The route guards in React only improve the user experience.

| Rule | How it is enforced |
|---|---|
| Anyone can view reports and history | `select` policies `using (true)` |
| Only signed-in users can report | `insert` policy: `auth.uid() = user_id`, `status = 'pending'` |
| Citizens cannot set status, votes or the demo flag | **column privileges**: `authenticated` can only insert/update the content columns |
| Citizens edit/delete only their own *pending* reports | `update`/`delete` policies: `auth.uid() = user_id and status = 'pending'` |
| Only admins change status | `admin_update_issue_status()` (SECURITY DEFINER) checks `is_admin()` and writes `issue_updates` in the same transaction |
| Only admins write history or delete any report | `is_admin()` in RLS policies |
| One vote per user per report | `UNIQUE (issue_id, user_id)` + insert policy `auth.uid() = user_id` |
| Users cannot change roles or other profiles | update policy `auth.uid() = id`; only `full_name` and `avatar_url` are writable; a trigger also blocks role changes from API roles |
| Signup cannot create admins | `handle_new_user()` always inserts `role = 'citizen'` and ignores metadata |
| Emails stay private | `profiles.email` is not readable through the API (column privileges) |

These rules were tested against PostgreSQL 16 with the migrations applied, acting as `anon`, two citizens and an admin.

---

## Demo data
`supabase/seed.sql` inserts 10 **fictional** reports across Baku (Sabail, Narimanov, Yasamal, Khatai, Nasimi, Binagadi) with different categories, priorities and statuses, plus sample status history.
- Every row has `is_demo = true` and shows a purple **Demo** badge in the UI.
- No fake users or admin accounts are created. Demo reports appear as *"CityFix demo data"*.
- To remove them: `delete from public.issues where is_demo = true;`

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Supabase is not configured" screen | `.env` is missing or empty. Restart `npm run dev` after editing it |
| "Could not reach the server" | Check your internet connection or the `VITE_SUPABASE_URL` value. The project may also be paused |
| "You do not have permission…" | Expected when RLS blocks an action, e.g. editing a report that is no longer pending |
| Image upload fails | Check that `004_storage.sql` was run and the file is JPG/PNG/WEBP under 5 MB |
| Reset link goes to the wrong page | Add `/reset-password` to the Redirect URLs (step 5) |
| Admin link not visible | Promote the user with the SQL in step 8, then reload |
| Map tiles not loading | OpenStreetMap tiles need internet access |

---

## Credits
Map data © OpenStreetMap contributors. The address lookup uses the Nominatim API, and only when you click **From pin**. Icons by Lucide.
