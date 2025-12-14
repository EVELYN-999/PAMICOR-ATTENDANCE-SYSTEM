-- Allow anyone to create meetings (removes main branch restriction)
DROP POLICY IF EXISTS "Anyone can create meetings for non-main branches" ON public.meetings;

CREATE POLICY "Anyone can create meetings" 
ON public.meetings 
FOR INSERT 
WITH CHECK (true);

-- Add location_address column to store reverse-geocoded address
ALTER TABLE public.attendances 
ADD COLUMN IF NOT EXISTS location_address text;