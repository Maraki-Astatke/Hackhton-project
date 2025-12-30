// src/pages/SponsorPayments.jsx
import { useState, useEffect } from 'react';
import { sponsorAPI, paymentAPI } from '../services/api';
import SponsorDashboard from '../components/dashboards/SponsorDashboard';
import React from 'react';

export default function SponsorPayments() {
  const [sponsorships, setSponsorships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [selectedSponsorship, setSelectedSponsorship] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [availableGateways, setAvailableGateways] = useState([]);
  const [loadingGateways, setLoadingGateways] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    payment_gateway: '',
  });

  useEffect(() => {
    loadSponsorships();
    loadAvailableGateways();
  }, []);

  const loadAvailableGateways = async () => {
    try {
      setLoadingGateways(true);
      const response = await paymentAPI.getAvailableGateways();
      const gateways = response.data.gateways || [];
      setAvailableGateways(gateways);
      
      // Set default gateway if available
      if (gateways.length > 0 && !paymentForm.payment_gateway) {
        setPaymentForm(prev => ({
          ...prev,
          payment_gateway: gateways[0].id,
        }));
      }
    } catch (err) {
      console.error('Failed to load available gateways:', err);
      // If API fails, show both options as fallback
      setAvailableGateways([
        { id: 'stripe', name: 'Stripe', description: 'International payment gateway', enabled: true },
        { id: 'chapa', name: 'Chapa', description: 'Local payment gateway for Ethiopia', enabled: true },
      ]);
    } finally {
      setLoadingGateways(false);
    }
  };

  const loadSponsorships = async () => {
    try {
      setLoading(true);
      const response = await sponsorAPI.getMySponsorships();
      // Filter only approved sponsorships that need payment
      const pendingPayments = (response.data.sponsorships || []).filter(
        s => s.status === 'approved' && s.payment_status !== 'paid'
      );
      setSponsorships(pendingPayments);
      setError(null);
    } catch (err) {
      console.error('Failed to load sponsorships:', err);
      setError(err.response?.data?.message || 'Failed to load payment requests');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSponsorship = (sponsorship) => {
    setSelectedSponsorship(sponsorship);
    // Set default gateway to first available
    const defaultGateway = availableGateways.length > 0 ? availableGateways[0].id : '';
    setPaymentForm({
      payment_gateway: defaultGateway,
    });
    setShowPaymentForm(true);
    setError(null);
    setSuccess(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setPaymentForm(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    
    if (!selectedSponsorship) return;

    setProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await paymentAPI.initiatePayment({
        sponsorship_id: selectedSponsorship.id,
        payment_gateway: paymentForm.payment_gateway,
      });

      // Redirect to checkout URL
      if (response.data.checkout_url) {
        window.location.href = response.data.checkout_url;
      } else {
        setError('No checkout URL received from payment gateway');
        setProcessing(false);
      }
    } catch (err) {
      console.error('Failed to initiate payment:', err);
      // Extract error message from various possible response formats
      const errorMessage = err.response?.data?.message 
        || err.response?.data?.error 
        || err.message 
        || 'Failed to process payment. Please try again.';
      setError(errorMessage);
      setProcessing(false);
    }
  };

  const handleCloseForm = () => {
    setShowPaymentForm(false);
    setSelectedSponsorship(null);
    setPaymentForm({ payment_gateway: 'stripe' });
    setError(null);
    setSuccess(null);
    loadSponsorships(); // Reload to refresh the list
  };

  return (
    <SponsorDashboard>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Payments</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">Complete payments for your approved sponsorships</p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <p className="text-red-800 dark:text-red-300">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <p className="text-green-800 dark:text-green-300">{success}</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#7C3AED] border-t-transparent"></div>
          </div>
        ) : sponsorships.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl text-gray-400 dark:text-gray-500">💳</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Pending Payments</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              You don't have any pending payment requests at this time.
            </p>
            <p className="text-sm text-gray-400 dark:text-gray-500">
              When an organizer approves your sponsorship request, you'll receive a payment link here.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Pending Payment Requests ({sponsorships.length})
              </h2>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {sponsorships.map((sponsorship) => (
                <div
                  key={sponsorship.id}
                  className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {sponsorship.hackathon_name}
                        </h3>
                        <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300">
                          Payment Pending
                        </span>
                      </div>
                      
                      <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                        {sponsorship.hackathon_description}
                      </p>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Tier:</span>
                          <p className="font-medium text-gray-900 dark:text-white">{sponsorship.tier_name || 'N/A'}</p>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Amount:</span>
                          <p className="font-medium text-gray-900 dark:text-white">
                            ${parseFloat(sponsorship.amount || 0).toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Requested:</span>
                          <p className="font-medium text-gray-900 dark:text-white">
                            {new Date(sponsorship.sponsored_at).toLocaleDateString()}
                          </p>
                        </div>
                        {sponsorship.start_date && (
                          <div>
                            <span className="text-gray-500 dark:text-gray-400">Hackathon Date:</span>
                            <p className="font-medium text-gray-900 dark:text-white">
                              {new Date(sponsorship.start_date).toLocaleDateString()}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleSelectSponsorship(sponsorship)}
                      className="ml-6 bg-[#7C3AED] text-white px-6 py-2 rounded-lg hover:bg-[#6D28D9] transition-colors font-medium"
                    >
                      Make Payment
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Payment Form Modal */}
        {showPaymentForm && selectedSponsorship && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    Payment Form
                  </h2>
                  <button
                    onClick={handleCloseForm}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                  Complete payment for <strong>{selectedSponsorship.hackathon_name}</strong>
                </p>
              </div>

              <form onSubmit={handleSubmitPayment} className="p-6 space-y-6">
                {/* Payment Summary */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Hackathon:</span>
                    <span className="font-medium text-gray-900 dark:text-white">{selectedSponsorship.hackathon_name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Tier:</span>
                    <span className="font-medium text-gray-900 dark:text-white">{selectedSponsorship.tier_name || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between text-lg font-semibold border-t border-gray-200 dark:border-gray-600 pt-3">
                    <span className="text-gray-900 dark:text-white">Total Amount:</span>
                    <span className="text-[#7C3AED]">${parseFloat(selectedSponsorship.amount || 0).toLocaleString()}</span>
                  </div>
                </div>

                {/* Payment Gateway Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Select Payment Gateway <span className="text-red-500">*</span>
                  </label>
                  {loadingGateways ? (
                    <div className="text-center py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-2 border-[#7C3AED] border-t-transparent mx-auto"></div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Loading payment options...</p>
                    </div>
                  ) : availableGateways.length === 0 ? (
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                      <p className="text-sm text-yellow-800 dark:text-yellow-300">
                        No payment gateways are configured. Please contact the administrator.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {availableGateways.map((gateway) => {
                        const isDisabled = !gateway.enabled || gateway.requiresConfiguration;
                        return (
                          <label
                            key={gateway.id}
                            className={`flex items-center p-4 border-2 rounded-lg transition-colors ${
                              isDisabled
                                ? 'border-gray-300 dark:border-gray-600 opacity-50 cursor-not-allowed'
                                : 'cursor-pointer hover:border-[#7C3AED] border-gray-200 dark:border-gray-600'
                            }`}
                          >
                            <input
                              type="radio"
                              name="payment_gateway"
                              value={gateway.id}
                              checked={paymentForm.payment_gateway === gateway.id}
                              onChange={handleInputChange}
                              disabled={isDisabled}
                              className="w-4 h-4 text-[#7C3AED] border-gray-300 focus:ring-[#7C3AED] disabled:cursor-not-allowed"
                            />
                            <div className="ml-3 flex-1">
                              <div className="flex items-center gap-2">
                                {gateway.id === 'stripe' && (
                                  <svg className="w-6 h-6 text-[#635BFF]" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l-2.541 4.378c-1.441-.615-2.994-1.336-3.094-1.295zm-.372 7.027c-2.17-.805-3.354-1.424-3.354-2.406 0-.831.685-1.305 1.902-1.305 2.228 0 4.515.859 6.09 1.631l-2.541 4.379c-1.44-.615-2.992-1.337-3.097-1.299zM24 10.314L12.843.26l-1.684 2.7 6.893 5.423-3.353 5.773-1.822-.947L4.822 24l1.684-2.699L24 10.314z"/>
                                  </svg>
                                )}
                                {gateway.id === 'chapa' && <span className="text-2xl">🇪🇹</span>}
                                <span className="font-medium text-gray-900 dark:text-white">{gateway.name}</span>
                                {gateway.requiresConfiguration && (
                                  <span className="text-xs px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 rounded">
                                    Not Configured
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{gateway.description}</p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Error Display in Form */}
                {error && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                    <p className="text-sm text-red-800 dark:text-red-300 font-medium">⚠️ Payment Error</p>
                    <p className="text-sm text-red-700 dark:text-red-400 mt-1">{error}</p>
                  </div>
                )}

                {/* Configuration Warning */}
                {availableGateways.length > 0 && availableGateways.every(g => !g.enabled) && (
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                    <p className="text-sm text-yellow-800 dark:text-yellow-300 font-medium mb-2">
                      ⚠️ Payment Gateways Not Configured
                    </p>
                    <p className="text-sm text-yellow-700 dark:text-yellow-400 mb-2">
                      To enable payments, add the following to your <code className="bg-yellow-100 dark:bg-yellow-900/30 px-1 rounded">backend/.env</code> file:
                    </p>
                    <div className="text-xs text-yellow-700 dark:text-yellow-400 space-y-1 font-mono bg-yellow-100 dark:bg-yellow-900/30 p-2 rounded">
                      <div># For Stripe:</div>
                      <div>STRIPE_SECRET_KEY=sk_test_your_key_here</div>
                      <div className="mt-2"># For Chapa:</div>
                      <div>CHAPA_SECRET_KEY=your_chapa_key_here</div>
                    </div>
                  </div>
                )}

                {/* Payment Terms */}
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <p className="text-sm text-blue-800 dark:text-blue-300">
                    <strong>Note:</strong> After submitting this form, you will be redirected to the secure payment gateway to complete your transaction.
                  </p>
                </div>

                {/* Form Actions */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={handleCloseForm}
                    disabled={processing}
                    className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 py-3 px-4 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={processing || !paymentForm.payment_gateway || availableGateways.length === 0 || !availableGateways.find(g => g.id === paymentForm.payment_gateway)?.enabled}
                    className="flex-1 bg-[#7C3AED] text-white py-3 px-4 rounded-lg hover:bg-[#6D28D9] transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {processing ? 'Processing...' : 'Proceed to Payment'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </SponsorDashboard>
  );
}
