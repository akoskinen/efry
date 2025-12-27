-- Weekly email personalization (MVP)

alter table public.member_profiles
  add column if not exists weekly_email_opt_in boolean not null default false,
  add column if not exists activity_preference text not null default 'mixed'
    check (activity_preference in ('mixed','racetrack','flatwater','waves'));

-- Note: we intentionally do NOT store member email here to avoid exposing it
-- via public profile reads. Email is always fetched server-side from auth.users.


