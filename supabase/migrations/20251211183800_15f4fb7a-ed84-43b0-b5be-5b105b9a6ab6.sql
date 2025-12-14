-- Create employees table for future auto-fill functionality
CREATE TABLE public.employees (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE NOT NULL,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  position_id UUID REFERENCES public.positions(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  employee_id TEXT, -- Optional employee ID/badge number
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

-- Anyone can view employees (for dropdown selection)
CREATE POLICY "Anyone can view employees"
ON public.employees
FOR SELECT
USING (true);

-- Only admins can manage employees
CREATE POLICY "Admins can manage employees"
ON public.employees
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create index for faster name searches
CREATE INDEX idx_employees_name ON public.employees USING gin(to_tsvector('english', name));
CREATE INDEX idx_employees_branch ON public.employees(branch_id);

-- Add trigger for updated_at
CREATE TRIGGER update_employees_updated_at
BEFORE UPDATE ON public.employees
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();