-- Add missing columns to profiles table for enhanced goal setting
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS weight_kg numeric,
ADD COLUMN IF NOT EXISTS age integer,
ADD COLUMN IF NOT EXISTS gender text,
ADD COLUMN IF NOT EXISTS weight_goal text DEFAULT 'maintain',
ADD COLUMN IF NOT EXISTS weight_change_rate numeric DEFAULT 0.5;