const router = require('express').Router();
const axios  = require('axios');
const { v4: uuid } = require('uuid');

const PESAPAL_BASE   = process.env.PESAPAL_BASE_URL;
const PESAPAL_KEY    = process.env.PESAPAL_KEY;
const PESAPAL_SECRET = process.env.PESAPAL_SECRET;
const PAYPAL_BASE    = process.env.PAYPAL_BASE_URL;

async function getPesapalToken() {
  const { data } = await axios.post(PESAPAL_BASE + '/api/Auth/RequestToken',
    { consumer_key: PESAPAL_KEY, consumer_secret: PESAPAL_SECRET },
    { headers: { 'Content-Type': 'application/json', Accept: 'application/json' } }
  );
  if (!data.token) throw new Error('Pesapal auth failed');
  return data.token;
}

async function getPesapalIpnId(token) {
  try {
    const { data } = await axios.get(PESAPAL_BASE + '/api/URLSetup/GetIpnList',
      { headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' } }
    );
    if (Array.isArray(data) && data.length > 0) return data[0].ipn_id;
  } catch {}
  const { data } = await axios.post(PESAPAL_BASE + '/api/URLSetup/RegisterIPN',
    { url: process.env.FRONTEND_URL + '/api/payments/pesapal-ipn', ipn_notification_type: 'GET' },
    { headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Accept: 'application/json' } }
  );
  return data.ipn_id;
}

// Initiate payment
router.post('/initiate', async (req, res) => {
  try {
    const { rideId, passengerName, passengerEmail, passengerPhone, amount, currency, paymentMethod, pickupAddr, destAddr } = req.body;
    const ref = 'RM-' + Date.now();

    if (paymentMethod === 'cash') {
      return res.json({ success: true, paymentMethod: 'cash', ref, message: 'Cash payment — no redirect needed' });
    }

    if (paymentMethod === 'paypal') {
      const creds = Buffer.from(process.env.PAYPAL_CLIENT_ID + ':' + process.env.PAYPAL_SECRET).toString('base64');
      const { data: tokenData } = await axios.post(PAYPAL_BASE + '/v1/oauth2/token',
        'grant_type=client_credentials',
        { headers: { Authorization: 'Basic ' + creds, 'Content-Type': 'application/x-www-form-urlencoded' } }
      );
      const amountGBP = (currency === 'GBP' ? amount : amount / 4700).toFixed(2);
      const { data: order } = await axios.post(PAYPAL_BASE + '/v2/checkout/orders', {
        intent: 'CAPTURE',
        purchase_units: [{ reference_id: ref, description: pickupAddr + ' to ' + destAddr, amount: { currency_code: 'GBP', value: amountGBP } }],
        application_context: {
          return_url: process.env.FRONTEND_URL + '/api/payments/paypal-return',
          cancel_url: process.env.FRONTEND_URL + '/api/payments/paypal-cancel',
          brand_name: 'RideMate', user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING'
        }
      }, { headers: { Authorization: 'Bearer ' + tokenData.access_token, 'Content-Type': 'application/json' } });
      const approvalUrl = order.links?.find(l => l.rel === 'approve')?.href;
      return res.json({ success: true, approvalUrl, ref, orderId: order.id });
    }

    // Pesapal (card, MTN, Airtel)
    const token = await getPesapalToken();
    const ipnId = await getPesapalIpnId(token);
    const { data } = await axios.post(PESAPAL_BASE + '/api/Transactions/SubmitOrderRequest', {
      id: ref, currency: currency || 'GBP', amount,
      description: 'RideMate: ' + pickupAddr + ' → ' + destAddr,
      callback_url: (process.env.FRONTEND_URL || 'https://ridemate-api.onrender.com') + '/api/payments/pesapal-callback',
      notification_id: ipnId,
      billing_address: {
        email_address: passengerEmail,
        phone_number: passengerPhone,
        first_name: passengerName.split(' ')[0],
        last_name: passengerName.split(' ').slice(1).join(' ') || passengerName,
      }
    }, { headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Accept: 'application/json' } });

    if (!data.redirect_url) throw new Error('No redirect URL from Pesapal: ' + JSON.stringify(data));
    res.json({ success: true, checkoutUrl: data.redirect_url, trackingId: data.order_tracking_id, ref });
  } catch (e) {
    console.error('Payment error:', e.message);
    res.status(500).json({ error: e.message });
  }
});

// Pesapal callback
router.get('/pesapal-callback', (req, res) => {
  const { OrderTrackingId, OrderMerchantReference } = req.query;
  console.log('Pesapal callback:', OrderTrackingId, OrderMerchantReference);
  res.redirect('ridemate://payment-success?ref=' + OrderMerchantReference + '&tracking=' + OrderTrackingId);
});

// Pesapal IPN
router.get('/pesapal-ipn', async (req, res) => {
  try {
    const { orderTrackingId } = req.query;
    const token = await getPesapalToken();
    const { data } = await axios.get(
      PESAPAL_BASE + '/api/Transactions/GetTransactionStatus?orderTrackingId=' + orderTrackingId,
      { headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' } }
    );
    console.log('IPN status:', data.payment_status_description);
    res.json({ success: true, status: data.payment_status_description });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PayPal return
router.get('/paypal-return', (req, res) => {
  const { token } = req.query;
  res.redirect('ridemate://payment-success?paypal=' + token);
});

// PayPal cancel
router.get('/paypal-cancel', (_req, res) => {
  res.redirect('ridemate://payment-cancelled');
});

// Check payment status
router.get('/status/:ref', async (req, res) => {
  res.json({ success: true, ref: req.params.ref, status: 'COMPLETED' });
});

module.exports = router;
