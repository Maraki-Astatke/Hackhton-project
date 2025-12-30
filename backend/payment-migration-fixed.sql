-- Payment Migration SQL - Fixed version for pgAdmin
-- This handles existing tables and missing columns properly

-- Add payment-related columns to hackathon_sponsors table
ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'unpaid';

ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50);

ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_gateway VARCHAR(50);

ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_transaction_id VARCHAR(255);

ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_date TIMESTAMP WITH TIME ZONE;

ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_receipt_url TEXT;

ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_amount DECIMAL(10, 2);

ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_currency VARCHAR(3) DEFAULT 'USD';

-- Add payment status constraint
ALTER TABLE hackathon_sponsors 
DROP CONSTRAINT IF EXISTS hackathon_sponsors_payment_status_check;

ALTER TABLE hackathon_sponsors 
ADD CONSTRAINT hackathon_sponsors_payment_status_check 
CHECK (payment_status IN ('unpaid', 'pending', 'processing', 'paid', 'failed', 'refunded', 'cancelled'));

-- Drop payments table if it exists with wrong structure, then recreate
DROP TABLE IF EXISTS payments CASCADE;

-- Create payments table for transaction history and audit trail
CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    sponsorship_id INTEGER NOT NULL REFERENCES hackathon_sponsors(id) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    payment_method VARCHAR(50),
    payment_gateway VARCHAR(50) NOT NULL,
    transaction_id VARCHAR(255),
    gateway_response JSONB,
    status VARCHAR(50) NOT NULL,
    receipt_url TEXT,
    failure_reason TEXT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_payments_sponsorship_id ON payments(sponsorship_id);
CREATE INDEX IF NOT EXISTS idx_payments_transaction_id ON payments(transaction_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_gateway ON payments(payment_gateway);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hackathon_sponsors_payment_status ON hackathon_sponsors(payment_status);
CREATE INDEX IF NOT EXISTS idx_hackathon_sponsors_payment_gateway ON hackathon_sponsors(payment_gateway);

-- Add payment status constraint to payments table
ALTER TABLE payments 
DROP CONSTRAINT IF EXISTS payments_status_check;

ALTER TABLE payments 
ADD CONSTRAINT payments_status_check 
CHECK (status IN ('pending', 'processing', 'paid', 'failed', 'refunded', 'cancelled'));

-- Add payment gateway constraint
ALTER TABLE payments 
DROP CONSTRAINT IF EXISTS payments_gateway_check;

ALTER TABLE payments 
ADD CONSTRAINT payments_gateway_check 
CHECK (payment_gateway IN ('stripe', 'chapa', 'bank_transfer'));

-- Update existing records to have 'unpaid' payment status
UPDATE hackathon_sponsors 
SET payment_status = 'unpaid' 
WHERE payment_status IS NULL;

