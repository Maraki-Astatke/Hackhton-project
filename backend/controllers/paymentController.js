import { query } from '../config/database.js';
import paymentService from '../services/paymentService.js';
import { createNotification } from './notificationController.js';
import { getIO } from '../services/socketService.js';

// Lazy load Stripe (only when needed)
const getStripe = async () => {
  try {
    const Stripe = (await import('stripe')).default;
    return new Stripe(process.env.STRIPE_SECRET_KEY || '', {
      apiVersion: '2024-11-20.acacia',
    });
  } catch (error) {
    throw new Error('Stripe package not installed. Install with: npm install stripe');
  }
};

/**
 * Get available payment gateways
 * GET /api/payments/gateways
 */
export const getAvailableGateways = async (req, res) => {
  try {
    const gateways = [];
    const isDevelopment = process.env.NODE_ENV !== 'production';
    
    // Check if Stripe is configured
    if (process.env.STRIPE_SECRET_KEY) {
      gateways.push({
        id: 'stripe',
        name: 'Stripe',
        description: 'International payment gateway (Credit/Debit Cards)',
        enabled: true,
      });
    }
    
    // Check if Chapa is configured
    if (process.env.CHAPA_SECRET_KEY) {
      gateways.push({
        id: 'chapa',
        name: 'Chapa',
        description: 'Local payment gateway for Ethiopia (Mobile Money, Bank Transfer)',
        enabled: true,
      });
    }
    
    // In development mode, if no gateways are configured, show both as available
    // but mark them as requiring configuration
    if (gateways.length === 0 && isDevelopment) {
      console.warn('⚠️  No payment gateways configured. Showing both options in development mode.');
      gateways.push(
        {
          id: 'stripe',
          name: 'Stripe',
          description: 'International payment gateway (Credit/Debit Cards) - Requires STRIPE_SECRET_KEY',
          enabled: false,
          requiresConfiguration: true,
        },
        {
          id: 'chapa',
          name: 'Chapa',
          description: 'Local payment gateway for Ethiopia - Requires CHAPA_SECRET_KEY',
          enabled: false,
          requiresConfiguration: true,
        }
      );
    }
    
    res.json({
      gateways,
      available: gateways.filter(g => g.enabled).length > 0,
      developmentMode: isDevelopment,
    });
  } catch (error) {
    console.error('Get available gateways error:', error);
    res.status(500).json({
      message: 'Failed to get available payment gateways',
      error: error.message
    });
  }
};

/**
 * Initiate payment for a sponsorship
 * POST /api/payments/initiate
 */
export const initiatePayment = async (req, res) => {
  try {
    const { sponsorship_id, payment_gateway } = req.body;
    const sponsorId = req.user.id;

    // Validation
    if (!sponsorship_id || !payment_gateway) {
      return res.status(400).json({
        message: 'sponsorship_id and payment_gateway are required'
      });
    }

    if (!['stripe', 'chapa'].includes(payment_gateway)) {
      return res.status(400).json({
        message: 'payment_gateway must be either "stripe" or "chapa"'
      });
    }

    // Check if selected gateway is configured
    if (payment_gateway === 'stripe' && !process.env.STRIPE_SECRET_KEY) {
      return res.status(400).json({
        message: 'Stripe is not configured. Please contact the administrator or use Chapa.',
        gateway: 'stripe',
        configured: false,
      });
    }

    if (payment_gateway === 'chapa' && !process.env.CHAPA_SECRET_KEY) {
      return res.status(400).json({
        message: 'Chapa is not configured. Please contact the administrator or use Stripe.',
        gateway: 'chapa',
        configured: false,
      });
    }

    // Get sponsorship details
    const sponsorshipResult = await query(
      `SELECT 
        hs.*,
        u.email as sponsor_email,
        u.username as sponsor_username,
        u.id as sponsor_user_id,
        h.name as hackathon_name,
        h.organizer_id
       FROM hackathon_sponsors hs
       JOIN users u ON hs.sponsor_id = u.id
       JOIN hackathons h ON hs.hackathon_id = h.id
       WHERE hs.id = $1 AND hs.sponsor_id = $2`,
      [sponsorship_id, sponsorId]
    );

    if (sponsorshipResult.rows.length === 0) {
      return res.status(404).json({
        message: 'Sponsorship not found or you do not have permission'
      });
    }

    const sponsorship = sponsorshipResult.rows[0];

    // Check if sponsorship is approved
    if (sponsorship.status !== 'approved') {
      return res.status(400).json({
        message: 'Sponsorship must be approved before payment can be initiated'
      });
    }

    // Check if already paid
    if (sponsorship.payment_status === 'paid') {
      return res.status(400).json({
        message: 'This sponsorship has already been paid'
      });
    }

    // Get sponsor phone if available (for Chapa)
    const sponsorProfileResult = await query(
      `SELECT contact_phone FROM sponsor_company_profiles WHERE sponsor_id = $1`,
      [sponsorId]
    );
    const sponsorPhone = sponsorProfileResult.rows[0]?.contact_phone || '';

    // Validate and prepare payment data
    const sponsorshipAmount = parseFloat(sponsorship.amount);
    
    if (isNaN(sponsorshipAmount) || sponsorshipAmount <= 0) {
      return res.status(400).json({
        message: 'Invalid sponsorship amount. Please contact support.'
      });
    }

    // Stripe maximum amount limit: $999,999.99
    if (payment_gateway === 'stripe' && sponsorshipAmount > 999999.99) {
      return res.status(400).json({
        message: `Amount ($${sponsorshipAmount.toLocaleString()}) exceeds Stripe's maximum limit of $999,999.99. Please use Chapa for larger payments or contact support.`
      });
    }

    // Chapa maximum amount limit: 1,000,000 (ETB or USD depending on currency)
    if (payment_gateway === 'chapa' && sponsorshipAmount > 1000000) {
      return res.status(400).json({
        message: `Amount (${sponsorshipAmount.toLocaleString()} ETB) exceeds Chapa's maximum limit of 1,000,000. Please contact support for larger payments.`
      });
    }

    const paymentData = {
      sponsorshipId: sponsorship.id,
      amount: sponsorshipAmount,
      currency: payment_gateway === 'chapa' ? 'ETB' : 'USD',
      sponsorEmail: sponsorship.sponsor_email,
      sponsorName: sponsorship.sponsor_username,
      sponsorPhone: sponsorPhone,
      hackathonName: sponsorship.hackathon_name,
      metadata: {
        hackathon_id: sponsorship.hackathon_id,
        organizer_id: sponsorship.organizer_id,
      },
    };

    // Initiate payment based on gateway
    let paymentResult;
    if (payment_gateway === 'stripe') {
      paymentResult = await paymentService.initiateStripePayment(paymentData);
    } else if (payment_gateway === 'chapa') {
      paymentResult = await paymentService.initiateChapaPayment(paymentData);
    }

    // Update sponsorship with payment gateway and pending status
    await query(
      `UPDATE hackathon_sponsors 
       SET payment_gateway = $1,
           payment_status = 'pending',
           payment_transaction_id = $2
       WHERE id = $3`,
      [payment_gateway, paymentResult.transactionId, sponsorship_id]
    );

    // Record payment attempt
    await paymentService.recordPayment({
      sponsorshipId: sponsorship.id,
      amount: sponsorship.amount,
      currency: paymentData.currency,
      paymentMethod: payment_gateway === 'stripe' ? 'card' : 'mobile_money',
      paymentGateway: payment_gateway,
      transactionId: paymentResult.transactionId,
      status: 'pending',
      gatewayResponse: paymentResult,
    });

    res.json({
      success: true,
      message: 'Payment initiated successfully',
      checkout_url: paymentResult.checkoutUrl,
      transaction_id: paymentResult.transactionId,
      gateway: payment_gateway,
    });

  } catch (error) {
    console.error('Initiate payment error:', error);
    console.error('Error details:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
    
    // Extract error message safely
    let errorMessage = 'Failed to initiate payment';
    if (error.message) {
      if (typeof error.message === 'string') {
        errorMessage = error.message;
      } else {
        errorMessage = `Payment error: ${JSON.stringify(error.message)}`;
      }
    } else if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    } else if (typeof error === 'string') {
      errorMessage = error;
    }
    
    const statusCode = errorMessage.includes('not configured') || errorMessage.includes('exceeds') || errorMessage.includes('Invalid') ? 400 : 500;
    res.status(statusCode).json({
      message: errorMessage,
      error: errorMessage
    });
  }
};

/**
 * Verify payment manually (for testing or manual verification)
 * POST /api/payments/verify
 */
export const verifyPayment = async (req, res) => {
  try {
    const { sponsorship_id, transaction_id, payment_gateway } = req.body;
    const sponsorId = req.user.id;

    // Validation
    if (!sponsorship_id || !transaction_id || !payment_gateway) {
      return res.status(400).json({
        message: 'sponsorship_id, transaction_id, and payment_gateway are required'
      });
    }

    // Get sponsorship
    const sponsorshipResult = await query(
      `SELECT * FROM hackathon_sponsors 
       WHERE id = $1 AND sponsor_id = $2`,
      [sponsorship_id, sponsorId]
    );

    if (sponsorshipResult.rows.length === 0) {
      return res.status(404).json({
        message: 'Sponsorship not found'
      });
    }

    // Verify payment based on gateway
    let verificationResult;
    if (payment_gateway === 'stripe') {
      // For Stripe, we need to retrieve the checkout session
      const stripeInstance = await getStripe();
      const session = await stripeInstance.checkout.sessions.retrieve(transaction_id);
      verificationResult = await paymentService.verifyStripePayment({
        type: 'checkout.session.completed',
        data: { object: session }
      });
    } else if (payment_gateway === 'chapa') {
      verificationResult = await paymentService.verifyChapaPayment(transaction_id);
    } else {
      return res.status(400).json({
        message: 'Invalid payment gateway'
      });
    }

    if (verificationResult.success && verificationResult.status === 'paid') {
      // Update sponsorship and record payment
      await processSuccessfulPayment(sponsorship_id, verificationResult, payment_gateway);
      
      res.json({
        success: true,
        message: 'Payment verified successfully',
        payment: verificationResult
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Payment verification failed or payment not completed',
        verification: verificationResult
      });
    }

  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({
      message: 'Failed to verify payment',
      error: error.message
    });
  }
};

/**
 * Stripe webhook handler
 * POST /api/payments/stripe/webhook
 */
export const stripeWebhook = async (req, res) => {
  try {
    const stripeInstance = await getStripe();
    const sig = req.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    try {
      event = stripeInstance.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err) {
      console.error('Stripe webhook signature verification failed:', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    if (event.type === 'checkout.session.completed') {
      const verificationResult = await paymentService.verifyStripePayment(event);
      
      if (verificationResult.success && verificationResult.sponsorshipId) {
        await processSuccessfulPayment(
          verificationResult.sponsorshipId,
          verificationResult,
          'stripe'
        );
      }
    }

    res.json({ received: true });

  } catch (error) {
    console.error('Stripe webhook error:', error);
    res.status(500).json({
      message: 'Webhook processing failed',
      error: error.message
    });
  }
};

/**
 * Chapa webhook/callback handler
 * POST /api/payments/chapa/callback
 */
export const chapaCallback = async (req, res) => {
  try {
    const { tx_ref, status } = req.body;

    if (!tx_ref) {
      return res.status(400).json({
        message: 'Transaction reference is required'
      });
    }

    // Verify the payment
    const verificationResult = await paymentService.verifyChapaPayment(tx_ref);

    if (verificationResult.success && verificationResult.status === 'paid') {
      await processSuccessfulPayment(
        verificationResult.sponsorshipId,
        verificationResult,
        'chapa'
      );

      // Redirect to success page
      return res.redirect(
        `${process.env.FRONTEND_URL || 'http://localhost:5173'}/sponsor/payments/success?tx_ref=${tx_ref}`
      );
    } else {
      // Redirect to failure page
      return res.redirect(
        `${process.env.FRONTEND_URL || 'http://localhost:5173'}/sponsor/payments/failed?tx_ref=${tx_ref}`
      );
    }

  } catch (error) {
    console.error('Chapa callback error:', error);
    return res.redirect(
      `${process.env.FRONTEND_URL || 'http://localhost:5173'}/sponsor/payments/failed?error=${encodeURIComponent(error.message)}`
    );
  }
};

/**
 * Process successful payment - update sponsorship and send notifications
 */
async function processSuccessfulPayment(sponsorshipId, verificationResult, gateway) {
  try {
    // Update sponsorship payment status
    await paymentService.updateSponsorshipPayment(sponsorshipId, {
      paymentStatus: 'paid',
      paymentGateway: gateway,
      transactionId: verificationResult.transactionId,
      paymentDate: new Date(),
      receiptUrl: verificationResult.receiptUrl,
      paymentAmount: verificationResult.amount,
      paymentCurrency: verificationResult.currency,
    });

    // Update payment record status
    await query(
      `UPDATE payments 
       SET status = 'paid', updated_at = NOW()
       WHERE transaction_id = $1`,
      [verificationResult.transactionId]
    );

    // Get sponsorship details for notifications
    const sponsorshipResult = await query(
      `SELECT 
        hs.*,
        u.email as sponsor_email,
        u.username as sponsor_username,
        h.name as hackathon_name,
        h.organizer_id,
        org.username as organizer_username
       FROM hackathon_sponsors hs
       JOIN users u ON hs.sponsor_id = u.id
       JOIN hackathons h ON hs.hackathon_id = h.id
       JOIN users org ON h.organizer_id = org.id
       WHERE hs.id = $1`,
      [sponsorshipId]
    );

    if (sponsorshipResult.rows.length > 0) {
      const sponsorship = sponsorshipResult.rows[0];
      const io = getIO();

      // Notify sponsor
      try {
        const sponsorNotification = await createNotification(sponsorship.sponsor_id, {
          title: 'Payment Successful',
          message: `Your payment of ${verificationResult.currency} ${verificationResult.amount} for ${sponsorship.hackathon_name} sponsorship has been confirmed`,
          type: 'sponsorship_approved',
          related_entity_type: 'sponsorship',
          related_entity_id: sponsorshipId,
          action_url: '/sponsor/sponsorships'
        });

        if (io) {
          io.to(`user-${sponsorship.sponsor_id}`).emit('new-notification', sponsorNotification);
        }
      } catch (notifError) {
        console.error('Error creating sponsor notification:', notifError);
      }

      // Notify organizer
      try {
        const organizerNotification = await createNotification(sponsorship.organizer_id, {
          title: 'Sponsorship Payment Received',
          message: `${sponsorship.sponsor_username} has successfully paid ${verificationResult.currency} ${verificationResult.amount} for ${sponsorship.hackathon_name}`,
          type: 'sponsorship_approved',
          related_entity_type: 'sponsorship',
          related_entity_id: sponsorshipId,
          action_url: '/organizer/sponsorships'
        });

        if (io) {
          io.to(`user-${sponsorship.organizer_id}`).emit('new-notification', organizerNotification);
        }
      } catch (notifError) {
        console.error('Error creating organizer notification:', notifError);
      }
    }

  } catch (error) {
    console.error('Error processing successful payment:', error);
    throw error;
  }
}

/**
 * Get payment history for a sponsorship
 * GET /api/payments/sponsorship/:id
 */
export const getPaymentHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Verify user has access to this sponsorship
    const sponsorshipCheck = await query(
      `SELECT sponsor_id, hackathon_id 
       FROM hackathon_sponsors hs
       JOIN hackathons h ON hs.hackathon_id = h.id
       WHERE hs.id = $1 AND (hs.sponsor_id = $2 OR h.organizer_id = $2 OR $3 = 'admin')`,
      [id, userId, req.user.role]
    );

    if (sponsorshipCheck.rows.length === 0) {
      return res.status(404).json({
        message: 'Sponsorship not found or access denied'
      });
    }

    // Get payment history
    const paymentsResult = await query(
      `SELECT * FROM payments 
       WHERE sponsorship_id = $1 
       ORDER BY created_at DESC`,
      [id]
    );

    // Get current sponsorship payment status
    const sponsorshipResult = await query(
      `SELECT 
        payment_status,
        payment_gateway,
        payment_transaction_id,
        payment_date,
        payment_receipt_url,
        payment_amount,
        payment_currency
       FROM hackathon_sponsors 
       WHERE id = $1`,
      [id]
    );

    res.json({
      payments: paymentsResult.rows,
      current_payment_status: sponsorshipResult.rows[0] || null
    });

  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      message: 'Failed to fetch payment history',
      error: error.message
    });
  }
};
