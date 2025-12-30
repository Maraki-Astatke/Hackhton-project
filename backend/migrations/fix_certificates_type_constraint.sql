-- Fix the CHECK constraint on certificates.certificate_type to allow 'participation', 'achievement', and 'winner'
-- This migration ensures data integrity for certificate types

-- Drop the existing constraint if it exists
ALTER TABLE certificates 
DROP CONSTRAINT IF EXISTS certificates_certificate_type_check;

-- Add the correct CHECK constraint with all valid certificate type values
ALTER TABLE certificates 
ADD CONSTRAINT certificates_certificate_type_check 
CHECK (certificate_type IN (
  'participation',
  'achievement',
  'winner'
));

-- Verify the constraint was added
-- You can check with: SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid = 'certificates'::regclass AND conname = 'certificates_certificate_type_check';

