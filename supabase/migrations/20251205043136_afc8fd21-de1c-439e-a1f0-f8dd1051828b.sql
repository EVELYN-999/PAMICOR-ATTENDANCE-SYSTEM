-- Add grace_period_minutes to meetings table (default 70 minutes = 1 hour 10 minutes)
ALTER TABLE public.meetings 
ADD COLUMN grace_period_minutes integer NOT NULL DEFAULT 70;