-- Add payment-related columns to hackathon_sponsors table
-- This migration adds payment tracking capabilities to sponsorships

-- Add payment status column
ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'unpaid';

-- Add payment method column
ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50);

-- Add payment gateway column (stripe, chapa, bank_transfer)
ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_gateway VARCHAR(50);

-- Add payment transaction ID (from payment gateway)
ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_transaction_id VARCHAR(255);

-- Add payment date
ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_date TIMESTAMP WITH TIME ZONE;

-- Add payment receipt URL
ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_receipt_url TEXT;

-- Add actual payment amount (may differ from amount if negotiated)
ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_amount DECIMAL(10, 2);

-- Add payment currency (default USD, but can be ETB for local payments)
ALTER TABLE hackathon_sponsors 
ADD COLUMN IF NOT EXISTS payment_currency VARCHAR(3) DEFAULT 'USD';

-- Add payment status constraint
ALTER TABLE hackathon_sponsors 
DROP CONSTRAINT IF EXISTS hackathon_sponsors_payment_status_check;

ALTER TABLE hackathon_sponsors 
ADD CONSTRAINT hackathon_sponsors_payment_status_check 
CHECK (payment_status IN ('unpaid', 'pending', 'processing', 'paid', 'failed', 'refunded', 'cancelled'));

-- Create payments table for transaction history and audit trail
CREATE TABLE IF NOT EXISTS payments (
    id SERIAL PRIMARY KEY,
    sponsorship_id INTEGER NOT NULL REFERENCES hackathon_sponsors(id) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    payment_method VARCHAR(50),
    payment_gateway VARCHAR(50) NOT NULL, -- 'stripe', 'chapa', 'bank_transfer'
    transaction_id VARCHAR(255),
    gateway_response JSONB, -- Store full response from payment gateway
    status VARCHAR(50) NOT NULL,
    receipt_url TEXT,
    failure_reason TEXT,
    metadata JSONB, -- Additional payment metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_payments_sponsorship_id ON payments(sponsorship_id);
CREATE INDEX IF NOT EXISTS idx_payments_transaction_id ON payments(transaction_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_gateway ON payments(payment_gateway);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at DESC);

-- Create index on hackathon_sponsors for payment status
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

