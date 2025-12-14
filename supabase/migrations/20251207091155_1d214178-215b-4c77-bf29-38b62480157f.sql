-- Update default duration to 70 minutes (1 hour 10 minutes)
ALTER TABLE public.meetings ALTER COLUMN duration_minutes SET DEFAULT 70;