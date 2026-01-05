-- Make NIN and address nullable for simplified sign-up
ALTER TABLE public.patients ALTER COLUMN nin DROP NOT NULL;
ALTER TABLE public.patients ALTER COLUMN address DROP NOT NULL;

-- Set default empty string for existing constraint compatibility
ALTER TABLE public.patients ALTER COLUMN nin SET DEFAULT '';
ALTER TABLE public.patients ALTER COLUMN address SET DEFAULT '';