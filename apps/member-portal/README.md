# eFoil Racing ry — Member Portal

Mobile-first member portal for eFoil Racing ry.

## Features (MVP)
- **Magic-link login** (email OTP)
- **Dashboard**: season visits + tier (Basic/Bronze/Silver/Gold) + License To Fly status
- **Achievements**: catalog + member status
- **Suggestions**: simple rules-based inspirations
- **Profile**: editable + optional public profile at `/profiles/{slug}`
- **Admin-managed data**: attendance events drive tiers

## Local development
1. Copy env template:

```bash
cp env.example .env.local
```

2. Fill in `.env.local` with your Supabase keys.

3. Run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Supabase setup
### Database schema
Run the SQL migrations in the Supabase SQL editor, in order:
- `supabase/migrations/001_init.sql`
- `supabase/migrations/002_seed.sql`
- `supabase/migrations/003_weekly_email_prefs.sql`

### Auth
- Enable **Email** provider (magic links)
- Set **Site URL** and **Redirect URLs** to include:
  - Local: `http://localhost:3000/auth/callback`
  - Prod: `https://members.efoil.racing/auth/callback`

### Admin access
For MVP, an admin is a member with `member_profiles.is_admin = true`.
Set it manually in Supabase (table editor) for the first admin user.

## Deploy (Vercel)
- Create a Vercel project from `apps/member-portal`
- Add env vars from `.env.local` (plus `SUPABASE_SERVICE_ROLE_KEY` once admin invite UI is enabled)
- Point `members.efoil.racing` to Vercel (DNS)

## Weekly personalized email (FMI + Resend)
This app includes a cron-friendly endpoint that can send weekly personalized suggestions based on FMI forecast data ([FMI open data](https://www.ilmatieteenlaitos.fi/avoin-data-avattavat-aineistot)).

- Set env vars:
  - `RESEND_API_KEY`
  - `WEEKLY_EMAIL_FROM`
  - `WEEKLY_EMAIL_REPLY_TO` (your email)
  - `CRON_SECRET`
- Members can opt-in from `/profile` and choose an activity preference.
- Trigger manually (local/dev):

```bash
curl "http://localhost:3000/api/cron/weekly-suggestions?secret=YOUR_CRON_SECRET"
```

## Squarespace integration
Link to `https://members.efoil.racing/login` from Squarespace navigation/buttons.
If you want to embed, you *can* iframe specific pages, but login works best as a normal link.
