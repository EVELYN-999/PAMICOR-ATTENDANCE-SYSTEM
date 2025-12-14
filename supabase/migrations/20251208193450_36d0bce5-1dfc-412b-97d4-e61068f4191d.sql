
-- Create branch enum for the 6 sites
CREATE TYPE public.branch_code AS ENUM ('RO250_500', 'STP', 'POMPORA', 'CHIRANO', 'AWTP', 'NWTP');

-- Create branches table for more flexibility
CREATE TABLE public.branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code branch_code UNIQUE NOT NULL,
  name text NOT NULL,
  color_primary text NOT NULL DEFAULT '#10b981',
  color_secondary text NOT NULL DEFAULT '#14b8a6',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Insert the 6 branches with unique colors
INSERT INTO public.branches (code, name, color_primary, color_secondary) VALUES
  ('RO250_500', 'RO250&500', '#10b981', '#14b8a6'),
  ('STP', 'STP', '#3b82f6', '#6366f1'),
  ('POMPORA', 'POMPORA', '#f59e0b', '#f97316'),
  ('CHIRANO', 'CHIRANO', '#ef4444', '#ec4899'),
  ('AWTP', 'AWTP', '#8b5cf6', '#a855f7'),
  ('NWTP', 'NWTP', '#06b6d4', '#0ea5e9');

-- Enable RLS on branches
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

-- Anyone can view branches
CREATE POLICY "Anyone can view branches"
ON public.branches FOR SELECT
USING (true);

-- Only admins can manage branches
CREATE POLICY "Admins can manage branches"
ON public.branches FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create meeting category enum
CREATE TYPE public.meeting_category AS ENUM ('safety', 'training', 'executive');

-- Add branch_id and meeting_category to meetings table
ALTER TABLE public.meetings 
ADD COLUMN branch_id uuid REFERENCES public.branches(id),
ADD COLUMN category meeting_category NOT NULL DEFAULT 'safety',
ADD COLUMN topic text;

-- Add branch_id to attendances for filtering
ALTER TABLE public.attendances
ADD COLUMN branch_id uuid REFERENCES public.branches(id);

-- Create conductors table for dropdown selection
CREATE TABLE public.conductors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid REFERENCES public.branches(id) NOT NULL,
  name text NOT NULL,
  position text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(branch_id, name)
);

-- Enable RLS on conductors
ALTER TABLE public.conductors ENABLE ROW LEVEL SECURITY;

-- Anyone can view conductors
CREATE POLICY "Anyone can view conductors"
ON public.conductors FOR SELECT
USING (true);

-- Anyone can add conductors (for flexibility at other sites)
CREATE POLICY "Anyone can add conductors"
ON public.conductors FOR INSERT
WITH CHECK (true);

-- Admins can manage all conductors
CREATE POLICY "Admins can manage conductors"
ON public.conductors FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Update meetings policy to allow non-admin creation for non-RO250_500 branches
CREATE POLICY "Anyone can create meetings for non-main branches"
ON public.meetings FOR INSERT
WITH CHECK (
  branch_id IN (
    SELECT id FROM public.branches WHERE code != 'RO250_500'
  )
);
