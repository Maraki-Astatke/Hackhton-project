# Payment Integration Setup Guide

This guide explains how to set up and use the dual payment gateway system (Stripe + Chapa) for sponsor payments.

## Overview

The payment system supports two payment gateways:
- **Stripe**: For international sponsors (USD, cards)
- **Chapa**: For Ethiopian/local sponsors (ETB, mobile money)

## Database Setup

1. Run the payment migration:
```bash
cd backend
node run-payment-migration.js
```

This will:
- Add payment columns to `hackathon_sponsors` table
- Create `payments` table for transaction history
- Set up indexes for performance

## Environment Variables

Add these to your `backend/.env` file:

```env
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_... # Your Stripe secret key
STRIPE_WEBHOOK_SECRET=whsec_... # Stripe webhook signing secret

# Chapa Configuration
CHAPA_SECRET_KEY=CHASECK_... # Your Chapa secret key
CHAPA_API_URL=https://api.chapa.co/v1 # Chapa API URL (default)

# Application URLs
FRONTEND_URL=http://localhost:5173
BACKEND_URL=http://localhost:3004
```

## Stripe Setup

1. **Create Stripe Account**
   - Go to https://stripe.com
   - Create an account
   - Get your API keys from Dashboard → Developers → API keys

2. **Set Up Webhook**
   - Go to Dashboard → Developers → Webhooks
   - Add endpoint: `http://localhost:3004/api/payments/stripe/webhook` (use ngrok for local testing)
   - Select event: `checkout.session.completed`
   - Copy the webhook signing secret to `STRIPE_WEBHOOK_SECRET`

3. **Test Mode**
   - Use test keys for development
   - Test card: `4242 4242 4242 4242`
   - Any future expiry date, any CVC

## Chapa Setup

1. **Create Chapa Account**
   - Go to https://chapa.co
   - Sign up for a developer account
   - Get your secret key from the dashboard

2. **Configure Callback URL**
   - Set callback URL in Chapa dashboard: `http://localhost:3004/api/payments/chapa/callback`
   - For production, update to your production URL

3. **Test Mode**
   - Use test credentials provided by Chapa
   - Test with small amounts first

## Payment Flow

### 1. Sponsor Requests Sponsorship
- Sponsor selects hackathon and tier
- Submits sponsorship request
- Status: `pending`, Payment Status: `unpaid`

### 2. Organizer Approves
- Organizer approves the sponsorship request
- Status: `approved`, Payment Status: `unpaid`
- Sponsor receives notification to proceed with payment

### 3. Sponsor Initiates Payment
**API Endpoint:** `POST /api/payments/initiate`

```json
{
  "sponsorship_id": 123,
  "payment_gateway": "stripe" // or "chapa"
}
```

**Response:**
```json
{
  "success": true,
  "checkout_url": "https://checkout.stripe.com/...",
  "transaction_id": "cs_test_...",
  "gateway": "stripe"
}
```

### 4. Payment Processing
- Sponsor redirected to payment gateway checkout
- Completes payment
- Webhook/callback received by backend
- Payment status updated to `paid`
- Sponsorship status updated to `active`

### 5. Notifications
- Sponsor notified of successful payment
- Organizer notified of received payment

## API Endpoints

### Initiate Payment
```
POST /api/payments/initiate
Authorization: Bearer <token>
Body: {
  "sponsorship_id": 123,
  "payment_gateway": "stripe" | "chapa"
}
```

### Verify Payment (Manual)
```
POST /api/payments/verify
Authorization: Bearer <token>
Body: {
  "sponsorship_id": 123,
  "transaction_id": "cs_test_...",
  "payment_gateway": "stripe" | "chapa"
}
```

### Get Payment History
```
GET /api/payments/sponsorship/:id
Authorization: Bearer <token>
```

### Webhooks (Public, no auth)
```
POST /api/payments/stripe/webhook
POST /api/payments/chapa/callback
```

## Payment Status Flow

```
unpaid → pending → processing → paid
                    ↓
                 failed
```

## Database Schema

### hackathon_sponsors (new columns)
- `payment_status`: unpaid, pending, processing, paid, failed, refunded, cancelled
- `payment_gateway`: stripe, chapa, bank_transfer
- `payment_transaction_id`: Transaction ID from gateway
- `payment_date`: When payment was completed
- `payment_receipt_url`: Receipt URL from gateway
- `payment_amount`: Actual amount paid
- `payment_currency`: USD or ETB

### payments (new table)
- Stores all payment attempts and transactions
- Full audit trail
- Links to sponsorship via `sponsorship_id`

## Testing

### Stripe Test Cards
- Success: `4242 4242 4242 4242`
- Decline: `4000 0000 0000 0002`
- 3D Secure: `4000 0025 0000 3155`

### Chapa Testing
- Use test credentials from Chapa dashboard
- Test with small amounts
- Verify callback URL is accessible

## Security Considerations

1. **Webhook Verification**
   - Stripe webhooks verify signature automatically
   - Chapa webhooks should verify transaction reference

2. **Environment Variables**
   - Never commit `.env` file
   - Use different keys for production

3. **HTTPS**
   - Use HTTPS in production
   - Webhooks require HTTPS endpoints

4. **Idempotency**
   - Payment processing is idempotent
   - Duplicate webhooks won't cause issues

## Troubleshooting

### Stripe Webhook Not Working
- Check webhook URL is accessible
- Verify webhook secret is correct
- Check Stripe dashboard for webhook delivery logs
- Use ngrok for local testing: `ngrok http 3004`

### Chapa Payment Failing
- Verify Chapa secret key is correct
- Check callback URL is accessible
- Verify transaction reference format
- Check Chapa dashboard for transaction logs

### Payment Status Not Updating
- Check webhook/callback is being received
- Verify database connection
- Check server logs for errors
- Manually verify payment if needed

## Production Checklist

- [ ] Set up production Stripe account
- [ ] Set up production Chapa account
- [ ] Configure production webhook URLs
- [ ] Update environment variables
- [ ] Test payment flow end-to-end
- [ ] Set up monitoring/alerts
- [ ] Configure refund process
- [ ] Set up payment receipts
- [ ] Test with real cards (small amounts)

## Support

For issues:
- Stripe: https://support.stripe.com
- Chapa: https://chapa.co/support
- Check server logs for detailed error messages

