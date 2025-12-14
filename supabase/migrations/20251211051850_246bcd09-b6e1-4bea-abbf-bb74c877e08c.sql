
-- Add GPS location tracking columns to attendances table
ALTER TABLE public.attendances 
ADD COLUMN latitude DECIMAL(10, 8),
ADD COLUMN longitude DECIMAL(11, 8),
ADD COLUMN location_accuracy DECIMAL(10, 2);

-- Add comment for documentation
COMMENT ON COLUMN public.attendances.latitude IS 'GPS latitude coordinate when attendance was submitted';
COMMENT ON COLUMN public.attendances.longitude IS 'GPS longitude coordinate when attendance was submitted';
COMMENT ON COLUMN public.attendances.location_accuracy IS 'GPS accuracy in meters';
