-- Add missing location_address column to attendances table
ALTER TABLE public.attendances ADD COLUMN IF NOT EXISTS location_address TEXT;