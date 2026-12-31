# Events & Promotions: DEMO

A demo of an events / VIP guestlist system for a London promoter. **Placeholder brand, made-up data only.**

Stack: React + TypeScript (Vite), Supabase (PostgreSQL + logins), Netlify.

## What's built

**Public side** (for people who go to the nights)
- Landing page with upcoming events
- VIP list sign-up: first name, email, phone (optional), city, music styles, and **unticked** consent boxes for email, SMS and WhatsApp
- Confirmation screen and privacy notice

**Private admin side** (for the promoter and door team), at `/admin`
- Login (invite-only)
- Dashboard: sign-ups, last 7 days, marketing consent, popular genres, attendance by event
- Guests: search, filter by genre / event / city / contact consent, edit, delete, export CSV (with phone, city and consent per channel)
- Events: create, edit, publish/unpublish, delete
- Door check-in per event, designed for a phone: big buttons, search, add or remove people, CSV export

The database has row-level security: the public **cannot read** guest details.

## Setup (Windows, VS Code)

### 1. Install and run
```powershell
cd C:\git-repos\promoter-demo
npm install
```

### 2. Create a Supabase project
1. Go to https://supabase.com, create a free project (note the database password in your password manager, not in this repo).
2. **Authentication > Sign In / Providers:** turn **off** "Allow new users to sign up". Admins are invited by hand, so nobody can create their own login.

### 3. Create the tables and rules
In Supabase, open **SQL Editor > New query**, then run these two files, in this order:
1. `supabase/migrations/0001_schema.sql`
2. `supabase/seed.sql` (made-up demo events and guests)
3. `supabase/migrations/0002_paul_notes.sql` (Paul's genre list, phone number, city and separate email / SMS / WhatsApp consent. It also converts the demo data.)
4. `supabase/migrations/0003_marketplace.sql` (cities, promoter/brand pages, ticket prices, and demo events across 13 cities. Ticket prices are display only: there is no checkout or payment yet.)

### 4. Connect the app
```powershell
copy .env.example .env
```
Open `.env` and fill in the Project URL and the **anon** key (Supabase: Project Settings > API).
`.env` is in `.gitignore`, so it won't be committed. Never use the `service_role` key in this app.

```powershell
npm run dev
```
Open the "Local:" address it prints (usually http://localhost:5173). Admin is at `/admin`.

### 5. Make yourself an admin
1. Supabase: **Authentication > Users > Add user > Create new user**. Enter your email and a strong password, and tick **Auto Confirm User**.
2. Click the new user and copy their **User UID**, then run in the SQL Editor:
   ```sql
   insert into public.admins (user_id) values ('PASTE-USER-UID-HERE');
   ```
3. Go to `/admin/login` and sign in. Anyone who has a login but isn't in the `admins` table sees "No access" and the database returns them nothing.

### 6. Deploy to Netlify
- Connect the GitHub repo. Build command `npm run build`, publish folder `dist` (already in `netlify.toml`).
- In Netlify: **Site configuration > Environment variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Rebranding
Everything brand-specific (name, logo text, colours, consent wording, privacy contact, the "Demo" label) lives in **`src/brand.ts`**. Set `demo.enabled` to `false` for a real build.

If you change the genre list, change it in both `src/lib/genres.ts` and the `allowed_genres` list inside `submit_signup()` in the SQL.

## How the privacy rule is enforced
- Row-level security is on for every table, and the public (`anon`) role has **no** access to `guests`, `guest_events` or `admins`.
- The sign-up form calls one database function, `submit_signup()`. It validates input, requires consent, stores a guest, and returns nothing, so the page can't read anyone's details back.
- Only logged-in users listed in the `admins` table can read, edit or delete guests.
- A hidden honeypot field turns away simple bots.

## Safe-use rules
- Use made-up data only.
- The demo's phone numbers are in the reserved 07700 900xxx range. Don't enter real ones.
- Don't commit `.env` or any key. If a secret is ever committed, rotate it in Supabase.
