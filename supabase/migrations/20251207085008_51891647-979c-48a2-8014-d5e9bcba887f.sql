-- Add duration_minutes column (90 minutes = 1 hour 30 min)
ALTER TABLE public.meetings ADD COLUMN duration_minutes integer NOT NULL DEFAULT 90;

-- Add ended_at timestamp to track when meeting actually ended
ALTER TABLE public.meetings ADD COLUMN ended_at timestamp with time zone;

-- Update grace_period_minutes default to 40 minutes
ALTER TABLE public.meetings ALTER COLUMN grace_period_minutes SET DEFAULT 40;