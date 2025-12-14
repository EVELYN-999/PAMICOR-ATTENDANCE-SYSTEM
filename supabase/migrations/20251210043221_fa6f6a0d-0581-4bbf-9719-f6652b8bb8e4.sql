-- Add 'contractor' to person_type enum
ALTER TYPE public.person_type ADD VALUE IF NOT EXISTS 'contractor';