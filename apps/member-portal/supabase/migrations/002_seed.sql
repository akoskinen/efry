-- Seed achievements and suggestion templates (MVP defaults)

insert into public.achievement_definitions (key, title, description, sort)
values
  ('licensed_to_fly', 'Licensed To Fly', 'Completed the required beginner course and safety fundamentals.', 10),
  ('frequent_flyer', 'Frequent Flyer', 'Keep coming back consistently through the season. Aim for regular sessions.', 20),
  ('explorer', 'Explorer', 'Ride in new locations and conditions; build confidence outside the familiar spot.', 30),
  ('track_cadett', 'Track Cadett', 'Learn basic track etiquette, turns, and consistent pacing.', 40),
  ('foil_racer', 'Foil Racer', 'Complete timed laps and practice race starts and clean lines.', 50),
  ('open_water_master', 'Open Water Master', 'Demonstrate strong open-water control, safety, and endurance.', 60)
on conflict (key) do nothing;

insert into public.suggestion_templates (title, body, enabled, sort, criteria)
values
  (
    'Smooth takeoffs and soft touchdowns',
    'Ask for a coaching focus on low-speed balance, smooth takeoffs, and controlled touchdowns. These fundamentals unlock everything else.',
    true,
    10,
    '{}'::jsonb
  ),
  (
    'Turns: wide to tight',
    'Start with wide, stable turns and slowly tighten your radius while keeping height consistent. Film one run and compare week to week.',
    true,
    20,
    '{}'::jsonb
  ),
  (
    'Open water safety refresher',
    'Before exploring new routes, do a quick safety drill: controlled stop, remount plan, and awareness scan. Ask your coach for a checklist.',
    true,
    30,
    '{}'::jsonb
  )
on conflict do nothing;


