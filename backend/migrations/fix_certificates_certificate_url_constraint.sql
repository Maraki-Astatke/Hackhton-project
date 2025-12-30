-- Fix the CHECK constraint on certificates.certificate_url to allow empty strings and NULL
-- This allows certificates to be created without PDF URLs (until PDF generation is implemented)

-- Drop the existing constraint if it exists
ALTER TABLE certificates 
DROP CONSTRAINT IF EXISTS certificates_certificate_url_check;

-- Add a new constraint that allows:
-- 1. NULL values
-- 2. Empty strings
-- 3. Full URLs (http:// or https://)
-- 4. Relative paths starting with /uploads/
ALTER TABLE certificates 
ADD CONSTRAINT certificates_certificate_url_check 
CHECK (
  certificate_url IS NULL 
  OR certificate_url = ''
  OR certificate_url ~ '^https?://' 
  OR certificate_url ~ '^/uploads/'
);

-- Verify the constraint was added
-- You can check with: SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid = 'certificates'::regclass AND conname = 'certificates_certificate_url_check';

