import { query } from '../config/database.js';

// Lazy load Stripe and axios (only when needed, using dynamic imports)
let stripeInstance = null;
let axiosModule = null;

// Initialize Stripe only if secret key is provided
const initStripe = async () => {
  if (!stripeInstance && process.env.STRIPE_SECRET_KEY) {
    try {
      const Stripe = (await import('stripe')).default;
      stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY, {
        apiVersion: '2024-11-20.acacia',
      });
    } catch (error) {
      console.warn('⚠️  Stripe package not installed. Install with: npm install stripe');
      throw new Error('Stripe package not installed. Run: npm install stripe');
    }
  }
  return stripeInstance;
};

// Initialize axios only when needed
const getAxios = async () => {
  if (!axiosModule) {
    try {
      axiosModule = (await import('axios')).default;
    } catch (error) {
      console.warn('⚠️  axios package not installed. Install with: npm install axios');
      throw new Error('axios package is required for Chapa payments. Run: npm install axios');
    }
  }
  return axiosModule;
};

/**
 * Payment Service - Handles payments via Stripe and Chapa
 */
class PaymentService {
  /**
   * Initialize payment with Stripe
   * @param {Object} paymentData - Payment information
   * @returns {Promise<Object>} Payment session/checkout URL
   */
  async initiateStripePayment(paymentData) {
    try {
      const stripe = await initStripe();
      if (!stripe) {
        throw new Error('Stripe is not configured. Please set STRIPE_SECRET_KEY or install stripe package: npm install stripe');
      }

      const {
        sponsorshipId,
        amount,
        currency = 'USD',
        sponsorEmail,
        sponsorName,
        hackathonName,
        metadata = {}
      } = paymentData;

      // Validate and parse amount
      const amountValue = parseFloat(amount);
      
      if (isNaN(amountValue) || amountValue <= 0) {
        throw new Error('Invalid amount: amount must be a positive number');
      }

      // Stripe maximum amount limit: $999,999.99
      const STRIPE_MAX_AMOUNT = 999999.99;
      if (amountValue > STRIPE_MAX_AMOUNT) {
        throw new Error(`Amount exceeds Stripe's maximum limit of $${STRIPE_MAX_AMOUNT.toLocaleString()}. Please contact support for large payments.`);
      }

      // Convert amount to cents (Stripe uses smallest currency unit)
      const amountInCents = Math.round(amountValue * 100);

      // Create Stripe Checkout Session
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: currency.toLowerCase(),
              product_data: {
                name: `Sponsorship for ${hackathonName}`,
                description: `Sponsorship payment for ${hackathonName}`,
              },
              unit_amount: amountInCents,
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        locale: 'en', // Explicitly set locale to avoid module loading issues
        success_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/sponsor/payments/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/sponsor/payments/cancel`,
        customer_email: sponsorEmail,
        metadata: {
          sponsorship_id: sponsorshipId.toString(),
          sponsor_name: sponsorName,
          hackathon_name: hackathonName,
          ...metadata,
        },
      });

      return {
        success: true,
        gateway: 'stripe',
        checkoutUrl: session.url,
        sessionId: session.id,
        transactionId: session.id,
      };
    } catch (error) {
      console.error('Stripe payment initiation error:', error);
      throw new Error(`Stripe payment failed: ${error.message}`);
    }
  }

  /**
   * Initialize payment with Chapa
   * @param {Object} paymentData - Payment information
   * @returns {Promise<Object>} Payment checkout URL
   */
  async initiateChapaPayment(paymentData) {
    try {
      const axios = await getAxios();
      const CHAPA_SECRET_KEY = process.env.CHAPA_SECRET_KEY || '';
      const CHAPA_API_URL = process.env.CHAPA_API_URL || 'https://api.chapa.co/v1';
      
      if (!CHAPA_SECRET_KEY) {
        throw new Error('Chapa is not configured. Please set CHAPA_SECRET_KEY in environment variables');
      }
      
      const {
        sponsorshipId,
        amount,
        currency = 'ETB',
        sponsorEmail,
        sponsorName,
        sponsorPhone,
        hackathonName,
        metadata = {}
      } = paymentData;

      // Chapa API endpoint
      const chapaUrl = `${CHAPA_API_URL}/transaction/initialize`;

      // Prepare Chapa payment request
      // Chapa API requires: amount (number), currency, email, first_name, last_name, tx_ref
      // Optional: phone_number, callback_url, return_url, meta
      const firstName = (sponsorName || '').split(' ')[0] || 'Sponsor';
      const lastName = (sponsorName || '').split(' ').slice(1).join(' ') || 'User';
      const amountValue = parseFloat(amount);
      
      if (isNaN(amountValue) || amountValue <= 0) {
        throw new Error('Invalid amount for Chapa payment');
      }
      
      const chapaRequest = {
        amount: amountValue, // Chapa accepts number
        currency: currency.toUpperCase(),
        email: sponsorEmail,
        first_name: firstName,
        last_name: lastName,
        tx_ref: `sponsorship-${sponsorshipId}-${Date.now()}`,
        callback_url: `${process.env.BACKEND_URL || 'http://localhost:3004'}/api/payments/chapa/callback`,
        return_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/sponsor/payments/success`,
      };
      
      // Add optional fields only if they have values
      if (sponsorPhone && sponsorPhone.trim()) {
        chapaRequest.phone_number = sponsorPhone.trim();
      }
      
      // Add meta data if needed
      if (Object.keys(metadata).length > 0 || sponsorshipId || hackathonName) {
        chapaRequest.meta = {
          sponsorship_id: sponsorshipId.toString(),
          sponsor_name: sponsorName,
          hackathon_name: hackathonName,
          ...metadata,
        };
      }

      // Make request to Chapa API
      const response = await axios.post(chapaUrl, chapaRequest, {
        headers: {
          'Authorization': `Bearer ${CHAPA_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.data.status === 'success' && response.data.data) {
        return {
          success: true,
          gateway: 'chapa',
          checkoutUrl: response.data.data.checkout_url,
          transactionId: response.data.data.tx_ref,
          reference: response.data.data.reference,
        };
      } else {
        // Handle Chapa API error response
        const errorMsg = response.data.message || response.data.data?.message || 'Chapa payment initiation failed';
        throw new Error(errorMsg);
      }
    } catch (error) {
      console.error('Chapa payment initiation error:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      console.error('Full error object:', JSON.stringify(error, null, 2));
      
      let errorMessage = 'Chapa payment failed';
      
      // Handle axios errors
      if (error.response?.data) {
        const responseData = error.response.data;
        console.error('Chapa API error response:', JSON.stringify(responseData, null, 2));
        
        // Try to extract meaningful error message from Chapa API response
        if (typeof responseData === 'string') {
          errorMessage = responseData;
        } else if (responseData.message) {
          // Chapa returns nested error messages in format: { message: { field: ["error message"] } }
          if (typeof responseData.message === 'string') {
            errorMessage = responseData.message;
          } else if (typeof responseData.message === 'object') {
            // Extract validation errors from nested message object
            const validationErrors = [];
            for (const [field, errors] of Object.entries(responseData.message)) {
              if (Array.isArray(errors)) {
                validationErrors.push(...errors);
              } else if (typeof errors === 'string') {
                validationErrors.push(errors);
              }
            }
            if (validationErrors.length > 0) {
              errorMessage = validationErrors.join('. ');
            } else {
              errorMessage = JSON.stringify(responseData.message);
            }
          }
        } else if (responseData.data?.message && typeof responseData.data.message === 'string') {
          errorMessage = responseData.data.message;
        } else if (responseData.error && typeof responseData.error === 'string') {
          errorMessage = responseData.error;
        } else if (Array.isArray(responseData.errors) && responseData.errors.length > 0) {
          // Handle validation errors array
          errorMessage = responseData.errors.map(e => typeof e === 'string' ? e : e.message || JSON.stringify(e)).join(', ');
        } else if (responseData.status === 'failed' && responseData.message && typeof responseData.message === 'string') {
          errorMessage = responseData.message;
        } else {
          // Last resort: create a descriptive error message with status code
          const statusCode = error.response?.status || 'Unknown';
          errorMessage = `Chapa API returned error (Status: ${statusCode}). Please check your Chapa API key and request format.`;
          console.error('Could not extract error message, full response data:', responseData);
        }
      } else if (error.message) {
        // If error.message is an object, convert it properly
        if (typeof error.message === 'string') {
          errorMessage = error.message;
        } else {
          errorMessage = `Chapa payment error: ${JSON.stringify(error.message)}`;
        }
      } else if (error.code) {
        errorMessage = `Network error: ${error.code}`;
      }
      
      throw new Error(errorMessage);
    }
  }

  /**
   * Verify Stripe payment via webhook
   * @param {Object} event - Stripe webhook event
   * @returns {Promise<Object>} Payment verification result
   */
  async verifyStripePayment(event) {
    try {
      if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        
        return {
          success: true,
          gateway: 'stripe',
          transactionId: session.id,
          sponsorshipId: parseInt(session.metadata?.sponsorship_id),
          amount: session.amount_total / 100, // Convert from cents
          currency: session.currency.toUpperCase(),
          status: 'paid',
          receiptUrl: session.receipt_url || null,
          customerEmail: session.customer_email,
        };
      }

      return {
        success: false,
        message: 'Event type not handled',
      };
    } catch (error) {
      console.error('Stripe payment verification error:', error);
      throw error;
    }
  }

  /**
   * Verify Chapa payment
   * @param {String} transactionRef - Chapa transaction reference
   * @returns {Promise<Object>} Payment verification result
   */
  async verifyChapaPayment(transactionRef) {
    try {
      const axios = await getAxios();
      const CHAPA_SECRET_KEY = process.env.CHAPA_SECRET_KEY || '';
      const CHAPA_API_URL = process.env.CHAPA_API_URL || 'https://api.chapa.co/v1';
      
      if (!CHAPA_SECRET_KEY) {
        throw new Error('Chapa is not configured. Please set CHAPA_SECRET_KEY in environment variables');
      }
      
      const verifyUrl = `${CHAPA_API_URL}/transaction/verify/${transactionRef}`;

      const response = await axios.get(verifyUrl, {
        headers: {
          'Authorization': `Bearer ${CHAPA_SECRET_KEY}`,
        },
      });

      if (response.data.status === 'success' && response.data.data) {
        const paymentData = response.data.data;
        
        return {
          success: true,
          gateway: 'chapa',
          transactionId: paymentData.tx_ref,
          sponsorshipId: parseInt(paymentData.meta?.sponsorship_id),
          amount: parseFloat(paymentData.amount),
          currency: paymentData.currency,
          status: paymentData.status === 'successful' ? 'paid' : 'failed',
          customerEmail: paymentData.email,
        };
      }

      return {
        success: false,
        message: response.data.message || 'Payment verification failed',
      };
    } catch (error) {
      console.error('Chapa payment verification error:', error);
      let errorMessage = 'Chapa verification failed';
      
      if (error.response) {
        const responseData = error.response.data;
        if (responseData?.message) {
          errorMessage = `Chapa verification failed: ${responseData.message}`;
        } else if (typeof responseData === 'string') {
          errorMessage = `Chapa verification failed: ${responseData}`;
        } else if (responseData) {
          errorMessage = `Chapa verification failed: ${JSON.stringify(responseData)}`;
        } else {
          errorMessage = `Chapa verification failed: ${error.message || 'Unknown error'}`;
        }
      } else if (error.message) {
        errorMessage = `Chapa verification failed: ${error.message}`;
      }
      
      throw new Error(errorMessage);
    }
  }

  /**
   * Handle Chapa webhook callback
   * @param {Object} webhookData - Chapa webhook data
   * @returns {Promise<Object>} Webhook processing result
   */
  async handleChapaWebhook(webhookData) {
    try {
      const { tx_ref, status } = webhookData;

      if (status === 'success') {
        // Verify the payment
        const verification = await this.verifyChapaPayment(tx_ref);
        return verification;
      }

      return {
        success: false,
        message: `Payment status: ${status}`,
      };
    } catch (error) {
      console.error('Chapa webhook handling error:', error);
      throw error;
    }
  }

  /**
   * Record payment in database
   * @param {Object} paymentInfo - Payment information
   * @returns {Promise<Object>} Created payment record
   */
  async recordPayment(paymentInfo) {
    try {
      const {
        sponsorshipId,
        amount,
        currency,
        paymentMethod,
        paymentGateway,
        transactionId,
        status,
        receiptUrl,
        gatewayResponse,
        metadata = {}
      } = paymentInfo;

      // Insert payment record
      const result = await query(
        `INSERT INTO payments (
          sponsorship_id, amount, currency, payment_method, 
          payment_gateway, transaction_id, status, receipt_url, 
          gateway_response, metadata, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
        RETURNING *`,
        [
          sponsorshipId,
          amount,
          currency,
          paymentMethod,
          paymentGateway,
          transactionId,
          status,
          receiptUrl,
          gatewayResponse ? JSON.stringify(gatewayResponse) : null,
          metadata ? JSON.stringify(metadata) : null,
        ]
      );

      return result.rows[0];
    } catch (error) {
      console.error('Error recording payment:', error);
      throw error;
    }
  }

  /**
   * Update sponsorship payment status
   * @param {Number} sponsorshipId - Sponsorship ID
   * @param {Object} paymentInfo - Payment information
   * @returns {Promise<Object>} Updated sponsorship
   */
  async updateSponsorshipPayment(sponsorshipId, paymentInfo) {
    try {
      const {
        paymentStatus,
        paymentGateway,
        transactionId,
        paymentDate,
        receiptUrl,
        paymentAmount,
        paymentCurrency,
      } = paymentInfo;

      // Update sponsorship with payment info
      const result = await query(
        `UPDATE hackathon_sponsors 
         SET payment_status = $1,
             payment_gateway = $2,
             payment_transaction_id = $3,
             payment_date = $4,
             payment_receipt_url = $5,
             payment_amount = COALESCE($6, amount),
             payment_currency = COALESCE($7, 'USD'),
             status = CASE 
               WHEN $1 = 'paid' THEN 'active'
               ELSE status
             END
         WHERE id = $8
         RETURNING *`,
        [
          paymentStatus,
          paymentGateway,
          transactionId,
          paymentDate || new Date(),
          receiptUrl,
          paymentAmount,
          paymentCurrency,
          sponsorshipId,
        ]
      );

      return result.rows[0];
    } catch (error) {
      console.error('Error updating sponsorship payment:', error);
      throw error;
    }
  }
}

export default new PaymentService();
