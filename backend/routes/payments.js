import express from 'express';
import {
  getAvailableGateways,
  initiatePayment,
  verifyPayment,
  stripeWebhook,
  chapaCallback,
  getPaymentHistory
} from '../controllers/paymentController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Webhook routes (no authentication, but should verify webhook signatures)
// Note: Stripe webhook needs raw body, handled in server.js before express.json()

// Public webhook endpoints
// Note: Stripe webhook raw body handling is done in server.js before express.json()
router.post('/stripe/webhook', stripeWebhook);
router.post('/chapa/callback', chapaCallback);

// Protected routes (require authentication)
router.get('/gateways', authenticateToken, getAvailableGateways);
router.post('/initiate', authenticateToken, initiatePayment);
router.post('/verify', authenticateToken, verifyPayment);
router.get('/sponsorship/:id', authenticateToken, getPaymentHistory);

export default router;

